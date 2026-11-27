import { CONFIG, VERBS_DEFAULT } from '../config';
import { DialogueOption, InventoryItem, Point, VerbDefinition, VerbType } from '../types';
import { ResourceManager, assetUrl } from '../engine/ResourceManager';
import { I18n } from '../engine/I18n';

// Paleta EXACTA de la versión Python (engine/classes.py -> VERB_STYLE)
const COL = {
  BG_MENU: '#555544',      // rgb(85, 85, 68)
  BTN_BG: '#444444',       // rgb(68, 68, 68)
  BORDER_LIGHT: '#666666', // rgb(102, 102, 102)
  BORDER_DARK: '#222222',  // rgb(34, 34, 34)
  TEXT_NORMAL: '#ffffaa',  // rgb(255, 255, 170)
  TEXT_HOVER: '#ff6464',   // rgb(255, 100, 100)
  TEXT_SELECTED: '#ffffff' // rgb(255, 255, 255)
};

export class VerbBar {
  public activeVerb: VerbType = 'WALK';
  public hoveredVerb: VerbType | null = null;
  public selectedItem: InventoryItem | null = null;
  public hoveredItem: InventoryItem | null = null;
  public hoveredHotspotLabel: string | null = null;
  public suggestedVerb: VerbType | null = null;

  public inventory: InventoryItem[] = [];
  public inventoryScroll: number = 0;

  // Posición del ratón (para hover de las flechas de scroll)
  private mousePos: Point = { x: -1, y: -1 };

  // Modo Diálogo
  public isDialogueActive: boolean = false;
  public dialogueOptions: DialogueOption[] = [];
  public hoveredDialogueIdx: number | null = null;
  public onSelectDialogueOption?: (option: DialogueOption) => void;
  public onCraftItems?: (itemA: InventoryItem, itemB: InventoryItem) => void;
  public onExamineItem?: (item: InventoryItem) => void;

  // ════════════════════════════════════════════════════════════════════════
  //  GEOMETRÍA (EXACTA COMO PYTHON)
  //  UI total = 188px = 40 (línea acción) + 128 (verbos/inv) + 20 (margen)
  // ════════════════════════════════════════════════════════════════════════
  private readonly uiY: number = CONFIG.GAME_AREA_HEIGHT;               // 450
  private readonly actionLineHeight: number = 40;                       // 450..490
  private readonly menuY: number = this.uiY + this.actionLineHeight;    // 490
  private readonly menuHeight: number = 128;                            // 490..618
  private readonly bottomMargin: number = 20;                           // 618..638

  // Botones de verbos: sx=10, sy=rect.y+8, w=88, h=36, pad=6, rejilla 3x3
  private readonly VBTN_W = 88;
  private readonly VBTN_H = 36;
  private readonly VBTN_PAD = 6;
  private readonly VBTN_START_X = 10;
  private readonly VBTN_START_Y = this.menuY + 8;                       // 498

  // Inventario: Python -> arrow 40px en x=294, slots 58px, 7 columnas x 2 filas
  private readonly INV_SLOT_SIZE = 58;
  private readonly ARROW_SIZE = 40;
  private readonly VERB_BLOCK_HEIGHT = 120;
  private readonly VERB_MENU_END_X = 10 + (3 * (88 + 6)) - 6;           // 286
  private readonly ARROW_X = this.VERB_MENU_END_X + 8;                  // 294
  private readonly INV_START_X = this.ARROW_X + this.ARROW_SIZE + 8;    // 342
  private readonly INV_START_Y = this.menuY + 8;                        // 498
  private readonly INV_COLS = 7;
  private readonly INV_ROWS = 2;
  private readonly INV_PADDING = 7;                                     // calculado en Python
  private readonly itemsPerPage: number = this.INV_COLS * this.INV_ROWS; // 14

  // Diálogo (EXACTO como DialogueSystem de Python): banda del menú, 3 filas visibles
  private dialogueScroll: number = 0;
  private readonly DIA_AREA_Y = this.menuY + 5;                          // 495
  private readonly DIA_AREA_H = this.menuHeight - 10;                    // 118
  private readonly DIA_SIDE_MARGIN = 20;
  private readonly DIA_ARROW_SIZE = 30;
  private readonly DIA_GAP_ARROW = 10;
  private readonly DIA_MAX_VISIBLE = 3;
  private readonly DIA_VERTICAL_MARGIN = 8;
  private readonly DIA_PADDING = 6;

  constructor() {
    this.activeVerb = 'WALK';
  }

