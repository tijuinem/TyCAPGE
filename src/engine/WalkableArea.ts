import { ResourceManager, assetUrl } from './ResourceManager';

export class WalkableArea {
  public width: number;
  public height: number;
  private maskFile: string | null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private pixelData: Uint8ClampedArray | null = null;
  public isLoaded: boolean = false;

  constructor(maskFile: string | null, width: number, height: number) {
    this.maskFile = maskFile;
    this.width = width;
    this.height = height;
  }

  public async load(): Promise<void> {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    if (!this.ctx) {
      this.isLoaded = true;
      return;
    }

    if (this.maskFile) {
      try {
        const maskUrl = assetUrl(`assets/backgrounds/${this.maskFile}`);
        const img = await ResourceManager.getInstance().loadImage(maskUrl);
        this.ctx.drawImage(img, 0, 0, this.width, this.height);
        const imgData = this.ctx.getImageData(0, 0, this.width, this.height);
        this.pixelData = imgData.data;
      } catch (err) {
        console.warn(`[WalkableArea] Could not load mask: ${this.maskFile}, allowing full area`, err);
        this.fillWhite();
      }
    } else {
      this.fillWhite();
    }
    this.isLoaded = true;
  }

  private fillWhite() {
    if (!this.ctx) return;
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.pixelData = this.ctx.getImageData(0, 0, this.width, this.height).data;
  }

  public isWalkable(x: number, y: number): boolean {
    const ix = Math.floor(x);
    const iy = Math.floor(y);

    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) {
      return false;
    }

    if (!this.pixelData) {
      return true; // Por defecto transitable si no hay máscara
    }

    const index = (iy * this.width + ix) * 4;
    // Canal R > 50 (equivalente a PyCAPG: target_mask.get_at((x, y))[0] > 50)
    return this.pixelData[index] > 50;
  }

  public drawDebug(ctx: CanvasRenderingContext2D, cameraX: number = 0) {
    if (this.canvas) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.drawImage(this.canvas, -cameraX, 0);
      ctx.restore();
    }
  }
}

