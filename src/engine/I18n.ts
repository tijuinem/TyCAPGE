import { assetUrl } from './ResourceManager';
export type Locale = string;

export interface LanguageMeta {
  code: string;
  name: string;
}

// LANG_BASE se calcula de forma lazy para que assetUrl() esté disponible
// cuando realmente se usa (no en tiempo de importación del módulo)
function getLangBase(): string {
  return assetUrl('assets/languages');
}

// Mapa: clave plana usada por el motor web -> ruta dentro del JSON de idioma
// (el JSON es un aplanado del YAML original: "verbs.WALK", "scenes.AVDA_PAZ", ...)
const KEY_MAP: Record<string, string> = {
  'VERB_WALK': 'verbs.WALK',
  'VERB_OPEN': 'verbs.OPEN',
  'VERB_CLOSE': 'verbs.CLOSE',
  'VERB_PICK_UP': 'verbs.PICK UP',
  'VERB_LOOK_AT': 'verbs.LOOK AT',
  'VERB_TALK_TO': 'verbs.TALK TO',
  'VERB_USE': 'verbs.USE',
  'VERB_PUSH': 'verbs.PUSH',
  'VERB_PULL': 'verbs.PULL',
  'VERB_GIVE': 'verbs.GIVE',

  'TITLE_NEW_GAME': 'titles.NEW_GAME',
  'TITLE_LOAD_GAME': 'titles.LOAD_GAME',
  'TITLE_CREDITS': 'titles.CREDITS',

  'CANNOT_DO': 'system_messages.CANNOT_DO',
  'CANNOT_REACH': 'system_messages.CANNOT_REACH',
  'DOES_NOT_WORK': 'system_messages.DOES_NOT_WORK',
  'CRAFTING_SUCCESS': 'system_messages.CRAFTING_DONE',
  'GAME_LOADED': 'system_messages.LOAD_SUCCESS',
  'GAME_SAVED': 'system_messages.SAVE_SUCCESS',
  'DEFAULT_LOOK': 'system_messages.DEFAULT_LOOK',
  'CHAR_SWAP': 'system_messages.CHAR_SWAP',

  'SCENE_AVDA_PAZ': 'scenes.AVDA_PAZ',
  'SCENE_TOWN_HALL': 'scenes.TOWN_HALL',
  'SCENE_PANORAMIC': 'scenes.PANORAMIC',
  'SCENE_DARK_ROOM': 'scenes.DARK_ROOM',
  'SCENE_PARALLAX': 'scenes.PARALLAX',

  'INTRO_1': 'cinematics.INTRO_1',
  'INTRO_2': 'cinematics.INTRO_2',
  'INTRO_3': 'cinematics.INTRO_3',
  'AYUN_1': 'cinematics.AYUN_1',
  'AYUN_2': 'cinematics.AYUN_2',
  'ENDING_1': 'cinematics.ENDING_1',
  'ENDING_2': 'cinematics.ENDING_2',
  'THANKS': 'cinematics.THANKS',

  'DARK_NEED_LIGHT': 'descriptions.DARK_ROOM_ENTER',
  'AVDA_INTRO': 'descriptions.SCENE1_INTRO_MSG',
  'SCENE3_INTRO': 'descriptions.SCENE3_INTRO_MSG',
  'SCENE5_INTRO': 'descriptions.SCENE5_INTRO_MSG',
  'BELL_HINT': 'descriptions.BELL_HINT',
  'BELL_MAGIC_USE': 'descriptions.BELL_MAGIC_USE',
  'HAMMER_PICK': 'descriptions.HAMMER_PICK',
  'LANTERN_PICK': 'descriptions.LANTERN_PICK',
  'MAP_PICK': 'descriptions.MAP_PICK',
  'SHOVEL_GILO_FAIL': 'descriptions.SHOVEL_GILO_FAIL',
  'SHOVEL_BART_PICK': 'descriptions.SHOVEL_BART_PICK',
  'MARK_LOOK': 'descriptions.MARK_LOOK',
  'MARK_DIG_START': 'descriptions.MARK_DIG_START',
  'MARK_HIT_OBJ': 'descriptions.MARK_HIT_OBJ',
  'GARBA_GIVE_FLASHLIGHT': 'descriptions.GARBA_GIVE_FLASHLIGHT',
  
  // ✅ NUEVO: Descripciones del fuego
  'BONFIRE_LOOK': 'descriptions.BONFIRE_LOOK',
  'BONFIRE_OPEN': 'descriptions.BONFIRE_OPEN',
  'BONFIRE_CLOSE': 'descriptions.BONFIRE_CLOSE',
  'BONFIRE_PUSH': 'descriptions.BONFIRE_PUSH',
  'BONFIRE_PULL': 'descriptions.BONFIRE_PULL',
  'BONFIRE_USE': 'descriptions.BONFIRE_USE',
};

