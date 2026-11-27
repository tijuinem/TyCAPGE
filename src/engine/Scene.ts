import { CONFIG } from '../config';
import { Point, Rect, SceneExit, AmbientAnimationConfig, TransitionType } from '../types';
import { AudioSystem } from './AudioSystem';
import { Hotspot } from './Hotspot';
import { I18n } from './I18n';
import { Pathfinding } from './Pathfinding';
import { Player } from './Player';
import { ResourceManager, assetUrl } from './ResourceManager';
import { WalkableArea } from './WalkableArea';

export interface ParallaxLayer {
  imageFile: string;
  factor: number;
  image?: HTMLImageElement;
}

export class AmbientAnimation {
  public imageFile: string;
  public numFrames: number;
  public animSpeed: number;
  public x: number;
  public y: number;
  public scale: number;
  public layer: 'back' | 'front';
  public solid: boolean;
  public label?: string;
  public moveTo?: Point;
  public moveSpeed: number;
  public loopMove: boolean;

  private currentFrame: number = 0;
  private animTimer: number = 0;
  private image: HTMLImageElement | null = null;
  public isLoaded: boolean = false;
  private startX: number;
  private startY: number;

  constructor(cfg: AmbientAnimationConfig) {
    this.imageFile = cfg.imageFile;
    this.numFrames = cfg.numFrames || 1;
    this.animSpeed = cfg.animSpeed || 150;
    this.x = cfg.x;
    this.y = cfg.y;
    this.startX = cfg.x;
    this.startY = cfg.y;
    this.scale = cfg.scale || 1.0;
    this.layer = cfg.layer || 'back';
    this.solid = !!cfg.solid;
    this.label = cfg.label;
    this.moveTo = cfg.moveTo;
    this.moveSpeed = cfg.moveSpeed || 80;
    this.loopMove = cfg.loopMove !== undefined ? cfg.loopMove : true;

    this.loadImage();
  }

  private async loadImage() {
    try {
      const url = assetUrl(`assets/hotspots/${this.imageFile}`);
      this.image = await ResourceManager.getInstance().loadImage(url);
      this.isLoaded = true;
    } catch (e) {
      console.warn(`[Ambient] Failed loading ${this.imageFile}`);
    }
  }

  public update(dtSeconds: number): void {
    const dtMs = dtSeconds * 1000;
    if (this.numFrames > 1) {
      this.animTimer += dtMs;
      if (this.animTimer >= this.animSpeed) {
        this.animTimer = 0;
        this.currentFrame = (this.currentFrame + 1) % this.numFrames;
      }
    }

    if (this.moveTo) {
      const dx = this.moveTo.x - this.x;
      const dy = this.moveTo.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 2) {
        const moveDist = this.moveSpeed * dtSeconds;
        this.x += (dx / dist) * moveDist;
        this.y += (dy / dist) * moveDist;
      } else if (this.loopMove) {
        this.x = this.startX;
        this.y = this.startY;
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D, cameraX: number): void {
    if (!this.image || !this.isLoaded) return;

    const frameW = this.image.width / this.numFrames;
    const destW = Math.round(frameW * this.scale);
    const destH = Math.round(this.image.height * this.scale);
    const drawX = Math.round(this.x - cameraX - destW / 2);
    const drawY = Math.round(this.y - destH);

    const sx = this.currentFrame * frameW;
    ctx.drawImage(this.image, sx, 0, frameW, this.image.height, drawX, drawY, destW, destH);
  }
}

export class Scene {
  public id: string;
  /** Clave i18n del nombre (sección "scenes'), para que cambie con el idioma */
  public nameId: string;
  private nameBase: string;
  public bgFile: string;
  public maskFile: string | null;
  public scaleRange: [number, number];
  public yRange: [number, number];
  public musicFile?: string;
  public stepSoundKey: string = 'step.ogg';
  public isDark: boolean = false;
  public lightRadius: number = 80;
  public lightmapFile?: string;
  public onEnter?: () => void;
  public onExit?: () => void;

  // Lightmap offscreen canvas (loaded from lightmapFile)
  private lightmapCanvas: HTMLCanvasElement | null = null;
  private lightmapCtx: CanvasRenderingContext2D | null = null;

  public sceneWidth: number = CONFIG.GAME_WIDTH;
  public cameraX: number = 0;
  public autoScrollSpeed: number = 0;
  public autoScrollOffset: number = 0;
  
