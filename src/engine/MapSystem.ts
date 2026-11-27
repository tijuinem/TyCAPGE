import { assetUrl } from './ResourceManager';
import { CONFIG } from '../config';
import { Point } from '../types';
import { AudioSystem } from './AudioSystem';
import { I18n } from './I18n';
import { ResourceManager } from './ResourceManager';

export interface MapDestination {
  sceneId: string;
  i18nKey: string;
  fallbackName: string;
  mapX: number;
  mapY: number;
  spawnPoint: Point;
}

export class MapSystem {
  public isActive: boolean = false;
  // Coordenadas y spawns IDÉNTICOS a map_destinations de scenes.py (PyCAPGE original)
  public destinations: MapDestination[] = [
    { sceneId: 'DARK_ROOM',  i18nKey: 'SCENE_DARK_ROOM',  fallbackName: 'Escena sin luz',  mapX: 250, mapY: 350, spawnPoint: { x: 400, y: 390 } },
    { sceneId: 'AVDA_PAZ',   i18nKey: 'SCENE_AVDA_PAZ',   fallbackName: 'Avenida de la Paz', mapX: 400, mapY: 500, spawnPoint: { x: 400, y: 390 } },
    { sceneId: 'TOWN_HALL',  i18nKey: 'SCENE_TOWN_HALL',  fallbackName: 'Ayuntamiento',    mapX: 200, mapY: 300, spawnPoint: { x: 435, y: 420 } },
    { sceneId: 'PANORAMIC',  i18nKey: 'SCENE_PANORAMIC',  fallbackName: 'Panorámica',      mapX: 500, mapY: 360, spawnPoint: { x: 975, y: 400 } },
    { sceneId: 'PARALLAX',   i18nKey: 'SCENE_PARALLAX',   fallbackName: 'Bosque Parallax', mapX: 375, mapY: 250, spawnPoint: { x: 590, y: 370 } }
  ];

  /** Radio de colisión de cada nodo (Python: pygame.Rect(x-20, y-20, 40, 40)) */
  private readonly NODE_HIT_RADIUS = 20;

  public hoveredNode: MapDestination | null = null;
  public currentSceneId: string = 'AVDA_PAZ';
  public targetNode: MapDestination | null = null;

  public isTraveling: boolean = false;
  public travelProgress: number = 0.0;
  private readonly travelSpeed: number = 1.3;

  public onTravel?: (sceneId: string, spawnPoint: Point) => void;
  private bgImage: HTMLImageElement | null = null;
  private pulseTimer: number = 0;
  private canvasW: number = CONFIG.GAME_WIDTH;
  private canvasH: number = CONFIG.GAME_HEIGHT;

  private getMapTransform(cw: number = this.canvasW, ch: number = this.canvasH) {
    const scale   = Math.min(cw / CONFIG.GAME_WIDTH, ch / CONFIG.GAME_HEIGHT);
    const offsetX = (cw - CONFIG.GAME_WIDTH * scale) / 2;
    const offsetY = (ch - CONFIG.GAME_HEIGHT * scale) / 2;
    return { scale, offsetX, offsetY };
  }

  private toMapCoords(virtualPos: Point): Point {
    const { scale, offsetX, offsetY } = this.getMapTransform();
    return {
      x: (virtualPos.x - offsetX) / scale,
      y: (virtualPos.y - offsetY) / scale
    };
  }

  constructor() {
    this.loadAssets();
  }

  private async loadAssets() {
    try {
      this.bgImage = await ResourceManager.getInstance().loadImage(assetUrl('assets/backgrounds/mapa1.jpg'));
    } catch (e) {
      console.warn('[MapSystem] Error loading map assets');
    }
  }

  public open(currentSceneId: string, onTravelCallback: (sceneId: string, spawnPoint: Point) => void) {
    this.isActive = true;
    this.currentSceneId = currentSceneId;
    this.onTravel = onTravelCallback;
    this.hoveredNode = null;
    this.targetNode = null;
    this.isTraveling = false;
    this.travelProgress = 0.0;
    AudioSystem.getInstance().playSound('step_wood.ogg');
  }

  public close() {
    this.isActive = false;
    this.hoveredNode = null;
    this.targetNode = null;
    this.isTraveling = false;
  }

  /**
   * Cierra el mapa tras completar un viaje. A diferencia de close(), conserva
   * targetNode para que Game pueda leerlo (nombre de destino y llamada a onTravel).
   */
  private finishTravel() {
    this.isActive = false;
    this.hoveredNode = null;
    this.isTraveling = false;
  }

  public getDestinationName(sceneId: string): string {
    const dest = this.destinations.find(d => d.sceneId === sceneId);
    if (!dest) return sceneId;
    return I18n.getInstance().t(dest.i18nKey) || dest.fallbackName;
  }

  public handleMouseMove(virtualPos: Point) {
    if (!this.isActive || this.isTraveling) return;
    const mapPos = this.toMapCoords(virtualPos);

    this.hoveredNode = null;
    for (const dest of this.destinations) {
      if (this.isOverNode(mapPos, dest)) {
        this.hoveredNode = dest;
        break;
      }
    }
  }

  /** Colisión cuadrada de 40x40 centrada en el nodo (igual que MapNode en Python) */
  private isOverNode(p: Point, dest: MapDestination): boolean {
    return Math.abs(p.x - dest.mapX) <= this.NODE_HIT_RADIUS &&
           Math.abs(p.y - dest.mapY) <= this.NODE_HIT_RADIUS;
  }

