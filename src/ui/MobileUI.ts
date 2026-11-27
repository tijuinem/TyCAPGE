/**
 * MobileUI — versión móvil del panel de verbos e inventario.
 * Reemplaza VerbBar manteniendo la misma API pública para que Game.ts no cambie.
 *
 * Layout:
 *  [Panel Verbos izq | GAME CANVAS 16:9 | Panel Inventario der]
 */
import { CONFIG, VERBS_DEFAULT } from '../config';
import { DialogueOption, InventoryItem, SaveGameSlot, VerbType } from '../types';
import { I18n } from '../engine/I18n';
import { ResourceManager, assetUrl } from '../engine/ResourceManager';
import { SaveSystem } from '../engine/SaveSystem';
import { AudioSystem } from '../engine/AudioSystem';

export interface ScaleMetrics {
  scaleFactor: number;
  offsetX:    number;   // px físicos desde borde izq hasta canvas del juego
  offsetY?:   number;   // px físicos desde borde sup hasta canvas del juego
  physicalW:  number;   // ancho físico del canvas del juego
  physicalH:  number;   // alto  físico del canvas del juego
  panelW:     number;   // ancho físico de cada panel lateral
  screenW:    number;
  screenH:    number;
}

// Paleta EXACTA de VerbBar.ts / Python (engine/classes.py -> VERB_STYLE)
const COL = {
  BG_MENU:       '#555544', // rgb(85, 85, 68)
  BTN_BG:        '#444444', // rgb(68, 68, 68)
  BORDER_LIGHT:  '#666666', // rgb(102, 102, 102)
  BORDER_DARK:   '#222222', // rgb(34, 34, 34)
  TEXT_NORMAL:   '#ffffaa', // rgb(255, 255, 170)
  TEXT_HOVER:    '#ff6464', // rgb(255, 100, 100)
  TEXT_SELECTED: '#ffffff', // rgb(255, 255, 255)
};

export class MobileUI {
  // ── API pública compatible con VerbBar ──────────────────────────────────
  public activeVerb:          VerbType        = 'WALK';
  public selectedItem:        InventoryItem | null = null;
  public hoveredVerb:         VerbType | null = null;
  public hoveredItem:         InventoryItem | null = null;
  public hoveredHotspotLabel: string | null   = null;
  public suggestedVerb:       VerbType | null = null;
  public inventory:           InventoryItem[] = [];
  public isDialogueActive:    boolean         = false;
  public dialogueOptions:     DialogueOption[]= [];
  public onSelectDialogueOption?: (opt: DialogueOption) => void;
  public onCraftItems?:  (a: InventoryItem, b: InventoryItem) => void;
  public onExamineItem?: (item: InventoryItem) => void;
  public onOpenMap?:     () => void;
  public onSaveSlot?:    (slot: number) => boolean;
  public onLoadSlot?:    (slot: number) => Promise<boolean>;
  public onToggleHelp?:  () => void;   // callback para activar/desactivar ayuda (hotspots/salidas)

  // ── Estado interno ───────────────────────────────────────────────────────
  private verbScrollOffset = 0;  // en px físicos
  private invScrollOffset  = 0;
  private itemImages = new Map<string, HTMLImageElement | null>();
  private metrics: ScaleMetrics = {
    scaleFactor: 1, offsetX: 0,
    physicalW: 800, physicalH: 450,
    panelW: 80, screenW: 960, screenH: 450
  };

  // Dimensiones calculadas desde metrics
  private BTN_H    = 55;
  private BTN_GAP  = 3;
  private HEADER_H = 48;
  private INV_COLS = 2;
  private INV_SIZE = 44;
  private INV_GAP  = 4;
  private INV_PAD  = 4;
  private FONT_SZ  = 11;

  // Modales
  private settingsOpen = false;
  private savesOpen    = false;
  private languageOpen = false;
  private langScrollOffset = 0;
  private saveSlots: (SaveGameSlot | null)[] = [];
  private saveStatusMsg: string = '';
  private readonly MAX_SAVE_SLOTS = 5;

  public hasScrollableModal(): boolean {
    return this.languageOpen;
  }

  public openSavesModal() {
    this.saveStatusMsg = '';
    this.refreshSaveSlots();
    this.savesOpen = true;
  }

  private refreshSaveSlots() {
    this.saveSlots = SaveSystem.getAllSlots(this.MAX_SAVE_SLOTS);
  }

  // Diálogo
  private dialogScroll       = 0;
  private DIA_MAX_VISIBLE    = 4;
  private hoveredDialogueIdx: number | null = null;

  // ────────────────────────────────────────────────────────────────────────

  constructor() {
    this.loadSettings();
  }

  public updateMetrics(m: ScaleMetrics) {
    this.metrics = m;
    const pw = m.panelW;
    this.HEADER_H = Math.max(38, Math.min(52, Math.floor(m.screenH / 11)));
    this.BTN_GAP  = Math.max(2, Math.floor(pw * 0.03));
    const verbAreaH = Math.max(100, m.screenH - this.HEADER_H - 4);
    const fitBtnH   = Math.floor((verbAreaH - (VERBS_DEFAULT.length - 1) * this.BTN_GAP) / VERBS_DEFAULT.length);
    this.BTN_H    = Math.max(32, Math.min(64, fitBtnH));
    this.INV_PAD  = 4;
    this.INV_GAP  = Math.max(3, Math.floor(pw * 0.04));
    this.INV_SIZE = Math.max(28, Math.floor((pw - this.INV_PAD * 2 - this.INV_GAP) / this.INV_COLS));
    this.FONT_SZ  = Math.max(9, Math.min(14, Math.floor(pw * 0.13)));
  }