  // ════════════════════════════════════════════════════════════════════════
  //  API INVENTARIO / ACCIÓN
  // ════════════════════════════════════════════════════════════════════════
  public setDialogue(options: DialogueOption[], callback: (opt: DialogueOption) => void) {
    this.isDialogueActive = true;
    this.dialogueOptions = options;
    this.onSelectDialogueOption = callback;
    this.hoveredDialogueIdx = null;
    this.dialogueScroll = 0;
  }

  public endDialogue() {
    this.isDialogueActive = false;
    this.dialogueOptions = [];
    this.onSelectDialogueOption = undefined;
    this.hoveredDialogueIdx = null;
    this.dialogueScroll = 0;
    this.resetAction();
  }

  /** Scroll con rueda del ratón en opciones de diálogo */
  public handleWheel(deltaY: number): boolean {
    if (!this.isDialogueActive) return false;
    const maxScroll = Math.max(0, this.dialogueOptions.length - this.DIA_MAX_VISIBLE);
    if (maxScroll === 0) return false;
    if (deltaY > 0 && this.dialogueScroll < maxScroll) {
      this.dialogueScroll++;
      return true;
    } else if (deltaY < 0 && this.dialogueScroll > 0) {
      this.dialogueScroll--;
      return true;
    }
    return false;
  }

  public addItem(item: InventoryItem) {
    if (!this.inventory.find(i => i.id === item.id)) {
      this.inventory.push(item);
      // Precarga de la imagen del objeto (carpeta "objects" como en Python)
      if (item.imageFile) {
        ResourceManager.getInstance()
          .loadImage(assetUrl(`assets/objects/${item.imageFile}`))
          .catch(() => {});
      }
    }
  }

  public removeItem(itemId: string) {
    this.inventory = this.inventory.filter(i => i.id !== itemId);
    if (this.selectedItem?.id === itemId) {
      this.selectedItem = null;
      this.activeVerb = 'WALK';
    }
    if (this.inventoryScroll > 0 && this.inventoryScroll >= this.inventory.length) {
      this.inventoryScroll = Math.max(0, this.inventory.length - this.itemsPerPage);
    }
  }

  public hasItem(itemId: string): boolean {
    return this.inventory.some(i => i.id === itemId);
  }

