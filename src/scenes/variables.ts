// ==========================================
//  GLOBAL GAME VARIABLES  - TOUCH -
// ==========================================

export const GAME_STATE = {
  // CONDITION OF USED ITEMS
  "campana_recogida": false,
  "martillo_recogido": false,
  "farol_recogido": false,
  "pilas_linterna_recogidas": false,
  "linterna_sin_pilas_recogida": false,
  "linterna_con_pilas_recogida": false,
  "intro_ayuntamiento_vista": false,
  "pala_recogida": false,
  "tengo_mapa": false,
  
  // STATUS OF NPS CHARACTERS YOU CAN ADD - NPCs PARA AÑADIR
  "controlando_gilo": true,  // True = Gilo es el player (NPC Gilo oculto)
  "controlando_bart": false, // False = Bart es NPC (NPC Bart visible)
};

// ==========================================
//  DO NOT TOUCH
// ==========================================
export enum GameStateType {
  TITLE = "TITLE",
  INTRO = "INTRO",
  EXPLORE = "EXPLORE",
  DIALOGUE = "DIALOGUE",
  MAP = "MAP",
  CUTSCENE = "CUTSCENE",
  ENDING = "ENDING",
  SAVELOAD = "SAVELOAD",
  LANGUAGE = "LANGUAGE"
}