  // ── API VerbBar ──────────────────────────────────────────────────────────
  public hasItem(id: string)        { return this.inventory.some(i => i.id === id); }
  public addItem(item: InventoryItem) {
    if (!this.hasItem(item.id)) {
      this.inventory.push(item);
      this.loadItemImage(item);
    }
  }
  public removeItem(id: string) {
    this.inventory = this.inventory.filter(i => i.id !== id);
    if (this.selectedItem?.id === id) this.selectedItem = null;
  }
  public resetAction() {
    this.activeVerb   = 'WALK';
    this.selectedItem = null;
  }
  public setDialogue(opts: DialogueOption[], cb: (opt: DialogueOption) => void) {
    this.isDialogueActive       = true;
    this.dialogueOptions        = opts;
    this.onSelectDialogueOption = cb;
    this.dialogScroll           = 0;
  }
  public endDialogue() {
    this.isDialogueActive       = false;
    this.dialogueOptions        = [];
    this.dialogScroll           = 0;
    this.hoveredDialogueIdx     = null;
    this.onSelectDialogueOption = undefined;
    this.resetAction();
  }
  public handleWheel(_d: number)              { return false; }
  public handleClick(_p: any)                 {}
  public handleMouseMove(_p: any)             {}
  public handleRightClick(_p: any)            {}

  private loadItemImage(item: InventoryItem) {
    if (this.itemImages.has(item.id)) return;
    this.itemImages.set(item.id, null); // placeholder
    // Intentar primero objects/, luego hotspots/
    const tryLoad = (folder: string) =>
      ResourceManager.getInstance().loadImage(assetUrl(`assets/${folder}/${item.imageFile}`));

    tryLoad('objects')
      .then(img => { if (img.width > 1) { this.itemImages.set(item.id, img); return; } return tryLoad('hotspots'); })
      .then(img => { if (img && img.width > 1) this.itemImages.set(item.id, img); })
      .catch(() => {});
  }

  public getActionSentence(): string {
    if (this.isDialogueActive) return '';

    const i18n = I18n.getInstance();
    const verbLabel = i18n.getVerbLabel(this.activeVerb);

    if (this.activeVerb === 'WALK') {
      if (this.hoveredHotspotLabel) {
        return `${verbLabel} ${this.hoveredHotspotLabel}`;
      }
      return '';
    }

    if (this.selectedItem) {
      let sentence = `${verbLabel} ${i18n.itemName(this.selectedItem)}`;
      if (this.activeVerb === 'USE') {
        sentence += i18n.t('PREP_WITH');
      } else if (this.activeVerb === 'GIVE') {
        sentence += i18n.t('PREP_TO');
      }
      if (this.hoveredHotspotLabel) {
        sentence += ` ${this.hoveredHotspotLabel}`;
      } else if (this.hoveredItem && this.hoveredItem.id !== this.selectedItem.id) {
        sentence += ` ${i18n.itemName(this.hoveredItem)}`;
      }
      return sentence;
    }

    if (this.hoveredHotspotLabel) {
      return `${verbLabel} ${this.hoveredHotspotLabel}`;
    }

    if (this.hoveredItem) {
      return `${verbLabel} ${i18n.itemName(this.hoveredItem)}`;
    }

    return verbLabel;
  }

  // ── DRAW principal ───────────────────────────────────────────────────────
  public draw(ctx: CanvasRenderingContext2D) {
    const m = this.metrics;
    ctx.save();

    this.drawLeftPanel(ctx,  0,                        0, m.panelW, m.screenH);
    this.drawRightPanel(ctx, m.panelW + m.physicalW,   0, m.panelW, m.screenH);

    // Franja negra inferior de indicaciones (enrasada abajo, bajo el canvas del juego)
    const actionY = (m.offsetY ?? 0) + m.physicalH;
    const actionH = m.screenH - actionY;
    if (actionH > 0) {
      this.drawActionBar(ctx, m.panelW, actionY, m.physicalW, actionH);
    }

    if (this.isDialogueActive) {
      this.drawDialogue(ctx, m.panelW, m.offsetY ?? 0, m.physicalW, m.physicalH);
    }

    if (this.settingsOpen) this.drawSettingsModal(ctx);
    if (this.languageOpen) this.drawLanguageModal(ctx);
    if (this.savesOpen)    this.drawSavesModal(ctx);

    ctx.restore();
  }

