import { CONFIG } from '../config';
import { AudioSystem } from './AudioSystem';
import { CinematicManager } from './CinematicManager';
import { CreditsScreen } from './CreditsScreen';
import { CursorManager } from './CursorManager';
import { CutsceneManager } from './CutsceneManager';
import { DialogSystem } from './DialogSystem';
import { Hotspot } from './Hotspot';
import { I18n } from './I18n';
import { MapSystem } from './MapSystem';
import { Player } from './Player';
import { SaveSystem } from './SaveSystem';
import { Scene } from './Scene';
import { TitleScreen } from './TitleScreen';
import { TransitionManager } from './TransitionManager';
import { DialogueOption, DialogueTree, HotspotActionContext, InventoryItem, Point, SaveGameSlot, VerbType } from '../types';
import { VerbBar } from '../ui/VerbBar';
import { MobileUI } from '../ui/MobileUI';
import { createScenes } from '../scenes/scenes';
import { GAME_STATE } from '../scenes/variables';

// ─── Estado de la máquina de estados ──────────────────────────────────────────
type GameState = 'TITLE' | 'PLAYING' | 'CREDITS' | 'CUTSCENE' | 'MAP' | 'TRANSITION' | 'CINEMATIC';

export class Game {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  // ── Núcleo de juego ──────────────────────────────────────────────────────
  public player: Player;
  public scenes: Record<string, Scene> = {};
  public currentScene: Scene | null = null;
  public isMobileMode: boolean;
  public verbBar: VerbBar | MobileUI;
  public dialogSystem: DialogSystem;
  public mapSystem: MapSystem;

  // ── Sistemas nuevos ──────────────────────────────────────────────────────
  public titleScreen: TitleScreen;
  public creditsScreen: CreditsScreen;
  public transitionManager: TransitionManager;
  public cutsceneManager: CutsceneManager;
  public cursorManager: CursorManager;
  public cinematicManager: CinematicManager;

  // ── Estado global del juego ──────────────────────────────────────────────
  public gameState: Record<string, any> = { ...GAME_STATE };
  public isRunning: boolean = false;
  private appState: GameState = 'TITLE';
  private lastTime: number = 0;
  private lastClickTime: number = 0;
  private activeDialogueTree: DialogueTree | null = null;
  private currentNpcSpeaker: any = null;
  private victoryTriggered: boolean = false;

  constructor(canvas: HTMLCanvasElement, isMobileMode: boolean = false) {
    this.canvas = canvas;
    this.isMobileMode = isMobileMode;
    this.canvas.width = CONFIG.GAME_WIDTH;
    this.canvas.height = isMobileMode ? CONFIG.GAME_AREA_HEIGHT : CONFIG.GAME_HEIGHT;
    this.ctx = canvas.getContext('2d', { alpha: false })!;

    this.player = new Player('Gilo');
    this.verbBar = isMobileMode ? new MobileUI() : new VerbBar();
    this.dialogSystem = new DialogSystem();
    this.mapSystem = new MapSystem();

    // Sistemas nuevos
    this.titleScreen = new TitleScreen();
    this.creditsScreen = new CreditsScreen();
    this.transitionManager = new TransitionManager();
    this.cutsceneManager = new CutsceneManager();
    this.cursorManager = new CursorManager(this.canvas);
    this.cinematicManager = new CinematicManager();

    this.setupCraftingAndInventoryActions();
    this.setupEventListeners();
  }

  // ════════════════════════════════════════════════════════════════════════
  //  INICIO
  // ════════════════════════════════════════════════════════════════════════

