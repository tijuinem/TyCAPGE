import { CONFIG } from '../config';
import { Point } from '../types';

export type TransitionType = 'FADE' | 'SLIDE_LEFT' | 'SLIDE_RIGHT' | 'SLIDE_UP' | 'SLIDE_DOWN' | 'ZOOM' | 'NONE';

export class TransitionManager {
  public isActive: boolean = false;
  private type: TransitionType = 'FADE';
  private progress: number = 0; // 0.0 → 1.0 (entrando) → 0.0 (saliendo)
  private phase: 'in' | 'out' = 'in';
  private duration: number = 0.5; // segundos
  private onMidpoint?: () => void | Promise<void>;
  private onComplete?: () => void;
  private midpointFired: boolean = false;
  private isWaitingPromise: boolean = false;
  public color: string = '#000000';

  /** Captura de pantalla previa (requerida por SLIDE y ZOOM) */
  public oldFrame: HTMLCanvasElement | null = null;

  /**
   * Guarda el frame actual para poder animarlo durante SLIDE/ZOOM
   * (equivalente a `self.last_frame = screen.copy()` en Python).
   */
  public capture(source: HTMLCanvasElement): void {
    if (!this.oldFrame) this.oldFrame = document.createElement('canvas');
    this.oldFrame.width = CONFIG.GAME_WIDTH;
    this.oldFrame.height = CONFIG.GAME_HEIGHT;
    const c = this.oldFrame.getContext('2d');
    if (c) {
      c.clearRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
      c.drawImage(source, 0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    }
  }

  /** Frame nuevo actual (pantalla ya renderizada de la escena nueva) */
  private newFrame: HTMLCanvasElement | null = null;
  /** Captura el frame nuevo durante el render (se llama desde Game.render) */
  public captureNewFrame(source: HTMLCanvasElement): void {
    if (!this.newFrame) this.newFrame = document.createElement('canvas');
    this.newFrame.width = CONFIG.GAME_WIDTH;
    this.newFrame.height = CONFIG.GAME_HEIGHT;
    const c = this.newFrame.getContext('2d');
    if (c) {
      c.clearRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
      c.drawImage(source, 0, 0);
    }
  }

  public start(type: TransitionType, onMidpoint?: () => void | Promise<void>, onComplete?: () => void, duration: number = 0.45) {
    this.type = type;
    this.progress = 0;
    this.phase = 'in';
    this.isActive = true;
    this.onMidpoint = onMidpoint;
    this.onComplete = onComplete;
    this.duration = Math.max(0.05, duration);
    this.midpointFired = false;
    this.isWaitingPromise = false;
  }

  public fadeIn(onComplete?: () => void, duration: number = 0.45) {
    this.type = 'FADE';
    this.progress = 1.0;
    this.phase = 'out';
    this.isActive = true;
    this.onComplete = onComplete;
    this.duration = Math.max(0.05, duration);
    this.midpointFired = true;
    this.isWaitingPromise = false;
  }

  public update(dt: number) {
    if (!this.isActive) return;

    if (this.isWaitingPromise) {
      // Estamos esperando a que la escena termine de cargar mientras la pantalla permanece oscura
      return;
    }

    if (this.phase === 'in') {
      this.progress += dt / this.duration;
      if (this.progress >= 1.0) {
        this.progress = 1.0;
        if (!this.midpointFired) {
          this.midpointFired = true;
          if (this.onMidpoint) {
            const res = this.onMidpoint();
            if (res instanceof Promise) {
              this.isWaitingPromise = true;
              res.then(() => {
                this.isWaitingPromise = false;
                this.phase = 'out';
                this.progress = 1.0;
              }).catch((err) => {
                console.error('[TransitionManager] Error in midpoint promise:', err);
                this.isWaitingPromise = false;
                this.phase = 'out';
                this.progress = 1.0;
              });
              return;
            }
          }
        }
        this.phase = 'out';
        this.progress = 1.0;
      }
    } else {
      this.progress -= dt / this.duration;
      if (this.progress <= 0) {
        this.progress = 0;
        this.isActive = false;
        this.onComplete?.();
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D) {
    if (!this.isActive) return;

    const alpha = this.phase === 'in' ? this.progress : this.progress;
    const W = CONFIG.GAME_WIDTH;
    const H = CONFIG.GAME_HEIGHT;

    ctx.save();

    if (this.type === 'FADE') {
      ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
      ctx.fillStyle = this.color;
      ctx.fillRect(0, 0, W, H);

    } else if (this.type === 'SLIDE_LEFT') {
      const eased = this.easeInOut(alpha);
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.color;
      ctx.fillRect(this.phase === 'in' ? W - W * eased : -W + W * (1 - eased), 0, W, H);

    } else if (this.type === 'SLIDE_RIGHT') {
      const eased = this.easeInOut(alpha);
      ctx.fillStyle = this.color;
      ctx.fillRect(this.phase === 'in' ? W * eased - W : W * (1 - eased), 0, W, H);

    } else if (this.type === 'SLIDE_UP') {
      const eased = this.easeInOut(alpha);
      ctx.fillStyle = this.color;
      ctx.fillRect(0, this.phase === 'in' ? H - H * eased : H * (1 - eased) - H, W, H);

    } else if (this.type === 'SLIDE_DOWN') {
      const eased = this.easeInOut(alpha);
      ctx.fillStyle = this.color;
      ctx.fillRect(0, this.phase === 'in' ? H * eased - H : H - H * (1 - eased), W, H);

    } else if (this.type === 'ZOOM') {
      // Réplica exacta de Python: escala = 1.0 + progress * 3.0, imagen centrada.
      // En fase 'in' se agranda el frame VIEJO hasta tapar la pantalla;
      // en fase 'out' se aleja el frame NUEVO desde el centro.
      const scale = 1.0 + alpha * 3.0;
      const img = this.phase === 'in' ? this.oldFrame : this.newFrame;
      const newW = Math.round(W * scale);
      const newH = Math.round(H * scale);
      const destX = Math.round((W - newW) / 2);
      const destY = Math.round((H - newH) / 2);

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);
      if (img) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, destX, destY, newW, newH);
      }
    }

    ctx.restore();
  }

  private easeInOut(t: number): number {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }
}

