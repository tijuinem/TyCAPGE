import { CONFIG } from '../config';

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  color: string;
  durationSeconds: number;
  elapsedSeconds: number;
  followPlayer?: boolean;
  /** Hablante (NPC/hotspot) al que se ancla el texto en modo LUCAS */
  speaker?: { x: number; y: number; getRect?: () => { x: number; y: number; width: number; height: number } } | null;
}

export class DialogSystem {
  public currentText: FloatingText | null = null;

  /**
   * Obtiene el tamaño de fuente basado en la configuración
   */
  private getFontSize(): number {
    switch (CONFIG.TEXT_SIZE) {
      case 'SMALL': return 18;
      case 'LARGE': return 26;
      case 'MEDIUM':
      default: return 22;
    }
  }

  /**
   * Calcula la duración del texto basándose en la velocidad configurada
   */
  private calculateDuration(baseSeconds: number): number {
    switch (CONFIG.TEXT_SPEED) {
      case 'SLOW': return baseSeconds * 1.5;
      case 'FAST': return baseSeconds * 0.6;
      case 'INSTANT': return 0.1; // Mínimo para que se pueda leer
      case 'NORMAL':
      default: return baseSeconds;
    }
  }

  public showText(
    text: string,
    x: number = 400,
    y: number = 200,
    durationSeconds: number = 4,
    color: string = CONFIG.COLORS.DIALOGUE_TEXT,
    followPlayer: boolean = false,
    speaker: FloatingText['speaker'] = null
  ): void {
    // Aplicar modificador de velocidad
    const finalDuration = this.calculateDuration(durationSeconds);
    
    this.currentText = {
      text,
      x,
      y,
      color,
      durationSeconds: finalDuration,
      elapsedSeconds: 0,
      followPlayer,
      speaker
    };
  }

  /**
   * Muestra un texto anclado a un NPC/hotspot concreto (estilo LUCAS).
   * Equivale a `game_play_event(texto=..., speaker=npc)` del motor Python:
   * el texto aparece centrado sobre la cabeza del NPC y le sigue si se mueve.
   */
  public showSpeakerText(
    text: string,
    speaker: { x: number; y: number; getRect?: () => { x: number; y: number; width: number; height: number } },
    durationSeconds: number = 3.5,
    color: string = '#ffff55'
  ): void {
    this.showText(text, speaker.x, this.getSpeakerTextY(speaker), durationSeconds, color, false, speaker);
  }

  /** Y de pantalla (pies) sobre el que debe apoyarse el texto de un hablante. */
  private getSpeakerTextY(speaker: { x: number; y: number; getRect?: () => { x: number; y: number; width: number; height: number } }): number {
    let visualHeight = 60;
    try {
      if (speaker.getRect) {
        const r = speaker.getRect();
        visualHeight = r.height;
      }
    } catch { /* hotspot sin imagen */ }
    // Mismo criterio que Python: top del sprite - 10px
    return speaker.y - visualHeight - 10;
  }

  public clearText(): void {
    this.currentText = null;
  }

  public update(dtSeconds: number, playerX?: number, playerY?: number): void {
    if (!this.currentText) return;

    this.currentText.elapsedSeconds += dtSeconds;
    if (this.currentText.elapsedSeconds >= this.currentText.durationSeconds) {
      this.currentText = null;
      return;
    }

    if (this.currentText.followPlayer && playerX !== undefined && playerY !== undefined) {
      this.currentText.x = playerX;
      this.currentText.y = playerY - 160; // Bastante por encima de la cabeza
    }

    // Seguir al hablante (NPC) si se mueve
    if (this.currentText.speaker) {
      this.currentText.x = this.currentText.speaker.x;
      this.currentText.y = this.getSpeakerTextY(this.currentText.speaker);
    }
  }

  public draw(ctx: CanvasRenderingContext2D, cameraX: number): void {
    if (!this.currentText) return;

    ctx.save();
    
    // Usar tamaño de fuente configurado
    const fontSize = this.getFontSize();
    ctx.font = `bold ${fontSize}px ScummFont, monospace`;

    // Word wrap para textos largos
    const maxTextWidth = 520;
    const words = this.currentText.text.split(' ');
    const lines: string[] = [];
    let curLine = '';

    for (const w of words) {
      const test = curLine ? `${curLine} ${w}` : w;
      if (ctx.measureText(test).width <= maxTextWidth) {
        curLine = test;
      } else {
        if (curLine) lines.push(curLine);
        curLine = w;
      }
    }
    if (curLine) lines.push(curLine);

    // Ajustar line height según tamaño de fuente
    const lineHeight = fontSize + 6;
    const longestLineW = lines.reduce((max, l) => Math.max(max, ctx.measureText(l).width), 0);

    // ─── 1. ESTILO SIERRA (Caja de texto arriba centrada) ─────────────────
    if (CONFIG.NARRATION_STYLE === 'SIERRA') {
      const boxW = Math.max(300, longestLineW + 40);
      const boxH = lines.length * lineHeight + 24;
      const boxX = (CONFIG.GAME_WIDTH - boxW) / 2;
      const boxY = 40;

      // Caja de fondo semitransparente oscura con doble borde
      ctx.fillStyle = 'rgba(10, 10, 16, 0.88)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = '#4a4a5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = '#20202c';
      ctx.lineWidth = 1;
      ctx.strokeRect(boxX + 3, boxY + 3, boxW - 6, boxH - 6);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this.currentText.color;

      for (let i = 0; i < lines.length; i++) {
        const ly = boxY + 14 + i * lineHeight + lineHeight / 2;
        ctx.fillStyle = '#000000';
        ctx.fillText(lines[i], CONFIG.GAME_WIDTH / 2 + 1, ly + 1);
        ctx.fillStyle = this.currentText.color;
        ctx.fillText(lines[i], CONFIG.GAME_WIDTH / 2, ly);
      }
      ctx.restore();
      return;
    }

    // ─── 2. ESTILO SUBTITLE (Subtítulo abajo fijo) ────────────────────────
    if (CONFIG.NARRATION_STYLE === 'SUBTITLE') {
      const startY = CONFIG.GAME_AREA_HEIGHT - 25 - (lines.length - 1) * lineHeight;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#000000';

      for (let i = 0; i < lines.length; i++) {
        const ly = startY + i * lineHeight;
        ctx.strokeText(lines[i], CONFIG.GAME_WIDTH / 2, ly);
        ctx.fillStyle = this.currentText.color;
        ctx.fillText(lines[i], CONFIG.GAME_WIDTH / 2, ly);
      }
      ctx.restore();
      return;
    }

    // ─── 3. ESTILO LUCAS (Texto flotante sobre la cabeza, por defecto) ─────
    const isWorldAnchored = this.currentText.followPlayer || !!this.currentText.speaker;
    let screenX = isWorldAnchored ? this.currentText.x - cameraX : this.currentText.x;
    let screenY = this.currentText.y;

    const halfWidth = longestLineW / 2;
    screenX = Math.max(halfWidth + 15, Math.min(CONFIG.GAME_WIDTH - halfWidth - 15, screenX));
    screenY = Math.max(25 + lines.length * lineHeight, screenY);

    const startY = screenY - (lines.length - 1) * lineHeight;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';

    for (let i = 0; i < lines.length; i++) {
      const ly = startY + i * lineHeight;
      ctx.strokeText(lines[i], screenX, ly);
      ctx.fillStyle = this.currentText.color;
      ctx.fillText(lines[i], screenX, ly);
    }

    ctx.restore();
  }
}