// Textos por defecto (fallback) si un idioma no cubre una clave.
// Incluye las cadenas de la "shell" web (cabecera, modales, créditos, mapa)
// que no existen en los YAML originales. Si un idioma no las define, se usa "es".
const DEFAULTS: Record<string, Record<string, string>> = {
  es: {
    'PREP_WITH': ' con',
    'PREP_TO': ' a',
    'COMBINE_FAIL': 'No puedo combinar estos objetos.',
    'HERE': 'Aquí',
    'TRAVELING_TO': 'Viajando a {name}...',
    // Mapa / genérico
    'UI_MAP_TITLE': 'MAPA DE VIAJE RÁPIDO',
    'UI_EXIT': 'Salida',
    // Cabecera
    'UI_LANG_TOOLTIP': 'Cambiar idioma',
    'UI_MENU_BTN': '💾 Partidas (F2)',
    'UI_SETTINGS_BTN': '⚙️ Ajustes (F3)',
    'UI_HELP_BTN': '❓ Ayuda (F1)',
    'UI_HELP_BTN_ON': '❓ Ayuda ON (F1)',
    'UI_SOUND_ON': '🔊 Sonido',
    'UI_SOUND_OFF': '🔇 Silencio',
    'UI_FULLSCREEN': '⛶ Pantalla Completa',
    // Pie de página
    'UI_FOOT_LEFT': '🖱️ <b>Clic Izq:</b> Caminar / Acción',
    'UI_FOOT_RIGHT': '🖱️ <b>Clic Der:</b> Examinar / Cancelar',
    'UI_FOOT_DBL': '⚡ <b>Doble Clic:</b> Correr / Salida Rápida',
    'UI_FOOT_F1': '⌨️ <b>F1:</b> Ayuda en juego',
    'UI_FOOT_F2': '⌨️ <b>F2:</b> Gestión de partidas',
    'UI_FOOT_F3': '⌨️ <b>F3:</b> Configuraciones',
    'UI_FOOT_F4': '⌨️ <b>F4:</b> Debug (exits / hotspots)',
    'UI_FOOT_ESC': '⌨️ <b>ESC:</b> Cancelar / Saltar',
    // Modal de partidas
    'UI_SAVE_TITLE': 'GESTIÓN DE PARTIDAS',
    'UI_SLOTS_BROWSER': 'Slots en Navegador (IndexedDB / Local):',
    'UI_SLOTS_FILE': 'Partidas en Archivo Físico (.json en tu PC):',
    'UI_LOAD_FILE': 'Cargar desde Archivo .json',
    'UI_EXPORT_FILE': 'Exportar Partida a .json',
    'UI_SLOT_N': 'Slot {0}:',
    'UI_EMPTY_SLOT': '--- Vacío ---',
    'UI_SAVE_BTN': 'Guardar',
    'UI_LOAD_BTN': 'Cargar',
    'UI_EXPORT_BTN': '⬇ .json',
    'UI_NO_SAVE_LOCAL': 'Sin partida guardada',
    'UI_EXPORT_HINT': 'Descargar archivo de guardado a tu disco',
    'UI_NO_SAVE_IN_SLOT': 'No hay ninguna partida guardada en el Slot {0}',
    'UI_INVALID_SAVE_FILE': 'Error: el archivo no es un archivo de guardado válido de PyCAPGE.',
    'UI_IMPORTED': 'Importado',
    // Modal de configuración
    'UI_SETTINGS_TITLE': 'CONFIGURACIONES',
    'UI_GAME_OPTIONS': 'Opciones de Juego:',
    'UI_NARR_STYLE': 'Estilo de narración',
    'UI_CURSOR_STYLE': 'Estilo de cursor',
    'UI_TEXT_SIZE': 'Tamaño de texto',
    'UI_TEXT_SPEED': 'Velocidad de texto',
    'UI_SIZE_SMALL': 'PEQUEÑO',
    'UI_SIZE_MEDIUM': 'MEDIO',
    'UI_SIZE_LARGE': 'GRANDE',
    'UI_SPEED_SLOW': 'LENTO',
    'UI_SPEED_NORMAL': 'NORMAL',
    'UI_SPEED_FAST': 'RÁPIDO',
    'UI_SPEED_INSTANT': 'INSTANTE',
    // Modal de idioma
    'UI_LANG_TITLE': '🌐 IDIOMA',
    'UI_LANG_SEARCH': '🔍 Buscar idioma...',
    // Créditos
    'UI_CREDITS_DESIGN': '── DISEÑO Y DESARROLLO ──',
    'UI_CREDITS_WEB': '── PORT WEB ──',
    'UI_CREDITS_ENGINE': '── MOTOR ──',
    'UI_CREDITS_CHARS': '── PERSONAJES ──',
    'UI_CREDITS_TECH': '── TECNOLOGÍA ──',
    'UI_CREDITS_TOOLS': '── HERRAMIENTAS ──',
    'UI_CREDITS_LICENSE': '── LICENCIA ──',
    'UI_CREDITS_ROLE': 'Engine · Gráficos · Diseño de Juego',
    'UI_CREDITS_CLICK': 'Haz clic para cerrar',
    'UI_CREDITS_THANKS': '¡Gracias por jugar!',
  },
  en: {
    'PREP_WITH': ' with',
    'PREP_TO': ' to',
    'COMBINE_FAIL': "I can't combine these items.",
    'HERE': 'Here',
    'TRAVELING_TO': 'Traveling to {name}...',
    // Map / generic
    'UI_MAP_TITLE': 'FAST TRAVEL MAP',
    'UI_EXIT': 'Exit',
    // Header
    'UI_LANG_TOOLTIP': 'Change language',
    'UI_MENU_BTN': '💾 Saves (F2)',
    'UI_SETTINGS_BTN': '⚙️ Settings (F3)',
    'UI_HELP_BTN': '❓ Help (F1)',
    'UI_HELP_BTN_ON': '❓ Help ON (F1)',
    'UI_SOUND_ON': '🔊 Sound',
    'UI_SOUND_OFF': '🔇 Muted',
    'UI_FULLSCREEN': '⛶ Fullscreen',
    // Footer
    'UI_FOOT_LEFT': '🖱️ <b>Left Click:</b> Walk / Action',
    'UI_FOOT_RIGHT': '🖱️ <b>Right Click:</b> Examine / Cancel',
    'UI_FOOT_DBL': '⚡ <b>Double Click:</b> Run / Quick Exit',
    'UI_FOOT_F1': '⌨️ <b>F1:</b> In-game help',
    'UI_FOOT_F2': '⌨️ <b>F2:</b> Save management',
    'UI_FOOT_F3': '⌨️ <b>F3:</b> Settings',
    'UI_FOOT_F4': '⌨️ <b>F4:</b> Debug (exits / hotspots)',
    'UI_FOOT_ESC': '⌨️ <b>ESC:</b> Cancel / Skip',
    // Save modal
    'UI_SAVE_TITLE': 'SAVE MANAGEMENT',
    'UI_SLOTS_BROWSER': 'Browser slots (IndexedDB / Local):',
    'UI_SLOTS_FILE': 'File saves (.json on your PC):',
    'UI_LOAD_FILE': 'Load from .json file',
    'UI_EXPORT_FILE': 'Export game to .json',
    'UI_SLOT_N': 'Slot {0}:',
    'UI_EMPTY_SLOT': '--- Empty ---',
    'UI_SAVE_BTN': 'Save',
    'UI_LOAD_BTN': 'Load',
    'UI_EXPORT_BTN': '⬇ .json',
    'UI_NO_SAVE_LOCAL': 'No saved game',
    'UI_EXPORT_HINT': 'Download the save file to your disk',
    'UI_NO_SAVE_IN_SLOT': 'There is no saved game in Slot {0}',
    'UI_INVALID_SAVE_FILE': 'Error: the file is not a valid PyCAPGE save file.',
    'UI_IMPORTED': 'Imported',
    // Settings modal
    'UI_SETTINGS_TITLE': 'SETTINGS',
    'UI_GAME_OPTIONS': 'Game options:',
    'UI_NARR_STYLE': 'Narration style',
    'UI_CURSOR_STYLE': 'Cursor style',
    'UI_TEXT_SIZE': 'Text size',
    'UI_TEXT_SPEED': 'Text speed',
    'UI_SIZE_SMALL': 'SMALL',
    'UI_SIZE_MEDIUM': 'MEDIUM',
    'UI_SIZE_LARGE': 'LARGE',
    'UI_SPEED_SLOW': 'SLOW',
    'UI_SPEED_NORMAL': 'NORMAL',
    'UI_SPEED_FAST': 'FAST',
    'UI_SPEED_INSTANT': 'INSTANT',
    // Language modal
    'UI_LANG_TITLE': '🌐 LANGUAGE',
    'UI_LANG_SEARCH': '🔍 Search language...',
    // Credits
    'UI_CREDITS_DESIGN': '── DESIGN & DEVELOPMENT ──',
    'UI_CREDITS_WEB': '── WEB PORT ──',
    'UI_CREDITS_ENGINE': '── ENGINE ──',
    'UI_CREDITS_CHARS': '── CHARACTERS ──',
    'UI_CREDITS_TECH': '── TECHNOLOGY ──',
    'UI_CREDITS_TOOLS': '── TOOLS ──',
    'UI_CREDITS_LICENSE': '── LICENSE ──',
    'UI_CREDITS_ROLE': 'Engine · Graphics · Game Design',
    'UI_CREDITS_CLICK': 'Click to close',
    'UI_CREDITS_THANKS': 'Thanks for playing!',
  }
};