  public walkableArea: WalkableArea;
  public pathfinding: Pathfinding;
  public hotspots: Hotspot[] = [];
  public ambientAnims: AmbientAnimation[] = [];
  public exits: SceneExit[] = [];
  public parallaxLayers: ParallaxLayer[] = [];
  
  private bgImage: HTMLImageElement | null = null;
  public isLoaded: boolean = false;
  
  // Referencia al estado del juego para verificar flags de visibilidad
  private gameState: Record<string, any> | null = null;

  /** Nombre de la escena resuelto en el idioma actual (sección "scenes" del YAML) */
  public get name(): string {
    const v = I18n.getInstance().scene(this.nameId);
    return v === this.nameId ? this.nameBase : v;
  }

  constructor(
    id: string,
    name: string,
    bgFile: string,
    maskFile: string | null = null,
    scaleRange: [number, number] = [0.4, 2.0],
    yRange: [number, number] = [230, 420],
    parallaxLayers: ParallaxLayer[] = [],
    musicFile?: string,
    isDark: boolean = false,
    autoScrollSpeed: number = 0
  ) {
    this.id = id;
    this.nameId = id;
    this.nameBase = name;
    this.bgFile = bgFile;
    this.maskFile = maskFile;
    this.scaleRange = scaleRange;
    this.yRange = yRange;
    this.parallaxLayers = parallaxLayers;
    this.musicFile = musicFile;
    this.isDark = isDark;
    this.autoScrollSpeed = autoScrollSpeed;

    this.walkableArea = new WalkableArea(this.maskFile, this.sceneWidth, CONFIG.GAME_AREA_HEIGHT);
    this.pathfinding = new Pathfinding(this.walkableArea, CONFIG.PATHFINDING_GRID_SIZE, {
      x: 0,
      y: 0,
      width: this.sceneWidth,
      height: CONFIG.GAME_AREA_HEIGHT
    });
  }

  public setGameState(gameState: Record<string, any>): void {
    this.gameState = gameState;
  }

  public async load(): Promise<void> {
    try {
      // Si hay capas de parallax, cargar todas
      if (this.parallaxLayers.length > 0) {
        for (const layer of this.parallaxLayers) {
          const layerUrl = assetUrl(`assets/backgrounds/${layer.imageFile}`);
          layer.image = await ResourceManager.getInstance().loadImage(layerUrl);
          if (layer.factor === 1.0 && layer.image) {
            const aspect = layer.image.width / layer.image.height;
            this.sceneWidth = Math.max(CONFIG.GAME_WIDTH, Math.round(CONFIG.GAME_AREA_HEIGHT * aspect));
          }
        }
      } else {
        const bgUrl = assetUrl(`assets/backgrounds/${this.bgFile}`);
        this.bgImage = await ResourceManager.getInstance().loadImage(bgUrl);
        if (this.bgImage && this.bgImage.height > 0) {
          const aspect = this.bgImage.width / this.bgImage.height;
          this.sceneWidth = Math.max(CONFIG.GAME_WIDTH, Math.round(CONFIG.GAME_AREA_HEIGHT * aspect));
        } else {
          this.sceneWidth = CONFIG.GAME_WIDTH;
        }
      }

      this.walkableArea = new WalkableArea(this.maskFile, this.sceneWidth, CONFIG.GAME_AREA_HEIGHT);
      await this.walkableArea.load();

      this.pathfinding = new Pathfinding(this.walkableArea, CONFIG.PATHFINDING_GRID_SIZE, {
        x: 0,
        y: 0,
        width: this.sceneWidth,
        height: CONFIG.GAME_AREA_HEIGHT
      }, CONFIG.PATHFINDING_TYPE);

      this.pathfinding.obstacles = this.hotspots
        .filter(h => h.solid)
        .map(h => h.getRect());

      if (this.musicFile) {
        AudioSystem.getInstance().playMusic(this.musicFile, true, 0.5);
      } else {
        AudioSystem.getInstance().stopMusic();
      }

      // Load lightmap into an offscreen canvas for per-pixel sampling
      if (this.lightmapFile) {
        try {
          const lmImg = await ResourceManager.getInstance().loadImage(assetUrl(`assets/backgrounds/${this.lightmapFile}`));
          this.lightmapCanvas = document.createElement('canvas');
          this.lightmapCanvas.width = this.sceneWidth;
          this.lightmapCanvas.height = CONFIG.GAME_AREA_HEIGHT;
          this.lightmapCtx = this.lightmapCanvas.getContext('2d');
          if (this.lightmapCtx) {
            this.lightmapCtx.drawImage(lmImg, 0, 0, this.sceneWidth, CONFIG.GAME_AREA_HEIGHT);
          }
        } catch {
          this.lightmapCanvas = null;
          this.lightmapCtx = null;
        }
      }

      this.isLoaded = true;
      if (this.onEnter) {
        this.onEnter();
      }
    } catch (e) {
      console.error(`[Scene] Error loading scene ${this.id}:`, e);
      this.isLoaded = true;
    }
  }