  public resetAction() {
    this.activeVerb = 'WALK';
    this.selectedItem = null;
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

  // ════════════════════════════════════════════════════════════════════════
  //  ENTRADA (CLICK / HOVER)
  // ════════════════════════════════════════════════════════════════════════
  public handleClick(mousePos: Point): boolean {
    const { x, y } = mousePos;
    if (y < this.uiY) return false;

    // 1. Clic en opciones de Diálogo
    if (this.isDialogueActive) {
      const maxScroll = Math.max(0, this.dialogueOptions.length - this.DIA_MAX_VISIBLE);
      if (this.dialogueScroll > 0 && this.isClickOnDialogueScrollUp(x, y)) {
        this.dialogueScroll--;
        return true;
      }
      if (this.dialogueScroll < maxScroll && this.isClickOnDialogueScrollDown(x, y)) {
        this.dialogueScroll++;
        return true;
      }
      const idx = this.getDialogueOptionAtPos(x, y);
      if (idx !== null && this.dialogueOptions[idx]) {
        this.onSelectDialogueOption?.(this.dialogueOptions[idx]);
        return true;
      }
      return true;
    }

    // 2. Clic en los Verbos (toggle: reclicar el activo lo deselecciona -> WALK)
    const verb = this.getVerbAtPos(x, y);
    if (verb) {
      if (this.activeVerb === verb.id) {
        this.activeVerb = 'WALK';
      } else {
        this.activeVerb = verb.id;
      }
      this.selectedItem = null;
      return true;
    }

    // 3. Clic en el Inventario (selección o Crafting)
    const invItem = this.getInventoryItemAtPos(x, y);
    if (invItem) {
      if (this.activeVerb === 'USE' && this.selectedItem && this.selectedItem.id !== invItem.id) {
        // Combinar dos items en inventario (Crafting)
        this.onCraftItems?.(this.selectedItem, invItem);
        this.resetAction();
        return true;
      } else if (this.activeVerb === 'LOOK AT') {
        // Mirar objeto directamente
        this.onExamineItem?.(invItem);
        this.resetAction();
        return true;
      } else if (this.activeVerb === 'USE' && !this.selectedItem) {
        this.selectedItem = invItem;
      } else if (this.activeVerb === 'WALK') {
        this.activeVerb = 'LOOK AT';
        this.selectedItem = invItem;
      } else {
        this.selectedItem = invItem;
      }
      return true;
    }

    // 4. Flechas de scroll de inventario (salto de una fila = 7 slots, como Python)
    if (this.isClickOnScrollUp(x, y)) {
      if (this.inventoryScroll > 0) this.inventoryScroll = Math.max(0, this.inventoryScroll - this.INV_COLS);
      return true;
    }
    if (this.isClickOnScrollDown(x, y)) {
      const maxScroll = Math.max(0, this.inventory.length - this.itemsPerPage);
      if (this.inventoryScroll < maxScroll) {
        this.inventoryScroll = Math.min(maxScroll, this.inventoryScroll + this.INV_COLS);
      }
      return true;
    }

    return true;
  }

  public handleRightClick(mousePos: Point): boolean {
    const { x, y } = mousePos;
    if (y >= this.uiY) {
      const invItem = this.getInventoryItemAtPos(x, y);
      if (invItem) {
        this.onExamineItem?.(invItem);
        this.resetAction();
        return true;
      }
    }
    this.resetAction();
    return false;
  }

  public handleMouseMove(mousePos: Point) {
    const { x, y } = mousePos;
    this.mousePos = { x, y };

    if (y < this.uiY) {
      this.hoveredVerb = null;
      this.hoveredItem = null;
      this.hoveredDialogueIdx = null;
      return;
    }

    if (this.isDialogueActive) {
      this.hoveredDialogueIdx = this.getDialogueOptionAtPos(x, y);
      return;
    }

    const verb = this.getVerbAtPos(x, y);
    this.hoveredVerb = verb ? verb.id : null;

    const item = this.getInventoryItemAtPos(x, y);
    this.hoveredItem = item;
    if (item) {
      this.suggestedVerb = 'LOOK AT';
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  HIT-TESTING
  // ════════════════════════════════════════════════════════════════════════
  private getDialogueOptionAtPos(x: number, y: number): number | null {
    const visibleCount = Math.min(this.DIA_MAX_VISIBLE, this.dialogueOptions.length - this.dialogueScroll);
    for (let i = 0; i < visibleCount; i++) {
      const r = this.getDialogueButtonRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return this.dialogueScroll + i;
      }
    }
    return null;
  }

  private getDialogueArrowX(): number {
    return CONFIG.GAME_WIDTH - this.DIA_SIDE_MARGIN - this.DIA_ARROW_SIZE;
  }

  private isClickOnDialogueScrollUp(x: number, y: number): boolean {
    const ax = this.getDialogueArrowX();
    return x >= ax && x <= ax + this.DIA_ARROW_SIZE &&
           y >= this.DIA_AREA_Y && y <= this.DIA_AREA_Y + this.DIA_ARROW_SIZE;
  }

  private isClickOnDialogueScrollDown(x: number, y: number): boolean {
    const ax = this.getDialogueArrowX();
    const ay = this.DIA_AREA_Y + this.DIA_AREA_H - this.DIA_ARROW_SIZE;
    return x >= ax && x <= ax + this.DIA_ARROW_SIZE &&
           y >= ay && y <= ay + this.DIA_ARROW_SIZE;
  }

  /** Rectángulo de la opción i-ésima visible (geometría exacta de DialogueSystem) */
  private getDialogueButtonRect(i: number): { x: number; y: number; w: number; h: number } {
    const usableHeight = this.DIA_AREA_H - 2 * this.DIA_VERTICAL_MARGIN;   // 102
    const totalGap = this.DIA_PADDING * (this.DIA_MAX_VISIBLE - 1);        // 12
    const btnH = Math.max(24, Math.floor((usableHeight - totalGap) / this.DIA_MAX_VISIBLE)); // 30
    const btnW = (CONFIG.GAME_WIDTH - 2 * this.DIA_SIDE_MARGIN) - this.DIA_ARROW_SIZE - this.DIA_GAP_ARROW; // 720
    const x = this.DIA_SIDE_MARGIN;                                        // 20
    const y = this.DIA_AREA_Y + this.DIA_VERTICAL_MARGIN + i * (btnH + this.DIA_PADDING); // 503 + i*36
    return { x, y, w: btnW, h: btnH };
  }

  private getVerbAtPos(x: number, y: number): VerbDefinition | null {
    for (const v of VERBS_DEFAULT) {
      const vx = this.VBTN_START_X + v.gridCol * (this.VBTN_W + this.VBTN_PAD);
      const vy = this.VBTN_START_Y + v.gridRow * (this.VBTN_H + this.VBTN_PAD);

      if (x >= vx && x <= vx + this.VBTN_W &&
          y >= vy && y <= vy + this.VBTN_H) {
        return v;
      }
    }
    return null;
  }

  private getInventoryItemAtPos(x: number, y: number): InventoryItem | null {
    const visibleItems = this.inventory.slice(this.inventoryScroll, this.inventoryScroll + this.itemsPerPage);

    for (let i = 0; i < visibleItems.length; i++) {
      const col = i % this.INV_COLS;
      const row = Math.floor(i / this.INV_COLS);
      const ix = this.INV_START_X + col * (this.INV_SLOT_SIZE + this.INV_PADDING);
      const iy = this.INV_START_Y + row * (this.INV_SLOT_SIZE + 4);

      if (x >= ix && x <= ix + this.INV_SLOT_SIZE && y >= iy && y <= iy + this.INV_SLOT_SIZE) {
        return visibleItems[i];
      }
    }
    return null;
  }

  private isClickOnScrollUp(x: number, y: number): boolean {
    return x >= this.ARROW_X && x <= this.ARROW_X + this.ARROW_SIZE &&
           y >= this.INV_START_Y && y <= this.INV_START_Y + this.ARROW_SIZE;
  }

  private isClickOnScrollDown(x: number, y: number): boolean {
    const downY = this.INV_START_Y + this.VERB_BLOCK_HEIGHT - this.ARROW_SIZE;
    return x >= this.ARROW_X && x <= this.ARROW_X + this.ARROW_SIZE &&
           y >= downY && y <= downY + this.ARROW_SIZE;
  }

  // ════════════════════════════════════════════════════════════════════════
  //  DIBUJADO
  // ════════════════════════════════════════════════════════════════════════
  public draw(ctx: CanvasRenderingContext2D) {
    // ── 1. Línea de acción (CAJA NEGRA + texto blanco centrado, como TextBox de Python) ──
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, this.uiY, CONFIG.GAME_WIDTH, this.actionLineHeight);

    const sentence = this.getActionSentence();
    if (sentence) {
      ctx.save();
      ctx.font = 'bold 18px ScummFont, monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sentence, CONFIG.GAME_WIDTH / 2, this.uiY + this.actionLineHeight / 2);
      ctx.restore();
    }

    // ── 2. Fondo del panel de verbos/inventario (BG_MENU oliva) ──
    ctx.fillStyle = COL.BG_MENU;
    ctx.fillRect(0, this.menuY, CONFIG.GAME_WIDTH, this.menuHeight);

    // Borde biselado superior (luz)
    ctx.strokeStyle = COL.BORDER_LIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, this.menuY);
    ctx.lineTo(CONFIG.GAME_WIDTH, this.menuY);
    ctx.stroke();

    // ── 3. Barra decorativa inferior (20px BG_MENU) ──
    ctx.fillStyle = COL.BG_MENU;
    ctx.fillRect(0, CONFIG.GAME_HEIGHT - this.bottomMargin, CONFIG.GAME_WIDTH, this.bottomMargin);

    // ── MODO DIÁLOGO: renderizar opciones y salir ──
    if (this.isDialogueActive) {
      this.drawDialogue(ctx);
      return;
    }

    // ── 4. Botones de verbos (biselados 3D) ──
    const hasSelectedVerb = this.activeVerb !== 'WALK';
    for (const v of VERBS_DEFAULT) {
      const x = this.VBTN_START_X + v.gridCol * (this.VBTN_W + this.VBTN_PAD);
      const y = this.VBTN_START_Y + v.gridRow * (this.VBTN_H + this.VBTN_PAD);

      // Color EXACTO Python: seleccionado > hover > sugerido > normal
      let color: string = COL.TEXT_NORMAL;
      const isSelected = this.activeVerb === v.id;
      const isHovered = this.hoveredVerb === v.id;
      const isSuggested = !hasSelectedVerb && !this.selectedItem && this.suggestedVerb === v.id;

      if (isSelected || isHovered) {
        color = COL.TEXT_SELECTED;
      } else if (isSuggested) {
        color = COL.TEXT_HOVER;
      }

      this.drawBeveledButton(ctx, x, y, this.VBTN_W, this.VBTN_H);
      const label = I18n.getInstance().getVerbLabel(v.id);
      this.drawVerbLabel(ctx, label, x, y, this.VBTN_W, this.VBTN_H, color);
    }

    // ── 5. Inventario (slots 58x58 con bordes biselados) ──
    const visibleItems = this.inventory.slice(this.inventoryScroll, this.inventoryScroll + this.itemsPerPage);
    for (let i = 0; i < this.itemsPerPage; i++) {
      const col = i % this.INV_COLS;
      const row = Math.floor(i / this.INV_COLS);
      const ix = this.INV_START_X + col * (this.INV_SLOT_SIZE + this.INV_PADDING);
      const iy = this.INV_START_Y + row * (this.INV_SLOT_SIZE + 4);

      // Slot gráfico (relleno + bisel, igual que InventorySlot de Python)
      ctx.fillStyle = COL.BTN_BG;
      ctx.fillRect(ix, iy, this.INV_SLOT_SIZE, this.INV_SLOT_SIZE);

      ctx.lineWidth = 2;
      ctx.strokeStyle = COL.BORDER_LIGHT;
      ctx.beginPath();
      ctx.moveTo(ix, iy + this.INV_SLOT_SIZE);
      ctx.lineTo(ix, iy);
      ctx.lineTo(ix + this.INV_SLOT_SIZE, iy);
      ctx.stroke();

      ctx.strokeStyle = COL.BORDER_DARK;
      ctx.beginPath();
      ctx.moveTo(ix + this.INV_SLOT_SIZE, iy);
      ctx.lineTo(ix + this.INV_SLOT_SIZE, iy + this.INV_SLOT_SIZE);
      ctx.lineTo(ix, iy + this.INV_SLOT_SIZE);
      ctx.stroke();

      const item = visibleItems[i];
      if (item) {
        // Borde de selección (objeto activo)
        if (this.selectedItem?.id === item.id) {
          ctx.strokeStyle = COL.TEXT_SELECTED;
          ctx.lineWidth = 2;
          ctx.strokeRect(ix + 2, iy + 2, this.INV_SLOT_SIZE - 4, this.INV_SLOT_SIZE - 4);
        }

        // Imagen del item (carpeta "objects" como Python: RES_MANAGER.get_image(f, "objects'))
        const img = ResourceManager.getInstance().getImageSync(assetUrl(`assets/objects/${item.imageFile}`));
        if (img) {
          const maxDim = this.INV_SLOT_SIZE - 6;
          const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
          const dw = img.width * scale;
          const dh = img.height * scale;
          const dx = ix + (this.INV_SLOT_SIZE - dw) / 2;
          const dy = iy + (this.INV_SLOT_SIZE - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);
        } else {
          // Aún no está en caché: pedir la carga (se dibujará en el siguiente frame)
          ResourceManager.getInstance()
            .loadImage(assetUrl(`assets/objects/${item.imageFile}`))
            .catch(() => {});
        }
      }
    }

    // ── 6. Flechas de scroll (40x40 con estilo 3D, colores Python) ──
    const upHover = this.isClickOnScrollUp(this.mousePos.x, this.mousePos.y);
    const downHover = this.isClickOnScrollDown(this.mousePos.x, this.mousePos.y);
    const downY = this.INV_START_Y + this.VERB_BLOCK_HEIGHT - this.ARROW_SIZE;

    this.drawScrollButton(ctx, this.ARROW_X, this.INV_START_Y, 'up', upHover);
    this.drawScrollButton(ctx, this.ARROW_X, downY, 'down', downHover);
  }

