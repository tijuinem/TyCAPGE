import { SaveGameSlot } from '../types';
import { I18n } from './I18n';

export class SaveSystem {
  private static readonly STORAGE_PREFIX = 'pycapge_save_slot_';

  public static getSlotKey(slot: number): string {
    return `${this.STORAGE_PREFIX}${slot}`;
  }

  public static saveToSlot(slot: number, data: Omit<SaveGameSlot, 'slot' | 'date'>): boolean {
    try {
      const fullSlot: SaveGameSlot = {
        ...data,
        slot,
        date: new Date().toLocaleString()
      };
      localStorage.setItem(this.getSlotKey(slot), JSON.stringify(fullSlot));
      return true;
    } catch (err) {
      console.error('[SaveSystem] Error saving to localStorage:', err);
      return false;
    }
  }

  public static loadFromSlot(slot: number): SaveGameSlot | null {
    try {
      const raw = localStorage.getItem(this.getSlotKey(slot));
      if (!raw) return null;
      return JSON.parse(raw) as SaveGameSlot;
    } catch (err) {
      console.error(`[SaveSystem] Error loading slot ${slot}:`, err);
      return null;
    }
  }

  public static getAllSlots(maxSlots: number = 6): (SaveGameSlot | null)[] {
    const slots: (SaveGameSlot | null)[] = [];
    for (let i = 0; i < maxSlots; i++) {
      slots.push(this.loadFromSlot(i));
    }
    return slots;
  }

  public static deleteSlot(slot: number): void {
    localStorage.removeItem(this.getSlotKey(slot));
  }

  /**
   * Exporta la partida del slot a un fichero .json descargable en local.
   */
  public static exportSlotToFile(slot: number): void {
    const slotData = this.loadFromSlot(slot);
    if (!slotData) {
      const i18n = I18n.getInstance();
      alert(i18n.fmt(i18n.t('UI_NO_SAVE_IN_SLOT'), slot + 1));
      return;
    }

    const jsonStr = JSON.stringify(slotData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `pycapge_save_slot_${slot + 1}_${slotData.sceneId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Importa una partida desde un archivo .json subido por el usuario y la guarda en un slot.
   */
  public static async importFromFile(file: File, targetSlot: number): Promise<SaveGameSlot | null> {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SaveGameSlot;
      
      // Validación básica
      if (!parsed.sceneId || !parsed.playerPos) {
        throw new Error('Formato de partida inválido');
      }

      parsed.slot = targetSlot;
      parsed.date = `${I18n.getInstance().t('UI_IMPORTED')}: ${new Date().toLocaleTimeString()}`;
      localStorage.setItem(this.getSlotKey(targetSlot), JSON.stringify(parsed));
      return parsed;
    } catch (err) {
      console.error('[SaveSystem] Error importing file:', err);
      alert(I18n.getInstance().t('UI_INVALID_SAVE_FILE'));
      return null;
    }
  }
}

