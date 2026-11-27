import './style.css';
import { Game } from './engine/Game';
import { SaveSystem } from './engine/SaveSystem';
import { AudioSystem } from './engine/AudioSystem';
import { I18n } from './engine/I18n';
import { CONFIG } from './config';
import { MobileUI, ScaleMetrics } from './ui/MobileUI';

const isMobileMode = document.documentElement.classList.contains('mode-mobile');

// ════════════════════════════════════════════════════════════════════════════
//  MODO DESKTOP (Web clásico: header + canvas 800×638 + footer + modales HTML)
// ════════════════════════════════════════════════════════════════════════════

let scaleFactor = 1.0;

function calculateScaleMetrics(canvas: HTMLCanvasElement, container: HTMLElement) {
  const header = document.querySelector('header');
  const footer = document.querySelector('footer');
  const headerHeight = header ? header.offsetHeight : 0;
  const footerHeight = footer ? footer.offsetHeight : 0;

  const availableWidth  = window.innerWidth;
  const availableHeight = window.innerHeight - headerHeight - footerHeight;

  if (availableWidth === 0 || availableHeight === 0) {
    scaleFactor = 1.0;
    return;
  }

  scaleFactor = Math.min(availableWidth / CONFIG.GAME_WIDTH, availableHeight / CONFIG.GAME_HEIGHT, 2.0);
  const newW = Math.floor(CONFIG.GAME_WIDTH * scaleFactor);
  const newH = Math.floor(CONFIG.GAME_HEIGHT * scaleFactor);
  const offX = Math.floor((availableWidth - newW) / 2);
  const offY = Math.floor((availableHeight - newH) / 2);

  canvas.style.width    = `${newW}px`;
  canvas.style.height   = `${newH}px`;
  canvas.style.position = 'absolute';
  canvas.style.left     = `${offX}px`;
  canvas.style.top      = `${offY}px`;

  container.style.width  = `${availableWidth}px`;
  container.style.height = `${availableHeight}px`;
}

function getVirtualMousePos(event: MouseEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
  if (scaleFactor === 0) return { x: 0, y: 0 };
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(CONFIG.GAME_WIDTH - 1, Math.floor((event.clientX - rect.left) / scaleFactor))),
    y: Math.max(0, Math.min(CONFIG.GAME_HEIGHT - 1, Math.floor((event.clientY - rect.top) / scaleFactor))),
  };
}

