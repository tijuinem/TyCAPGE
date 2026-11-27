import { CONFIG } from '../config';
import { Point } from '../types';
import { Player } from './Player';
import { DialogSystem } from './DialogSystem';

export type CutsceneAction =
  | { type: 'MOVE'; x: number; y: number }
  | { type: 'SAY'; text: string; time: number; color?: string }
  | { type: 'WAIT'; seconds: number }
  | { type: 'FACE'; dir: 'down' | 'up' | 'left' | 'right' | 'camera' }
  | { type: 'ANIM'; name: string; duration?: number }
  | { type: 'FUNC'; func: () => void };

export class CutsceneManager {
  public isActive: boolean = false;
  public isShowingText: boolean = false; // ✅ NUEVO: Indica si se está mostrando un SAY
  private queue: CutsceneAction[] = [];
  private current: CutsceneAction | null = null;
  private waitTimer: number = 0;
  private waitingMove: boolean = false;
  private waitingText: boolean = false;
  private onComplete?: () => void;

  private player!: Player;
  private dialogSystem!: DialogSystem;
  private findPathFn!: (tx: number, ty: number) => void;

  public setDependencies(
    player: Player,
    dialogSystem: DialogSystem,
    walkToFn: (tx: number, ty: number) => void
  ) {
    this.player = player;
    this.dialogSystem = dialogSystem;
    this.findPathFn = walkToFn;
  }

  public start(actions: CutsceneAction[], onComplete?: () => void) {
    this.queue = [...actions];
    this.isActive = true;
    this.waitingMove = false;
    this.waitingText = false;
    this.waitTimer = 0;
    this.onComplete = onComplete;
    this.nextAction();
  }

  public skip() {
    if (!this.isActive) return;
    while (this.queue.length > 0) {
      const action = this.queue.shift()!;
      if (action.type === 'FUNC') action.func();
    }
    this.end();
  }

  private end() {
    this.isActive = false;
    this.isShowingText = false; // ✅ NUEVO: Limpiar flag de texto
    this.current = null;
    this.queue = [];
    this.waitingMove = false;
    this.waitingText = false;
    
    // Llamar al callback de finalización
    if (this.onComplete) {
      this.onComplete();
      this.onComplete = undefined;
    }
  }

  private nextAction() {
    if (this.queue.length === 0) {
      this.end();
      return;
    }

    this.current = this.queue.shift()!;

    switch (this.current.type) {
      case 'MOVE':
        this.findPathFn(this.current.x, this.current.y);
        this.waitingMove = true;
        break;

      case 'SAY':
        this.isShowingText = true; // ✅ NUEVO: Señalar que estamos en modo SAY
        this.dialogSystem.showText(
          this.current.text,
          this.player.x, this.player.y - 70,
          this.current.time,
          this.current.color || '#ffffff',
          true
        );
        this.waitTimer = this.current.time;
        this.waitingText = true;
        break;

      case 'WAIT':
        this.waitTimer = this.current.seconds;
        break;

      case 'FACE':
        const dir = this.current.dir;
        if (dir === 'camera' || dir === 'down') this.player.faceCamera();
        else if (dir === 'left') this.player.playAnimation('idle_left');
        else if (dir === 'right') this.player.playAnimation('idle_right');
        else if (dir === 'up') this.player.playAnimation('idle_up');
        this.nextAction();
        break;

      case 'ANIM':
        this.player.playAnimation(this.current.name);
        if ((this.current.duration ?? 0) > 0) {
          this.waitTimer = this.current.duration!;
        } else {
          this.nextAction();
        }
        break;

      case 'FUNC':
        this.current.func();
        this.nextAction();
        break;
    }
  }

  public update(dt: number) {
    if (!this.isActive) return;

    if (this.waitingMove) {
      if (this.player.path.length === 0) {
        this.waitingMove = false;
        this.nextAction();
      }
      return;
    }

    if (this.waitTimer > 0) {
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        this.waitTimer = 0;
        this.waitingText = false;
        this.isShowingText = false; // ✅ NUEVO: Limpiar flag cuando termina el texto
        this.nextAction();
      }
    }
  }

  public handleClick() {
    if (!this.isActive) return;
    // Acelerar el texto actual (equivalente al click-to-advance de PyCAPGE)
    if (this.waitingText) {
      this.waitingText = false;
      this.waitTimer = 0;
      this.dialogSystem.clearText();
      this.nextAction();
      return;
    }
    // Si solo espera por tiempo (WAIT), un click lo acorta
    if (this.waitTimer > 0.25) this.waitTimer = 0.25;
  }
}

