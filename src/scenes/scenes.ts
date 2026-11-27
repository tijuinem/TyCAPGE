import { Hotspot } from '../engine/Hotspot';
import { Scene } from '../engine/Scene';
import { DialogueOption, DialogueTree, HotspotActionContext } from '../types';
import { I18n } from '../engine/I18n';

export function createScenes(
  gameState: Record<string, any>,
  onSceneEnter?: (sceneId: string) => void,
  activeChar: string = 'Gilo'
): Record<string, Scene> {
  const scenes: Record<string, Scene> = {};
  const i18n = I18n.getInstance();

  // ==========================================
  //  ESCENA 1: Avenida de la Paz
  // ==========================================
  const s1 = new Scene(
    'AVDA_PAZ',
    'Avenida de la Paz',
    'avda_paz.jpg',
    'avda_paz_bm.jpg',
    [0.4, 2.2],
    [230, 400]
  );

  s1.onEnter = () => {
    onSceneEnter?.('AVDA_PAZ');
  };
  s1.stepSoundKey = 'step.ogg';

  s1.addExit({ x: 740, y: 0, width: 60, height: 450 }, 'TOWN_HALL', { x: 80, y: 390 }, 'SLIDE_LEFT');
  s1.addExit({ x: 0, y: 0, width: 60, height: 450 }, 'PANORAMIC', { x: 1450, y: 360 }, 'SLIDE_RIGHT');

  // Campana (label_id="BELL")
  s1.addHotspot(new Hotspot({
    name: 'campana',
    label: 'Campana',
    labelId: 'BELL',
    imageFile: 'campana.png',
    x: 480,
    y: 200,
    walkTo: { x: 480, y: 330 },
    scale: 0.1,
    primaryVerb: 'LOOK AT',
    description: 'BELL_LOOK',
    actions: {
      'LOOK AT': 'BELL_LOOK',
      'OPEN': 'BELL_OPEN',
      'PUSH': (ctx: HotspotActionContext) => {
        ctx.playSound('church-bell.ogg');
        ctx.showText(i18n.desc('BELL_PUSH'));
      },
      'PULL': (ctx: HotspotActionContext) => {
        ctx.playSound('church-bell.ogg');
        ctx.showText(i18n.desc('BELL_PULL'));
      },
      // Clave con IDs internos (name="martillo" / name="campana"), como en Python
      'USE_martillo_ON_campana': (ctx: HotspotActionContext) => {
        ctx.playSound('church-bell.ogg');
        setTimeout(() => ctx.playSound('medal.ogg'), 600);
        ctx.setFlag('puzzle_campana_resuelto', true);
        ctx.deleteItem('martillo');
        ctx.showText(i18n.desc('BELL_MAGIC_USE'));
      }
    }
  }));

  // Martillo (label_id="HAMMER")
  s1.addHotspot(new Hotspot({
    name: 'martillo',
    label: 'Martillo',
    labelId: 'HAMMER',
    imageFile: 'martillo.png',
    x: 450,
    y: 315,
    walkTo: { x: 450, y: 330 },
    scale: 0.08,
    primaryVerb: 'LOOK AT',
    flagName: 'martillo_recogido',
    description: 'HAMMER_LOOK',
    actions: {
      'LOOK AT': 'HAMMER_LOOK',
      'PICK UP': (ctx: HotspotActionContext) => {
        ctx.playSound('step.ogg');
        ctx.setFlag('martillo_recogido', true);
        ctx.addItem({
          id: 'martillo',
          name: 'Martillo',
          labelId: 'HAMMER',
          imageFile: 'martillo.png',
          description: 'HAMMER_LOOK'
        });
        s1.removeHotspot('martillo');
        ctx.showText(i18n.desc('HAMMER_PICK'));
      }
    }
  }));

  scenes['AVDA_PAZ'] = s1;
  s1.setGameState(gameState);

  // ==========================================
  //  ESCENA 2: Ayuntamiento
  // ==========================================
  const s2 = new Scene(
    'TOWN_HALL',
    'Ayuntamiento',
    'ayun.jpg',
    'ayun_bm.jpg',
    [0.5, 1.8],
    [230, 420]
  );

  s2.onEnter = () => {
    onSceneEnter?.('TOWN_HALL');
  };
  s2.stepSoundKey = 'step_wood.ogg';
  s2.lightmapFile = 'ayun_light.jpg';

  s2.addExit({ x: 0, y: 0, width: 60, height: 450 }, 'AVDA_PAZ', { x: 700, y: 350 }, 'SLIDE_RIGHT');
  s2.addExit({ x: 740, y: 0, width: 60, height: 450 }, 'DARK_ROOM', { x: 80, y: 360 }, 'SLIDE_LEFT');

  // Ventana (label_id="WINDOW_OLD")
  s2.addHotspot(new Hotspot({
    name: 'ventana',
    label: 'Ventana Vieja',
    labelId: 'WINDOW_OLD',
    x: 60,
    y: 90,
    width: 100,
    height: 100,
    walkTo: { x: 110, y: 380 },
    primaryVerb: 'LOOK AT',
    description: 'WINDOW_LOOK',
    actions: {
      'LOOK AT': 'WINDOW_LOOK',
      'OPEN': 'WINDOW_OPEN',
      'PUSH': 'WINDOW_STONE'
    }
  }));

  // Farol antiguo (label_id="LANTERN_OLD")
  s2.addHotspot(new Hotspot({
    name: 'farol',
    label: 'Farol antiguo',
    labelId: 'LANTERN_OLD',
    imageFile: 'farol.png',
    x: 600,
    y: 420,
    scale: 0.1,
    primaryVerb: 'PICK UP',
    walkTo: { x: 570, y: 400 },
    flagName: 'farol_recogido',
    description: 'LANTERN_LOOK',
    actions: {
      'LOOK AT': 'LANTERN_LOOK',
      'PICK UP': (ctx: HotspotActionContext) => {
        ctx.playSound('step.ogg');
        ctx.setFlag('farol_recogido', true);
        ctx.addItem({
          id: 'farol',
          name: 'Farol',
          labelId: 'LANTERN_OLD',
          imageFile: 'farol.png',
          description: 'LANTERN_LOOK'
        });
        s2.removeHotspot('farol');
        ctx.showText(i18n.desc('LANTERN_PICK'));
      }
    }
  }));

  // Hoguera animada interactuable (label_id="BONFIRE") - igual que Python
  s2.addHotspot(new Hotspot({
    name: 'hoguera',
    label: 'Hoguera',
    labelId: 'BONFIRE',
    imageFile: 'hoguera.gif',
    numFrames: 50,
    animSpeed: 50,
    x: 675,
    y: 420,
    scale: 0.9,
    solid: true,
    walkTo: { x: 600, y: 420 },
    primaryVerb: 'LOOK AT',
    description: 'BONFIRE_LOOK',
    actions: {
      'LOOK AT': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc('BONFIRE_LOOK'));
      },
      'OPEN': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc('BONFIRE_OPEN') || 'Me pongo colorado si me acerco demasiado...');
        // Efecto visual: tintado rojo del personaje durante 2 segundos
        (ctx as any).applyTint?.({r: 255, g: 100, b: 100}, 2000);
      },
      'CLOSE': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc('BONFIRE_CLOSE') || 'Mejor me alejo de esto.');
      },
      'PUSH': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc('BONFIRE_PUSH') || '¡Ay! ¡Quema!');
        // Efecto visual: tintado rojo
        (ctx as any).applyTint?.({r: 255, g: 100, b: 100}, 1500);
      },
      'PULL': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc('BONFIRE_PULL') || 'No puedo apagar algo que no entiendo.');
      },
      'USE': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc('BONFIRE_USE') || 'No es una buena idea meterse con una hoguera.');
      }
    }
  }));

  // Segunda máquina demo animada (ambiente decorativo)
  s2.addAmbient({
    imageFile: 'animation_demo.png',
    numFrames: 5,
    animSpeed: 100,
    x: 520,
    y: 420,
    scale: 0.4,
    layer: 'back',
    solid: true
  });

  // Máquina demo animada interactuable (label_id="MACHINE_STRANGE")
  s2.addHotspot(new Hotspot({
    name: 'maquina_demo',
    label: 'Máquina Extraña',
    labelId: 'MACHINE_STRANGE',
    imageFile: 'animation_demo.png',
    numFrames: 5,
    animSpeed: 200,
    loopAnimation: false,
    x: 280,
    y: 420,
    scale: 0.65,
    solid: true,
    primaryVerb: 'USE',
    walkTo: { x: 330, y: 410 },
    actions: {
      'LOOK AT': 'MACHINE_LOOK',
      'USE': (ctx: HotspotActionContext) => {
        ctx.playSound('medal.ogg');
        ctx.playObjectAnimation?.('maquina_demo');
        ctx.showText(i18n.desc('MACHINE_USE'));
      },
      'PUSH': (ctx: HotspotActionContext) => {
        ctx.playObjectAnimation?.('maquina_demo');
        ctx.showText(i18n.desc('MACHINE_PUSH'));
      }
    }
  }));

  scenes['TOWN_HALL'] = s2;
  s2.setGameState(gameState);

  // ==========================================
  //  ESCENA 3: Panorámica (Escena ancha con scroll)
  // ==========================================
  const s3 = new Scene(
    'PANORAMIC',
    'Panorámica',
    'panoramica.jpg',
    'panoramica_bm.jpg',
    [1.8, 2.1],
    [325, 400],
    [],
    'sintonia2.ogg'
  );

  s3.onEnter = () => {
    onSceneEnter?.('PANORAMIC');
  };
  s3.stepSoundKey = 'step_rug.ogg';

  s3.addExit({ x: 1540, y: 0, width: 60, height: 450 }, 'AVDA_PAZ', { x: 80, y: 350 }, 'SLIDE_LEFT');

  // Cubo de Basura (label_id="TRASHCAN")
  s3.addHotspot(new Hotspot({
    name: 'basura',
    label: 'Cubo de Basura',
    labelId: 'TRASHCAN',
    imageFile: 'trashcan.png',
    numFrames: 2,
    loopAnimation: false, // No animar automáticamente
    x: 800,
    y: 355,
    scale: 0.15,
    solid: true,
    walkTo: { x: 875, y: 365 },
    primaryVerb: 'LOOK AT',
    description: 'TRASH_LOOK',
    actions: {
      'LOOK AT': 'TRASH_LOOK',
      'OPEN': (ctx: HotspotActionContext) => {
        // Buscar el hotspot por nombre (más robusto que por posición)
        const hs = s3.getHotspotByName('basura');
        if (hs) hs.currentFrame = 1;
        ctx.showText(i18n.desc('TRASH_OPEN'));
      },
      'CLOSE': (ctx: HotspotActionContext) => {
        const hs = s3.getHotspotByName('basura');
        if (hs) hs.currentFrame = 0;
        ctx.showText(i18n.desc('TRASH_CLOSE'));
      }
    }
  }));

  // Linterna sin pilas (label_id="FLASHLIGHT_EMPTY")
  s3.addHotspot(new Hotspot({
    name: 'linterna_sin_pilas',
    label: 'Linterna sin pilas',
    labelId: 'FLASHLIGHT_EMPTY',
    imageFile: 'linterna_sin_pilas.png',
    x: 950,
    y: 370,
    scale: 0.085,
    walkTo: { x: 950, y: 370 },
    primaryVerb: 'PICK UP',
    flagName: 'linterna_sin_pilas_recogida',
    description: 'FLASHLIGHT_EMPTY_LOOK',
    actions: {
      'LOOK AT': 'FLASHLIGHT_EMPTY_LOOK',
      'PICK UP': (ctx: HotspotActionContext) => {
        ctx.playSound('step.ogg');
        ctx.setFlag('linterna_sin_pilas_recogida', true);
        ctx.addItem({
          id: 'linterna_sin_pilas',
          name: 'Linterna vacía',
          labelId: 'FLASHLIGHT_EMPTY',
          imageFile: 'linterna_sin_pilas.png',
          description: 'FLASHLIGHT_EMPTY_LOOK'
        });
        s3.removeHotspot('linterna_sin_pilas');
        ctx.showText(i18n.desc('FLASHLIGHT_EMPTY_PICK'));
      }
    }
  }));

  // Pilas (label_id="BATTERIES")
  s3.addHotspot(new Hotspot({
    name: 'pilas',
    label: 'Pilas',
    labelId: 'BATTERIES',
    imageFile: 'pilas_linterna.png',
    x: 1050,
    y: 370,
    scale: 0.08,
    walkTo: { x: 1050, y: 370 },
    primaryVerb: 'PICK UP',
    flagName: 'pilas_recogidas',
    description: 'BATTERIES_LOOK',
    actions: {
      'LOOK AT': 'BATTERIES_LOOK',
      'PICK UP': (ctx: HotspotActionContext) => {
        ctx.playSound('step.ogg');
        ctx.setFlag('pilas_recogidas', true);
        ctx.addItem({
          id: 'pilas',
          name: 'Pilas',
          labelId: 'BATTERIES',
          imageFile: 'pilas_linterna.png',
          description: 'BATTERIES_LOOK'
        });
        s3.removeHotspot('pilas');
        ctx.showText(i18n.desc('BATTERIES_PICK'));
      }
    }
  }));

  // Pala pesada en el suelo (label_id="SHOVEL")
  s3.addHotspot(new Hotspot({
    name: 'pala',
    label: 'Pala Pesada',
    labelId: 'SHOVEL',
    imageFile: 'objects_pala.png',
    x: 570,
    y: 360,
    scale: 0.1,
    walkTo: { x: 570, y: 360 },
    primaryVerb: 'PICK UP',
    flagName: 'pala_recogida',
    description: 'SHOVEL_LOOK_GILO',
    actions: {
      'LOOK AT': (ctx: HotspotActionContext) => {
        ctx.showText(i18n.desc(ctx.player.charId === 'Bart' ? 'SHOVEL_LOOK_BART' : 'SHOVEL_LOOK_GILO'));
      },
      'PICK UP': (ctx: HotspotActionContext) => {
        if (ctx.player.charId === 'Bart') {
          ctx.playSound('medal.ogg');
          ctx.setFlag('pala_recogida', true);
          ctx.addItem({
            id: 'pala',
            name: 'Pala Pesada',
            labelId: 'SHOVEL',
            imageFile: 'objects_pala.png',
            description: 'SHOVEL_LOOK_BART'
          });
          s3.removeHotspot('pala');
          ctx.showText(i18n.desc('SHOVEL_BART_PICK'));
        } else {
          ctx.showText(i18n.desc('SHOVEL_GILO_FAIL'));
        }
      },
      'USE': 'SHOVEL_USE',
      'PUSH': 'SHOVEL_PUSH'
    }
  }));

  // Cuervo volador ambiente (label_id="BIRD")
  s3.addAmbient({
    imageFile: 'crow8.gif',
    numFrames: 8,
    animSpeed: 120,
    x: -50,
    y: 110,
    scale: 0.35,
    moveTo: { x: 1700, y: 140 },
    moveSpeed: 95,
    loopMove: true,
    label: i18n.item('BIRD')
  });

  // NPC intercambiable: Bart (si juegas con Gilo) o Gilo (si juegas con Bart)
  if (activeChar === 'Gilo') {
    s3.addHotspot(new Hotspot({
      name: 'bart',
      label: 'Bart',
      labelId: 'NPC_BART',
      imageFile: 'bart_d.gif',
      x: 200,
      y: 360,
      scale: 0.6,
      walkTo: { x: 260, y: 360 },
      primaryVerb: 'TALK TO',
      solid: true,
      actions: {
        'LOOK AT': 'NPC_BART_LOOK',
        'TALK TO': 'NPC_BART_TALK',
        'USE': (ctx: HotspotActionContext) => {
          ctx.switchPlayer('Bart');
        },
        'PUSH': 'NPC_BART_PUSH'
      }
    }));
  } else {
    s3.addHotspot(new Hotspot({
      name: 'gilo',
      label: 'Gilo',
      labelId: 'NPC_GILO',
      imageFile: 'gilo_d.gif',
      x: 200,
      y: 360,
      scale: 0.6,
      walkTo: { x: 260, y: 360 },
      primaryVerb: 'TALK TO',
      solid: true,
      actions: {
        'LOOK AT': 'NPC_GILO_LOOK',
        'TALK TO': 'NPC_GILO_TALK',
        'USE': (ctx: HotspotActionContext) => {
          ctx.switchPlayer('Gilo');
        },
        'PUSH': 'NPC_GILO_PUSH'
      }
    }));
  }

  // NPC Garba con árbol de diálogo completo
  // Se construye en el momento de hablar (coge el idioma ACTUAL), como en Python.
  const buildGarbaDialogueTree = (hasFlashlight: boolean): DialogueTree => {
    const startOptions: DialogueOption[] = [
      {
        text: i18n.dialogue('GARBA_START_OPT2'),
        response: i18n.dialogue('GARBA_START_ANS2'),
        next: 'quiero_linterna'
      },
      {
        text: i18n.dialogue('GARBA_START_OPT3'),
        response: i18n.dialogue('GARBA_START_ANS3'),
        next: 'start'
      },
      {
        text: i18n.dialogue('GARBA_START_OPT4'),
        response: i18n.dialogue('GARBA_START_ANS4'),
        next: 'EXIT'
      }
    ];
    if (hasFlashlight) {
      startOptions.unshift({
        text: i18n.dialogue('GARBA_START_OPT1'),
        response: i18n.dialogue('GARBA_START_ANS1'),
        next: 'start'
      });
    }
    return {
      start: { options: startOptions },
      quiero_linterna: {
        options: [
          {
            text: i18n.dialogue('GARBA_WANT_OPT1'),
            response: i18n.dialogue('GARBA_WANT_ANS1'),
            next: 'quiero_linterna'
          },
          {
            text: i18n.dialogue('GARBA_WANT_OPT3'),
            response: i18n.dialogue('GARBA_WANT_ANS3'),
            next: 'start'
          }
        ]
      }
    };
  };

  s3.addHotspot(new Hotspot({
    name: 'garba',
    label: 'Garba',
    labelId: 'NPC_GARBA',
    imageFile: 'garba_tr.gif',
    numFrames: 6,
    animSpeed: 250,
    x: 1250,
    y: 360,
    scale: 0.65,
    walkTo: { x: 1340, y: 360 },
    primaryVerb: 'TALK TO',
    actions: {
      'LOOK AT': 'NPC_GARBA_LOOK',
      'TALK TO': (ctx: HotspotActionContext) => {
        const hasFlashlight = ctx.inventory.some((i: any) => i.id === 'linterna_con_pilas');
        ctx.startDialogue(buildGarbaDialogueTree(hasFlashlight), 'start', s3.getHotspotByName('garba'));
      },
      'GIVE_linterna_con_pilas_ON_garba': (ctx: HotspotActionContext) => {
        ctx.playSound('medal.ogg');
        ctx.deleteItem('linterna_con_pilas');
        ctx.setFlag('linterna_dada_garba', true);
        ctx.showText(i18n.desc('GARBA_GIVE_FLASHLIGHT'));
      }
    }
  }));

  scenes['PANORAMIC'] = s3;
  s3.setGameState(gameState);

  // ==========================================
  //  ESCENA 4: Cuarto Oscuro
  // ==========================================
  const s4 = new Scene(
    'DARK_ROOM',
    'Escena sin luz',
    'darkness-room.jpg',
    'darkness-room_bm.jpg',
    [1.75, 2.2],
    [325, 400],
    [],
    undefined,
    true  // isDark = true → efecto de linterna
  );

  s4.onEnter = () => {
    onSceneEnter?.('DARK_ROOM');
  };
  s4.stepSoundKey = 'step.ogg';

  s4.addExit({ x: 0, y: 0, width: 60, height: 450 }, 'TOWN_HALL', { x: 700, y: 390 }, 'SLIDE_RIGHT');

  s4.addHotspot(new Hotspot({
    name: 'mapa',
    label: 'Mapa Viejo',
    labelId: 'MAP',
    imageFile: 'mapa1.png',
    x: 400,
    y: 360,
    scale: 0.12,
    walkTo: { x: 400, y: 370 },
    primaryVerb: 'LOOK AT',
    flagName: 'tengo_mapa',
    description: 'MAP_LOOK',
    actions: {
      'LOOK AT': 'MAP_LOOK',
      'PICK UP': (ctx: HotspotActionContext) => {
        ctx.playSound('step.ogg');
        ctx.setFlag('tengo_mapa', true);
        ctx.addItem({
          id: 'mapa',
          name: 'Mapa',
          labelId: 'MAP',
          imageFile: 'mapa1.png',
          description: 'MAP_LOOK'
        });
        s4.removeHotspot('mapa');
        ctx.showText(i18n.desc('MAP_PICK'));
      }
    }
  }));

  scenes['DARK_ROOM'] = s4;
  s4.setGameState(gameState);

  // ==========================================
  //  ESCENA 5: Bosque Parallax (Final)
  // ==========================================
  const s5 = new Scene(
    'PARALLAX',
    'Bosque Parallax',
    'parallax_middle.webp',
    'parallax_middle_bm.webp',
    [1.5, 2.0],
    [350, 480],
    [
      { imageFile: 'parallax_far.webp',    factor: 0.0 },   // Cielo estático
      { imageFile: 'parallax_middle.webp', factor: 1.0 },   // Suelo normal
      { imageFile: 'parallax_near.webp',   factor: 1.6 }    // Primer plano
    ],
    'fores_bird_pymapge.ogg',
    false,
    -15  // autoScrollSpeed: nubes moviéndose lentamente
  );

  s5.onEnter = () => {
    onSceneEnter?.('PARALLAX');
  };
  s5.stepSoundKey = 'step_grass.ogg';

  // Marca de la X (El Tesoro Final) (label_id="MARK_X")
  s5.addHotspot(new Hotspot({
    name: 'marca_final',
    label: 'Marca en el suelo',
    labelId: 'MARK_X',
    imageFile: 'x_the_end.png',
    x: 620,
    y: 400,
    scale: 0.4,
    walkTo: { x: 570, y: 400 },
    primaryVerb: 'LOOK AT',
    description: 'MARK_LOOK',
    actions: {
      'LOOK AT': 'MARK_LOOK',
      'USE': 'MARK_USE_FAIL',
      'PUSH': 'MARK_PUSH_FAIL',
      'USE_pala_ON_marca_final': (ctx: HotspotActionContext) => {
        ctx.playSound('medal.ogg');
        ctx.setFlag('juego_completado', true);
        ctx.showText(i18n.desc('MARK_HIT_OBJ'));
      }
    }
  }));

  scenes['PARALLAX'] = s5;
  s5.setGameState(gameState);

  return scenes;
}