export class I18n {
  private static instance: I18n;
  public currentLocale: Locale = 'es';
  public languages: LanguageMeta[] = [];
  public onLocaleChange?: (locale: Locale) => void;

  private tables: Record<string, Record<string, string>> = {};
  private ready = false;

  private constructor() {
    const saved = localStorage.getItem('pycapge_lang');
    if (saved) this.currentLocale = saved;
  }

  public static getInstance(): I18n {
    if (!I18n.instance) {
      I18n.instance = new I18n();
    }
    return I18n.instance;
  }

  /** Carga la lista de idiomas y todas las traducciones (una sola vez). */
  public async init(): Promise<void> {
    if (this.ready) return;
    try {
      const idxRes = await fetch(`${getLangBase()}/index.json`);
      this.languages = await idxRes.json();

      // Si el idioma guardado ya no existe, volvemos a español
      if (!this.languages.some(l => l.code === this.currentLocale)) {
        this.currentLocale = 'es';
      }

      const loaded = await Promise.all(this.languages.map(async (lang) => {
        try {
          const res = await fetch(`${getLangBase()}/${lang.code}.json`);
          return [lang.code, await res.json()] as const;
        } catch (e) {
          console.warn(`[I18n] No se pudo cargar idioma ${lang.code}`, e);
          return [lang.code, {}] as const;
        }
      }));

      for (const [code, table] of loaded) this.tables[code] = table;
    } catch (e) {
      console.error('[I18n] Error cargando idiomas:', e);
    }
    this.ready = true;
  }