  /**
   * Sample the lightmap at world coordinates (x, y).
   * Returns [255, 255, 255] (no tint) when no lightmap is set.
   */
  public getLightingAt(x: number, y: number): [number, number, number] {
    if (!this.lightmapCtx || !this.lightmapCanvas) return [255, 255, 255];
    const sx = Math.max(0, Math.min(Math.round(x), this.lightmapCanvas.width - 1));
    const sy = Math.max(0, Math.min(Math.round(y), this.lightmapCanvas.height - 1));
    const px = this.lightmapCtx.getImageData(sx, sy, 1, 1).data;
    return [px[0], px[1], px[2]];
  }

  public addExit(rect: Rect, targetScene: string, spawnPoint: Point, transitionType?: TransitionType): void {
    this.exits.push({ rect, targetScene, spawnPoint, transitionType });
  }

  public checkExit(playerX: number, playerY: number): SceneExit | null {
    for (const exit of this.exits) {
      if (
        playerX >= exit.rect.x &&
        playerX <= exit.rect.x + exit.rect.width &&
        playerY >= exit.rect.y &&
        playerY <= exit.rect.y + exit.rect.height
      ) {
        return exit;
      }
    }
    return null;
  }

  public getExitAtPoint(worldX: number, worldY: number): SceneExit | null {
    for (const exit of this.exits) {
      if (
        worldX >= exit.rect.x &&
        worldX <= exit.rect.x + exit.rect.width &&
        worldY >= exit.rect.y &&
        worldY <= exit.rect.y + exit.rect.height
      ) {
        return exit;
      }
    }
    return null;
  }

  public addHotspot(hotspot: Hotspot): void {
    this.hotspots.push(hotspot);
    if (hotspot.solid && this.pathfinding) {
      this.pathfinding.obstacles.push(hotspot.getRect());
    }
  }

  public addAmbient(config: AmbientAnimationConfig): void {
    this.ambientAnims.push(new AmbientAnimation(config));
  }

  public removeHotspot(name: string): void {
    this.hotspots = this.hotspots.filter(h => h.name !== name);
    if (this.pathfinding) {
      this.pathfinding.obstacles = this.hotspots.filter(h => h.solid).map(h => h.getRect());
    }
  }

  public getHotspotAt(worldX: number, worldY: number): Hotspot | null {
    for (let i = this.hotspots.length - 1; i >= 0; i--) {
      const h = this.hotspots[i];
      // Solo considerar hotspots visibles (no ocultos por flags)
      if (h.isVisible(this.gameState!) && h.containsPoint(worldX, worldY)) {
        return h;
      }
    }
    return null;
  }

  public getHotspotByName(name: string): Hotspot | null {
    return this.hotspots.find(h => h.name === name && h.isVisible(this.gameState!)) || null;
  }

  public getDepthScaleAtY(y: number): number {
    const [minY, maxY] = this.yRange;
    const [minScale, maxScale] = this.scaleRange;

    if (y <= minY) return minScale;
    if (y >= maxY) return maxScale;

    const t = (y - minY) / (maxY - minY);
    return minScale + t * (maxScale - minScale);
  }

  public update(dtSeconds: number, player: Player): void {
    const dtMs = dtSeconds * 1000;

    for (const h of this.hotspots) {
      h.update(dtMs);
    }

    for (const amb of this.ambientAnims) {
      amb.update(dtSeconds);
    }

    // Autoscroll para nubes/cielo
    if (this.autoScrollSpeed !== 0) {
      this.autoScrollOffset += this.autoScrollSpeed * dtSeconds;
    }

    const halfScreen = CONFIG.GAME_WIDTH / 2;
    const targetCamX = player.x - halfScreen;
    const maxScroll = Math.max(0, this.sceneWidth - CONFIG.GAME_WIDTH);
    const clampedCam = Math.max(0, Math.min(targetCamX, maxScroll));

    const smoothFactor = CONFIG.CAMERA_SMOOTHING * dtSeconds;
    this.cameraX += (clampedCam - this.cameraX) * smoothFactor;
    if (Math.abs(this.cameraX - clampedCam) < 0.2) {
      this.cameraX = clampedCam;
    }
  }