  /** Opciones de diálogo como botones biselados (banda del menú, como DialogueSystem) */
  private drawDialogue(ctx: CanvasRenderingContext2D) {
    const visibleCount = Math.min(this.DIA_MAX_VISIBLE, this.dialogueOptions.length - this.dialogueScroll);

    for (let i = 0; i < visibleCount; i++) {
      const r = this.getDialogueButtonRect(i);
      const globalIdx = this.dialogueScroll + i;
      const isHovered = this.hoveredDialogueIdx === globalIdx;

      this.drawBeveledButton(ctx, r.x, r.y, r.w, r.h);

      ctx.save();
      ctx.font = 'bold 18px ScummFont, monospace';
      ctx.fillStyle = isHovered ? COL.TEXT_HOVER : COL.TEXT_NORMAL;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.dialogueOptions[globalIdx].text, r.x + r.w / 2, r.y + r.h / 2);
      ctx.restore();
    }

    // Flechas de scroll (solo si hay opciones fuera de vista)
    const maxScroll = Math.max(0, this.dialogueOptions.length - this.DIA_MAX_VISIBLE);
    const ax = this.getDialogueArrowX();
    if (this.dialogueScroll > 0) {
      const hovered = this.isClickOnDialogueScrollUp(this.mousePos.x, this.mousePos.y);
      this.drawScrollButton(ctx, ax, this.DIA_AREA_Y, 'up', hovered, this.DIA_ARROW_SIZE);
    }
    if (this.dialogueScroll < maxScroll) {
      const dy = this.DIA_AREA_Y + this.DIA_AREA_H - this.DIA_ARROW_SIZE;
      const hovered = this.isClickOnDialogueScrollDown(this.mousePos.x, this.mousePos.y);
      this.drawScrollButton(ctx, ax, dy, 'down', hovered, this.DIA_ARROW_SIZE);
    }
  }

  /** Botón biselado 3D: relleno + luz arriba/izq + sombra abajo/der */
  private drawBeveledButton(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = COL.BTN_BG;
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

  /** Texto del verbo centrado, con ajuste de tamaño de fuente (18→11) y salto a 2 líneas */
  private drawVerbLabel(
    ctx: CanvasRenderingContext2D,
    label: string,
    x: number, y: number, w: number, h: number,
    color: string
  ) {
    const maxW = w - 6;
    let lines: string[] = [label];
    let size = 18;
    let fitted = false;

    // 1. Una sola línea: probamos de 18 a 12
    for (let s = 18; s >= 12; s--) {
      ctx.font = `bold ${s}px ScummFont, monospace`;
      if (ctx.measureText(label).width <= maxW) {
        lines = [label];
        size = s;
        fitted = true;
        break;
      }
    }

    // 2. Dos líneas (partiendo por la mitad), tamaño 13
    if (!fitted) {
      const words = label.split(' ');
      if (words.length >= 2) {
        const mid = Math.ceil(words.length / 2);
        const l1 = words.slice(0, mid).join(' ');
        const l2 = words.slice(mid).join(' ');
        ctx.font = 'bold 13px ScummFont, monospace';
        if (ctx.measureText(l1).width <= maxW && ctx.measureText(l2).width <= maxW) {
          lines = [l1, l2];
          size = 13;
          fitted = true;
        }
      }
    }

    // 3. Truncar con "..." a tamaño 11
    if (!fitted) {
      ctx.font = 'bold 11px ScummFont, monospace';
      let t = label;
      while (t.length > 0 && ctx.measureText(t + '...').width > maxW) {
        t = t.slice(0, -1);
      }
      lines = [t + '...'];
      size = 11;
    }

    ctx.save();
    ctx.font = `bold ${size}px ScummFont, monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lineHeight = size + 2;
    const total = lines.length * lineHeight;
    const cx = x + w / 2;
    const startY = y + h / 2 - total / 2 + lineHeight / 2;
    lines.forEach((ln, i) => ctx.fillText(ln, cx, startY + i * lineHeight));
    ctx.restore();
  }

  /** Flecha de scroll 3D (fondo BTN_BG, hover 80/80/80, flecha amarilla -> roja al hover) */
  private drawScrollButton(
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    direction: 'up' | 'down',
    hovered: boolean,
    size: number = this.ARROW_SIZE
  ) {
    const bg = hovered ? '#505050' : COL.BTN_BG; // (80,80,80) : (68,68,68)
    const arrowColor = hovered ? COL.TEXT_HOVER : COL.TEXT_NORMAL;

    ctx.fillStyle = bg;
    ctx.fillRect(x, y, size, size);

    ctx.lineWidth = 2;
    ctx.strokeStyle = COL.BORDER_LIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y + size);
    ctx.lineTo(x, y);
    ctx.lineTo(x + size, y);
    ctx.stroke();

    ctx.strokeStyle = COL.BORDER_DARK;
    ctx.beginPath();
    ctx.moveTo(x + size, y);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x, y + size);
    ctx.stroke();

    const cx = x + size / 2;
    const cy = y + size / 2;
    const s = Math.round(size * 0.15) + 2; // ~6 para 40px, ~6 para 30px
    ctx.fillStyle = arrowColor;
    ctx.beginPath();
    if (direction === 'up') {
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx - s, cy + s);
      ctx.lineTo(cx + s, cy + s);
    } else {
      ctx.moveTo(cx, cy + s);
      ctx.lineTo(cx - s, cy - s);
      ctx.lineTo(cx + s, cy - s);
    }
    ctx.closePath();
    ctx.fill();
  }
}