  public setLocale(locale: Locale) {
    if (!this.tables[locale]) return;
    if (this.currentLocale === locale) return;
    this.currentLocale = locale;
    localStorage.setItem('pycapge_lang', locale);
    this.onLocaleChange?.(locale);
  }

  public getLanguageName(code: Locale): string {
    return this.languages.find(l => l.code === code)?.name || code.toUpperCase();
  }

  /** Valor crudo (ruta aplanada) para un idioma, con fallback a español. */
  private raw(locale: Locale, path: string): string | null {
    const cur = this.tables[locale]?.[path];
    if (cur) return cur;
    const es = this.tables['es']?.[path];
    return es || null;
  }

  public t(key: string): string {
    // Preposiciones compuestas (se construyen desde el YAML del idioma actual)
    if (key === 'PREP_WITH') {
      const v = this.raw(this.currentLocale, 'verbs.WITH');
      if (v) return ' ' + v.trim();
    }
    if (key === 'PREP_TO') {
      const v = this.raw(this.currentLocale, 'system_messages.SENTENCE_TO');
      if (v) return ' ' + v.trim();
    }

    const path = KEY_MAP[key];
    if (path) {
      const v = this.raw(this.currentLocale, path);
      if (v) return v;
    }

    // Fallback universal: el "chrome" web (claves UI_*) solo está definido en
    // es/en. Para cualquier otro idioma usamos INGLÉS como idioma universal.
    const fallback = DEFAULTS[this.currentLocale]?.[key] || DEFAULTS['en']?.[key] || DEFAULTS['es']?.[key];
    return fallback || key;
  }