  public draw(ctx: CanvasRenderingContext2D, player: Player, hasLantern: boolean = false): void {
    if (!this.isLoaded) return;

    // 1. Dibujar Capas de Fondo / Parallax traseras (factor <= 1.0)
    if (this.parallaxLayers.length > 0) {
      for (let i = 0; i < this.parallaxLayers.length; i++) {
        const layer = this.parallaxLayers[i];
        if (!layer.image || layer.factor > 1.0) continue;

        // Calcular el ancho escalado de la capa
        const layerW = Math.round(CONFIG.GAME_AREA_HEIGHT * (layer.image.width / layer.image.height));
        
        // Determinar qué offset usar: autoscroll independiente o parallax con cámara
        let offsetTotal: number;
        if (layer.factor === 0 && this.autoScrollSpeed !== 0) {
          // Capa con autoscroll independiente (factor 0)
          offsetTotal = this.autoScrollOffset;
        } else {
          // Capa con parallax normal
          offsetTotal = this.cameraX * layer.factor;
        }
        
        // Calcular posición relativa con bucle (LÓGICA PYTHON EXACTA)
        const relX = (-offsetTotal) % layerW;
        const startX = relX - layerW;
        
        // Dibujar copias para cubrir toda la pantalla
        let currentX = startX;
        while (currentX < CONFIG.GAME_WIDTH) {
          ctx.drawImage(layer.image, Math.round(currentX), 0, layerW, CONFIG.GAME_AREA_HEIGHT);
          currentX += layerW;
        }
      }
    } else if (this.bgImage) {
      ctx.drawImage(this.bgImage, -Math.round(this.cameraX), 0, this.sceneWidth, CONFIG.GAME_AREA_HEIGHT);
    } else {
      ctx.fillStyle = '#111116';
      ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_AREA_HEIGHT);
    }

    // 2. Ordenar elementos por su coordenada Y
    interface RenderElement {
      y: number;
      draw: () => void;
    }

    const elements: RenderElement[] = [];

    for (const amb of this.ambientAnims) {
      elements.push({
        y: amb.y,
        draw: () => amb.draw(ctx, this.cameraX)
      });
    }

    for (const h of this.hotspots) {
      if (h.imageFile && h.isVisible(this.gameState!)) {
        const rect = h.getRect();
        elements.push({
          y: rect.y + rect.height,
          draw: () => h.draw(ctx, this.cameraX)
        });
      }
    }

    elements.push({
      y: player.y,
      draw: () => {
        const tint = this.getLightingAt(player.x, player.y);
        player.draw(ctx, this.cameraX, tint);
      }
    });

    elements.sort((a, b) => a.y - b.y);

    for (const el of elements) {
      el.draw();
    }

    // 3. Capas de Parallax frontales (factor > 1.0)
    if (this.parallaxLayers.length > 0) {
      for (let i = 0; i < this.parallaxLayers.length; i++) {
        const layer = this.parallaxLayers[i];
        if (!layer.image || layer.factor <= 1.0) continue;
        
        const layerW = Math.round(CONFIG.GAME_AREA_HEIGHT * (layer.image.width / layer.image.height));
        
        // Parallax frontal usa siempre la cámara (nunca autoscroll)
        const offsetTotal = this.cameraX * layer.factor;
        
        // Calcular posición relativa con bucle (LÓGICA PYTHON EXACTA)
        const relX = (-offsetTotal) % layerW;
        const startX = relX - layerW;
        
        // Dibujar copias para cubrir toda la pantalla
        let currentX = startX;
        while (currentX < CONFIG.GAME_WIDTH) {
          ctx.drawImage(layer.image, Math.round(currentX), 0, layerW, CONFIG.GAME_AREA_HEIGHT);
          currentX += layerW;
        }
      }
    }

    // 4. Efecto de Oscuridad (Dark Room) - LÓGICA PYTHON EXACTA
    if (this.isDark) {
      ctx.save();
      
      if (hasLantern) {
        // Con linterna: círculo de luz grande (radio 180)
        const lightRadius = 180;
        const lightX = player.x - this.cameraX;
        const lightY = player.y - 40;

        const grad = ctx.createRadialGradient(lightX, lightY, 15, lightX, lightY, lightRadius);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.6)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 1)');

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_AREA_HEIGHT);
      } else {
        // Sin linterna: NEGRO TOTAL (como Python con radio_luz = 0)
        ctx.fillStyle = 'rgba(0, 0, 0, 1)';
        ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_AREA_HEIGHT);
      }
      
      ctx.restore();
    }
  }
}