  public handleClick(virtualPos: Point): boolean {
    if (!this.isActive) return false;
    if (this.isTraveling) return true; // Bloquea clics durante el viaje
    const mapPos = this.toMapCoords(virtualPos);

    // Si hace clic en un destino
    for (const dest of this.destinations) {
      if (this.isOverNode(mapPos, dest)) {
        if (dest.sceneId === this.currentSceneId) {
          this.close();
          return true;
        }

        // Iniciar trayectoria animada de viaje (estilo Indiana Jones / PyCAPGE)
        this.targetNode = dest;
        this.isTraveling = true;
        this.travelProgress = 0.0;
        AudioSystem.getInstance().playSound('step.ogg');
        return true;
      }
    }

    // Botón cerrar (esquina superior derecha)
    if (mapPos.x >= CONFIG.GAME_WIDTH - 60 && mapPos.y <= 60) {
      this.close();
      return true;
    }

    return true;
  }

  public update(dt: number) {
    if (!this.isActive) return;

    this.pulseTimer += dt * 4;

    if (this.isTraveling && this.targetNode) {
      this.travelProgress += dt * this.travelSpeed;
      if (this.travelProgress >= 1.0) {
        this.travelProgress = 1.0;
        const target = this.targetNode;
        this.finishTravel();
        // El viaje desde el mapa usa ZOOM (igual que change_scene_with_effect en Python)
        this.onTravel?.(target.sceneId, target.spawnPoint);
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D) {
    if (!this.isActive) return;
    this.canvasW = ctx.canvas.width  || CONFIG.GAME_WIDTH;
    this.canvasH = ctx.canvas.height || CONFIG.GAME_HEIGHT;
    const W = CONFIG.GAME_WIDTH;
    const H = CONFIG.GAME_HEIGHT;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.canvasW, this.canvasH);

    const { scale, offsetX, offsetY } = this.getMapTransform(this.canvasW, this.canvasH);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 1. Fondo del mapa
    if (this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#bfa57d';
      ctx.fillRect(0, 0, W, H);
    }

    // Marco estilo pergamino clásico
    ctx.strokeStyle = '#3d2b1f';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    // Botón de Cerrar (X)
    ctx.fillStyle = '#2d1d12';
    ctx.fillRect(W - 48, 14, 34, 34);
    ctx.strokeStyle = '#e6c896';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 48, 14, 34, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', W - 31, 31);

    // Título del Mapa
    ctx.fillStyle = '#2d1d12';
    ctx.font = 'bold 24px ScummFont, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(I18n.getInstance().t('UI_MAP_TITLE'), W / 2, 42);

    // 2. Línea de Trayectoria Animada (Puntos rojos clásicos)
    const currentNode = this.destinations.find(d => d.sceneId === this.currentSceneId);
    if (currentNode && this.targetNode) {
      const sx = currentNode.mapX;
      const sy = currentNode.mapY;
      const ex = this.targetNode.mapX;
      const ey = this.targetNode.mapY;
      const totalDist = Math.hypot(ex - sx, ey - sy);

      if (totalDist > 0) {
        const currentDist = totalDist * this.travelProgress;
        const dotSpacing = 16;
        const count = Math.floor(currentDist / dotSpacing);

        ctx.fillStyle = '#cc1111';
        for (let i = 0; i <= count; i++) {
          const t = (i * dotSpacing) / totalDist;
          if (t > this.travelProgress) break;
          const px = sx + (ex - sx) * t;
          const py = sy + (ey - sy) * t;

          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Dibujar Nodos de Destino
    for (const dest of this.destinations) {
      const isCurrent = dest.sceneId === this.currentSceneId;
      const isTarget = dest.sceneId === this.targetNode?.sceneId;
      const isHovered = this.hoveredNode?.sceneId === dest.sceneId;

      ctx.save();

      // Círculo base del nodo
      let fillColor = '#000000';
      let strokeColor = '#ffffff';
      let radius = 8;

      if (isCurrent) {
        fillColor = '#009900'; // Verde: Ubicación actual
        radius = 9;
        // Pulso visual en la ubicación actual
        const pulse = 2 * Math.sin(this.pulseTimer);
        ctx.strokeStyle = 'rgba(0, 200, 0, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dest.mapX, dest.mapY, radius + 5 + pulse, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isTarget) {
        fillColor = '#cc0000'; // Rojo: Destino de viaje
        radius = 9;
      } else if (isHovered) {
        fillColor = '#cc8800'; // Dorado: Hover
        radius = 10;
      }

      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.arc(dest.mapX, dest.mapY, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 4. Nombre del Destino
      const label = this.getDestinationName(dest.sceneId);
      ctx.font = isHovered || isCurrent ? 'bold 16px ScummFont, monospace' : 'bold 14px ScummFont, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const txtX = dest.mapX + 16;
      const txtY = dest.mapY;

      // Sombra
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, txtX + 1, txtY + 1);

      // Texto
      if (isCurrent) {
        ctx.fillStyle = '#006600';
      } else if (isHovered || isTarget) {
        ctx.fillStyle = '#aa0000';
      } else {
        ctx.fillStyle = '#221105';
      }
      ctx.fillText(label, txtX, txtY);

      // Indicador de ubicación actual
      if (isCurrent) {
        ctx.font = '11px ScummFont, monospace';
        ctx.fillStyle = '#007700';
        const hereText = `(${I18n.getInstance().t('HERE')})`;
        ctx.fillText(hereText, txtX, txtY + 14);
      }

      ctx.restore();
    }

    ctx.restore();
  }
}
