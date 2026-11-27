import { VerbDefinition, VerbType } from './types';

export const CONFIG = {
  // Modo debug (F4 = overlay completo: walkmask + hotspots + stats)
  DEBUG_MODE: false,
  // Ayuda en juego (F1 = solo Hotspots/Salidas, como "game help" de Python)
  HINTS_ONLY: false,

  // Dimensiones de referencia de la lógica del juego (PyCAPG original)
  GAME_WIDTH: 800,
  GAME_HEIGHT: 638,
  GAME_AREA_HEIGHT: 450,   // Área gráfica de aventura
  UI_HEIGHT: 188,          // Área inferior: 40px línea de acción + 128px verbos/inv + 20px margen
  
  // Jugador y físicas
  PLAYER_SPEED: 180,       // Píxeles por segundo (equivalente a ~3.5 px/frame en 60fps)
  FAST_WALK_MULTIPLIER: 2.2,
  CAMERA_SMOOTHING: 5.0,
  PATHFINDING_GRID_SIZE: 10,
  PATHFINDING_TYPE: 'EUCLIDEAN' as 'EUCLIDEAN' | 'MANHATTAN' | 'DIAGONAL',
  
  // Narración y Cursores
  NARRATION_STYLE: 'LUCAS' as 'LUCAS' | 'SIERRA' | 'SUBTITLE',
  CURSOR_STYLE: 'MODERN' as 'CLASSIC' | 'MODERN',
  DOUBLE_CLICK_MS: 400,
  IDLE_COOL_THRESHOLD: 10.0,
  
  // Texto y Diálogos (NUEVAS OPCIONES)
  TEXT_SIZE: 'MEDIUM' as 'SMALL' | 'MEDIUM' | 'LARGE',
  TEXT_SPEED: 'NORMAL' as 'SLOW' | 'NORMAL' | 'FAST' | 'INSTANT',
  
  // Colores SCUMM clásicos
  COLORS: {
    BG_DARK: '#0a0a0c',
    PANEL_BG: '#14141a',
    ACTION_LINE: '#55ffff',     // Cian brillante para la frase activa
    VERB_NORMAL: '#00aa00',     // Verde SCUMM clásico
    VERB_HOVER: '#ffff55',      // Amarillo al pasar el ratón
    VERB_ACTIVE: '#ffffff',     // Blanco cuando está seleccionado
    HOTSPOT_TEXT: '#ffff55',    // Amarillo sobre el objeto
    DIALOGUE_TEXT: '#ffffff',
    DIALOGUE_BORDER: '#000000',
    INVENTORY_BG: '#202028',
    INVENTORY_BORDER: '#3a3a4c'
  }
};

// Rejilla 3x3 EXACTA de la versión Python (orden de las claves del YAML,
// excluyendo WALK y WITH): OPEN, CLOSE, PUSH / PULL, PICK UP, USE / TALK TO, GIVE, LOOK AT
export const VERBS_DEFAULT: VerbDefinition[] = [
  { id: 'OPEN',     label: 'ABRIR',     gridCol: 0, gridRow: 0 },
  { id: 'CLOSE',    label: 'CERRAR',    gridCol: 1, gridRow: 0 },
  { id: 'PUSH',     label: 'EMPUJAR',   gridCol: 2, gridRow: 0 },
  { id: 'PULL',     label: 'TIRAR',     gridCol: 0, gridRow: 1 },
  { id: 'PICK UP',  label: 'COGER',     gridCol: 1, gridRow: 1 },
  { id: 'USE',      label: 'USAR',      gridCol: 2, gridRow: 1, defaultPrep: 'con' },
  { id: 'TALK TO',  label: 'HABLAR',    gridCol: 0, gridRow: 2 },
  { id: 'GIVE',     label: 'DAR',       gridCol: 1, gridRow: 2 },
  { id: 'LOOK AT',  label: 'MIRAR',     gridCol: 2, gridRow: 2 }
];

export const CHAR_DEFS = {
  Gilo: {
    prefix: 'gilo',
    width: 163,
    height: 300,
    baseScale: 0.3,
    frames: {
      walk_down: 6, walk_left: 6, walk_right: 6, walk_up: 6,
      talk_down: 6, talk_left: 6, talk_right: 6, give: 6,
      idle: 1, push: 1, pull: 1, pick: 1, open: 1, close: 1, cool: 6
    }
  },
  Bart: {
    prefix: 'bart',
    width: 163,
    height: 300,
    baseScale: 0.3,
    frames: {
      walk_down: 6, walk_left: 6, walk_right: 6, walk_up: 6,
      talk_down: 6, talk_left: 6, talk_right: 6, give: 6,
      idle: 1, push: 1, pull: 1, pick: 1, open: 1, close: 1, cool: 6
    }
  }
};