async function bootstrapDesktop(): Promise<void> {
  const canvas    = document.getElementById('game-canvas') as HTMLCanvasElement;
  const container = document.getElementById('game-container') as HTMLElement;
  if (!canvas || !container) return;

  calculateScaleMetrics(canvas, container);
  window.addEventListener('resize', () => calculateScaleMetrics(canvas, container));
  document.addEventListener('fullscreenchange', () => setTimeout(() => calculateScaleMetrics(canvas, container), 100));

  const game = new Game(canvas, false);
  (window as any).__game = game;
  (game as any).getVirtualMousePos = (e: MouseEvent) => getVirtualMousePos(e, canvas);

  const i18n = I18n.getInstance();
  await i18n.init();
  document.documentElement.lang = i18n.currentLocale;

  const applyTranslations = () => {
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n'); if (k) el.textContent = i18n.t(k);
    });
    document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach(el => {
      const k = el.getAttribute('data-i18n-html'); if (k) el.innerHTML = i18n.t(k);
    });
    document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach(el => {
      const k = el.getAttribute('data-i18n-title'); if (k) el.title = i18n.t(k);
    });
    document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach(el => {
      const k = el.getAttribute('data-i18n-placeholder'); if (k) el.placeholder = i18n.t(k);
    });
  };
  applyTranslations();

  await game.start();

  const btnLang       = document.getElementById('btn-lang');
  const langIcon      = document.getElementById('lang-icon');
  const btnMenu       = document.getElementById('btn-menu');
  const btnSound      = document.getElementById('btn-sound');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  const updateLangIcon = () => {
    if (langIcon) langIcon.textContent = `🌐 ${i18n.currentLocale.toUpperCase()}`;
  };
  updateLangIcon();

  const langModal    = document.getElementById('lang-modal');
  const langList     = document.getElementById('lang-list');
  const langSearch   = document.getElementById('lang-search') as HTMLInputElement | null;
  const btnCloseLang = document.getElementById('btn-close-lang');

  const renderLangList = (filter = '') => {
    if (!langList) return;
    const f = filter.trim().toLowerCase();
    langList.innerHTML = '';
    i18n.languages
      .filter(l => !f || l.name.toLowerCase().includes(f) || l.code.toLowerCase().includes(f))
      .forEach(l => {
        const active = l.code === i18n.currentLocale;
        const btn = document.createElement('button');
        btn.dir = 'auto';
        btn.className = `flex items-center justify-between gap-2 px-3 py-2 rounded border text-left transition ${
          active ? 'bg-emerald-600 border-emerald-400 text-white font-bold'
                 : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
        }`;
        btn.innerHTML = `<span class="truncate">${l.name}</span><span class="text-[10px] uppercase opacity-70 shrink-0">${l.code}</span>`;
        btn.onclick = () => {
          i18n.setLocale(l.code);
          document.documentElement.lang = l.code;
          updateLangIcon();
          renderLangList(langSearch?.value || '');
        };
        langList.appendChild(btn);
      });
  };

  btnLang?.addEventListener('click', () => { renderLangList(langSearch?.value || ''); langModal?.classList.remove('hidden'); });
  langSearch?.addEventListener('input', () => renderLangList(langSearch.value));
  btnCloseLang?.addEventListener('click', () => langModal?.classList.add('hidden'));

  const modal            = document.getElementById('save-load-modal');
  const settingsModal    = document.getElementById('settings-modal');
  const btnCloseModal    = document.getElementById('btn-close-modal');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnSettings      = document.getElementById('btn-settings');
  const btnHelp          = document.getElementById('btn-help');
  const helpIcon         = document.getElementById('help-icon');
  const soundIcon        = document.getElementById('sound-icon');
  const slotsContainer   = document.getElementById('slots-container');
  const inputImport      = document.getElementById('input-import-file') as HTMLInputElement;
  const btnExportActive  = document.getElementById('btn-export-active');

  const refreshSoundLabel = () => {
    if (!soundIcon) return;
    soundIcon.textContent = i18n.t(AudioSystem.getInstance().isSoundEnabled() ? 'UI_SOUND_ON' : 'UI_SOUND_OFF');
  };
  refreshSoundLabel();

  btnSound?.addEventListener('click', () => {
    const audio = AudioSystem.getInstance();
    audio.setEnabled(!audio.isSoundEnabled());
    refreshSoundLabel();
  });

  btnFullscreen?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      container?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  });

  const refreshSlotsUI = () => {
    if (!slotsContainer) return;
    slotsContainer.innerHTML = '';
    SaveSystem.getAllSlots(5).forEach((slotData, index) => {
      const slotRow = document.createElement('div');
      slotRow.className = 'flex items-center justify-between p-2 rounded bg-neutral-800/80 border border-neutral-700/60 hover:border-neutral-500 transition text-xs';
      const infoDiv = document.createElement('div');
      infoDiv.className = 'flex flex-col';
      infoDiv.innerHTML = slotData
        ? `<span class="font-bold text-amber-300">${i18n.fmt(i18n.t('UI_SLOT_N'), index + 1)} ${i18n.scene(slotData.sceneId)}</span><span class="text-neutral-400 text-[10px]">${slotData.date}</span>`
        : `<span class="font-medium text-neutral-400">${i18n.fmt(i18n.t('UI_SLOT_N'), index + 1)} ${i18n.t('UI_EMPTY_SLOT')}</span><span class="text-neutral-500 text-[10px]">${i18n.t('UI_NO_SAVE_LOCAL')}</span>`;

      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'flex items-center space-x-1.5';

      const btnSave = document.createElement('button');
      btnSave.className = 'bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded text-[11px] font-medium';
      btnSave.textContent = i18n.t('UI_SAVE_BTN');
      btnSave.onclick = () => { game.saveCurrentGame(index); refreshSlotsUI(); };
      actionsDiv.appendChild(btnSave);

      if (slotData) {
        const btnLoad = document.createElement('button');
        btnLoad.className = 'bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 rounded text-[11px] font-medium';
        btnLoad.textContent = i18n.t('UI_LOAD_BTN');
        btnLoad.onclick = async () => { await game.loadGameFromSlot(index); modal?.classList.add('hidden'); };
        actionsDiv.appendChild(btnLoad);

        const btnExport = document.createElement('button');
        btnExport.className = 'bg-neutral-700 hover:bg-neutral-600 text-neutral-200 px-2 py-1 rounded text-[11px]';
        btnExport.textContent = i18n.t('UI_EXPORT_BTN');
        btnExport.title = i18n.t('UI_EXPORT_HINT');
        btnExport.onclick = () => SaveSystem.exportSlotToFile(index);
        actionsDiv.appendChild(btnExport);
      }

      slotRow.appendChild(infoDiv);
      slotRow.appendChild(actionsDiv);
      slotsContainer.appendChild(slotRow);
    });
  };

  btnMenu?.addEventListener('click', () => { refreshSlotsUI(); modal?.classList.remove('hidden'); });
  window.addEventListener('pycapge:open-save-menu', () => refreshSlotsUI());
  btnCloseModal?.addEventListener('click', () => modal?.classList.add('hidden'));

  btnExportActive?.addEventListener('click', () => { game.saveCurrentGame(0); SaveSystem.exportSlotToFile(0); });
  inputImport?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      const imported = await SaveSystem.importFromFile(file, 0);
      if (imported) { await game.restoreGameState(imported); modal?.classList.add('hidden'); }
    }
  });

  const SETTINGS_KEY = 'pycapge_settings';
  const saveSettings = () => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        NARRATION_STYLE: CONFIG.NARRATION_STYLE,
        CURSOR_STYLE: CONFIG.CURSOR_STYLE,
        TEXT_SIZE: CONFIG.TEXT_SIZE,
        TEXT_SPEED: CONFIG.TEXT_SPEED,
        SOUND_ENABLED: AudioSystem.getInstance().isSoundEnabled(),
      }));
    } catch {}
  };
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (s.NARRATION_STYLE) CONFIG.NARRATION_STYLE = s.NARRATION_STYLE;
    if (s.CURSOR_STYLE)    CONFIG.CURSOR_STYLE    = s.CURSOR_STYLE;
    if (s.TEXT_SIZE)       CONFIG.TEXT_SIZE       = s.TEXT_SIZE;
    if (s.TEXT_SPEED)      CONFIG.TEXT_SPEED      = s.TEXT_SPEED;
    if (typeof s.SOUND_ENABLED === 'boolean') AudioSystem.getInstance().setEnabled(s.SOUND_ENABLED);
    refreshSoundLabel();
  } catch {}

  const bindOptionGroup = <T extends string>(
    ids: readonly string[],
    values: readonly T[],
    getVal: () => T,
    setVal: (v: T) => void,
    activeClass: string
  ) => {
    const refresh = () => {
      ids.forEach((id, i) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.className = `px-2 py-0.5 rounded border text-[11px] ${
          getVal() === values[i] ? activeClass : 'bg-neutral-700 border-neutral-600 text-neutral-300 hover:bg-neutral-600'
        }`;
      });
    };
    ids.forEach((id, i) => {
      document.getElementById(id)?.addEventListener('click', () => { setVal(values[i]); saveSettings(); refresh(); });
    });
    return refresh;
  };

  const refreshAllSettings = [
    bindOptionGroup(['narr-lucas','narr-sierra','narr-sub'], ['LUCAS','SIERRA','SUBTITLE'] as const,
      () => CONFIG.NARRATION_STYLE, v => { CONFIG.NARRATION_STYLE = v; }, 'bg-amber-500 border-amber-400 text-black font-bold'),
    bindOptionGroup(['cur-modern','cur-classic'], ['MODERN','CLASSIC'] as const,
      () => CONFIG.CURSOR_STYLE, v => { CONFIG.CURSOR_STYLE = v; }, 'bg-blue-500 border-blue-400 text-white font-bold'),
    bindOptionGroup(['text-small','text-medium','text-large'], ['SMALL','MEDIUM','LARGE'] as const,
      () => CONFIG.TEXT_SIZE, v => { CONFIG.TEXT_SIZE = v; }, 'bg-green-500 border-green-400 text-white font-bold'),
    bindOptionGroup(['speed-slow','speed-normal','speed-fast','speed-instant'], ['SLOW','NORMAL','FAST','INSTANT'] as const,
      () => CONFIG.TEXT_SPEED, v => { CONFIG.TEXT_SPEED = v; }, 'bg-purple-500 border-purple-400 text-white font-bold'),
  ];

  const openSettings = () => { refreshAllSettings.forEach(fn => fn()); settingsModal?.classList.remove('hidden'); };
  btnSettings?.addEventListener('click', openSettings);
  window.addEventListener('pycapge:open-settings-menu', () => refreshAllSettings.forEach(fn => fn()));
  btnCloseSettings?.addEventListener('click', () => settingsModal?.classList.add('hidden'));

  let helpActive = false;
  const refreshHelpLabel = () => {
    if (helpIcon) helpIcon.textContent = i18n.t(helpActive ? 'UI_HELP_BTN_ON' : 'UI_HELP_BTN');
    if (btnHelp) {
      btnHelp.className = helpActive
        ? 'bg-amber-600 hover:bg-amber-500 border border-amber-400 px-3 py-1.5 rounded transition font-medium flex items-center space-x-1 text-black'
        : 'bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 border border-neutral-700 px-3 py-1.5 rounded transition font-medium flex items-center space-x-1';
    }
  };
  refreshHelpLabel();
  btnHelp?.addEventListener('click', () => game.toggleGameHelp());
  window.addEventListener('pycapge:help-toggled', (e: Event) => {
    helpActive = !!(e as CustomEvent).detail?.active;
    refreshHelpLabel();
  });

  i18n.onLocaleChange = () => {
    document.documentElement.lang = i18n.currentLocale;
    updateLangIcon();
    applyTranslations();
    refreshSoundLabel();
    refreshHelpLabel();
    refreshSlotsUI();
    renderLangList(langSearch?.value || '');
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  MODO MOBILE (Pantalla completa + paneles laterales canvas + touch)
// ════════════════════════════════════════════════════════════════════════════

let mobileMetrics: ScaleMetrics = {
  scaleFactor: 1, offsetX: 0, offsetY: 0,
  physicalW: 800, physicalH: 450,
  panelW: 96, screenW: 992, screenH: 450
};

function calculateMobileLayout(gameCanvas: HTMLCanvasElement, uiCanvas: HTMLCanvasElement) {
  const screenW = Math.round(window.visualViewport?.width ?? window.innerWidth);
  const screenH = Math.round(window.visualViewport?.height ?? window.innerHeight);

  const minPanelW  = Math.min(115, Math.max(88, Math.floor(screenW * 0.13)));
  const maxGameW   = Math.max(200, screenW - minPanelW * 2);
  const minActionH = Math.max(28, Math.round(screenH * 0.075));
  const maxGameH   = Math.max(150, screenH - minActionH);

  const scale     = Math.min(maxGameH / CONFIG.GAME_AREA_HEIGHT, maxGameW / CONFIG.GAME_WIDTH);
  const gamePhysW = Math.round(CONFIG.GAME_WIDTH * scale);
  const gamePhysH = Math.round(CONFIG.GAME_AREA_HEIGHT * scale);
  const totalSide = Math.max(0, screenW - gamePhysW);
  const panelW    = Math.floor(totalSide / 2);
  const offsetX   = panelW;
  const offsetY   = 0;

  gameCanvas.style.position = 'absolute';
  gameCanvas.style.left     = `${offsetX}px`;
  gameCanvas.style.top      = `${offsetY}px`;
  gameCanvas.style.width    = `${gamePhysW}px`;
  gameCanvas.style.height   = `${gamePhysH}px`;

  uiCanvas.width  = screenW;
  uiCanvas.height = screenH;
  uiCanvas.style.position = 'absolute';
  uiCanvas.style.left = '0'; uiCanvas.style.top = '0';
  uiCanvas.style.width  = `${screenW}px`;
  uiCanvas.style.height = `${screenH}px`;

  mobileMetrics = { scaleFactor: scale, offsetX, offsetY, physicalW: gamePhysW, physicalH: gamePhysH, panelW, screenW, screenH };
  return mobileMetrics;
}

function toGame(phyX: number, phyY: number) {
  return {
    x: Math.round((phyX - mobileMetrics.offsetX) / mobileMetrics.scaleFactor),
    y: Math.round((phyY - (mobileMetrics.offsetY ?? 0)) / mobileMetrics.scaleFactor),
  };
}

function setupSplashAndFullscreen(onDone: () => void, onResize: () => void) {
  const splash        = document.getElementById('splash');
  const gameContainer = document.getElementById('game-container');
  if (!splash) { onDone(); return; }

  const enterAndStart = () => {
    const el  = document.documentElement as any;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;

    const finish = () => {
      const so = (screen as any).orientation;
      if (so && so.lock) so.lock('landscape').catch(() => {});
      splash.style.display = 'none';
      if (gameContainer) gameContainer.style.display = 'block';
      onResize();
      setTimeout(onResize, 150);
      onDone();
    };

    if (req) {
      try {
        const res = req === el.requestFullscreen ? req.call(el, { navigationUI: 'hide' }) : req.call(el);
        if (res && typeof res.then === 'function') res.then(finish).catch(finish);
        else finish();
      } catch { finish(); }
    } else {
      finish();
    }
  };

  splash.addEventListener('click', enterAndStart, { once: true });

  let wantsFullscreen = true;
  const tryReenterFullscreen = () => {
    const isFs = !!(document.fullscreenElement || (document as any).webkitFullscreenElement);
    if (!wantsFullscreen || splash.style.display !== 'none' || isFs) return;
    const el  = document.documentElement as any;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    const afterFs = () => {
      const so = (screen as any).orientation;
      if (so && so.lock) so.lock('landscape').catch(() => {});
      setTimeout(onResize, 120);
    };
    if (req) {
      try {
        const res = req === el.requestFullscreen ? req.call(el, { navigationUI: 'hide' }) : req.call(el);
        if (res && typeof res.then === 'function') res.then(afterFs).catch(() => {});
        else afterFs();
      } catch {}
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      tryReenterFullscreen();
      setTimeout(tryReenterFullscreen, 150);
    }
  });
  window.addEventListener('focus', () => {
    tryReenterFullscreen();
    setTimeout(tryReenterFullscreen, 150);
  });
  // Los navegadores móviles bloquean requestFullscreen fuera de un gesto del usuario;
  // al volver del protector de pantalla, el primer toque restaura la pantalla completa al instante.
  document.addEventListener('touchend', tryReenterFullscreen, { capture: true, passive: true });
  document.addEventListener('click', tryReenterFullscreen, { capture: true, passive: true });
}

