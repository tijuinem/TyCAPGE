import { assetUrl } from './ResourceManager';
import { CONFIG } from '../config';
import { ResourceManager } from './ResourceManager';
import { AudioSystem } from './AudioSystem';
import { I18n } from './I18n';

type TitleOption = 'NEW_GAME' | 'LOAD_GAME' | 'CREDITS';

export interface TitleCallbacks {
  onNewGame: () => void;
  onLoadGame: () => void;
  onCredits: () => void;
}

export class TitleScreen {
  public isActive: boolean = true;
  private options: { label: string; key: TitleOption }[] = [
    { label: 'NUEVA PARTIDA', key: 'NEW_GAME' },
    { label: 'CARGAR PARTIDA', key: 'LOAD_GAME' },
    { label: 'CRÉDITOS', key: 'CREDITS' }
  ];
  private selectedIndex: number = 0;
  private bgImage: HTMLImageElement | null = null;
  private callbacks!: TitleCallbacks;
  private fadeAlpha: number = 1.0; // Fade de entrada
  private titleScale: number = 0.85;
  private titleScaleDir: number = 1;
  private elapsed: number = 0;

  // Dimensiones del botón estilo tablón de madera
  private readonly BTN_W = 250;
  private readonly BTN_H = 40;
  private readonly BTN_SPACING = 10;
  private readonly MENU_Y: number;
  private plankCache: Map<string, HTMLCanvasElement> = new Map();

  constructor() {
    this.MENU_Y = Math.floor(CONFIG.GAME_HEIGHT / 2.2);
    this.loadBackground();
  }

  private async loadBackground() {
    try {
      this.bgImage = await ResourceManager.getInstance().loadImage(assetUrl('assets/backgrounds/pycapge_tittle.png'));
    } catch {
      // Sin fondo → se pinta gradiente
    }
  }

  public open(callbacks: TitleCallbacks) {
    this.callbacks = callbacks;
    this.isActive = true;
    this.selectedIndex = 0;
    this.fadeAlpha = 1.0;
  }

  public handleMouseMove(pos: { x: number; y: number }) {
    if (!this.isActive) return;
    for (let i = 0; i < this.options.length; i++) {
      const rect = this.getButtonRect(i);
      if (pos.x >= rect.x && pos.x <= rect.x + rect.w &&
          pos.y >= rect.y && pos.y <= rect.y + rect.h) {
        this.selectedIndex = i;
      }
    }
  }

  public handleClick(pos: { x: number; y: number }) {
    if (!this.isActive) return;
    for (let i = 0; i < this.options.length; i++) {
      const rect = this.getButtonRect(i);
      if (pos.x >= rect.x && pos.x <= rect.x + rect.w &&
          pos.y >= rect.y && pos.y <= rect.y + rect.h) {
        this.selectedIndex = i;
        this.executeSelection();
      }
    }
  }

  public handleKey(key: string) {
    if (!this.isActive) return;
    if (key === 'ArrowUp') this.selectedIndex = (this.selectedIndex - 1 + this.options.length) % this.options.length;
    if (key === 'ArrowDown') this.selectedIndex = (this.selectedIndex + 1) % this.options.length;
    if (key === 'Enter' || key === ' ') this.executeSelection();
  }

  private executeSelection() {
    const sel = this.options[this.selectedIndex].key;
    AudioSystem.getInstance().playSound('step_wood.ogg');
    if (sel === 'NEW_GAME') this.callbacks.onNewGame();
    else if (sel === 'LOAD_GAME') this.callbacks.onLoadGame();
    else if (sel === 'CREDITS') this.callbacks.onCredits();
  }

  private getButtonRect(i: number) {
    const cx = CONFIG.GAME_WIDTH / 2;
    const y = this.MENU_Y + i * (this.BTN_H + this.BTN_SPACING);
    return { x: cx - this.BTN_W / 2, y, w: this.BTN_W, h: this.BTN_H };
  }