  public getVerbLabel(verbId: string): string {
    const v = this.raw(this.currentLocale, `verbs.${verbId}`);
    return v || verbId;
  }

  /**
   * Valor de una sección del YAML. Replica los diccionarios globales del motor
   * original (ITEM_NAMES, OBJ_DESCS, SCENE_NAMES, GAME_MSGS, ...).
   * Si la clave no existe, devuelve la propia clave (así los textos literales
   * pasan tal cual y las claves no encontradas son identificables).
   */
  public section(section: string, key: string): string {
    const path = `${section}.${key}`;
    const v = this.tables[this.currentLocale]?.[path] ?? this.tables['es']?.[path];
    return v || key;
  }

  public item(key: string): string { return this.section('items', key); }
  public desc(key: string): string { return this.section('descriptions', key); }
  public scene(key: string): string { return this.section('scenes', key); }
  public cine(key: string): string { return this.section('cinematics', key); }
  public msg(key: string): string { return this.section('system_messages', key); }
  public dialogue(key: string): string { return this.section('dialogues', key); }
  public title(key: string): string { return this.section('titles', key); }
  public menuText(key: string): string { return this.section('menus', key); }

  /** Nombre visible de un objeto de inventario (por labelId i18n si lo tiene). */
  public itemName(item: { labelId?: string; name: string }): string {
    return this.item(item.labelId || item.name);
  }

  /** Reemplaza marcadores {0}, {1}, ... en una plantilla traducida. */
  public fmt(text: string, ...args: (string | number)[]): string {
    return text.replace(/\{(\d+)\}/g, (m, i) => String(args[Number(i)] ?? m));
  }

  public isReady(): boolean {
    return this.ready;
  }
}
