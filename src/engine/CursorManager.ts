import { assetUrl } from './ResourceManager';
import { VerbType } from '../types';
import { CONFIG } from '../config';

export class CursorManager {
  private canvas: HTMLCanvasElement;
  private currentCursorUrl: string = '';

  private readonly cursorMap: Record<string, [string, string]> = {
    'WALK':    ['m_walk.gif',  'm_walk2.gif'],
    'LOOK AT': ['m_look.gif',  'm_look2.gif'],
    'TALK TO': ['m_talk.gif',  'm_talk2.gif'],
    'PICK UP': ['m_take.gif',  'm_take2.gif'],
    'GIVE':    ['m_take.gif',  'm_take2.gif'],
    'USE':     ['m_use.gif',   'm_use2.gif'],
    'OPEN':    ['m_use.gif',   'm_use2.gif'],
    'CLOSE':   ['m_use.gif',   'm_use2.gif'],
    'PUSH':    ['m_use.gif',   'm_use2.gif'],
    'PULL':    ['m_use.gif',   'm_use2.gif'],
    'DEFAULT': ['m_cross.gif', 'm_cross.gif']
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.preloadCursors();
    this.setCursor('WALK', false);
  }

  private preloadCursors() {
    const loaded = new Set<string>();
    for (const [norm, act] of Object.values(this.cursorMap)) {
      if (!loaded.has(norm)) {
        loaded.add(norm);
        const img = new Image();
        img.src = assetUrl(`assets/cursor/${norm}`);
      }
      if (!loaded.has(act)) {
        loaded.add(act);
        const img = new Image();
        img.src = assetUrl(`assets/cursor/${act}`);
      }
    }
  }

  public setCursor(verb: VerbType | 'DEFAULT', isActive: boolean = false) {
    if (CONFIG.CURSOR_STYLE === 'CLASSIC') {
      const cursorUrl = `url(assetUrl('assets/cursor/m_cross.gif')) 16 16, crosshair`;
      if (this.currentCursorUrl !== cursorUrl) {
        this.currentCursorUrl = cursorUrl;
        this.canvas.style.cursor = cursorUrl;
      }
      return;
    }

    const pair = this.cursorMap[verb] || this.cursorMap['DEFAULT'];
    const file = isActive ? pair[1] : pair[0];
    const cursorUrl = `url(assetUrl('assets/cursor/${file}')) 16 16, ${isActive ? 'pointer' : 'crosshair'}`;

    if (this.currentCursorUrl !== cursorUrl) {
      this.currentCursorUrl = cursorUrl;
      this.canvas.style.cursor = cursorUrl;
    }
  }

  public setCustom(cursorStyle: string) {
    if (this.currentCursorUrl !== cursorStyle) {
      this.currentCursorUrl = cursorStyle;
      this.canvas.style.cursor = cursorStyle;
    }
  }
}

