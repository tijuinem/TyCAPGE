import { assetUrl } from './ResourceManager';
import { Howl, Howler } from 'howler';

export class AudioSystem {
  private static instance: AudioSystem;
  private soundCache = new Map<string, Howl>();
  private currentMusic: Howl | null = null;
  private currentMusicKey: string | null = null;
  private enabled: boolean = true;
  private isUnlocked: boolean = false;
  private bgmVolume: number = 0.5;
  private sfxVolume: number = 0.8;
  private pendingMusic: { key: string; loop: boolean; volume: number } | null = null;

  private constructor() {
    // Asegurar que Howler tiene auto-unlock activado
    Howler.autoUnlock = true;
    Howler.autoSuspend = false;
    this.setupUnlockListener();
  }

  public static getInstance(): AudioSystem {
    if (!AudioSystem.instance) {
      AudioSystem.instance = new AudioSystem();
    }
    return AudioSystem.instance;
  }

  private setupUnlockListener() {
    const unlock = () => {
      if (!this.isUnlocked) {
        this.isUnlocked = true;
        // Desbloquear el contexto de audio de Howler explícitamente
        Howler.ctx?.resume().then(() => {
          // Reanudar música si estaba en cola
          if (this.pendingMusic) {
            this.playMusic(this.pendingMusic.key, this.pendingMusic.loop, this.pendingMusic.volume);
            this.pendingMusic = null;
          } else if (this.currentMusic && !this.currentMusic.playing()) {
            this.currentMusic.play();
          }
        }).catch(() => {
          // Ignorar errores de resume
        });
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        window.removeEventListener('touchstart', unlock);
      }
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
  }

  public setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.currentMusic) this.currentMusic.volume(this.bgmVolume);
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  public getBgmVolume(): number { return this.bgmVolume; }
  public getSfxVolume(): number { return this.sfxVolume; }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled && this.currentMusic) {
      this.currentMusic.pause();
    } else if (enabled && this.currentMusic && this.isUnlocked) {
      this.currentMusic.play();
    }
  }

  public isSoundEnabled(): boolean {
    return this.enabled;
  }

  public playSound(keyOrPath: string, volume: number = 0.8): void {
    if (!this.enabled) return;

    let soundPath = keyOrPath;
    if (!soundPath.startsWith('/') && !soundPath.startsWith('http')) {
      soundPath = assetUrl(`assets/snd/${keyOrPath}`);
    }

    const finalVolume = volume * this.sfxVolume;

    let howl = this.soundCache.get(soundPath);
    if (!howl) {
      howl = new Howl({
        src: [soundPath],
        volume: finalVolume,
        html5: true,
        onloaderror: (_id, err) => console.warn('[AudioSystem] Load error:', soundPath, err),
        onplayerror: (_id, err) => console.warn('[AudioSystem] Play error:', soundPath, err),
      });
      this.soundCache.set(soundPath, howl);
    }
    howl.volume(finalVolume);
    howl.play();
  }

  public playMusic(keyOrPath: string, loop: boolean = true, volume: number = 0.5): void {
    if (this.currentMusicKey === keyOrPath && this.currentMusic?.playing()) {
      return;
    }

    if (this.currentMusic) {
      this.currentMusic.stop();
      this.currentMusic = null;
    }

    let musicPath = keyOrPath;
    if (!musicPath.startsWith('/') && !musicPath.startsWith('http')) {
      musicPath = assetUrl(`assets/snd/${keyOrPath}`);
    }

    this.currentMusicKey = keyOrPath;
    this.currentMusic = new Howl({
      src: [musicPath],
      loop: loop,
      volume: volume * this.bgmVolume,
      html5: true // streaming óptimo para música
    });

    // Si aún no hay desbloqueo, guardar como pendiente
    if (this.enabled && this.isUnlocked) {
      this.currentMusic.play();
    } else if (this.enabled) {
      this.pendingMusic = { key: keyOrPath, loop, volume };
    }
  }

  public stopMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.stop();
      this.currentMusic = null;
      this.currentMusicKey = null;
    }
  }
}