function setupTouchInput(game: Game, uiCanvas: HTMLCanvasElement) {
  const ui = game.verbBar as MobileUI;
  let longTimer: ReturnType<typeof setTimeout> | null = null;
  let startPos = { phyX: 0, phyY: 0 };
  let lastPhyY = 0;
  let longFired = false;
  let isScrolling = false;
  const LONG_MS = 420;
  const MOVE_THR = 10;

  uiCanvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    startPos = { phyX: t.clientX, phyY: t.clientY };
    lastPhyY = t.clientY;
    longFired = false;
    isScrolling = false;

    ui.handlePointerMove(t.clientX, t.clientY);
    if (t.clientX >= mobileMetrics.offsetX && t.clientX < mobileMetrics.offsetX + mobileMetrics.physicalW &&
        t.clientY >= (mobileMetrics.offsetY ?? 0) && t.clientY < (mobileMetrics.offsetY ?? 0) + mobileMetrics.physicalH) {
      game.handleVirtualMouseMove(toGame(t.clientX, t.clientY));
    }

    longTimer = setTimeout(() => {
      longFired = true;
      const { phyX, phyY } = startPos;
      if (phyX >= mobileMetrics.offsetX && phyX < mobileMetrics.offsetX + mobileMetrics.physicalW &&
          phyY >= (mobileMetrics.offsetY ?? 0) && phyY < (mobileMetrics.offsetY ?? 0) + mobileMetrics.physicalH) {
        game.handleVirtualRightClick(toGame(phyX, phyY));
      }
    }, LONG_MS);
  }, { passive: false });

  uiCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    const dy = t.clientY - lastPhyY;
    lastPhyY = t.clientY;

    const dx  = Math.abs(t.clientX - startPos.phyX);
    const dyt = Math.abs(t.clientY - startPos.phyY);
    if ((dx > MOVE_THR || dyt > MOVE_THR) && longTimer) {
      clearTimeout(longTimer); longTimer = null;
    }

    if (dyt > MOVE_THR && !isScrolling) isScrolling = true;
    if (isScrolling) {
      const inPanel = t.clientX < mobileMetrics.panelW || t.clientX >= mobileMetrics.panelW + mobileMetrics.physicalW;
      if (inPanel || ui.hasScrollableModal()) { ui.scrollPanel(t.clientX, -dy); return; }
    }

    ui.handlePointerMove(t.clientX, t.clientY);
    if (t.clientX >= mobileMetrics.offsetX && t.clientX < mobileMetrics.offsetX + mobileMetrics.physicalW &&
        t.clientY >= (mobileMetrics.offsetY ?? 0) && t.clientY < (mobileMetrics.offsetY ?? 0) + mobileMetrics.physicalH) {
      game.handleVirtualMouseMove(toGame(t.clientX, t.clientY));
    }
  }, { passive: false });

  uiCanvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (longTimer) { clearTimeout(longTimer); longTimer = null; }
    ui.clearPointerHover();
    if (longFired || isScrolling) return;

    const t = e.changedTouches[0];
    const phyX = t.clientX, phyY = t.clientY;
    if (ui.handleTap(phyX, phyY)) return;

    if (phyX >= mobileMetrics.offsetX && phyX < mobileMetrics.offsetX + mobileMetrics.physicalW &&
        phyY >= (mobileMetrics.offsetY ?? 0) && phyY < (mobileMetrics.offsetY ?? 0) + mobileMetrics.physicalH) {
      const pos   = toGame(phyX, phyY);
      game.handleVirtualMouseMove(pos);
      const now   = performance.now();
      const last: number = (uiCanvas as any)._lastTap ?? 0;
      const isDbl = now - last < CONFIG.DOUBLE_CLICK_MS;
      (uiCanvas as any)._lastTap = now;
      game.handleVirtualClick(pos, isDbl);
    }
  }, { passive: false });

  uiCanvas.addEventListener('mousemove', (e) => {
    ui.handlePointerMove(e.clientX, e.clientY);
    if (e.clientX >= mobileMetrics.offsetX && e.clientX < mobileMetrics.offsetX + mobileMetrics.physicalW &&
        e.clientY >= (mobileMetrics.offsetY ?? 0) && e.clientY < (mobileMetrics.offsetY ?? 0) + mobileMetrics.physicalH) {
      game.handleVirtualMouseMove(toGame(e.clientX, e.clientY));
    }
  });

  uiCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    ui.scrollPanel(e.clientX, e.deltaY * 0.5);
  }, { passive: false });
}

