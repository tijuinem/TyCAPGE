import { CHAR_DEFS, CONFIG } from '../config';
import { Point, Rect } from '../types';
import { Animation } from './Animation';
import { AudioSystem } from './AudioSystem';

export class Player {
  public charId: string = 'Gilo';
  public x: number = 400;
  public y: number = 350;
  public width: number = 163;
  public height: number = 300;
  public baseScale: number = 0.3;
  public currentScale: number = 0.3;
  
  public animations: Record<string, Animation> = {};
  public currentAnimKey: string = 'idle_down';
  
  public path: Point[] = [];
  public targetPoint: Point | null = null;
  public isFastWalk: boolean = false;
  public isTalking: boolean = false;
  public isFacingLeft: boolean = false;
  private actionAnimationKey: string | null = null;
  private _facingDir: 'left' | 'right' | 'up' | 'down' = 'down';
  
  private idleTime: number = 0;
  private stepSoundTimer: number = 0;
  
  // ✅ NUEVO: Sistema de tintado temporal
  public currentTint: [number, number, number] | null = null;
  private tintTimer: number = 0;

  constructor(charId: string = 'Gilo') {
    this.setChar(charId);
  }

  public setChar(charId: string) {
    const charData = (CHAR_DEFS as any)[charId] || CHAR_DEFS.Gilo;
    this.charId = charId;
    this.width = charData.width;
    this.height = charData.height;
    this.baseScale = charData.baseScale || 0.3;
    this.currentScale = this.baseScale;
    const prefix = charData.prefix;

    const loadAnim = (suffix: string, numFrames: number, duration: number = 100) => {
      return new Animation(`${prefix}_${suffix}.gif`, numFrames, this.width, this.height, duration);
    };

    this.animations = {
      idle_down:  loadAnim('d', 1),
      idle_left:  loadAnim('l', 1),
      idle_right: loadAnim('r', 1),
      idle_up:    loadAnim('u', 1),
      walk_down:  loadAnim('wd', 6, 120),
      walk_left:  loadAnim('wl', 6, 100),
      walk_right: loadAnim('wr', 6, 100),
      walk_up:    loadAnim('wu', 6, 120),
      talk_left:  loadAnim('tl', 6, 150),
      talk_right: loadAnim('tr', 6, 150),
      talk_down:  loadAnim('td', 6, 150),
      talk_up:    loadAnim('tu', 6, 150),
      push:       loadAnim('push', 1, 150),
      pull:       loadAnim('pull', 1, 150),
      pick:       loadAnim('pick', 1, 150),
      give:       loadAnim('give', 6, 150),
      open:       loadAnim('open', 1, 150),
      close:      loadAnim('close', 1, 150),
      cool:       loadAnim('cool', 6, 300)
    };

    this.playAnimation('idle_down');
  }

  public setScale(scaleFactor: number) {
    this.currentScale = scaleFactor * this.baseScale;
  }

  public playAnimation(animKey: string) {
    // Si estamos en una animación de interacción, no permitir cambiarla (solo se puede cambiar con setTimeout en Game.ts)
    if (this.actionAnimationKey && this.actionAnimationKey !== animKey) {
      return;
    }
    
    if (this.animations[animKey] && this.currentAnimKey !== animKey) {
      this.animations[this.currentAnimKey]?.reset();
      this.currentAnimKey = animKey;
    }
  }

  public setActionAnimationKey(key: string | null) {
    this.actionAnimationKey = key;
  }

  public setPath(points: Point[], fast: boolean = false) {
    this.path = points;
    this.isFastWalk = fast;
    this.idleTime = 0;
  }

  public stopMoving() {
    this.path = [];
    this.faceCamera();
  }

