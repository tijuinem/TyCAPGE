import { HotspotConfig, Point, Rect, VerbType } from '../types';
import { I18n } from './I18n';
import { ResourceManager, assetUrl } from './ResourceManager';

export class Hotspot {
  public name: string;
  /** Clave i18n del nombre visible (sección "items" del YAML), como label_id en Python */
  public labelId?: string;
  private labelBase: string;
  public x: number;
  public y: number;
  public width: number;
  public height: number;
  public imageFile?: string;
  public scale: number;
  public walkTo?: Point;
  public primaryVerb: VerbType;
  public flagName?: string;
  public hintMessage?: string;
  public description?: string;
  public solid: boolean;
  public actions: Record<string, any>;
  
  public numFrames: number = 1;
  public animSpeed: number = 150;
  public currentFrame: number = 0;
  public loopAnimation: boolean = true;
  private animTimer: number = 0;
  private playingOneshot: boolean = false;
  public isTalking: boolean = false; // Lip-sync: NPC anima mientras habla
  
  private image: HTMLImageElement | null = null;
  public isLoaded: boolean = false;

  /** Nombre visible del hotspot resuelto en el idioma actual (equivale a label_id en Python) */
  public get label(): string {
    if (this.labelId) return I18n.getInstance().item(this.labelId);
    return this.labelBase;
  }

  constructor(config: HotspotConfig) {
    this.name = config.name;
    this.labelId = config.labelId;
    this.labelBase = config.label || config.name;
    this.x = config.x;
    this.y = config.y;
    this.width = config.width || 50;
    this.height = config.height || 50;
    this.imageFile = config.imageFile;
    this.scale = config.scale || 1.0;
    this.walkTo = config.walkTo;
    this.primaryVerb = config.primaryVerb || 'LOOK AT';
    this.flagName = config.flagName;
    this.hintMessage = config.hintMessage;
    this.description = config.description;
    this.solid = !!config.solid;
    this.actions = config.actions || {};
    this.numFrames = config.numFrames || 1;
    this.animSpeed = config.animSpeed || 150;
    this.loopAnimation = config.loopAnimation !== undefined ? config.loopAnimation : true;

    if (this.imageFile) {
      this.loadImage();
    } else {
      this.isLoaded = true;
    }
  }

  private async loadImage() {
    if (!this.imageFile) return;
    try {
      const url = assetUrl(`assets/hotspots/${this.imageFile}`);
      this.image = await ResourceManager.getInstance().loadImage(url);
      if (this.image) {
        const frameW = this.image.width / this.numFrames;
        this.width = Math.round(frameW * this.scale);
        this.height = Math.round(this.image.height * this.scale);
      }
      this.isLoaded = true;
    } catch (e) {
      console.warn(`[Hotspot] Error loading image ${this.imageFile}`);
    }
  }

  public isVisible(gameState: Record<string, any>): boolean {
    // Si tiene flagName, el hotspot solo es visible si el flag NO está activo
    // (porque el flag se activa cuando se recoge el objeto)
    if (this.flagName) {
      return !gameState[this.flagName];
    }
    return true;
  }

  public getRect(): Rect {
    if (this.imageFile) {
      // Punto x, y en los pies del objeto (midbottom)
      return {
        x: Math.round(this.x - this.width / 2),
        y: Math.round(this.y - this.height),
        width: this.width,
        height: this.height
      };
    } else {
      // Zona invisible topleft
      return {
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height
      };
    }
  }

  public containsPoint(worldX: number, worldY: number): boolean {
    const rect = this.getRect();
    return (
      worldX >= rect.x &&
      worldX <= rect.x + rect.width &&
      worldY >= rect.y &&
      worldY <= rect.y + rect.height
    );
  }

  public update(dtMs: number): void {
    // Lip-sync: si el hotspot está hablando, animar frames
    if (this.isTalking && this.numFrames > 1) {
      this.animTimer += dtMs;
      if (this.animTimer >= this.animSpeed) {
        this.animTimer = 0;
        this.currentFrame = (this.currentFrame + 1) % this.numFrames;
      }
      return;
    }

    // One-shot: reproducir una vez completa y volver al frame 0
    if (this.playingOneshot) {
      this.animTimer += dtMs;
      if (this.animTimer >= this.animSpeed) {
        this.animTimer = 0;
        this.currentFrame++;
        if (this.currentFrame >= this.numFrames) {
          this.currentFrame = 0;
          this.playingOneshot = false;
        }
      }
      return;
    }

    // Solo animar automáticamente si loopAnimation está activado
    if (this.numFrames > 1 && this.loopAnimation) {
      this.animTimer += dtMs;
      if (this.animTimer >= this.animSpeed) {
        this.animTimer = 0;
        this.currentFrame = (this.currentFrame + 1) % this.numFrames;
      }
    }
  }

  /** Reproduce una animación completa una sola vez y vuelve al frame 0 */
  public playOneshot(): void {
    if (this.numFrames <= 1) return;
    this.currentFrame = 0;
    this.animTimer = 0;
    this.playingOneshot = true;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraX: number): void {
    if (!this.image || !this.isLoaded) return;

    const rect = this.getRect();
    const drawX = Math.round(rect.x - cameraX);
    const drawY = Math.round(rect.y);

    const frameW = this.image.width / this.numFrames;
    const sx = this.currentFrame * frameW;
    const sy = 0;
    const sw = frameW;
    const sh = this.image.height;

    ctx.drawImage(this.image, sx, sy, sw, sh, drawX, drawY, rect.width, rect.height);
  }
}