  private drawActionBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, w, h);

    const sentence = this.getActionSentence();
    if (sentence) {
      const fontSize = Math.max(12, Math.min(20, Math.floor(h * 0.52)));
      ctx.font = `bold ${fontSize}px ScummFont, monospace`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sentence, x + w / 2, y + h / 2, w - 16);
    }
  }

  /** Caja biselada 3D idéntica a VerbBar.ts / Python */
  private drawBeveledRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string = COL.BTN_BG) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    ctx.lineWidth = 2;
    ctx.strokeStyle = COL.BORDER_LIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();

    ctx.strokeStyle = COL.BORDER_DARK;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.stroke();
  }

  // ── Panel izquierdo: verbos ──────────────────────────────────────────────
  private drawLeftPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    this.drawBeveledRect(ctx, x, y, w, h, COL.BG_MENU);

    // Botón ⚙️ CONFIG
    this.drawHeaderBtn(ctx, x, y, w, this.HEADER_H, '⚙', this.settingsOpen);

    // Zona de verbos con clip
    const areaY = y + this.HEADER_H + 2;
    const areaH = h - this.HEADER_H - 2;

    ctx.save();
    ctx.beginPath(); ctx.rect(x, areaY, w, areaH); ctx.clip();

    const hasSelectedVerb = this.activeVerb !== 'WALK';
    VERBS_DEFAULT.forEach((v, i) => {
      const btnY = areaY + i * (this.BTN_H + this.BTN_GAP) - this.verbScrollOffset;
      if (btnY + this.BTN_H < areaY || btnY > areaY + areaH) return;
      const isSelected  = this.activeVerb === v.id;
      const isSuggested = !hasSelectedVerb && !this.selectedItem && this.suggestedVerb === v.id;
      this.drawVerbBtn(ctx, x + 3, btnY, w - 6, this.BTN_H, v.id, isSelected, isSuggested);
    });
    ctx.restore();

    // Barra de scroll si hace falta
    const totalH = VERBS_DEFAULT.length * (this.BTN_H + this.BTN_GAP);
    if (totalH > areaH) {
      this.drawScrollBar(ctx, x + w - 5, areaY, 4, areaH, this.verbScrollOffset / (totalH - areaH));
    }
  }

  // ── Panel derecho: inventario (2 objetos por fila) ───────────────────────
  private drawRightPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    this.drawBeveledRect(ctx, x, y, w, h, COL.BG_MENU);

    // Botón 💾 PARTIDAS
    this.drawHeaderBtn(ctx, x, y, w, this.HEADER_H, '💾', this.savesOpen);

    const areaY     = y + this.HEADER_H + 2;
    const areaH     = h - this.HEADER_H - 2;
    const rows      = Math.ceil(this.inventory.length / this.INV_COLS);
    const step      = this.INV_SIZE + this.INV_GAP;
    const slotTotal = rows * step;
    const maxScroll = Math.max(0, slotTotal - areaH);
    this.invScrollOffset = Math.min(this.invScrollOffset, maxScroll);

    ctx.save();
    ctx.beginPath(); ctx.rect(x, areaY, w, areaH); ctx.clip();

    this.inventory.forEach((item, i) => {
      const col   = i % this.INV_COLS;
      const row   = Math.floor(i / this.INV_COLS);
      const slotX = x + this.INV_PAD + col * step;
      const slotY = areaY + row * step - this.invScrollOffset;
      if (slotY + this.INV_SIZE < areaY || slotY > areaY + areaH) return;
      this.drawSlot(ctx, slotX, slotY, this.INV_SIZE, this.INV_SIZE, item, this.selectedItem?.id === item.id);
    });
    ctx.restore();

    if (maxScroll > 0) {
      this.drawScrollBar(ctx, x + w - 5, areaY, 4, areaH, this.invScrollOffset / maxScroll);
    }
  }

  // ── Botón cabecera (⚙️ / 💾) ────────────────────────────────────────────
  private drawHeaderBtn(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, icon: string, active: boolean) {
    this.drawBeveledRect(ctx, x + 2, y + 2, w - 4, h - 4, active ? '#505050' : COL.BTN_BG);
    ctx.font = `${Math.floor(h * 0.48)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? COL.TEXT_SELECTED : COL.TEXT_NORMAL;
    ctx.fillText(icon, x + w / 2, y + h / 2);
  }

  // ── Botón de verbo: mismos colores que VerbBar web/Python ────────────────
  private drawVerbBtn(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number,
    verbId: VerbType,
    active: boolean,
    suggested: boolean = false
  ) {
    const i18n = I18n.getInstance();

    this.drawBeveledRect(ctx, x, y, w, h, COL.BTN_BG);

    // Texto del verbo (traducido, mismo esquema de color que VerbBar.ts)
    const rawKey = `VERB_${verbId.replace(/ /g, '_')}`;
    const label  = i18n.t(rawKey) || verbId;
    const color  = active ? COL.TEXT_SELECTED : (suggested ? COL.TEXT_HOVER : COL.TEXT_NORMAL);
    const maxW   = w - 6;

    let size = this.FONT_SZ;
    ctx.font = `bold ${size}px ScummFont, monospace`;
    while (size > 8 && ctx.measureText(label).width > maxW) {
      size--;
      ctx.font = `bold ${size}px ScummFont, monospace`;
    }

    ctx.fillStyle    = color;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2, maxW);
  }

  // ── Slot de inventario ───────────────────────────────────────────────────
  private drawSlot(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, item: InventoryItem, selected: boolean) {
    this.drawBeveledRect(ctx, x, y, w, h, COL.BTN_BG);

    if (selected) {
      ctx.strokeStyle = COL.TEXT_SELECTED;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    }

    const img = this.itemImages.get(item.id);
    if (img && img.width > 1) {
      const maxW = w - 8;
      const maxH = h - 8;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = x + (w - dw) / 2;
      const dy = y + (h - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      ctx.font = `9px ScummFont, monospace`;
      ctx.fillStyle    = COL.TEXT_NORMAL;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.name.substring(0, 6), x + w / 2, y + h / 2, w - 6);
    }
  }

  // ── Barra de scroll visual ───────────────────────────────────────────────
  private drawScrollBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, progress: number) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x, y, w, h);
    const th = Math.max(16, h * 0.2);
    const ty = y + (h - th) * Math.max(0, Math.min(1, progress));
    ctx.fillStyle = 'rgba(255,255,170,0.5)';
    ctx.beginPath();
    (ctx as any).roundRect ? (ctx as any).roundRect(x, ty, w, th, 2) : ctx.rect(x, ty, w, th);
    ctx.fill();
  }

  // ── Overlay de diálogo ───────────────────────────────────────────────────
  private drawDialogue(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    if (!this.dialogueOptions.length) return;
    const DIA_H = Math.min(200, Math.floor(h * 0.38));
    const diaY  = y + h - DIA_H;
    const optH  = Math.floor((DIA_H - 8) / this.DIA_MAX_VISIBLE);

    ctx.fillStyle = COL.BG_MENU;
    ctx.fillRect(x, diaY, w, DIA_H);
    ctx.strokeStyle = COL.BORDER_LIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, diaY); ctx.lineTo(x + w, diaY); ctx.stroke();

    const visible = Math.min(this.DIA_MAX_VISIBLE, this.dialogueOptions.length - this.dialogScroll);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, diaY, w, DIA_H); ctx.clip();

    for (let i = 0; i < visible; i++) {
      const globalIdx = this.dialogScroll + i;
      const opt  = this.dialogueOptions[globalIdx];
      const optY = diaY + 4 + i * optH;
      const isHovered = this.hoveredDialogueIdx === globalIdx;
      this.drawBeveledRect(ctx, x + 6, optY + 2, w - 12, optH - 4, isHovered ? '#555555' : COL.BTN_BG);
      ctx.font = `bold ${Math.max(11, Math.floor(optH * 0.38))}px ScummFont, monospace`;
      ctx.fillStyle    = isHovered ? COL.TEXT_HOVER : COL.TEXT_NORMAL;
      ctx.textAlign    = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(opt.text, x + 16, optY + optH / 2, w - 32);
    }
    ctx.restore();

    const maxS = Math.max(0, this.dialogueOptions.length - this.DIA_MAX_VISIBLE);
    if (this.dialogScroll > 0)   { ctx.fillStyle = COL.TEXT_NORMAL; ctx.font='12px monospace'; ctx.textAlign='right'; ctx.fillText('▲', x+w-8, diaY+12); }
    if (this.dialogScroll < maxS){ ctx.fillStyle = COL.TEXT_NORMAL; ctx.font='12px monospace'; ctx.textAlign='right'; ctx.fillText('▼', x+w-8, diaY+DIA_H-6); }
  }

  // ── Modal Configuración ──────────────────────────────────────────────────
  private getModalRect() {
    const m = this.metrics;
    const W = m.screenW, H = m.screenH;
    const mW = Math.min(440, W * 0.84);
    const mH = Math.min(340, H * 0.92);  // espacio para 6 filas
    const mX = (W - mW) / 2, mY = (H - mH) / 2;
    return { W, H, mW, mH, mX, mY };
  }

  private drawSettingsModal(ctx: CanvasRenderingContext2D) {
    const { W, H, mW, mH, mX, mY } = this.getModalRect();
    const audio = AudioSystem.getInstance();
    const i18n  = I18n.getInstance();
    const soundOn = audio.isSoundEnabled();
    const helpOn  = CONFIG.HINTS_ONLY;
    const langLabel = `🌐 ${i18n.getLanguageName(i18n.currentLocale)} ▸`;

    // Overlay
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, W, H);
    // Panel
    this.drawBeveledRect(ctx, mX, mY, mW, mH, COL.BG_MENU);

    ctx.fillStyle = COL.TEXT_SELECTED; ctx.font = `bold 15px ScummFont, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('⚙ CONFIGURACIÓN', mX + mW / 2, mY + 12);

    // Botón X (34×34)
    this.drawCloseBtn(ctx, mX + mW - 42, mY + 8, 34);

    const sections: Array<{
      label: string;
      kind: 'multi' | 'toggle' | 'action';
      key?: string;
      opts?: string[];
      cur?: string;
      active?: boolean;
      onLabel?: string;
      offLabel?: string;
      actionLabel?: string;
    }> = [
      { label: 'Narración', kind: 'multi',  key: 'NARRATION_STYLE', opts: ['LUCAS','SIERRA','SUBTITLE'], cur: CONFIG.NARRATION_STYLE },
      { label: 'Texto',     kind: 'multi',  key: 'TEXT_SIZE',       opts: ['SMALL','MEDIUM','LARGE'],    cur: CONFIG.TEXT_SIZE },
      { label: 'Velocidad', kind: 'multi',  key: 'TEXT_SPEED',      opts: ['SLOW','NORMAL','FAST','INSTANT'], cur: CONFIG.TEXT_SPEED },
      { label: 'Sonido',    kind: 'toggle', active: soundOn,  onLabel: '🔊 ON', offLabel: '🔇 OFF' },
      { label: 'Ayuda',     kind: 'toggle', active: helpOn,   onLabel: '💡 ON', offLabel: '👁 OFF' },
      { label: 'Idioma',    kind: 'action', actionLabel: langLabel },
    ];
    let rowY = mY + 46;
    const footerH = 42;
    const rowH = Math.floor((mH - 50 - footerH) / sections.length);
    const btnH = Math.max(22, Math.min(28, rowH - 6));

    sections.forEach(sec => {
      ctx.font = `bold ${this.FONT_SZ + 1}px ScummFont, monospace`;
      ctx.fillStyle = COL.TEXT_NORMAL; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(sec.label, mX + 12, rowY + rowH / 2);

      if (sec.kind === 'multi' && sec.opts && sec.cur !== undefined) {
        const usableW = mW - 122;
        const gap     = 6;
        const btnW    = Math.min(72, Math.floor((usableW - (sec.opts.length - 1) * gap) / sec.opts.length));
        const btnY    = rowY + Math.floor((rowH - btnH) / 2);
        sec.opts.forEach((opt, i) => {
          const bx = mX + 108 + i * (btnW + gap);
          const active = sec.cur === opt;
          this.drawBeveledRect(ctx, bx, btnY, btnW, btnH, COL.BTN_BG);
          if (active) {
            ctx.strokeStyle = COL.TEXT_SELECTED;
            ctx.lineWidth = 2;
            ctx.strokeRect(bx + 2, btnY + 2, btnW - 4, btnH - 4);
          }
          ctx.font = `bold ${this.FONT_SZ}px ScummFont, monospace`;
          ctx.fillStyle = active ? COL.TEXT_SELECTED : COL.TEXT_NORMAL;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(opt, bx + btnW / 2, rowY + rowH / 2, btnW - 6);
        });
      } else if (sec.kind === 'toggle') {
        const toggleW = Math.min(100, mW - 130);
        const toggleX = mX + 108;
        const toggleY = rowY + Math.floor((rowH - btnH) / 2);
        this.drawBeveledRect(ctx, toggleX, toggleY, toggleW, btnH, COL.BTN_BG);
        if (sec.active) {
          ctx.strokeStyle = COL.TEXT_SELECTED;
          ctx.lineWidth = 2;
          ctx.strokeRect(toggleX + 2, toggleY + 2, toggleW - 4, btnH - 4);
        }
        ctx.font = `bold ${this.FONT_SZ}px ScummFont, monospace`;
        ctx.fillStyle = sec.active ? COL.TEXT_SELECTED : COL.TEXT_NORMAL;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sec.active ? (sec.onLabel || 'ON') : (sec.offLabel || 'OFF'),
          toggleX + toggleW / 2, rowY + rowH / 2, toggleW - 6);
      } else if (sec.kind === 'action') {
        const actW = Math.min(200, mW - 122);
        const actX = mX + 108;
        const actY = rowY + Math.floor((rowH - btnH) / 2);
        this.drawBeveledRect(ctx, actX, actY, actW, btnH, COL.BTN_BG);
        ctx.font = `bold ${this.FONT_SZ}px ScummFont, monospace`;
        ctx.fillStyle = COL.TEXT_NORMAL;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sec.actionLabel || '', actX + actW / 2, rowY + rowH / 2, actW - 10);
      }
      rowY += rowH;
    });

    // Botón CERRAR inferior
    const okW = 110, okH = 30;
    const okX = mX + (mW - okW) / 2;
    const okY = mY + mH - okH - 8;
    this.drawBeveledRect(ctx, okX, okY, okW, okH, COL.BTN_BG);
    ctx.font = `bold 13px ScummFont, monospace`;
    ctx.fillStyle = COL.TEXT_NORMAL;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('CERRAR', okX + okW / 2, okY + okH / 2);
  }

  // ── Submodal Idiomas ─────────────────────────────────────────────────────
  private getLangModalLayout() {
    const m = this.metrics;
    const W = m.screenW, H = m.screenH;
    const mW = Math.min(500, W * 0.90);
    const mH = Math.min(340, H * 0.92);
    const mX = (W - mW) / 2, mY = (H - mH) / 2;
    const listX = mX + 12;
    const listY = mY + 46;
    const listW = mW - 24;
    const listH = mH - 46 - 46;
    const cols  = mW >= 400 ? 3 : 2;
    const gap   = 6;
    const cellW = Math.floor((listW - 10 - (cols - 1) * gap) / cols);
    const cellH = 32;
    return { W, H, mW, mH, mX, mY, listX, listY, listW, listH, cols, gap, cellW, cellH };
  }

  private drawLanguageModal(ctx: CanvasRenderingContext2D) {
    const { W, H, mW, mH, mX, mY, listX, listY, listW, listH, cols, gap, cellW, cellH } = this.getLangModalLayout();
    const i18n  = I18n.getInstance();
    const langs = i18n.languages;

    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, W, H);
    this.drawBeveledRect(ctx, mX, mY, mW, mH, COL.BG_MENU);

    ctx.fillStyle = COL.TEXT_SELECTED; ctx.font = `bold 15px ScummFont, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('🌐 IDIOMA', mX + mW / 2, mY + 12);
    this.drawCloseBtn(ctx, mX + mW - 42, mY + 8, 34);

    // Área deslizable con clipping
    const rows   = Math.ceil(langs.length / cols);
    const totalH = rows * (cellH + gap);
    const maxS   = Math.max(0, totalH - listH);
    this.langScrollOffset = Math.max(0, Math.min(maxS, this.langScrollOffset));

    ctx.save();
    ctx.beginPath();
    ctx.rect(listX, listY, listW, listH);
    ctx.clip();

    langs.forEach((lang, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx  = listX + col * (cellW + gap);
      const by  = listY + row * (cellH + gap) - this.langScrollOffset;
      if (by + cellH < listY || by > listY + listH) return;

      const active = lang.code === i18n.currentLocale;
      this.drawBeveledRect(ctx, bx, by, cellW, cellH, COL.BTN_BG);
      if (active) {
        ctx.strokeStyle = COL.TEXT_SELECTED;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 2, by + 2, cellW - 4, cellH - 4);
      }
      ctx.font = `bold ${Math.max(10, this.FONT_SZ)}px ScummFont, monospace`;
      ctx.fillStyle = active ? COL.TEXT_SELECTED : COL.TEXT_NORMAL;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lang.name, bx + cellW / 2, by + cellH / 2, cellW - 10);
    });
    ctx.restore();

    // Barra de scroll si hay overflow
    if (maxS > 0) {
      const trackX = listX + listW - 6;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(trackX, listY, 4, listH);
      const thumbH = Math.max(24, Math.floor((listH / totalH) * listH));
      const thumbY = listY + Math.floor((this.langScrollOffset / maxS) * (listH - thumbH));
      ctx.fillStyle = COL.TEXT_NORMAL;
      ctx.fillRect(trackX, thumbY, 4, thumbH);
    }

    // Botón VOLVER inferior
    const okW = 110, okH = 30;
    const okX = mX + (mW - okW) / 2;
    const okY = mY + mH - okH - 8;
    this.drawBeveledRect(ctx, okX, okY, okW, okH, COL.BTN_BG);
    ctx.font = `bold 13px ScummFont, monospace`;
    ctx.fillStyle = COL.TEXT_NORMAL;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('VOLVER', okX + okW / 2, okY + okH / 2);
  }

  private getSavesModalRect() {
    const m = this.metrics;
    const W = m.screenW, H = m.screenH;
    const mW = Math.min(480, W * 0.88);
    const mH = Math.min(310, H * 0.88);
    const mX = (W - mW) / 2, mY = (H - mH) / 2;
    return { W, H, mW, mH, mX, mY };
  }

  private drawSavesModal(ctx: CanvasRenderingContext2D) {
    const { W, H, mW, mH, mX, mY } = this.getSavesModalRect();

    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, W, H);
    this.drawBeveledRect(ctx, mX, mY, mW, mH, COL.BG_MENU);

    ctx.fillStyle = COL.TEXT_SELECTED; ctx.font = `bold 15px ScummFont, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('💾 PARTIDAS', mX + mW / 2, mY + 10);
    this.drawCloseBtn(ctx, mX + mW - 42, mY + 8, 34);

    const listY   = mY + 46;
    const footerH = 44;
    const rowH    = Math.floor((mH - 52 - footerH) / this.MAX_SAVE_SLOTS);
    const btnH    = Math.max(22, Math.min(28, rowH - 6));
    const padX    = 10;
    const delW    = 26;
    const actW    = Math.min(64, Math.floor(mW * 0.15));
    const gap     = 4;

    for (let i = 0; i < this.MAX_SAVE_SLOTS; i++) {
      const slot = this.saveSlots[i] ?? null;
      const ry   = listY + i * rowH;
      const by   = ry + Math.floor((rowH - btnH) / 2);

      // Fondo sutil de fila
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(mX + padX, ry + 2, mW - padX * 2, rowH - 4);

      const rightBtnsW = actW + (slot ? gap + actW + gap + delW : 0);
      const infoW      = mW - padX * 2 - rightBtnsW - 10;

      // Texto de la ranura
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (slot) {
        const sceneTitle = slot.sceneName || slot.sceneId;
        ctx.font = `bold ${Math.max(10, this.FONT_SZ)}px ScummFont, monospace`;
        ctx.fillStyle = COL.TEXT_SELECTED;
        ctx.fillText(`#${i + 1} ${sceneTitle}`, mX + padX + 6, ry + rowH * 0.34, infoW);

        ctx.font = `${Math.max(9, this.FONT_SZ - 2)}px ScummFont, monospace`;
        ctx.fillStyle = COL.TEXT_NORMAL;
        ctx.fillText(slot.date, mX + padX + 6, ry + rowH * 0.72, infoW);
      } else {
        ctx.font = `${Math.max(10, this.FONT_SZ)}px ScummFont, monospace`;
        ctx.fillStyle = '#999988';
        ctx.fillText(`#${i + 1} — Vacío —`, mX + padX + 6, ry + rowH / 2, infoW);
      }

      // Botones a la derecha: GUARDAR | CARGAR | ✕
      let bx = mX + mW - padX - (slot ? delW + gap + actW + gap + actW : actW);

      this.drawBeveledRect(ctx, bx, by, actW, btnH, COL.BTN_BG);
      ctx.font = `bold ${Math.max(9, this.FONT_SZ - 1)}px ScummFont, monospace`;
      ctx.fillStyle = COL.TEXT_NORMAL;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GUARDAR', bx + actW / 2, by + btnH / 2, actW - 4);

      if (slot) {
        bx += actW + gap;
        this.drawBeveledRect(ctx, bx, by, actW, btnH, COL.BTN_BG);
        ctx.fillStyle = COL.TEXT_SELECTED;
        ctx.fillText('CARGAR', bx + actW / 2, by + btnH / 2, actW - 4);

        bx += actW + gap;
        this.drawBeveledRect(ctx, bx, by, delW, btnH, '#882222');
        ctx.fillStyle = '#ffffff';
        ctx.fillText('✕', bx + delW / 2, by + btnH / 2);
      }
    }

    // Mensaje de estado y botón CERRAR
    if (this.saveStatusMsg) {
      ctx.font = `bold 11px ScummFont, monospace`;
      ctx.fillStyle = COL.TEXT_NORMAL;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.saveStatusMsg, mX + padX + 4, mY + mH - 23, mW - 140);
    }

    const okW = 104, okH = 28;
    const okX = this.saveStatusMsg ? mX + mW - okW - padX : mX + (mW - okW) / 2;
    const okY = mY + mH - okH - 8;
    this.drawBeveledRect(ctx, okX, okY, okW, okH, COL.BTN_BG);
    ctx.font = `bold 12px ScummFont, monospace`;
    ctx.fillStyle = COL.TEXT_NORMAL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CERRAR', okX + okW / 2, okY + okH / 2);
  }

  private drawCloseBtn(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    this.drawBeveledRect(ctx, x, y, size, size, '#aa2222');
    ctx.fillStyle = '#ffffff'; ctx.font = `bold ${Math.floor(size * 0.55)}px monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✕', x + size / 2, y + size / 2);
  }

  // ── Handle touch en paneles ──────────────────────────────────────────────
  /**
   * phyX, phyY en coordenadas físicas de pantalla.
   * Devuelve true si el tap fue consumido.
   */
  public handleTap(phyX: number, phyY: number): boolean {
    const m = this.metrics;

    // Modales absorben todo (submodal de idiomas tiene prioridad sobre configuración)
    if (this.languageOpen) { this.handleLanguageTap(phyX, phyY); return true; }
    if (this.settingsOpen) { this.handleSettingsTap(phyX, phyY); return true; }
    if (this.savesOpen)    { this.handleSavesTap(phyX, phyY);    return true; }

    // Panel izquierdo
    if (phyX < m.panelW) {
      if (phyY < this.HEADER_H) { this.settingsOpen = true; return true; }
      const areaY   = this.HEADER_H + 2;
      const relY    = phyY - areaY + this.verbScrollOffset;
      const idx     = Math.floor(relY / (this.BTN_H + this.BTN_GAP));
      if (idx >= 0 && idx < VERBS_DEFAULT.length) {
        const clickedVerb = VERBS_DEFAULT[idx].id;
        this.activeVerb   = this.activeVerb === clickedVerb ? 'WALK' : clickedVerb;
        this.selectedItem = null;
      }
      return true;
    }

    // Panel derecho (2 objetos por fila)
    const rightX = m.panelW + m.physicalW;
    if (phyX >= rightX) {
      if (phyY < this.HEADER_H) { this.openSavesModal(); return true; }
      const areaY = this.HEADER_H + 2;
      const step  = this.INV_SIZE + this.INV_GAP;
      const relX  = phyX - (rightX + this.INV_PAD);
      const relY  = phyY - areaY + this.invScrollOffset;
      const col   = Math.floor(relX / step);
      const row   = Math.floor(relY / step);
      if (col >= 0 && col < this.INV_COLS && row >= 0) {
        const idx = row * this.INV_COLS + col;
        if (idx >= 0 && idx < this.inventory.length) {
          const item = this.inventory[idx];

          // Abrir mapa si se usa/abre/mira el objeto mapa
          if (item.id === 'mapa' &&
              (this.activeVerb === 'USE' || this.activeVerb === 'OPEN' || this.activeVerb === 'LOOK AT')) {
            this.onOpenMap?.();
            this.resetAction();
            return true;
          }

          // Combinar dos objetos con USAR (crafting)
          if (this.activeVerb === 'USE' && this.selectedItem && this.selectedItem.id !== item.id) {
            this.onCraftItems?.(this.selectedItem, item);
            this.resetAction();
            return true;
          }

          // Mirar objeto directamente con MIRAR
          if (this.activeVerb === 'LOOK AT') {
            this.onExamineItem?.(item);
            this.resetAction();
            return true;
          }

          // Seleccionar o deseleccionar objeto
          if (this.activeVerb === 'WALK') {
            this.activeVerb = 'LOOK AT';
            this.selectedItem = item;
          } else {
            this.selectedItem = this.selectedItem?.id === item.id ? null : item;
          }
        }
      }
      return true;
    }

    // Diálogo superpuesto sobre el canvas
    if (this.isDialogueActive) {
      const offY   = m.offsetY ?? 0;
      const DIA_H  = Math.min(200, Math.floor(m.physicalH * 0.38));
      const diaY   = offY + m.physicalH - DIA_H;
      if (phyY >= diaY && phyY <= offY + m.physicalH) {
        const optH = Math.floor((DIA_H - 8) / this.DIA_MAX_VISIBLE);
        const idx  = Math.floor((phyY - diaY - 4) / optH);
        const gi   = this.dialogScroll + idx;
        if (gi >= 0 && gi < this.dialogueOptions.length) {
          this.onSelectDialogueOption?.(this.dialogueOptions[gi]);
        }
        return true;
      }
    }

    return false;
  }

  /** Actualiza el estado hover/pressed de las opciones de diálogo */
  public handlePointerMove(phyX: number, phyY: number) {
    if (!this.isDialogueActive) {
      this.hoveredDialogueIdx = null;
      return;
    }
    const m     = this.metrics;
    const offY  = m.offsetY ?? 0;
    const DIA_H = Math.min(200, Math.floor(m.physicalH * 0.38));
    const diaY  = offY + m.physicalH - DIA_H;
    if (phyX >= m.panelW && phyX < m.panelW + m.physicalW &&
        phyY >= diaY && phyY <= offY + m.physicalH) {
      const optH = Math.floor((DIA_H - 8) / this.DIA_MAX_VISIBLE);
      const idx  = Math.floor((phyY - diaY - 4) / optH);
      const gi   = this.dialogScroll + idx;
      this.hoveredDialogueIdx = (gi >= 0 && gi < this.dialogueOptions.length) ? gi : null;
    } else {
      this.hoveredDialogueIdx = null;
    }
  }

  public clearPointerHover() {
    this.hoveredDialogueIdx = null;
  }

  /** Scroll en paneles laterales o submodal de idiomas */
  public scrollPanel(phyX: number, deltaY: number) {
    if (this.languageOpen) {
      const { listH, cols, gap, cellH } = this.getLangModalLayout();
      const rows   = Math.ceil(I18n.getInstance().languages.length / cols);
      const totalH = rows * (cellH + gap);
      const maxS   = Math.max(0, totalH - listH);
      this.langScrollOffset = Math.max(0, Math.min(maxS, this.langScrollOffset + deltaY));
      return;
    }
    const m = this.metrics;
    if (phyX < m.panelW) {
      const totalH = VERBS_DEFAULT.length * (this.BTN_H + this.BTN_GAP);
      const areaH  = m.screenH - this.HEADER_H - 2;
      const maxS   = Math.max(0, totalH - areaH);
      this.verbScrollOffset = Math.max(0, Math.min(maxS, this.verbScrollOffset + deltaY));
    } else if (phyX >= m.panelW + m.physicalW) {
      const rows   = Math.ceil(this.inventory.length / this.INV_COLS);
      const totalH = rows * (this.INV_SIZE + this.INV_GAP);
      const areaH  = m.screenH - this.HEADER_H - 2;
      const maxS   = Math.max(0, totalH - areaH);
      this.invScrollOffset = Math.max(0, Math.min(maxS, this.invScrollOffset + deltaY));
    }
  }

  private handleSettingsTap(phyX: number, phyY: number) {
    const { mW, mH, mX, mY } = this.getModalRect();

    // Tocar fuera del modal lo cierra (light dismiss)
    if (phyX < mX || phyX > mX + mW || phyY < mY || phyY > mY + mH) {
      this.settingsOpen = false; return;
    }

    // Botón X (área táctil generosa)
    if (phyX >= mX + mW - 48 && phyY <= mY + 48) {
      this.settingsOpen = false; return;
    }

    // Botón CERRAR inferior
    const okW = 110, okH = 30;
    const okX = mX + (mW - okW) / 2;
    const okY = mY + mH - okH - 8;
    if (phyX >= okX && phyX <= okX + okW && phyY >= okY && phyY <= okY + okH) {
      this.settingsOpen = false; return;
    }

    const sections: Array<{
      kind: 'multi' | 'toggle' | 'action';
      key?: string;
      opts?: string[];
      toggleType?: 'sound' | 'help';
    }> = [
      { kind: 'multi',  key: 'NARRATION_STYLE', opts: ['LUCAS','SIERRA','SUBTITLE'] },
      { kind: 'multi',  key: 'TEXT_SIZE',       opts: ['SMALL','MEDIUM','LARGE'] },
      { kind: 'multi',  key: 'TEXT_SPEED',      opts: ['SLOW','NORMAL','FAST','INSTANT'] },
      { kind: 'toggle', toggleType: 'sound' },
      { kind: 'toggle', toggleType: 'help' },
      { kind: 'action' },
    ];
    let rowY = mY + 46;
    const footerH = 42;
    const rowH = Math.floor((mH - 50 - footerH) / sections.length);
    const btnH = Math.max(22, Math.min(28, rowH - 6));
    sections.forEach(sec => {
      if (sec.kind === 'multi' && sec.opts && sec.key) {
        const usableW = mW - 122;
        const gap     = 6;
        const btnW    = Math.min(72, Math.floor((usableW - (sec.opts.length - 1) * gap) / sec.opts.length));
        const btnY    = rowY + Math.floor((rowH - btnH) / 2);
        sec.opts.forEach((opt, i) => {
          const bx = mX + 108 + i * (btnW + gap);
          if (phyX >= bx && phyX <= bx + btnW && phyY >= btnY && phyY <= btnY + btnH) {
            (CONFIG as any)[sec.key!] = opt;
            this.saveSettings();
          }
        });
      } else if (sec.kind === 'toggle') {
        const toggleW = Math.min(100, mW - 130);
        const toggleX = mX + 108;
        const toggleY = rowY + Math.floor((rowH - btnH) / 2);
        if (phyX >= toggleX && phyX <= toggleX + toggleW && phyY >= toggleY && phyY <= toggleY + btnH) {
          if (sec.toggleType === 'sound') {
            const audio = AudioSystem.getInstance();
            audio.setEnabled(!audio.isSoundEnabled());
            this.saveSettings();
          } else if (sec.toggleType === 'help') {
            this.onToggleHelp?.();
          }
        }
      } else if (sec.kind === 'action') {
        const actW = Math.min(200, mW - 122);
        const actX = mX + 108;
        const actY = rowY + Math.floor((rowH - btnH) / 2);
        if (phyX >= actX && phyX <= actX + actW && phyY >= actY && phyY <= actY + btnH) {
          this.langScrollOffset = 0;
          this.languageOpen = true;
        }
      }
      rowY += rowH;
    });
  }

  private handleLanguageTap(phyX: number, phyY: number) {
    const { mW, mH, mX, mY, listX, listY, listW, listH, cols, gap, cellW, cellH } = this.getLangModalLayout();

    // Tocar fuera del modal lo cierra
    if (phyX < mX || phyX > mX + mW || phyY < mY || phyY > mY + mH) {
      this.languageOpen = false; return;
    }
    // Botón X
    if (phyX >= mX + mW - 48 && phyY <= mY + 48) {
      this.languageOpen = false; return;
    }
    // Botón VOLVER inferior
    const okW = 110, okH = 30;
    const okX = mX + (mW - okW) / 2;
    const okY = mY + mH - okH - 8;
    if (phyX >= okX && phyX <= okX + okW && phyY >= okY && phyY <= okY + okH) {
      this.languageOpen = false; return;
    }

    // Rejilla de idiomas
    if (phyX >= listX && phyX <= listX + listW && phyY >= listY && phyY <= listY + listH) {
      const relX = phyX - listX;
      const relY = phyY - listY + this.langScrollOffset;
      const col  = Math.floor(relX / (cellW + gap));
      const row  = Math.floor(relY / (cellH + gap));
      if (col >= 0 && col < cols && row >= 0) {
        const inCellX = relX - col * (cellW + gap);
        const inCellY = relY - row * (cellH + gap);
        if (inCellX <= cellW && inCellY <= cellH) {
          const idx   = row * cols + col;
          const langs = I18n.getInstance().languages;
          if (idx >= 0 && idx < langs.length) {
            I18n.getInstance().setLocale(langs[idx].code);
            this.languageOpen = false;
          }
        }
      }
    }
  }

  private handleSavesTap(phyX: number, phyY: number) {
    const { mW, mH, mX, mY } = this.getSavesModalRect();
    if (phyX < mX || phyX > mX + mW || phyY < mY || phyY > mY + mH) {
      this.savesOpen = false; return;
    }
    if (phyX >= mX + mW - 48 && phyY <= mY + 48) {
      this.savesOpen = false; return;
    }

    const padX = 10;
    const okW = 104, okH = 28;
    const okX = this.saveStatusMsg ? mX + mW - okW - padX : mX + (mW - okW) / 2;
    const okY = mY + mH - okH - 8;
    if (phyX >= okX && phyX <= okX + okW && phyY >= okY && phyY <= okY + okH) {
      this.savesOpen = false; return;
    }

    const listY   = mY + 46;
    const footerH = 44;
    const rowH    = Math.floor((mH - 52 - footerH) / this.MAX_SAVE_SLOTS);
    const btnH    = Math.max(22, Math.min(28, rowH - 6));
    const delW    = 26;
    const actW    = Math.min(64, Math.floor(mW * 0.15));
    const gap     = 4;

    for (let i = 0; i < this.MAX_SAVE_SLOTS; i++) {
      const slot = this.saveSlots[i] ?? null;
      const ry   = listY + i * rowH;
      const by   = ry + Math.floor((rowH - btnH) / 2);
      if (phyY < by || phyY > by + btnH) continue;

      let bx = mX + mW - padX - (slot ? delW + gap + actW + gap + actW : actW);

      // GUARDAR
      if (phyX >= bx && phyX <= bx + actW) {
        const ok = this.onSaveSlot ? this.onSaveSlot(i) : false;
        if (ok) {
          this.refreshSaveSlots();
          this.saveStatusMsg = `Guardado en #${i + 1}`;
        } else {
          this.saveStatusMsg = 'Inicia partida para guardar';
        }
        return;
      }

      if (slot) {
        // CARGAR
        bx += actW + gap;
        if (phyX >= bx && phyX <= bx + actW) {
          this.savesOpen = false;
          this.onLoadSlot?.(i);
          return;
        }

        // ELIMINAR
        bx += actW + gap;
        if (phyX >= bx && phyX <= bx + delW) {
          SaveSystem.deleteSlot(i);
          this.refreshSaveSlots();
          this.saveStatusMsg = `Ranura #${i + 1} borrada`;
          return;
        }
      }
    }
  }

  private loadSettings() {
    try {
      const raw = localStorage.getItem('pycapge_settings');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.NARRATION_STYLE) CONFIG.NARRATION_STYLE = data.NARRATION_STYLE;
      if (data.TEXT_SIZE)       CONFIG.TEXT_SIZE       = data.TEXT_SIZE;
      if (data.TEXT_SPEED)      CONFIG.TEXT_SPEED      = data.TEXT_SPEED;
      if (typeof data.SOUND_ENABLED === 'boolean') {
        AudioSystem.getInstance().setEnabled(data.SOUND_ENABLED);
      }
    } catch {}
  }

  private saveSettings() {
    try {
      localStorage.setItem('pycapge_settings', JSON.stringify({
        NARRATION_STYLE: CONFIG.NARRATION_STYLE,
        TEXT_SIZE:       CONFIG.TEXT_SIZE,
        TEXT_SPEED:      CONFIG.TEXT_SPEED,
        SOUND_ENABLED:   AudioSystem.getInstance().isSoundEnabled(),
      }));
    } catch {}
  }
}
