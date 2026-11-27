import { CONFIG } from '../config';
import { AudioSystem } from './AudioSystem';
import { ResourceManager, assetUrl } from './ResourceManager';

export interface CinematicSlide {
  image: string;
  text?: string;
  effect?: 'none' | 'zoom_out';
  duration?: number;
  music?: string;
  waitForInput?: boolean;
  zoomIntensity?: number;
}

export class CinematicManager {
  public isActive: boolean = false;
  private playlist: CinematicSlide[] = [];
  private currentIndex: number = 0;
  private timer: number = 0;
  private totalSlideTime: number = 0;
  private currentImage: HTMLImageElement | null = null;
  private onFinish?: () => void;

  private isDoingZoom: boolean = false;
  private startScale: number = 1.0;
  private endScale: number = 1.0;

  public async start(slides: CinematicSlide[], onFinish?: () => void) {
    this.playlist = slides;
    this.currentIndex = 0;
    this.onFinish = onFinish;
    this.isActive = true;
    await this.loadSlide(this.currentIndex);
  }

  private async loadSlide(index: number) {
    if (index >= this.playlist.length) {
      this.finish();
      return;
    }

    const slide = this.playlist[index];
    this.timer = slide.duration ?? 5.0;
    this.totalSlideTime = this.timer;

    if (slide.music) {
      AudioSystem.getInstance().playMusic(slide.music, false, 0.7);
    }

    if (slide.effect === 'zoom_out') {
      this.isDoingZoom = true;
      const intensity = slide.zoomIntensity ?? 0.5;
      this.startScale = 1.0 + intensity;
      this.endScale = 1.0;
    } else {
      this.isDoingZoom = false;
      this.startScale = 1.0;
      this.endScale = 1.0;
    }

    try {
      this.currentImage = await ResourceManager.getInstance().loadImage(assetUrl(`assets/backgrounds/${slide.image}`));
    } catch {
      this.currentImage = null;
    }
  }

  public nextSlide() {
    this.currentIndex++;
    if (this.currentIndex < this.playlist.length) {
      this.loadSlide(this.currentIndex);
    } else {
      this.finish();
    }
  }

  public finish() {
    this.isActive = false;
    this.currentImage = null;
    this.playlist = [];
    this.onFinish?.();
  }

  public handleClick() {
    if (!this.isActive) return;
    this.nextSlide();
  }

  public handleKey(key: string) {
    if (!this.isActive) return;
    if (key === 'Escape' || key === 'Enter' || key === ' ') {
      this.nextSlide();
    }
  }

  public update(dt: number) {
    if (!this.isActive) return;

    const currentSlide = this.playlist[this.currentIndex];
    if (currentSlide?.waitForInput) {
      return;
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.nextSlide();
    }
  }

  public draw(ctx: CanvasRenderingContext2D) {
    if (!this.isActive) return;
    const W = ctx.canvas.width  || CONFIG.GAME_WIDTH;
    const H = ctx.canvas.height || CONFIG.GAME_AREA_HEIGHT;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    // 1. DIBUJAR IMAGEN DE FONDO (CON O SIN ZOOM)
    if (this.currentImage) {
      let scale = 1.0;
      if (this.isDoingZoom) {
        const zoomDuration = Math.min(4.0, this.totalSlideTime);
        const timeElapsed = this.totalSlideTime - Math.max(0, this.timer);
        const t = Math.min(1.0, timeElapsed / zoomDuration);
        const easeT = t * (2 - t); // Ease out quad
        scale = this.startScale + (this.endScale - this.startScale) * easeT;
      }

      const drawW = W * scale;
      const drawH = H * scale;
      const drawX = (W - drawW) / 2;
      const drawY = (H - drawH) / 2;

      ctx.drawImage(this.currentImage, drawX, drawY, drawW, drawH);
    }

    // 2. DIBUJAR SUBTÍTULOS CON CAJA SEMITRANSPARENTE Y WORD WRAP
    const slide = this.playlist[this.currentIndex];
    if (slide && slide.text) {
      this.drawSubtitle(ctx, slide.text, W, H);
    }

    // 3. INDICADOR SUTIL DE SALTO
    ctx.save();
    ctx.font = '12px ScummFont, monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.textAlign = 'right';
    ctx.fillText('Clic o Espacio para continuar ▶', W - 15, H - 15);
    ctx.restore();
  }

  private drawSubtitle(ctx: CanvasRenderingContext2D, text: string, screenW: number, screenH: number) {
    ctx.save();
    ctx.font = 'bold 22px ScummFont, monospace';

    const maxW = screenW - 120;
    const words = text.split(' ');
    const lines: string[] = [];
    let curLine = '';

    for (const w of words) {
      const test = curLine ? `${curLine} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        curLine = test;
      } else {
        if (curLine) lines.push(curLine);
        curLine = w;
      }
    }
    if (curLine) lines.push(curLine);

    const lineHeight = 32;
    const totalH = lines.length * lineHeight;
    const maxLineW = lines.reduce((max, l) => Math.max(max, ctx.measureText(l).width), 0);

    const boxW = maxLineW + 40;
    const boxH = totalH + 20;
    const boxX = (screenW - boxW) / 2;
    const boxY = Math.max(12, screenH - 76 - boxH / 2);

    // Fondo semitransparente oscuro
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#3a3a4c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Texto con sombra
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let lineY = boxY + 10 + lineHeight / 2;

    for (const line of lines) {
      // Sombra
      ctx.fillStyle = '#000000';
      ctx.fillText(line, screenW / 2 + 2, lineY + 2);
      // Texto blanco brillante
      ctx.fillStyle = '#ffffff';
      ctx.fillText(line, screenW / 2, lineY);
      lineY += lineHeight;
    }

    ctx.restore();
  }
}