async function bootstrapMobile(): Promise<void> {
  const gameCanvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const uiCanvas   = document.getElementById('ui-canvas')   as HTMLCanvasElement;
  if (!gameCanvas || !uiCanvas) return;

  CONFIG.CURSOR_STYLE    = 'MODERN';
  CONFIG.NARRATION_STYLE = 'LUCAS';
  CONFIG.TEXT_SIZE       = 'MEDIUM';

  const game = new Game(gameCanvas, true);
  (window as any).__game = game;

  calculateMobileLayout(gameCanvas, uiCanvas);
  const onResize = () => {
    calculateMobileLayout(gameCanvas, uiCanvas);
    (game.verbBar as MobileUI).updateMetrics(mobileMetrics);
  };
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 200));
  document.addEventListener('fullscreenchange', () => setTimeout(onResize, 100));

  setupTouchInput(game, uiCanvas);

  const ui  = game.verbBar as MobileUI;
  const ctx = uiCanvas.getContext('2d')!;
  const uiLoop = () => {
    ctx.clearRect(0, 0, mobileMetrics.screenW, mobileMetrics.screenH);
    ui.updateMetrics(mobileMetrics);
    ui.draw(ctx);
    requestAnimationFrame(uiLoop);
  };
  requestAnimationFrame(uiLoop);

  setupSplashAndFullscreen(async () => {
    await game.start();
  }, onResize);
}

// ════════════════════════════════════════════════════════════════════════════
//  ARRANQUE ÚNICO
// ════════════════════════════════════════════════════════════════════════════

const startApp = () => (isMobileMode ? bootstrapMobile() : bootstrapDesktop());

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    startApp().catch(err => console.error('[Bootstrap] Fatal error:', err));
  });
} else {
  startApp().catch(err => console.error('[Bootstrap] Fatal error:', err));
}