  private getOptionLabel(key: TitleOption): string {
    if (key === 'NEW_GAME') return I18n.getInstance().t('TITLE_NEW_GAME');
    if (key === 'LOAD_GAME') return I18n.getInstance().t('TITLE_LOAD_GAME');
    if (key === 'CREDITS') return I18n.getInstance().t('TITLE_CREDITS');
    return key;
  }

  public update(dt: number) {
    if (!this.isActive) return;
    this.elapsed += dt;
    // Efecto de pulsación sutil del título
    this.titleScale += this.titleScaleDir * dt * 0.012;
    if (this.titleScale >= 1.0) { this.titleScale = 1.0; this.titleScaleDir = -1; }
    if (this.titleScale <= 0.92) { this.titleScale = 0.92; this.titleScaleDir = 1; }
    // Fade de entrada
    if (this.fadeAlpha > 0) this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 1.5);
  }

  public draw(ctx: CanvasRenderingContext2D) {
    if (!this.isActive) return;
    const W = CONFIG.GAME_WIDTH;
    const H = CONFIG.GAME_HEIGHT;

    // 1. Fondo
    if (this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, W, H);
    } else {
      // Gradiente retro azul oscuro
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#05051a');
      grad.addColorStop(0.5, '#0d0d35');
      grad.addColorStop(1, '#020212');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Estrellas aleatorias (seed fija usando elapsed=0)
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let s = 0; s < 80; s++) {
        const sx = ((s * 137.5) % W);
        const sy = ((s * 197.3) % (H * 0.65));
        const r = (s % 3 === 0) ? 1.5 : 0.8;
        const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(this.elapsed * 0.8 + s));
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Título principal
      ctx.save();
      ctx.translate(W / 2, H * 0.26);
      ctx.scale(this.titleScale, this.titleScale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Sombra
      ctx.font = 'bold 48px ScummFont, monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText('PyCAPGE Web', 2, 2);

      // Gradiente de texto dorado
      const tGrad = ctx.createLinearGradient(-150, -30, 150, 30);
      tGrad.addColorStop(0, '#ffcc00');
      tGrad.addColorStop(0.5, '#ffe566');
      tGrad.addColorStop(1, '#cc8800');
      ctx.fillStyle = tGrad;
      ctx.fillText('PyCAPGE Web', 0, 0);

      ctx.font = 'bold 20px ScummFont, monospace';
      ctx.fillStyle = '#8899cc';
      ctx.fillText('Classic Adventure Engine', 0, 48);
      ctx.restore();
    }

    // 2. Botones estilo tablón de madera rústico
    ctx.save();
    for (let i = 0; i < this.options.length; i++) {
      const rect = this.getButtonRect(i);
      const isSelected = i === this.selectedIndex;

      const plank = this.getWoodenPlankCanvas(i, isSelected);
      // El canvas del tablón tiene margen de 8px/6px para la sombra y los bordes astillados
      ctx.drawImage(plank, rect.x - 8, rect.y - 6);

      // Texto del botón en dorado cálido con sombra/contorno oscuro
      ctx.font = `bold 19px ScummFont, "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = this.getOptionLabel(this.options[i].key);
      const tx = rect.x + rect.w / 2;
      const ty = rect.y + rect.h / 2 + 1;

      // Sombra fuerte oscura para contraste sobre la madera
      ctx.fillStyle = 'rgba(10, 4, 0, 0.9)';
      ctx.fillText(label, tx + 1.5, ty + 2);

      // Contorno sutil oscuro
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1a0a02';
      ctx.strokeText(label, tx, ty);

      // Relleno dorado cálido (más brillante si está seleccionado)
      const textGrad = ctx.createLinearGradient(0, ty - 10, 0, ty + 10);
      if (isSelected) {
        textGrad.addColorStop(0, '#fff7cc');
        textGrad.addColorStop(0.5, '#ffe680');
        textGrad.addColorStop(1, '#ffcc33');
      } else {
        textGrad.addColorStop(0, '#fae08c');
        textGrad.addColorStop(0.5, '#f0c45c');
        textGrad.addColorStop(1, '#c9932e');
      }
      ctx.fillStyle = textGrad;
      ctx.fillText(label, tx, ty);
    }
    ctx.restore();

    // 3. Versión y créditos de pie
    ctx.save();
    ctx.font = '13px ScummFont, monospace';
    ctx.fillStyle = '#555577';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('PyCAPGE Web Port · TypeScript + Canvas 2D · Garba', W / 2, H - 10);
    ctx.restore();

    // 4. Fade de entrada
    if (this.fadeAlpha > 0) {
      ctx.fillStyle = `rgba(0,0,0,${this.fadeAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /**
   * Genera y cachea un tablón de madera rústico con bordes astillados,
   * veta horizontal, bisel superior iluminado y sombra proyectada.
   */
  private getWoodenPlankCanvas(variant: number, isSelected: boolean): HTMLCanvasElement {
    const key = `${variant}_${isSelected ? 'sel' : 'norm'}`;
    const cached = this.plankCache.get(key);
    if (cached) return cached;

    const padX = 8;
    const padY = 6;
    const w = this.BTN_W;
    const h = this.BTN_H;
    const c = document.createElement('canvas');
    c.width = w + padX * 2;
    c.height = h + padY * 2 + 4;
    const g = c.getContext('2d')!;

    // PRNG determinista por variante para que cada botón tenga su propia veta
    let seed = (variant + 1) * 9301 + 49297;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    // Construir silueta irregular de tablón astillado
    const buildPlankPath = (ox: number, oy: number) => {
      g.beginPath();
      const x0 = padX + ox;
      const y0 = padY + oy;
      const x1 = x0 + w;
      const y1 = y0 + h;

      // Borde superior ligeramente orgánico
      g.moveTo(x0 + 4, y0);
      const topSteps = 10;
      for (let s = 1; s <= topSteps; s++) {
        const px = x0 + 4 + ((w - 8) * s) / topSteps;
        const py = y0 + (s === topSteps ? 0 : (rand() - 0.5) * 1.8);
        g.lineTo(px, py);
      }

      // Borde derecho astillado (4 dientes irregulares)
      const teethR = 4;
      for (let t = 0; t < teethR; t++) {
        const tyTop = y0 + (h * t) / teethR;
        const tyMid = y0 + (h * (t + 0.5)) / teethR;
        const tyBot = y0 + (h * (t + 1)) / teethR;
        const indent = (t % 2 === 0 ? 1 : -1) * (2 + rand() * 4.5);
        g.lineTo(x1 + indent, tyTop + 2);
        g.lineTo(x1 + indent * 0.4 - 2, tyMid);
        g.lineTo(x1 + (rand() - 0.3) * 3, tyBot - 1);
      }

      // Borde inferior ligeramente orgánico
      for (let s = topSteps - 1; s >= 0; s--) {
        const px = x0 + 4 + ((w - 8) * s) / topSteps;
        const py = y1 + (s === 0 ? 0 : (rand() - 0.5) * 1.8);
        g.lineTo(px, py);
      }

      // Borde izquierdo astillado (4 dientes irregulares)
      const teethL = 4;
      for (let t = teethL - 1; t >= 0; t--) {
        const tyBot = y0 + (h * (t + 1)) / teethL;
        const tyMid = y0 + (h * (t + 0.5)) / teethL;
        const tyTop = y0 + (h * t) / teethL;
        const indent = (t % 2 === 0 ? -1 : 1) * (2 + rand() * 4.5);
        g.lineTo(x0 + indent, tyBot - 2);
        g.lineTo(x0 + indent * 0.4 + 2, tyMid);
        g.lineTo(x0 - (rand() - 0.3) * 3, tyTop + 1);
      }

      g.closePath();
    };

    // 1. Sombra proyectada debajo del tablón
    g.save();
    g.filter = 'blur(3px)';
    g.fillStyle = 'rgba(0, 0, 0, 0.7)';
    buildPlankPath(1, 3);
    g.fill();
    g.restore();

    // 2. Recortar al interior del tablón
    g.save();
    buildPlankPath(0, 0);
    g.clip();

    // Gradiente base de madera oscura
    const baseGrad = g.createLinearGradient(0, padY, 0, padY + h);
    if (isSelected) {
      baseGrad.addColorStop(0.0, '#784824');
      baseGrad.addColorStop(0.14, '#522c12');
      baseGrad.addColorStop(0.5, '#3b1d0a');
      baseGrad.addColorStop(0.86, '#2a1205');
      baseGrad.addColorStop(1.0, '#160802');
    } else {
      baseGrad.addColorStop(0.0, '#5e361a');
      baseGrad.addColorStop(0.14, '#3d200d');
      baseGrad.addColorStop(0.5, '#2b1507');
      baseGrad.addColorStop(0.86, '#1d0c03');
      baseGrad.addColorStop(1.0, '#0f0501');
    }
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, c.width, c.height);

    // 3. Vetas horizontales de madera
    for (let k = 0; k < 26; k++) {
      const gy = padY + 3 + rand() * (h - 6);
      const isLight = rand() > 0.55;
      g.strokeStyle = isLight
        ? (isSelected ? 'rgba(155, 100, 52, 0.28)' : 'rgba(125, 76, 36, 0.22)')
        : 'rgba(10, 4, 0, 0.48)';
      g.lineWidth = 0.8 + rand() * 1.6;
      g.beginPath();
      const startX = padX - 4 + rand() * 30;
      const endX = padX + w + 4 - rand() * 30;
      const midX = (startX + endX) / 2;
      const curveY = gy + (rand() - 0.5) * 4;
      g.moveTo(startX, gy);
      g.quadraticCurveTo(midX, curveY, endX, gy + (rand() - 0.5) * 3);
      g.stroke();
    }

    // 4. Grietas / surcos horizontales más marcados
    for (let gIdx = 0; gIdx < 2; gIdx++) {
      const crackY = padY + h * (0.3 + gIdx * 0.38) + (rand() - 0.5) * 4;
      g.strokeStyle = 'rgba(8, 3, 0, 0.72)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(padX - 4, crackY);
      g.bezierCurveTo(
        padX + w * 0.33, crackY + (rand() - 0.5) * 3,
        padX + w * 0.66, crackY + (rand() - 0.5) * 3,
        padX + w + 4, crackY + (rand() - 0.5) * 2
      );
      g.stroke();

      // Brillo fino justo debajo de la grieta
      g.strokeStyle = isSelected ? 'rgba(175, 118, 62, 0.28)' : 'rgba(130, 82, 42, 0.2)';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(padX - 4, crackY + 1.3);
      g.lineTo(padX + w + 4, crackY + 1.3);
      g.stroke();
    }

    // 5. Bisel superior iluminado y borde inferior oscuro
    g.strokeStyle = isSelected ? 'rgba(215, 155, 88, 0.65)' : 'rgba(165, 112, 62, 0.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(padX, padY + 1);
    g.lineTo(padX + w, padY + 1);
    g.stroke();

    g.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(padX, padY + h - 1);
    g.lineTo(padX + w, padY + h - 1);
    g.stroke();

    g.restore();

    // 6. Contorno exterior oscuro del tablón (y halo dorado sutil si está seleccionado)
    buildPlankPath(0, 0);
    g.lineWidth = 1.6;
    g.strokeStyle = isSelected ? '#8a5525' : '#120702';
    g.stroke();

    this.plankCache.set(key, c);
    return c;
  }
}