  public facePoint(targetX: number, targetY: number) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      this._facingDir = dx > 0 ? 'right' : 'left';
    } else {
      // Igual que Python: si el objeto está arriba, el personaje mira al frente (down)
      this._facingDir = dy > 0 ? 'down' : 'down';
    }
    if (!this.isTalking) {
      this.playAnimation(`idle_${this._facingDir}`);
    }
  }

  public faceCamera() {
    this._facingDir = 'down';
    this.playAnimation('idle_down');
  }

  public update(dtSeconds: number, stepSoundKey: string = 'step.ogg') {
    const dtMs = dtSeconds * 1000;
    const isMoving = this.path.length > 0;

    if (isMoving) {
      this.idleTime = 0;
      const speed = CONFIG.PLAYER_SPEED * (this.isFastWalk ? CONFIG.FAST_WALK_MULTIPLIER : 1.0);
      const moveDist = speed * dtSeconds;

      const nextTarget = this.path[0];
      const dx = nextTarget.x - this.x;
      const dy = nextTarget.y - this.y;
      const dist = Math.hypot(dx, dy);

      // Reproducir sonido de pasos según la superficie de la escena
      this.stepSoundTimer += dtMs;
      if (this.stepSoundTimer >= (this.isFastWalk ? 240 : 360)) {
        this.stepSoundTimer = 0;
        AudioSystem.getInstance().playSound(stepSoundKey, 0.25);
      }

      if (dist <= moveDist) {
        this.x = nextTarget.x;
        this.y = nextTarget.y;
        this.path.shift();
        if (this.path.length === 0) {
          // Ha llegado al destino final → quedarse mirando en la misma dirección
          this.playAnimation(`idle_${this._facingDir}`);
        }
      } else {
        const nx = dx / dist;
        const ny = dy / dist;
        this.x += nx * moveDist;
        this.y += ny * moveDist;

        // Determinar dirección de animación (igual que Python)
        if (Math.abs(dx) > Math.abs(dy)) {
          this._facingDir = dx > 0 ? 'right' : 'left';
        } else {
          this._facingDir = dy > 0 ? 'down' : 'up';
        }
        this.playAnimation(`walk_${this._facingDir}`);
      }
    } else if (this.isTalking && !this.actionAnimationKey) {
      this.idleTime = 0;
      // Lógica idéntica al Python original:
      // "up" nunca genera talk_up — el personaje habla de frente aunque mire arriba
      const ca = this.currentAnimKey;
      if (!this.currentAnimKey.startsWith('talk')) {
        if (ca.includes('left'))       this.playAnimation('talk_left');
        else if (ca.includes('right')) this.playAnimation('talk_right');
        else                           this.playAnimation('talk_down'); // up → down también
      }
    } else if (!this.actionAnimationKey) {
      // Idle normal — misma lógica que el Python
      this.idleTime += dtSeconds;
      if (this.idleTime >= CONFIG.IDLE_COOL_THRESHOLD) {
        this.playAnimation('cool');
      } else {
        const ca = this.currentAnimKey;
        if      (ca === 'walk_down' || ca === 'talk_down')   this.playAnimation('idle_down');
        else if (ca === 'walk_left' || ca === 'talk_left')   this.playAnimation('idle_left');
        else if (ca === 'walk_right' || ca === 'talk_right') this.playAnimation('idle_right');
        else if (ca === 'walk_up')                           this.playAnimation('idle_up');
        else if (ca === 'push' || ca === 'pull' || ca === 'pick' || ca === 'give') this.playAnimation('idle_down');
      }
    } else {
      // actionAnimationKey activo → no tocar la animación
      this.idleTime = 0;
    }

    const currentAnim = this.animations[this.currentAnimKey];
    if (currentAnim) {
      const looped = currentAnim.update(dtMs);
      // Si la animación "cool" ha completado un ciclo, volver a idle
      if (looped && this.currentAnimKey === 'cool') {
        this.idleTime = 0;
        this.playAnimation('idle_down');
      }
    }

    // ✅ NUEVO: Actualizar tintado temporal
    if (this.currentTint && this.tintTimer > 0) {
      this.tintTimer -= dtMs;
      if (this.tintTimer <= 0) {
        this.currentTint = null;
      }
    }
  }

  // ✅ NUEVO: Aplicar tintado temporal (ej: fuego, calor)
  public applyTint(color: [number, number, number], durationMs: number) {
    this.currentTint = color;
    this.tintTimer = durationMs;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraX: number, tint?: [number, number, number]) {
    const currentAnim = this.animations[this.currentAnimKey];
    if (!currentAnim) return;

    const scaledW = Math.round(this.width * this.currentScale);
    const scaledH = Math.round(this.height * this.currentScale);
    
    // Coordenada base en los pies del personaje
    const drawX = Math.round(this.x - cameraX - scaledW / 2);
    const drawY = Math.round(this.y - scaledH);

    // ✅ NUEVO: Usar tintado temporal si está activo, sino usar el tintado de lighting
    const finalTint = this.currentTint || tint;
    currentAnim.draw(ctx, drawX, drawY, scaledW, scaledH, finalTint);
  }

  public getRect(): Rect {
    const scaledW = Math.round(this.width * this.currentScale);
    const scaledH = Math.round(this.height * this.currentScale);
    return {
      x: this.x - scaledW / 2,
      y: this.y - scaledH,
      width: scaledW,
      height: scaledH
    };
  }
}

