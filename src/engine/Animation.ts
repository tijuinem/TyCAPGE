import { ResourceManager, assetUrl } from './ResourceManager';

export class Animation {
  public imageFile: string;
  public numFrames: number;
  public frameWidth: number;
  public frameHeight: number;
  public frameDuration: number; // en ms
  public currentFrame: number = 0;
  public timeSinceLastFrame: number = 0;
  public isLoaded: boolean = false;
  private image: HTMLImageElement | null = null;

  constructor(
    imageFile: string,
    numFrames: number,
    frameWidth: number,
    frameHeight: number,
    frameDuration: number = 100
  ) {
    this.imageFile = imageFile;
    this.numFrames = Math.max(1, numFrames);
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
    this.frameDuration = frameDuration;
    this.loadImage();
  }

  private async loadImage() {
    try {
      const url = assetUrl(`assets/items/${this.imageFile}`);
      this.image = await ResourceManager.getInstance().loadImage(url);
      this.isLoaded = true;
    } catch (e) {
      console.warn(`[Animation] Failed to load ${this.imageFile}`);
    }
  }

  public reset(): void {
    this.currentFrame = 0;
    this.timeSinceLastFrame = 0;
  }

  public update(dtMs: number): boolean {
    if (this.numFrames <= 1) return false;

    this.timeSinceLastFrame += dtMs;
    if (this.timeSinceLastFrame >= this.frameDuration) {
      const framesToAdvance = Math.floor(this.timeSinceLastFrame / this.frameDuration);
      const newFrame = this.currentFrame + framesToAdvance;
      this.currentFrame = newFrame % this.numFrames;
      this.timeSinceLastFrame = this.timeSinceLastFrame % this.frameDuration;
      // Devolver true si la animación ha completado un ciclo completo
      return newFrame >= this.numFrames;
    }
    return false;
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    destW: number,
    destH: number,
    tint?: [number, number, number]
  ): void {
    if (!this.image || !this.isLoaded) return;

    const sx = this.currentFrame * this.frameWidth;
    const sy = 0;
    const sw = this.frameWidth;
    const sh = Math.min(this.frameHeight, this.image.height);

    if (tint && (tint[0] < 240 || tint[1] < 240 || tint[2] < 240)) {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = sw;
      offCanvas.height = sh;
      const offCtx = offCanvas.getContext('2d');
      if (offCtx) {
        offCtx.drawImage(this.image, sx, sy, sw, sh, 0, 0, sw, sh);
        offCtx.globalCompositeOperation = 'multiply';
        offCtx.fillStyle = `rgb(${tint[0]}, ${tint[1]}, ${tint[2]})`;
        offCtx.fillRect(0, 0, sw, sh);
        offCtx.globalCompositeOperation = 'destination-in';
        offCtx.drawImage(this.image, sx, sy, sw, sh, 0, 0, sw, sh);
        ctx.drawImage(offCanvas, 0, 0, sw, sh, dx, dy, destW, destH);
        return;
      }
    }

    ctx.drawImage(this.image, sx, sy, sw, sh, dx, dy, destW, destH);
  }
}

