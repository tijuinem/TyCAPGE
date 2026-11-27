export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type VerbType = 
  | 'GIVE'
  | 'OPEN'
  | 'CLOSE'
  | 'LOOK AT'
  | 'TALK TO'
  | 'PICK UP'
  | 'USE'
  | 'PUSH'
  | 'PULL'
  | 'WALK';

export interface VerbDefinition {
  id: VerbType;
  label: string;
  gridCol: number;
  gridRow: number;
  defaultPrep?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  /** Clave i18n del nombre en la sección "items" del YAML (equivale a label_id en Python) */
  labelId?: string;
  imageFile: string;
  description?: string;
  actions?: Record<string, string | (() => void)>;
}

export type TransitionType = 'FADE' | 'SLIDE_LEFT' | 'SLIDE_RIGHT' | 'SLIDE_UP' | 'SLIDE_DOWN' | 'ZOOM' | 'NONE';

export interface SceneExit {
  rect: Rect;
  targetScene: string;
  spawnPoint: Point;
  transitionType?: TransitionType;
}

export interface DialogueOption {
  text: string;
  response: string;
  condition?: string;
  once?: boolean;
  next?: string; // Siguiente nodo o 'EXIT'
}

export interface DialogueNode {
  options: DialogueOption[];
}

export type DialogueTree = Record<string, DialogueNode>;

export interface HotspotActionContext {
  player: any;
  inventory: any;
  gameState: Record<string, any>;
  showText: (text: string, speaker?: any) => void;
  playSound: (soundKey: string) => void;
  deleteItem: (itemId: string) => void;
  addItem: (item: InventoryItem) => void;
  setFlag: (flag: string, value: any) => void;
  startDialogue: (tree: DialogueTree, startNode: string, npc?: any) => void;
  applyTint?: (color: [number, number, number], durationMs: number) => void;
  playObjectAnimation?: (hotspotName: string) => void;
  switchPlayer: (charId: string) => void;
}

export interface HotspotConfig {
  name: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  imageFile?: string;
  scale?: number;
  label?: string;
  labelId?: string;
  description?: string;
  walkTo?: Point;
  primaryVerb?: VerbType;
  flagName?: string;
  hintMessage?: string;
  solid?: boolean;
  facing?: 'left' | 'right' | 'up' | 'down';
  actions?: Record<string, string | ((ctx: HotspotActionContext) => void)>;
  numFrames?: number;
  animSpeed?: number;
  loopAnimation?: boolean; // Si false, no anima automáticamente (manual)
}

export interface AmbientAnimationConfig {
  imageFile: string;
  numFrames?: number;
  animSpeed?: number;
  x: number;
  y: number;
  scale?: number;
  layer?: 'back' | 'front';
  solid?: boolean;
  label?: string;
  moveTo?: Point;
  moveSpeed?: number;
  loopMove?: boolean;
}

export interface SaveGameSlot {
  slot: number;
  date: string;
  sceneId: string;
  sceneName: string;
  activeChar: string;
  playerPos: Point;
  inventory: string[];
  gameState: Record<string, any>;
  playTimeSeconds?: number;
}
