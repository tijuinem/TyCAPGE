<div align="center">

**🌐 Idioma:** [🇺🇸 English](README.md) | **🇪🇸 Español**

# TyCAPGE
**Motor de Aventuras Gráficas Clásicas Point-and-Click en TypeScript (Versión Web)**

<img src="public/assets/backgrounds/logo_pycapge.png" alt="Logo de TyCAPGE" width="380">

[![Licencia: GPLv3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Build](https://img.shields.io/github/actions/workflow/status/tijuinem/TyCAPGE/build.yml?style=flat-square&label=Build)](.github/workflows/build.yml)

</div>

---

## Resumen

**TyCAPGE** es la adaptación web de código abierto de [**PyCAPGE**](https://github.com/tijuinem/pycapge), desarrollada en **TypeScript**, **HTML5 Canvas 2D**, **Tailwind CSS** y **Howler.js**.

Lleva las aventuras gráficas clásicas estilo SCUMM directamente a navegadores de escritorio y móvil desde una **única compilación responsiva** (`dist/`), sin dependencias de servidor.

---

## Características

- **Diseño Responsivo Unificado**: Se adapta automáticamente entre modo Escritorio (barra inferior clásica SCUMM + modales HTML) y modo Móvil/Táctil (paneles laterales en canvas + modales táctiles) en un único `dist/`.
- **9 Verbos Clásicos SCUMM**: `ABRIR`, `CERRAR`, `EMPUJAR`, `TIRAR`, `COGER`, `USAR`, `HABLAR CON`, `DAR`, `MIRAR`, con constructor de frases de acción, clic derecho para verbo principal y doble clic para caminar rápido o salir al instante.
- **5 Escenas Jugables de Demostración**: *Avenida de la Paz*, *Ayuntamiento*, *Calle Panorámica*, *Cuarto Oscuro* (iluminación radial con linterna/farol) y *Bosque Parallax* (parallax multicapa + autoscroll).
- **Pathfinding y Escalado por Profundidad**: Búsqueda de caminos A* sobre máscaras transitables (`*_bm.*`), escalado dinámico del personaje según su coordenada Y e iluminación por lightmaps.
- **Diálogos, Cutscenes y Cinemáticas**: Árboles de diálogo ramificados, estilos de narración `LUCAS` / `SIERRA` / `SUBTITLE`, escenas secuenciadas (`MOVE`, `SAY`, `WAIT`, `FACE`, `ANIM`, `FUNC`) y diapositivas con zoom en intro y final.
- **Mapa Interactivo de Viaje**: Navegación por pines con transiciones de zoom.
- **57 Idiomas (i18n)**: Cambio de idioma en tiempo real para interfaz, objetos y diálogos.
- **5 Ranuras de Guardado**: Persistencia en `localStorage` guardando escena, posición, personaje activo, inventario y variables de estado.
- **Motor de Audio**: Música por escena, sonido de pasos según superficie y efectos de sonido con Howler.js.

---

## Estructura del Proyecto

```text
TyCAPGE/
├── index.html              # HTML único de entrada (modos escritorio y móvil)
├── package.json
├── vite.config.ts
├── public/
│   └── assets/             # Fondos, sprites, hotspots, objetos, sonidos y 57 idiomas
└── src/
    ├── main.ts             # Arranque responsivo (Escritorio / Móvil)
    ├── config.ts           # Constantes del motor y definición de personajes
    ├── types.ts            # Interfaces TypeScript
    ├── style.css           # Estilos responsivos y modales
    ├── engine/             # Núcleo del motor (Game, Scene, Player, Pathfinding, Audio, I18n, Save, Map...)
    ├── scenes/             # Definición de escenas y variables globales del juego
    └── ui/                 # VerbBar (Escritorio) y MobileUI (Interfaz táctil en Canvas)
```

---

## Primeros Pasos

### Requisitos
- [Node.js](https://nodejs.org/) 18+ (recomendado 20 o 22)

### Instalación y Desarrollo

```bash
npm install
npm run dev
```

### Compilación para Producción

```bash
npm run build
```

Compila TypeScript (`tsc`) y empaqueta la aplicación en `dist/`. Puedes previsualizar la build en local con:

```bash
npm run preview
```

Para publicar en producción, sube el contenido de `dist/` a cualquier servidor web estático (Nginx, Apache, GitHub Pages, Netlify, Cloudflare Pages, etc.).

---

## Controles (Escritorio)

| Entrada | Acción |
|---------|--------|
| **Clic Izquierdo** | Caminar / Ejecutar verbo seleccionado sobre hotspot u objeto |
| **Clic Derecho** | Ejecutar directamente el verbo principal del hotspot |
| **Doble Clic** | Caminar rápido / Salida instantánea |
| **Espacio / Enter** | Saltar o limpiar texto flotante |
| **F1** | Activar/desactivar pistas en pantalla |
| **F2** | Abrir menú de Guardar / Cargar |
| **F3** | Abrir menú de Ajustes |
| **F4** | Activar/desactivar modo Debug (máscara, hitboxes, coordenadas) |
| **Esc** | Cancelar verbo / Cerrar mapa o diálogo / Saltar cutscene |

---

## Licencia

Este proyecto está licenciado bajo la **GNU General Public License v3.0 (GPLv3)** — consulta el archivo [LICENSE](LICENSE) para más detalles.