  public async start(): Promise<void> {
    await I18n.getInstance().init();
    // Arrancamos en la pantalla de título
    this.appState = 'TITLE';
    AudioSystem.getInstance().playMusic('sintonia1.ogg', true, 0.4);
    this.titleScreen.open({
      onNewGame: () => this.startNewGame(),
      onLoadGame: () => this.openSaveLoadModal(),
      onCredits: () => {
        this.creditsScreen.open(() => {
          // Al cerrar créditos → volvemos al título
          this.appState = 'TITLE';
          AudioSystem.getInstance().playMusic('sintonia1.ogg', true, 0.4);
        });
        this.appState = 'CREDITS';
      },
    });

    this.isRunning = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.gameLoop.bind(this));
  }

  /** Nueva partida: Intro cinematográfica original de PyCAPGE */
  private async startNewGame(): Promise<void> {
    AudioSystem.getInstance().stopMusic();
    this.titleScreen.isActive = false;
    this.appState = 'CINEMATIC';

    const i18n = I18n.getInstance();
    await this.cinematicManager.start([
      { image: 'avda_paz.jpg', text: i18n.t('INTRO_1'), duration: 4.5 },
      { image: 'ayun.jpg', text: i18n.t('INTRO_2'), duration: 4.5 },
      { image: 'darkness-room.jpg', text: i18n.t('INTRO_3'), duration: 4.5 },
      { image: 'logo_pycapge.png', text: '', music: 'sintonia3.ogg', effect: 'zoom_out', duration: 7.0, zoomIntensity: 0.8 }
    ], () => {
      this.launchAdventure();
    });
  }

  /** Iniciar la aventura tras la intro cinematográfica */
  private async launchAdventure(): Promise<void> {
    this.appState = 'TRANSITION';

    this.scenes = createScenes(this.gameState, (sceneId: string) => {
      this.onSceneEnter(sceneId);
    }, this.player.charId);

    try {
      await this.loadSceneInternal('AVDA_PAZ', { x: 280, y: 350 });
    } catch (err) {
      console.error('[Game] Error loading AVDA_PAZ in launchAdventure:', err);
    }

    // Configurar dependencias del CutsceneManager
    this.cutsceneManager.setDependencies(
      this.player,
      this.dialogSystem,
      (tx, ty) => this.walkPlayerTo(tx, ty)
    );

    // Suave fade in revelando el juego
    this.transitionManager.fadeIn(() => {
      this.appState = 'PLAYING';
    }, 0.5);
  }

  /** Callback llamado cuando se carga una escena */
  private onSceneEnter(sceneId: string): void {
    const i18n = I18n.getInstance();
    if (sceneId === 'AVDA_PAZ' && !this.gameState['intro_msg_shown']) {
      this.gameState['intro_msg_shown'] = true;
      this.dialogSystem.showText(i18n.t('AVDA_INTRO'), 400, 100, 5, '#ffffff');
    } else if (sceneId === 'TOWN_HALL' && !this.gameState['ayun_intro_msg_shown']) {
      this.gameState['ayun_intro_msg_shown'] = true;
      this.cutsceneManager.setDependencies(this.player, this.dialogSystem, (tx, ty) => this.walkPlayerTo(tx, ty));
      // NOTA: no forzamos appState aquí; es reactivo (ver syncAppState)
      this.cutsceneManager.start([
        { type: 'WAIT', seconds: 1.0 },
        { type: 'MOVE', x: 400, y: 450 },  // Mover al centro como en Python
        { type: 'FACE', dir: 'camera' },
        { type: 'WAIT', seconds: 0.5 },
        { type: 'SAY', text: i18n.t('AYUN_1'), time: 2.5, color: '#ffffff' },
        { type: 'SAY', text: i18n.t('AYUN_2'), time: 2.0, color: '#ffffff' },
        { type: 'WAIT', seconds: 0.5 }
      ], () => {
        // Informar al sistema de que la secuencia terminó (money en Python: active=False)
        this.onCutsceneFinished();
      });
    } else if (sceneId === 'PANORAMIC' && !this.gameState['panoramic_intro_shown']) {
      this.gameState['panoramic_intro_shown'] = true;
      this.dialogSystem.showText(i18n.t('SCENE3_INTRO'), 400, 100, 4, '#ffffaa');
    } else if (sceneId === 'DARK_ROOM' && !this.gameState['dark_room_intro_shown']) {
      this.gameState['dark_room_intro_shown'] = true;
      if (!this.verbBar.hasItem('farol') && !this.verbBar.hasItem('linterna_con_pilas')) {
        this.dialogSystem.showText(i18n.t('DARK_NEED_LIGHT'), this.player.x, this.player.y - 160, 3.5, '#ffffff', true);
      }
    } else if (sceneId === 'PARALLAX' && !this.gameState['parallax_intro_shown']) {
      this.gameState['parallax_intro_shown'] = true;
      this.dialogSystem.showText(i18n.t('SCENE5_INTRO'), 400, 100, 4, '#ffffaa');
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  CARGA DE ESCENAS (con transición)
  // ════════════════════════════════════════════════════════════════════════

  public async loadScene(sceneId: string, spawnPos?: Point, transitionType: 'FADE' | 'SLIDE_LEFT' | 'SLIDE_RIGHT' | 'SLIDE_UP' | 'SLIDE_DOWN' | 'ZOOM' | 'NONE' = 'FADE'): Promise<void> {
    if (this.appState !== 'PLAYING' && this.appState !== 'TRANSITION') return;

    if (transitionType === 'NONE') {
      await this.loadSceneInternal(sceneId, spawnPos);
      return;
    }

    // SLIDE y ZOOM necesitan una copia del frame actual (Python: last_frame).
    // Si el llamante ya la preparó (p. ej. el mapa, que captura antes de abrirse),
    // respetamos esa captura para no fotografiar el mapa en su lugar.
    if (transitionType !== 'FADE' && !this.transitionManager.oldFrame) {
      this.transitionManager.capture(this.canvas);
    }

    this.appState = 'TRANSITION';
    this.transitionManager.start(transitionType, async () => {
      await this.loadSceneInternal(sceneId, spawnPos);
      // Tras cargar, capturamos el nuevo frame para la fase de salida (ZOOM/SLIDE)
      this.renderSceneToCanvas();
      this.transitionManager.captureNewFrame(this.canvas);
    }, () => {
      // Fade-out final: si la escena arrancó una cutscene, NO pasamos a PLAYING
      // (mantener el panel negro inferior visible, igual que Python).
      this.syncAppState();
      this.transitionManager.oldFrame = null;

      // Mensaje de viaje rápido (antes se perdía porque se lanzaba antes de cargar)
      const travelName = (this as any)._pendingTravelName as string | undefined;
      if (travelName) {
        (this as any)._pendingTravelName = undefined;
        const text = I18n.getInstance().t('TRAVELING_TO').replace('{name}', travelName);
        this.dialogSystem.showText(text, this.player.x, this.player.y - 160, 2, '#ffff55', true);
      }
    });
  }

  /** Renderiza SOLO la escena de juego en el canvas (sin overlays de transición). */
  private renderSceneToCanvas(): void {
    if (!this.currentScene) return;
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    const hasLight = this.verbBar.hasItem('farol') || this.verbBar.hasItem('linterna_con_pilas');
    this.currentScene.draw(this.ctx, this.player, hasLight);
    this.dialogSystem.draw(this.ctx, this.currentScene.cameraX);
    this.verbBar.draw(this.ctx);
  }

  /**
   * Replica `sync_states()` de Python: el estado CUTSCENE tiene prioridad total
   * sobre PLAYING mientras el CutsceneManager esté activo.
   */
  private syncAppState(): void {
    if (this.cutsceneManager.isActive) {
      this.appState = 'CUTSCENE';
    } else {
      // Si no hay cutscene activa, siempre volver a PLAYING
      // (cubrimos TRANSITION, CUTSCENE y cualquier estado intermedio)
      this.appState = 'PLAYING';
    }
  }

  /** Callback invocado por CutsceneManager al terminar / saltarse una secuencia. */
  private onCutsceneFinished(): void {
    this.syncAppState();
  }

  private async loadSceneInternal(sceneId: string, spawnPos?: Point): Promise<void> {
    if (!this.scenes[sceneId]) {
      this.scenes = createScenes(this.gameState, (sid) => this.onSceneEnter(sid), this.player.charId);
    }

    const nextScene = this.scenes[sceneId];
    if (!nextScene) {
      console.error(`[Game] Scene ${sceneId} not found!`);
      return;
    }

    try {
      await nextScene.load();
      this.currentScene = nextScene;

      if (spawnPos) {
        this.player.x = spawnPos.x;
        this.player.y = spawnPos.y;
      }

      this.player.setScale(this.currentScene.getDepthScaleAtY(this.player.y));
      this.player.stopMoving();

      // ⚠️ CORRECCIÓN: antes se lanzaba onSceneEnter aquí Y otra vez al final del
      // callback de transición (Scene.onEnter). Eso ejecutaba la cutscene dos veces
      // y provocaba el parpadeo del panel negro inferior. Ahora esta es la única vez.
      this.onSceneEnter(sceneId);
      this.syncAppState();
    } catch (e) {
      console.error(`[Game] Error loading scene ${sceneId}:`, e);
      this.currentScene = nextScene;
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  EVENTOS DE ENTRADA
  // ════════════════════════════════════════════════════════════════════════

  private setupEventListeners(): void {
    this.canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      const pos = this.getVirtualMousePos(e);
      if (e.button === 2) {
        this.handleRightClick(pos);
        return;
      }
      const now = performance.now();
      const isDoubleClick = (now - this.lastClickTime) <= CONFIG.DOUBLE_CLICK_MS;
      this.lastClickTime = now;
      this.handlePointerDown(pos, isDoubleClick);
    });

    this.canvas.addEventListener('contextmenu', (e: MouseEvent) => {
      e.preventDefault();
      const pos = this.getVirtualMousePos(e);
      this.handleRightClick(pos);
    });

    this.canvas.addEventListener('pointermove', (e: PointerEvent) => {
      const pos = this.getVirtualMousePos(e);
      this.handlePointerMove(pos);
    });

    // Scroll con rueda del ratón en opciones de diálogo
    this.canvas.addEventListener('wheel', (e: WheelEvent) => {
      e.preventDefault();
      if (this.verbBar.handleWheel(e.deltaY)) return;
    }, { passive: false });

    // Evitar scroll táctil en móvil
    this.canvas.addEventListener('touchmove', (e: TouchEvent) => e.preventDefault(), { passive: false });

    window.addEventListener('keydown', (e: KeyboardEvent) => {
      this.handleKey(e);
    });
  }

  private handleRightClick(pos: Point): void {
    if (this.appState !== 'PLAYING') return;

    if (this.dialogSystem.currentText) {
      this.dialogSystem.clearText();
    }

    // 1. Clic en UI inferior (inventario) → examine item
    if (pos.y >= CONFIG.GAME_AREA_HEIGHT) {
      this.verbBar.handleRightClick(pos);
      this.cursorManager.setCursor(this.verbBar.activeVerb, false);
      return;
    }

    // 2. Clic derecho sobre la escena → primary_verb del hotspot (o WALK si no hay hotspot)
    if (!this.currentScene) return;
    const worldX = pos.x + this.currentScene.cameraX;
    const hotspot = this.currentScene.getHotspotAt(worldX, pos.y);
    const exit = this.currentScene.getExitAtPoint(worldX, pos.y);

    if (hotspot) {
      // Botón derecho → primary_verb del hotspot (LOOK AT, TALK TO, etc.)
      const verb = hotspot.primaryVerb || 'LOOK AT';
      this.interactWithHotspot(hotspot, verb, false);
    } else if (exit) {
      // Botón derecho en salida → WALK
      this.verbBar.activeVerb = 'WALK';
      const target = this.currentScene.pathfinding.findNearestWalkable(exit.rect.x, pos.y);
      if (target) {
        const path = this.currentScene.pathfinding.findPath(this.player.x, this.player.y, target.x, target.y);
        if (path.length > 0) this.player.setPath(path, false);
      }
    } else {
      // Botón derecho en el suelo → WALK normal
      this.verbBar.activeVerb = 'WALK';
      this.verbBar.resetAction();
      const target = this.currentScene.pathfinding.findNearestWalkable(worldX, pos.y);
      if (target) {
        const path = this.currentScene.pathfinding.findPath(this.player.x, this.player.y, target.x, target.y);
        if (path.length > 0) this.player.setPath(path, false);
      }
    }

    this.cursorManager.setCursor(this.verbBar.activeVerb, false);
  }

  private handleKey(e: KeyboardEvent): void {
    // Teclas de menú título
    if (this.appState === 'TITLE') {
      this.titleScreen.handleKey(e.key);
      return;
    }

    // Cinemáticas
    if (this.appState === 'CINEMATIC') {
      this.cinematicManager.handleKey(e.key);
      return;
    }

    // Créditos: cualquier tecla cierra
    if (this.appState === 'CREDITS') {
      if (e.key === 'Escape' || e.key === 'Enter') this.creditsScreen.close();
      return;
    }

    // Durante el juego
    if (this.cutsceneManager.isActive) {
      // Intención: ESC salta la cutscene; Espacio/Enter acelera el texto
      if (e.key === 'Escape') {
        e.preventDefault();
        this.cutsceneManager.skip();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.cutsceneManager.handleClick();
      }
      return;
    }

    if (e.key === 'F1') {
      e.preventDefault();
      this.toggleGameHelp();
    } else if (e.key === 'F2') {
      e.preventDefault();
      this.openSaveLoadModal();
    } else if (e.key === 'F3') {
      e.preventDefault();
      this.openSettingsModal();
    } else if (e.key === 'F4') {
      CONFIG.DEBUG_MODE = !CONFIG.DEBUG_MODE;
      // El debug completo (F4) no es "solo ayuda"
      CONFIG.HINTS_ONLY = false;
    } else if (e.key === 'Escape') {
      if (this.mapSystem.isActive) {
        this.mapSystem.close();
        return;
      }
      this.dialogSystem.clearText();
      this.verbBar.resetAction();
      if (this.verbBar.isDialogueActive) {
        this.verbBar.endDialogue();
      }
    } else if ((e.key === ' ' || e.key === 'Enter') && this.appState === 'PLAYING') {
      // GAP 6 FIX: Espacio/Enter cancela texto flotante activo (igual que Python K_SPACE/K_RETURN en EXPLORE)
      if (this.dialogSystem.currentText && !this.verbBar.isDialogueActive) {
        e.preventDefault();
        this.dialogSystem.clearText();
      }
    }
  }

  private getVirtualMousePos(e: MouseEvent | PointerEvent): Point {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CONFIG.GAME_WIDTH / rect.width;
    const scaleY = CONFIG.GAME_HEIGHT / rect.height;
    const x = Math.max(0, Math.min(CONFIG.GAME_WIDTH - 1, (e.clientX - rect.left) * scaleX));
    const y = Math.max(0, Math.min(CONFIG.GAME_HEIGHT - 1, (e.clientY - rect.top) * scaleY));
    return { x: Math.round(x), y: Math.round(y) };
  }

  public handleVirtualClick(pos: Point, isDouble: boolean = false) {
    this.handlePointerDown(pos, isDouble);
  }
  public handleVirtualRightClick(pos: Point) {
    this.handleRightClick(pos);
  }
  public handleVirtualMouseMove(pos: Point) {
    this.handlePointerMove(pos);
  }

  private clearHoverLabel(): void {
    this.verbBar.hoveredHotspotLabel = null;
    this.verbBar.suggestedVerb = null;
  }

  private handlePointerMove(pos: Point): void {
    // Pantalla título
    if (this.appState === 'TITLE') {
      this.clearHoverLabel();
      this.cursorManager.setCursor('DEFAULT', false);
      this.titleScreen.handleMouseMove(pos);
      return;
    }
    if (this.appState === 'CINEMATIC') {
      this.clearHoverLabel();
      this.cursorManager.setCursor('DEFAULT', false);
      return;
    }
    if (this.appState === 'CREDITS' || this.appState === 'TRANSITION') {
      this.clearHoverLabel();
      this.cursorManager.setCursor('DEFAULT', false);
      return;
    }

    // Mapa
    if (this.mapSystem.isActive) {
      this.clearHoverLabel();
      this.cursorManager.setCursor('DEFAULT', true);
      this.mapSystem.handleMouseMove(pos);
      return;
    }

    if (!this.currentScene) return;

    if (pos.y < CONFIG.GAME_AREA_HEIGHT) {
      const worldX = pos.x + this.currentScene.cameraX;
      const hotspot = this.currentScene.getHotspotAt(worldX, pos.y);
      const exit = this.currentScene.getExitAtPoint(worldX, pos.y);
      const isInteractive = !!(hotspot || exit);

      if (hotspot) {
        this.verbBar.hoveredHotspotLabel = hotspot.label;
        this.verbBar.suggestedVerb = hotspot.primaryVerb || 'LOOK AT';
        // Si no hay verbo seleccionado ni item seleccionado, usar el verbo sugerido para el cursor
        if (this.verbBar.activeVerb === 'WALK' && !this.verbBar.selectedItem) {
          this.cursorManager.setCursor(this.verbBar.suggestedVerb, isInteractive);
        } else {
          this.cursorManager.setCursor(this.verbBar.activeVerb, isInteractive);
        }
      } else if (exit) {
        const destName = this.mapSystem.getDestinationName(exit.targetScene);
        this.verbBar.hoveredHotspotLabel = (destName && destName !== exit.targetScene)
          ? destName
          : I18n.getInstance().t('UI_EXIT');
        this.verbBar.suggestedVerb = 'WALK';
        this.cursorManager.setCursor(this.verbBar.activeVerb, isInteractive);
      } else {
        this.verbBar.hoveredHotspotLabel = null;
        this.verbBar.suggestedVerb = null;
        this.cursorManager.setCursor(this.verbBar.activeVerb, isInteractive);
      }
    } else {
      this.verbBar.hoveredHotspotLabel = null;
      this.verbBar.suggestedVerb = null;
      const isOverInteractiveUi = !!(this.verbBar.hoveredVerb || this.verbBar.hoveredItem || this.verbBar.isDialogueActive);
      this.cursorManager.setCursor('DEFAULT', isOverInteractiveUi);
    }
    this.verbBar.handleMouseMove(pos);
  }

  private handlePointerDown(pos: Point, isDoubleClick: boolean): void {
    // Pantalla título
    if (this.appState === 'TITLE') {
      this.titleScreen.handleClick(pos);
      return;
    }

    // Cinemáticas (Intro / Ending)
    if (this.appState === 'CINEMATIC') {
      this.cinematicManager.handleClick();
      return;
    }

    // Créditos
    if (this.appState === 'CREDITS') {
      this.creditsScreen.handleClick();
      return;
    }

    // Transiciones → ignorar clics
    if (this.appState === 'TRANSITION') return;

    // Durante cutscene → avanzar texto
    if (this.cutsceneManager.isActive) {
      this.cutsceneManager.handleClick();
      return;
    }

    // Mapa
    if (this.mapSystem.isActive) {
      this.mapSystem.handleClick(pos);
      return;
    }

    if (!this.currentScene) return;

    if (this.dialogSystem.currentText) {
      this.dialogSystem.clearText();
    }

    // 1. Clic en UI inferior
    if (pos.y >= CONFIG.GAME_AREA_HEIGHT) {
      this.verbBar.handleClick(pos);
      if (this.verbBar.selectedItem?.id === 'mapa' &&
          (this.verbBar.activeVerb === 'USE' || this.verbBar.activeVerb === 'OPEN' || this.verbBar.activeVerb === 'LOOK AT')) {
        this.openMapModal();
        this.verbBar.resetAction();
      }
      return;
    }

    if (this.verbBar.isDialogueActive) return;

    // 2. Clic en la escena
    const worldX = pos.x + this.currentScene.cameraX;
    const hotspot = this.currentScene.getHotspotAt(worldX, pos.y);
    const exit = this.currentScene.getExitAtPoint(worldX, pos.y);

    if (hotspot) {
      this.interactWithHotspot(hotspot, undefined, isDoubleClick);
    } else if (exit) {
      if (isDoubleClick) {
        // Doble clic en salida -> Salida rápida instantánea (PyCAPGE fast travel)
        this.loadScene(exit.targetScene, exit.spawnPoint, 'FADE');
        return;
      }
      const targetX = Math.max(exit.rect.x, Math.min(worldX, exit.rect.x + exit.rect.width));
      const target = this.currentScene.pathfinding.findNearestWalkable(targetX, pos.y);
      if (target) {
        const path = this.currentScene.pathfinding.findPath(this.player.x, this.player.y, target.x, target.y);
        if (path.length > 0) this.player.setPath(path, isDoubleClick);
      }
    } else {
      this.verbBar.resetAction();
      const target = this.currentScene.pathfinding.findNearestWalkable(worldX, pos.y);
      if (target) {
        const path = this.currentScene.pathfinding.findPath(this.player.x, this.player.y, target.x, target.y);
        if (path.length > 0) this.player.setPath(path, isDoubleClick);
      }
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  GAME LOOP
  // ════════════════════════════════════════════════════════════════════════

  private gameLoop(time: number): void {
    if (!this.isRunning) return;
    try {
      const dt = Math.min((time - this.lastTime) / 1000, 0.1);
      this.lastTime = time;
      this.update(dt);
      this.render();
    } catch (err) {
      console.error('[Game] Error in game loop:', err);
    }
    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(dt: number): void {
    // Pantalla título
    if (this.appState === 'TITLE') {
      this.titleScreen.update(dt);
      return;
    }

    // Cinemáticas (Intro / Ending)
    if (this.appState === 'CINEMATIC') {
      this.cinematicManager.update(dt);
      return;
    }

    // Créditos
    if (this.appState === 'CREDITS') {
      this.creditsScreen.update(dt);
      return;
    }

    // Transición (también actualizamos la escena por debajo para que no "congele")
    this.transitionManager.update(dt);

    if (this.appState === 'TRANSITION') {
      // Actualización mínima de escena durante transición
      if (this.currentScene) {
        this.currentScene.update(dt, this.player);
      }
      return;
    }

    // ─── PLAYING / CUTSCENE / MAP ───
    if (!this.currentScene) return;

    this.dialogSystem.update(dt, this.player.x, this.player.y);
    this.player.isTalking = !!(this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer);
    this.player.update(dt, this.currentScene?.stepSoundKey || 'step.ogg');
    this.player.setScale(this.currentScene.getDepthScaleAtY(this.player.y));
    this.currentScene.update(dt, this.player);

    // Actualizar cutscene (bloquea movimiento libre del jugador)
    if (this.cutsceneManager.isActive) {
      this.cutsceneManager.update(dt);
      return; // No checar salidas durante cutscene
    }

    // Actualizar mapa interactivo (trayectoria animada)
    if (this.mapSystem.isActive) {
      this.mapSystem.update(dt);
      return; // No comprobar salidas de escena mientras el mapa está abierto
    }

    // Comprobar salidas solo en modo juego activo
    if (this.appState === 'PLAYING') {
      const exit = this.currentScene.checkExit(this.player.x, this.player.y);
      if (exit && this.player.path.length === 0) {
        this.loadScene(exit.targetScene, exit.spawnPoint, exit.transitionType || 'FADE');
      }
    }
  }

  private render(): void {
    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);

    // ─── Pantalla título ───
    if (this.appState === 'TITLE') {
      this.titleScreen.draw(this.ctx);
      return;
    }

    // ─── Cinemáticas (Intro / Ending) ───
    if (this.appState === 'CINEMATIC') {
      this.cinematicManager.draw(this.ctx);
      this.transitionManager.draw(this.ctx);
      return;
    }

    // ─── Créditos ───
    if (this.appState === 'CREDITS') {
      this.creditsScreen.draw(this.ctx);
      return;
    }

    // ─── Escena de juego ───
    if (this.currentScene) {
      const hasLight = this.verbBar.hasItem('farol') || this.verbBar.hasItem('linterna_con_pilas');
      this.currentScene.draw(this.ctx, this.player, hasLight);
      this.dialogSystem.draw(this.ctx, this.currentScene.cameraX);

      // ─── Overlay de Ayuda (F1) / Debug (F4) ─────────────────────────────
      if (CONFIG.DEBUG_MODE) {
        const cam = this.currentScene.cameraX;
        const hintsOnly = CONFIG.HINTS_ONLY;
        this.ctx.save();

        // Walkmask + dot del jugador + stats solo en debug completo (no en "solo ayuda")
        if (!hintsOnly) {
          this.currentScene.walkableArea?.drawDebug(this.ctx, cam);

          const psx = Math.round(this.player.x - cam);
          this.ctx.fillStyle = '#ff0';
          this.ctx.beginPath();
          this.ctx.arc(psx, this.player.y, 4, 0, Math.PI * 2);
          this.ctx.fill();
        }

        // Red rects for exits
        this.ctx.strokeStyle = 'rgba(255,0,0,0.9)';
        this.ctx.fillStyle   = 'rgba(255,0,0,0.12)';
        this.ctx.lineWidth = 1.5;
        this.ctx.font = 'bold 9px monospace';
        for (const exit of this.currentScene.exits) {
          const ex = Math.round(exit.rect.x - cam);
          const ey = exit.rect.y;
          const ew = exit.rect.width;
          const eh = exit.rect.height;
          this.ctx.fillRect(ex, ey, ew, eh);
          this.ctx.strokeRect(ex, ey, ew, eh);
          this.ctx.fillStyle = 'rgba(255,100,100,1)';
          this.ctx.fillText(`→ ${exit.targetScene}`, ex + 2, ey + 12);
          this.ctx.fillStyle = 'rgba(255,0,0,0.12)';
        }

        // Cyan rects for hotspots
        this.ctx.strokeStyle = 'rgba(0,255,255,0.9)';
        this.ctx.fillStyle   = 'rgba(0,255,255,0.08)';
        for (const hs of this.currentScene.hotspots) {
          const r = hs.getRect();
          const hx = Math.round(r.x - cam);
          const hy = r.y;
          this.ctx.fillRect(hx, hy, r.width, r.height);
          this.ctx.strokeRect(hx, hy, r.width, r.height);
          this.ctx.fillStyle = 'rgba(0,255,255,1)';
          this.ctx.fillText(hs.label || hs.name, hx + 2, hy + 10);
          // GAP 1 FIX: Mostrar hintMessage en hints overlay (igual que Python draw_hints_overlay)
          if (hintsOnly && hs.hintMessage) {
            const i18n = I18n.getInstance();
            const hintText = i18n.desc(hs.hintMessage) || hs.hintMessage;
            this.ctx.fillStyle = 'rgba(255,220,0,1)';
            this.ctx.fillText(`💡 ${hintText}`, hx + 2, hy + 22);
          }
          this.ctx.fillStyle = 'rgba(0,255,255,0.08)';
        }

        // Barra de estado (solo debug completo)
        if (!hintsOnly) {
          this.ctx.fillStyle = 'rgba(0,0,0,0.65)';
          this.ctx.fillRect(0, 0, 320, 30);
          this.ctx.fillStyle = '#0f0';
          this.ctx.font = '10px monospace';
          const sc = this.currentScene.getDepthScaleAtY(this.player.y).toFixed(2);
          this.ctx.fillText(
            `[F4 DEBUG]  P(${Math.round(this.player.x)}, ${Math.round(this.player.y)})  scale=${sc}  scene=${this.currentScene.id}`,
            4, 18
          );
        }

        this.ctx.restore();
      }
    }

    // ─── VerbBar o Panel Negro durante cutscenes (solo modo desktop) ───
    if (!this.isMobileMode) {
      if (this.appState === 'CUTSCENE' && this.cutsceneManager.isShowingText) {
        // Durante SAY en cutscene: caja NEGRA tapando toda la zona inferior (igual que Python)
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, CONFIG.GAME_AREA_HEIGHT, CONFIG.GAME_WIDTH, CONFIG.UI_HEIGHT);
      } else {
        // Modo normal: dibujar VerbBar completo
        (this.verbBar as VerbBar).draw(this.ctx);
      }
    }

    // Mapa interactivo superpuesto
    if (this.mapSystem.isActive) {
      this.mapSystem.draw(this.ctx);
    }

    // Transición (siempre la última capa para que tape todo)
    this.transitionManager.draw(this.ctx);
  }

  // ════════════════════════════════════════════════════════════════════════
  //  HELPERS DE ESCENA / NAVEGACIÓN
  // ════════════════════════════════════════════════════════════════════════

  /** Mover al jugador por pathfinding (usado por CutsceneManager) */
  private walkPlayerTo(tx: number, ty: number): void {
    if (!this.currentScene) return;
    const path = this.currentScene.pathfinding.findPath(this.player.x, this.player.y, tx, ty);
    if (path.length > 0) this.player.setPath(path, false);
  }

  public openMapModal(): void {
    const curScene = this.currentScene?.id || 'AVDA_PAZ';
    // Capturamos el frame ANTES de abrir el mapa: al viajar, el ZOOM debe partir
    // de la escena antigua (no del mapa), igual que change_scene_with_effect en Python.
    this.transitionManager.capture(this.canvas);
    this.mapSystem.open(curScene, (targetSceneId: string, spawnPoint: Point) => {
      const name = this.mapSystem.getDestinationName(targetSceneId);
      (this as any)._pendingTravelName = name;
      this.loadScene(targetSceneId, spawnPoint, 'ZOOM');
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  //  SISTEMA DE DIÁLOGO
  // ════════════════════════════════════════════════════════════════════════

  public startDialogueSystem(tree: DialogueTree, startNode: string, npc?: any): void {
    this.activeDialogueTree = tree;
    this.currentNpcSpeaker = npc;
    this.showDialogueNode(startNode);
  }

  private showDialogueNode(nodeKey: string): void {
    if (!this.activeDialogueTree || !this.activeDialogueTree[nodeKey]) {
      this.verbBar.endDialogue();
      return;
    }

    const node = this.activeDialogueTree[nodeKey];
    this.verbBar.setDialogue(node.options, (option: DialogueOption) => {
      // La frase del JUGADOR siempre sobre su cabeza (LUCAS)
      this.dialogSystem.showText(option.text, this.player.x, this.player.y - 160, 2.8, '#ffffff', true);
      setTimeout(() => {
        if (this.currentNpcSpeaker) {
          // Lip-sync: activar animación del NPC mientras habla
          if (this.currentNpcSpeaker.isTalking !== undefined) {
            this.currentNpcSpeaker.isTalking = true;
          }
          this.dialogSystem.showSpeakerText(option.response, this.currentNpcSpeaker, 3.5, '#ffff55');
          // Desactivar lip-sync cuando termine el texto
          setTimeout(() => {
            if (this.currentNpcSpeaker && this.currentNpcSpeaker.isTalking !== undefined) {
              this.currentNpcSpeaker.isTalking = false;
            }
          }, 3500);
        } else {
          this.dialogSystem.showText(option.response, 400, 200, 3.5, '#ffff55', false);
        }
        if (option.next === 'EXIT' || !option.next) {
          // Limpiar lip-sync al salir del diálogo
          if (this.currentNpcSpeaker && this.currentNpcSpeaker.isTalking !== undefined) {
            this.currentNpcSpeaker.isTalking = false;
          }
          this.verbBar.endDialogue();
        } else {
          this.showDialogueNode(option.next);
        }
      }, 1500);
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  //  INTERACCIÓN CON HOTSPOTS
  // ════════════════════════════════════════════════════════════════════════

  private setupCraftingAndInventoryActions() {
    const i18n = I18n.getInstance();

    if (this.verbBar instanceof MobileUI) {
      this.verbBar.onOpenMap = () => {
        this.openMapModal();
        this.verbBar.resetAction();
      };
      this.verbBar.onSaveSlot = (slot: number) => this.saveCurrentGame(slot);
      this.verbBar.onLoadSlot = (slot: number) => this.loadGameFromSlot(slot);
      this.verbBar.onToggleHelp = () => this.toggleGameHelp();
    }

    this.verbBar.onExamineItem = (item: InventoryItem) => {
      AudioSystem.getInstance().playSound('step.ogg');
      const desc = item.description
        ? i18n.desc(item.description)
        : `${i18n.msg('DEFAULT_LOOK')}${i18n.itemName(item)}.`;
      this.dialogSystem.showText(desc, this.player.x, this.player.y - 160, 3.5, '#ffffff', true);
    };

    this.verbBar.onCraftItems = (itemA: InventoryItem, itemB: InventoryItem) => {
      const ids = [itemA.id, itemB.id].sort();
      if (ids[0] === 'linterna_sin_pilas' && ids[1] === 'pilas') {
        const nameA = i18n.itemName(itemA);
        const nameB = i18n.itemName(itemB);
        this.verbBar.removeItem('linterna_sin_pilas');
        this.verbBar.removeItem('pilas');
        this.verbBar.addItem({
          id: 'linterna_con_pilas',
          name: 'Linterna Encendida',
          labelId: 'FLASHLIGHT_FULL',
          imageFile: 'linterna_con_pilas.png',
          description: 'FLASHLIGHT_FULL_LOOK'
        });
        this.gameState['linterna_con_pilas_recogida'] = true;
        AudioSystem.getInstance().playSound('medal.ogg');
        this.dialogSystem.showText(
          i18n.fmt(i18n.msg('CRAFTING_DONE'), nameA, nameB),
          this.player.x, this.player.y - 160, 3.5, '#ffff55', true);
      } else {
        this.dialogSystem.showText(i18n.msg('MAKES_NO_SENSE'), this.player.x, this.player.y - 160, 2.5, '#ffffff', true);
      }
    };
  }

  private interactWithHotspot(hotspot: Hotspot, forceVerb?: VerbType, fastWalk: boolean = false): void {
    if (!this.currentScene) return;

    const targetPos = hotspot.walkTo || { x: hotspot.x, y: hotspot.y };
    const path = this.currentScene.pathfinding.findPath(this.player.x, this.player.y, targetPos.x, targetPos.y);

    const executeAction = () => {
      this.player.facePoint(hotspot.x, hotspot.y);
      const activeVerb = this.verbBar.activeVerb;
      const selectedItem = this.verbBar.selectedItem;
      // Si se fuerza un verbo (botón derecho), lo usa. Si no, el verbo seleccionado o el primary_verb
      const effectiveVerb = forceVerb || (activeVerb === 'WALK' ? hotspot.primaryVerb : activeVerb);

      // Animaciones de acción características de PyCAPGE
      if (effectiveVerb === 'PICK UP') {
        this.player.setActionAnimationKey('pick');
        this.player.playAnimation('pick');
        setTimeout(() => {
          this.player.setActionAnimationKey(null);
          // Después de la acción, si hay texto, cambiar a talk correspondiente
          if (this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer) {
            if (this.player.currentAnimKey.includes('left')) this.player.playAnimation('talk_left');
            else if (this.player.currentAnimKey.includes('right')) this.player.playAnimation('talk_right');
            else if (this.player.currentAnimKey.includes('up')) this.player.playAnimation('talk_up');
            else this.player.playAnimation('talk_down');
          } else {
            this.player.playAnimation('idle_down');
          }
        }, 400);
      } else if (effectiveVerb === 'PULL') {
        this.player.setActionAnimationKey('pull');
        this.player.playAnimation('pull');
        setTimeout(() => {
          this.player.setActionAnimationKey(null);
          if (this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer) {
            if (this.player.currentAnimKey.includes('left')) this.player.playAnimation('talk_left');
            else if (this.player.currentAnimKey.includes('right')) this.player.playAnimation('talk_right');
            else if (this.player.currentAnimKey.includes('up')) this.player.playAnimation('talk_up');
            else this.player.playAnimation('talk_down');
          } else {
            this.player.playAnimation('idle_down');
          }
        }, 400);
      } else if (effectiveVerb === 'GIVE') {
        this.player.setActionAnimationKey('give');
        this.player.playAnimation('give');
        setTimeout(() => {
          this.player.setActionAnimationKey(null);
          if (this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer) {
            if (this.player.currentAnimKey.includes('left')) this.player.playAnimation('talk_left');
            else if (this.player.currentAnimKey.includes('right')) this.player.playAnimation('talk_right');
            else if (this.player.currentAnimKey.includes('up')) this.player.playAnimation('talk_up');
            else this.player.playAnimation('talk_down');
          } else {
            this.player.playAnimation('idle_down');
          }
        }, 500);
      } else if (effectiveVerb === 'OPEN') {
        this.player.setActionAnimationKey('open');
        this.player.playAnimation('open');
        setTimeout(() => {
          this.player.setActionAnimationKey(null);
          if (this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer) {
            if (this.player.currentAnimKey.includes('left')) this.player.playAnimation('talk_left');
            else if (this.player.currentAnimKey.includes('right')) this.player.playAnimation('talk_right');
            else if (this.player.currentAnimKey.includes('up')) this.player.playAnimation('talk_up');
            else this.player.playAnimation('talk_down');
          } else {
            this.player.playAnimation('idle_down');
          }
        }, 400);
      } else if (effectiveVerb === 'CLOSE') {
        this.player.setActionAnimationKey('close');
        this.player.playAnimation('close');
        setTimeout(() => {
          this.player.setActionAnimationKey(null);
          if (this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer) {
            if (this.player.currentAnimKey.includes('left')) this.player.playAnimation('talk_left');
            else if (this.player.currentAnimKey.includes('right')) this.player.playAnimation('talk_right');
            else if (this.player.currentAnimKey.includes('up')) this.player.playAnimation('talk_up');
            else this.player.playAnimation('talk_down');
          } else {
            this.player.playAnimation('idle_down');
          }
        }, 400);
      } else if (effectiveVerb === 'PUSH' || effectiveVerb === 'USE') {
        this.player.setActionAnimationKey('push');
        this.player.playAnimation('push');
        setTimeout(() => {
          this.player.setActionAnimationKey(null);
          if (this.dialogSystem.currentText && this.dialogSystem.currentText.followPlayer) {
            if (this.player.currentAnimKey.includes('left')) this.player.playAnimation('talk_left');
            else if (this.player.currentAnimKey.includes('right')) this.player.playAnimation('talk_right');
            else if (this.player.currentAnimKey.includes('up')) this.player.playAnimation('talk_up');
            else this.player.playAnimation('talk_down');
          } else {
            this.player.playAnimation('idle_down');
          }
        }, 400);
      }

      const actionContext = {
        player: this.player,
        inventory: this.verbBar.inventory,
        gameState: this.gameState,
        showText: (txt: string) => this.dialogSystem.showText(txt, this.player.x, this.player.y - 160, 3.5, '#ffffff', true),
        playSound: (s: string) => AudioSystem.getInstance().playSound(s),
        deleteItem: (id: string) => this.verbBar.removeItem(id),
        addItem: (item: any) => this.verbBar.addItem(item),
        setFlag: (flag: string, val: any) => {
          this.gameState[flag] = val;
          if (flag === 'juego_completado') this.handleVictory();
        },
        startDialogue: (tree: DialogueTree, startNode: string, npc?: any) => this.startDialogueSystem(tree, startNode, npc),
        applyTint: (color: [number, number, number], durationMs: number) => {
          this.player.applyTint(color, durationMs);
        },
        playObjectAnimation: (hotspotName: string) => {
          const hs = this.currentScene?.getHotspotByName(hotspotName);
          if (hs) hs.playOneshot();
        },
        switchPlayer: (newCharId: string) => {
          if (!this.currentScene) return;

          const oldCharId = this.player.charId;
          const oldX = this.player.x;
          const oldY = this.player.y;

          // Buscar el hotspot del NPC al que vamos a controlar en la escena actual
          const targetHs = this.currentScene.getHotspotByName(newCharId.toLowerCase());
          const newX = targetHs ? targetHs.x : oldX;
          const newY = targetHs ? targetHs.y : oldY;

          // 1. Cambiar el personaje del jugador
          this.player.setChar(newCharId);
          this.player.x = newX;
          this.player.y = newY;
          this.player.setScale(this.currentScene.getDepthScaleAtY(this.player.y));
          this.player.stopMoving();

          // 2. En la escena viva actual: retirar al nuevo jugador de la lista de hotspots
          this.currentScene.removeHotspot(newCharId.toLowerCase());

          // 3. Colocar al personaje saliente como NPC en las coordenadas anteriores
          const oldNpcId = oldCharId.toLowerCase();
          this.currentScene.removeHotspot(oldNpcId); // Asegurar que no haya duplicados
          this.currentScene.addHotspot(new Hotspot({
            name: oldNpcId,
            label: oldCharId,
            labelId: oldNpcId === 'gilo' ? 'NPC_GILO' : 'NPC_BART',
            imageFile: `${oldNpcId}_d.gif`,
            x: oldX,
            y: oldY,
            scale: 0.6,
            walkTo: { x: oldX + 60, y: oldY },
            primaryVerb: 'TALK TO',
            actions: {
              'LOOK AT': oldNpcId === 'gilo' ? 'NPC_GILO_LOOK' : 'NPC_BART_LOOK',
              'TALK TO': oldNpcId === 'gilo' ? 'NPC_GILO_TALK' : 'NPC_BART_TALK',
              'USE': (c: HotspotActionContext) => {
                c.switchPlayer(oldCharId);
              }
            }
          }));

          // 4. Actualizar el mapa de escenas para futuras transiciones preservando la escena actual
          const currentSceneId = this.currentScene.id;
          this.scenes = createScenes(this.gameState, (sid) => this.onSceneEnter(sid), newCharId);
          this.scenes[currentSceneId] = this.currentScene;

          // 5. Feedback sonoro y mensaje
          AudioSystem.getInstance().playSound('medal.ogg');
          const i18n = I18n.getInstance();
          const msg = i18n.fmt(i18n.msg('CHAR_SWAP'), i18n.item(newCharId.toLowerCase() === 'gilo' ? 'NPC_GILO' : 'NPC_BART'));
          this.dialogSystem.showText(msg, this.player.x, this.player.y - 160, 2.5, '#55ffff', true);
        }
      };

      if ((activeVerb === 'USE' || activeVerb === 'GIVE') && selectedItem) {
        const comboKey = `${activeVerb}_${selectedItem.id.toLowerCase()}_ON_${hotspot.name.toLowerCase()}`;
        if (hotspot.actions && hotspot.actions[comboKey]) {
          const action = hotspot.actions[comboKey];
          if (typeof action === 'function') action(actionContext);
          else if (typeof action === 'string') this.dialogSystem.showText(this.i18nDesc(action), this.player.x, this.player.y - 160, 3.5, '#ffffff', true);
          this.verbBar.resetAction();
          return;
        } else {
          this.dialogSystem.showText(I18n.getInstance().msg('DOES_NOT_WORK'), this.player.x, this.player.y - 160, 2.5, '#ffffff', true);
          this.verbBar.resetAction();
          return;
        }
      }

      const verbKey = activeVerb === 'WALK' ? hotspot.primaryVerb : activeVerb;
      if (hotspot.actions && hotspot.actions[verbKey]) {
        const action = hotspot.actions[verbKey];
        if (typeof action === 'function') action(actionContext);
        else if (typeof action === 'string') this.dialogSystem.showText(this.i18nDesc(action), this.player.x, this.player.y - 160, 3.5, '#ffffff', true);
      } else if (verbKey === 'LOOK AT' && hotspot.description) {
        this.dialogSystem.showText(this.i18nDesc(hotspot.description), this.player.x, this.player.y - 160, 3.5, '#ffffff', true);
      } else {
        this.dialogSystem.showText(I18n.getInstance().msg('CANNOT_DO'), this.player.x, this.player.y - 160, 2.5, '#ffffff', true);
      }

      this.verbBar.resetAction();
    };

    if (path.length > 0) {
      this.player.setPath(path, fastWalk);
      const checkArrival = setInterval(() => {
        if (this.player.path.length === 0) {
          clearInterval(checkArrival);
          executeAction();
        }
      }, 50);
    } else {
      executeAction();
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  VICTORIA / FINALE
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Resuelve una acción o descripción de hotspot: si es una clave del YAML
   * (p.ej. "BELL_LOOK") devuelve su traducción en el idioma actual; si es un
   * texto literal lo devuelve tal cual. Replica el uso de OBJ_DESCS.get() en
   * el motor Python.
   */
  private i18nDesc(text: string): string {
    if (!text) return text;
    const v = I18n.getInstance().desc(text);
    return v === text ? text : v;
  }

  private handleVictory() {
    if (this.victoryTriggered) return;
    this.victoryTriggered = true;
    this.clearHoverLabel();
    this.verbBar.resetAction();
    AudioSystem.getInstance().playSound('medal.ogg');

    // Cutscene previa al final original de PyCAPGE
    const i18n = I18n.getInstance();
    this.cutsceneManager.setDependencies(this.player, this.dialogSystem, (tx, ty) => this.walkPlayerTo(tx, ty));
    this.cutsceneManager.start([
      { type: 'WAIT', seconds: 1.0 },
      { type: 'FACE', dir: 'camera' },
      { type: 'SAY', text: i18n.t('MARK_DIG_START'), time: 2.5, color: '#ffff55' },
      { type: 'SAY', text: i18n.t('MARK_HIT_OBJ'), time: 3.0, color: '#ffffff' },
      { type: 'WAIT', seconds: 0.5 },
      {
        type: 'FUNC', func: () => {
          this.appState = 'CINEMATIC';
          this.cinematicManager.start([
            { image: 'darkness-room.jpg', text: i18n.t('ENDING_1'), music: 'sintonia1.ogg', duration: 4.5 },
            { image: 'avda_paz.jpg', text: i18n.t('ENDING_2'), effect: 'zoom_out', zoomIntensity: 0.25, duration: 4.5 },
            { image: 'logo_pycapge.png', text: i18n.t('THANKS'), effect: 'zoom_out', zoomIntensity: 0.5, duration: 8.0, waitForInput: true }
          ], () => {
            this.returnToTitle();
          });
        }
      }
    ], () => {
      // Si se salta la cutscene final con ESC, que el FUNC de la cinemática se ejecute igual
      if (this.appState !== 'CINEMATIC') {
        this.appState = 'CINEMATIC';
        this.cinematicManager.start([
          { image: 'logo_pycapge.png', text: i18n.t('THANKS'), effect: 'zoom_out', zoomIntensity: 0.5, duration: 8.0, waitForInput: true }
        ], () => { this.returnToTitle(); });
      }
    });
    this.appState = 'CUTSCENE';
  }

  private returnToTitle(): void {
    this.victoryTriggered = false;
    this.gameState = {};
    this.verbBar.inventory = [];
    this.clearHoverLabel();
    this.verbBar.resetAction();
    // Cambiar a TRANSITION para que el game loop procese la transición
    this.appState = 'TRANSITION';
    this.transitionManager.start('FADE', () => {
      this.titleScreen.open({
        onNewGame: () => this.startNewGame(),
        onLoadGame: () => this.openSaveLoadModal(),
        onCredits: () => {
          this.creditsScreen.open(() => {
            this.appState = 'TITLE';
            AudioSystem.getInstance().playMusic('sintonia1.ogg', true, 0.4);
          });
          this.appState = 'CREDITS';
        },
      });
      AudioSystem.getInstance().playMusic('sintonia1.ogg', true, 0.4);
    }, () => {
      this.appState = 'TITLE';
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  //  GUARDADO / CARGA
  // ════════════════════════════════════════════════════════════════════════

  private openSaveLoadModal(): void {
    if (this.isMobileMode && this.verbBar instanceof MobileUI) {
      this.verbBar.openSavesModal();
      return;
    }
    const modal = document.getElementById('save-load-modal');
    if (modal) {
      const willOpen = modal.classList.contains('hidden');
      if (willOpen) {
        window.dispatchEvent(new CustomEvent('pycapge:open-save-menu'));
        modal.classList.remove('hidden');
      } else {
        modal.classList.add('hidden');
      }
    }
  }

  private openSettingsModal(): void {
    const modal = document.getElementById('settings-modal');
    if (modal) {
      const willOpen = modal.classList.contains('hidden');
      if (willOpen) {
        window.dispatchEvent(new CustomEvent('pycapge:open-settings-menu'));
        modal.classList.remove('hidden');
      } else {
        modal.classList.add('hidden');
      }
    }
  }

  /**
   * F1 - Ayuda en juego (recuperada del original Python `enable_game_help`):
   * resalta Hotspots y Salidas, sin el overlay técnico completo.
   */
  public toggleGameHelp(): void {
    if (CONFIG.DEBUG_MODE && CONFIG.HINTS_ONLY) {
      CONFIG.DEBUG_MODE = false;
      CONFIG.HINTS_ONLY = false;
    } else {
      CONFIG.DEBUG_MODE = true;
      CONFIG.HINTS_ONLY = true;
    }
    window.dispatchEvent(new CustomEvent('pycapge:help-toggled', {
      detail: { active: CONFIG.HINTS_ONLY }
    }));
  }

  public saveCurrentGame(slot: number): boolean {
    if (!this.currentScene) return false;
    return SaveSystem.saveToSlot(slot, {
      sceneId: this.currentScene.id,
      sceneName: this.currentScene.name,
      activeChar: this.player.charId,
      playerPos: { x: this.player.x, y: this.player.y },
      inventory: this.verbBar.inventory.map(i => i.id),
      gameState: { ...this.gameState }
    });
  }

  public async loadGameFromSlot(slot: number): Promise<boolean> {
    const data = SaveSystem.loadFromSlot(slot);
    if (!data) return false;
    return this.restoreGameState(data);
  }

  public async restoreGameState(data: SaveGameSlot): Promise<boolean> {
    this.gameState = { ...data.gameState };
    if (data.activeChar) this.player.setChar(data.activeChar);

    this.scenes = createScenes(this.gameState, (sid) => this.onSceneEnter(sid), data.activeChar || 'Gilo');
    this.cutsceneManager.setDependencies(this.player, this.dialogSystem, (tx, ty) => this.walkPlayerTo(tx, ty));

    this.appState = 'TRANSITION';
    this.transitionManager.start('FADE', async () => {
      await this.loadSceneInternal(data.sceneId, data.playerPos);
    }, () => {
      this.appState = 'PLAYING';
    });

    // Restaurar inventario
    this.verbBar.inventory = [];
    const itemCatalogue: Record<string, InventoryItem> = {
      martillo: { id: 'martillo', name: 'Martillo', labelId: 'HAMMER', imageFile: 'martillo.png', description: 'HAMMER_LOOK' },
      farol: { id: 'farol', name: 'Farol', labelId: 'LANTERN_OLD', imageFile: 'farol.png', description: 'LANTERN_LOOK' },
      linterna_sin_pilas: { id: 'linterna_sin_pilas', name: 'Linterna vacía', labelId: 'FLASHLIGHT_EMPTY', imageFile: 'linterna_sin_pilas.png', description: 'FLASHLIGHT_EMPTY_LOOK' },
      pilas: { id: 'pilas', name: 'Pilas', labelId: 'BATTERIES', imageFile: 'pilas_linterna.png', description: 'BATTERIES_LOOK' },
      linterna_con_pilas: { id: 'linterna_con_pilas', name: 'Linterna Encendida', labelId: 'FLASHLIGHT_FULL', imageFile: 'linterna_con_pilas.png', description: 'FLASHLIGHT_FULL_LOOK' },
      pala: { id: 'pala', name: 'Pala Pesada', labelId: 'SHOVEL', imageFile: 'objects_pala.png', description: 'SHOVEL_LOOK_GILO' },
      mapa: { id: 'mapa', name: 'Mapa', labelId: 'MAP', imageFile: 'mapa1.png', description: 'MAP_LOOK' }
    };

    for (const itemId of data.inventory) {
      if (itemCatalogue[itemId]) this.verbBar.addItem(itemCatalogue[itemId]);
    }

    this.dialogSystem.showText(I18n.getInstance().msg('LOAD_SUCCESS'), this.player.x, this.player.y - 160, 3, '#ffff55', true);
    return true;
  }
}
