import { CONFIG } from '../config';
import { AudioSystem } from './AudioSystem';
import { I18n } from './I18n';

export class CreditsScreen {
  public isActive: boolean = false;
  private scrollY: number = 0;
  private totalHeight: number = 0;
  private onClose?: () => void;

  /** Líneas de créditos resueltas en el idioma actual (sección "menus"/"system_messages") */
  private get lines() {
    const i = I18n.getInstance();
    return [
      { text: 'PyCAPGE', style: 'title' },
      { text: 'Python Classic Adventure Point-and-Click Game Engine', style: 'subtitle' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_DESIGN'), style: 'section' },
      { text: 'Garba', style: 'name' },
      { text: i.t('UI_CREDITS_ROLE'), style: 'role' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_WEB'), style: 'section' },
      { text: 'TypeScript + HTML5 Canvas 2D', style: 'name' },
      { text: 'Vite · Tailwind CSS · Howler.js', style: 'role' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_ENGINE'), style: 'section' },
      { text: 'Pathfinding A* (Euclidean)', style: 'name' },
      { text: 'Walkmask Pixel-perfect · Parallax · Dark Room', style: 'role' },
      { text: 'Crafting System · Dialogue Tree · Cutscenes', style: 'role' },
      { text: 'Save/Load · IndexedDB · Export .json', style: 'role' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_CHARS'), style: 'section' },
      { text: 'Gilo · Bart · Garba', style: 'name' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_TECH'), style: 'section' },
      { text: 'Python 3.8+ · Pygame (Motor original)', style: 'name' },
      { text: 'Escenas SCUMM · Verbos · Inventario', style: 'role' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_TOOLS'), style: 'section' },
      { text: 'VS Code · GitHub · Zenodo', style: 'name' },
      { text: 'Vite · npm · PostCSS', style: 'role' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_LICENSE'), style: 'section' },
      { text: 'GPLv3 · Open Source', style: 'name' },
      { text: 'doi: 10.5281/zenodo.18183594', style: 'role' },
      { text: '', style: 'gap' },
      { text: '', style: 'gap' },
      { text: i.t('UI_CREDITS_THANKS'), style: 'title' },
      { text: '', style: 'gap' },
      { text: '', style: 'gap' },
    ] as { text: string; style: string }[];
  }

  public open(onClose: () => void) {
    this.isActive = true;
    this.onClose = onClose;
    this.scrollY = CONFIG.GAME_HEIGHT + 20;
    this.totalHeight = this.lines.length * 36 + CONFIG.GAME_HEIGHT;
  }

  public close() {
    this.isActive = false;
    this.onClose?.();
  }

  public update(dt: number) {
    if (!this.isActive) return;
    this.scrollY -= dt * 65;
    if (this.scrollY < -this.lines.length * 36) {
      this.scrollY = CONFIG.GAME_HEIGHT;
    }
  }

  public handleClick() {
    this.close();
  }

  public draw(ctx: CanvasRenderingContext2D) {
    if (!this.isActive) return;
    const W = CONFIG.GAME_WIDTH;
    const H = CONFIG.GAME_HEIGHT;

    // Fondo negro total
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    // Estrellas de fondo
    ctx.save();
    for (let s = 0; s < 60; s++) {
      const sx = (s * 173.1) % W;
      const sy = (s * 231.7) % H;
      ctx.fillStyle = `rgba(255,255,255,${0.2 + (s % 3) * 0.2})`;
      ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';

    let curY = this.scrollY;
    for (const line of this.lines) {
      const drawY = curY;
      if (drawY > -50 && drawY < H + 50) {
        switch (line.style) {
          case 'title':
            ctx.font = 'bold 36px ScummFont, monospace';
            ctx.fillStyle = '#ffcc00';
            ctx.fillText(line.text, W / 2, drawY);
            break;
          case 'subtitle':
            ctx.font = '18px ScummFont, monospace';
            ctx.fillStyle = '#8899cc';
            ctx.fillText(line.text, W / 2, drawY);
            break;
          case 'section':
            ctx.font = 'bold 17px ScummFont, monospace';
            ctx.fillStyle = '#55ccff';
            ctx.fillText(line.text, W / 2, drawY);
            break;
          case 'name':
            ctx.font = 'bold 22px ScummFont, monospace';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(line.text, W / 2, drawY);
            break;
          case 'role':
            ctx.font = '16px ScummFont, monospace';
            ctx.fillStyle = '#aaaaaa';
            ctx.fillText(line.text, W / 2, drawY);
            break;
          case 'gap':
            break;
        }
      }
      curY += line.style === 'title' ? 56 : line.style === 'gap' ? 20 : 32;
    }
    ctx.restore();

    // Gradiente superior/inferior para efecto de scroll limpio
    const topFade = ctx.createLinearGradient(0, 0, 0, 80);
    topFade.addColorStop(0, 'rgba(0,0,0,1)');
    topFade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, W, 80);

    const botFade = ctx.createLinearGradient(0, H - 80, 0, H);
    botFade.addColorStop(0, 'rgba(0,0,0,0)');
    botFade.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, H - 80, W, 80);

    // Instrucción para cerrar
    ctx.save();
    ctx.font = '14px ScummFont, monospace';
    ctx.fillStyle = 'rgba(100,100,120,0.8)';
    ctx.textAlign = 'center';
    ctx.fillText(I18n.getInstance().t('UI_CREDITS_CLICK'), W / 2, H - 15);
    ctx.restore();
  }
}

