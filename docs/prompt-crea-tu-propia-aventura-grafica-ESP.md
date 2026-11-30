# CREA TU PROPIA AVENTURA GRÁFICA ESTILO SCUMM CON TyCAPGE

Vamos a crear una aventura gráfica estilo SCUMM usando el motor TyCAPGE, que puedes descargar desde:

- https://github.com/tijuinem/TyCAPGE
- https://sourceforge.net/projects/tycapge/

Puedes descargar ambos y comprobar las diferentes versiones para quedarte con la más actualizada.
Crea una carpeta y despliega lo que necesites.

---

## HISTORIA DE LA AVENTURA

**Título:** En busca de la pala del destino

**LogLine:** La aventura es una DEMO donde el protagonista recorre varias pantallas buscando una pala para encontrar un tesoro.

**Créditos:** Hecha por Garba en el año 2006. Se agradece a todos los que os la descargáis.

---

## CARPETA DE FICHEROS

Tienes algunos ficheros gráficos ya creados guardados aquí. El resto son imágenes que tendrás que crear y guardar en estas mismas carpetas.

### `public/assets/` — Assets estáticos

| Carpeta | Qué contiene |
|---|---|
| `backgrounds/` | Fondos de escenas (`.jpg`/`.png`) + sus máscaras walkable (`*_bm.*`) + lightmaps (`*_light.*`) + Capas parallax. |
| `hotspots/` | Sprites de objetos interactivos en escena y sprites de personajes NPCs/jugadores (`.png`, `.gif`). |
| `items/` | Sprites del personaje jugable para cada animación de verbo y dirección (`gilo_wr.gif`, `gilo_pick.gif`, etc.). |
| `objects/` | Iconos de los objetos en el inventario (`.png`). Puedes usar un objeto en pantalla diferente, y cuando pasa a inventario tendrá otra forma. |
| `cursor/` | Cursores animados por verbo activo (`m_look.gif`, `m_take.gif`, `m_use.gif`, etc.). |
| `snd/` | Sonidos y música en `.ogg`: pasos, campanas, sintonías, efectos. |
| `languages/` | Un fichero `.json` por idioma con todos los textos del juego (57 idiomas disponibles). |

---

## PERSONAJES

Los archivos gráficos se llaman igual que los personajes: `gilo_wr.gif`, `bart_d.gif`, etc.

### Principal

| NOMBRE | DESCRIPCIÓN |
|---|---|
| Gilo | Personaje principal. Tiene todos sus movimientos: caminar (4 direcciones), hablar, coger, empujar, tirar, abrir, cerrar, dar, idle, cool. |

### Secundarios

| NOMBRE | DESCRIPCIÓN |
|---|---|
| Bart | NPC que puede entrar en acción. Se puede cambiar el control del juego a él (con el verbo USAR sobre Bart). Tiene los mismos sprites de movimiento que Gilo. Es el único personaje capaz de levantar la pala pesada. |
| Garba | NPC con movimiento de caminar animado. Tiene un árbol de diálogo ramificado. Se mueve y habla. Acepta el objeto "linterna con pilas" mediante el verbo DAR. |

---

## PANTALLA DE TÍTULO

Fondo: imagen `pycapge_tittle.png` (con efecto de fade-in al entrar y pulsación animada del logo).

Tres botones de menú:
- **Nueva Partida** → lanza la intro cinematográfica y arranca el juego.
- **Cargar Partida** → abre el menú de guardado/carga (5 slots con `localStorage`).
- **Créditos** → abre la pantalla de créditos con scroll y fondo de estrellas.

Música de fondo: `sintonia1.ogg` (en bucle, volumen 0.4).

---

## INTRODUCCIÓN (CINEMÁTICA)

Cuatro diapositivas consecutivas. Cada una dura 4-5 segundos. Se puede saltar con clic o tecla Espacio / Enter / Escape.

| # | Imagen | Texto en subtítulo | Efecto | Música |
|---|---|---|---|---|
| 1 | `avda_paz.jpg` | "Año 2001. La ciudad parecía tranquila..." | Ninguno | Silencio |
| 2 | `ayun.jpg` | "Pero en el Ayuntamiento se tramaba algo oscuro." | Ninguno | Silencio |
| 3 | `darkness-room.jpg` | "Solo un héroe (o dos) podrían detenerlo." | Ninguno | Silencio |
| 4 | `logo_pycapge.png` | (sin texto) | Zoom out desde 1.8x hasta 1.0x | `sintonia3.ogg` |

Terminada la intro, fade-in a la **Escena 1 (Avenida de la Paz)**.

---

## ESCENA 1 — "Avenida de la Paz"

**Tipo:** Estándar.
**Imágenes:** `avda_paz.jpg` / máscara `avda_paz_bm.jpg`
**Perspectiva (depth scale):** mínimo 0.4 (lejos) / máximo 2.2 (cerca)
**Spawn inicial del jugador:** x=280, y=350
**Pasos:** `step.ogg` (suelo por defecto)
**Música:** No tiene sintonía propia (hereda el silencio de la intro)
**Mensaje al entrar (primera vez):** Texto flotante de demo al jugador.

### Salidas

| Dirección | Destino | Transición | Spawn en destino |
|---|---|---|---|
| Derecha (x=740, ancho 60) | Ayuntamiento | SLIDE_LEFT | x=80, y=390 |
| Izquierda (x=0, ancho 60) | Panorámica | SLIDE_RIGHT | x=1450, y=360 |

### Hotspots — Objetos en pantalla

#### Campana

- **Archivo:** `campana.png` — Estático, no animado
- **Posición:** x=480, y=200 — El jugador camina a x=480, y=330
- **Escala:** 0.1
- **Verbo por defecto:** MIRAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Es una campana realmente grande." |
| ABRIR | "Es de bronce macizo." |
| EMPUJAR | Suena `church-bell.ogg` + "¡Ding!" |
| TIRAR | Suena `church-bell.ogg` + "¡Dooooooonng! Menudo Badajo." |
| USAR martillo CON campana | Suena `church-bell.ogg`, luego a los 600ms suena `medal.ogg`. Texto: "¡El sonido resuena el doble con la magia!". Activa flag `puzzle_campana_resuelto = true`. Elimina el martillo del inventario. |

#### Martillo

- **Archivo:** `martillo.png` — Estático
- **Posición:** x=450, y=315 — El jugador camina a x=450, y=330
- **Escala:** 0.08
- **Verbo por defecto:** MIRAR
- **Flag de control:** `martillo_recogido` (desaparece de la escena cuando se coge)

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Martillo de carpintero." |
| COGER | Suena `step.ogg`. Pasa a inventario como `martillo.png` (objeto/`martillo.png`). Texto: "Vale, me lo llevo." Activa flag `martillo_recogido = true`. |

---

## ESCENA 2 — "Ayuntamiento"

**Tipo:** Estándar con lightmap.
**Imágenes:** `ayun.jpg` / máscara `ayun_bm.jpg` / lightmap `ayun_light.jpg`
**Perspectiva:** mínimo 0.5 / máximo 1.8
**Spawn (desde Avenida):** x=80, y=390
**Pasos:** `step_wood.ogg` (suelo de madera)
**Música:** No tiene sintonía propia.

**Cutscene al entrar por primera vez:**
1. Espera 1 segundo.
2. El jugador camina al centro (x=400, y=450).
3. Se gira hacia la cámara.
4. Espera 0.5 segundos.
5. Texto sobre el jugador (blanco): "Estuve aquí hace 25 años..."
6. Texto sobre el jugador (blanco): "...nada ha cambiado."
7. Espera 0.5 segundos. Fin de cutscene.

### Salidas

| Dirección | Destino | Transición | Spawn en destino |
|---|---|---|---|
| Izquierda (x=0, ancho 60) | Avenida de la Paz | SLIDE_RIGHT | x=700, y=350 |
| Derecha (x=740, ancho 60) | Cuarto Oscuro | SLIDE_LEFT | x=80, y=360 |

### Hotspots — Objetos en pantalla

#### Ventana Vieja

- **Tipo:** Silueta invisible (sin imagen, hitbox x=60, y=90, 100×100)
- **El jugador camina a:** x=110, y=380
- **Verbo por defecto:** MIRAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Es la ventana de la Sra. Fletcher." |
| ABRIR | "Está atascada, lleva años pintada." |
| EMPUJAR | "Mejor no rompo nada hoy." |

#### Farol antiguo

- **Archivo:** `farol.png` — Estático
- **Posición:** x=600, y=420
- **Escala:** 0.1
- **Verbo por defecto:** COGER
- **Flag de control:** `farol_recogido`

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Un farol de Aliexpress." |
| COGER | Suena `step.ogg`. Pasa a inventario como `farol.png` (objeto/`farol.png`). Texto: "Me lo llevo." Activa `farol_recogido = true`. |

> **Nota del motor:** Tener el farol (o la linterna con pilas) en el inventario activa el efecto de iluminación radial en la Escena 4 (Cuarto Oscuro).

#### Hoguera (animada, sólida)

- **Archivo:** `hoguera.gif` — 50 frames, velocidad 50ms, en bucle
- **Posición:** x=675, y=420 — Escala 0.9 — Sólida (bloquea paso)
- **El jugador camina a:** x=600, y=420
- **Verbo por defecto:** MIRAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Me pongo colorado si me acerco mucho. Cambio de paleta." (efecto de tintado rojo del jugador) |
| ABRIR | "Me pongo colorado si me acerco demasiado..." + tintado rojo 2 segundos |
| CERRAR | "Mejor me alejo de esto." |
| EMPUJAR | "¡Ay! ¡Quema!" + tintado rojo 1.5 segundos |
| TIRAR | "No puedo apagar algo que no entiendo." |
| USAR | "No es una buena idea meterse con una hoguera." |

#### Máquina Extraña (animada interactuable)

- **Archivo:** `animation_demo.png` — 5 frames, velocidad 200ms, **sin bucle automático** (se activa manualmente)
- **Posición:** x=280, y=420 — Escala 0.65 — Sólida
- **El jugador camina a:** x=330, y=410
- **Verbo por defecto:** USAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Parece una maquinaria compleja." |
| USAR | Suena `medal.ogg`. Reproduce la animación una vez. Texto: "¡Funciona!" |
| EMPUJAR | Reproduce la animación una vez. Texto: "Le doy un empujoncito..." |

> **Nota:** También hay una segunda máquina igual en posición x=520 como elemento de **ambiente decorativo** (capa de fondo, sin interacción).

---

## ESCENA 3 — "Panorámica"

**Tipo:** Escena ancha con scroll horizontal (el fondo es más ancho que la pantalla, la cámara sigue al jugador).
**Imágenes:** `panoramica.jpg` / máscara `panoramica_bm.jpg`
**Perspectiva:** mínimo 1.8 / máximo 2.1
**Spawn (desde Avenida):** x=1450, y=360
**Pasos:** `step_rug.ogg`
**Música:** `sintonia2.ogg` (una sola vez, no en bucle)
**Mensaje al entrar (primera vez):** "Esto es un ejemplo de pantalla con SCROLL horizontal" (amarillo claro, 4 segundos).

### Salidas

| Dirección | Destino | Transición | Spawn en destino |
|---|---|---|---|
| Derecha (x=1540, ancho 60) | Avenida de la Paz | SLIDE_LEFT | x=80, y=350 |

### Hotspots — Objetos en pantalla

#### Cubo de Basura (animado en dos estados)

- **Archivo:** `trashcan.png` — 2 frames, **sin bucle** (frame 0 = cerrado, frame 1 = abierto)
- **Posición:** x=800, y=355 — Escala 0.15 — Sólido
- **El jugador camina a:** x=875, y=365
- **Verbo por defecto:** MIRAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Está lleno de desperdicios." |
| ABRIR | Cambia visualmente al frame 1 (abierto). Texto: "¡Puaj! Qué peste." |
| CERRAR | Cambia visualmente al frame 0 (cerrado). Texto: "Mejor cerrado." |

#### Linterna sin pilas

- **Archivo:** `linterna_sin_pilas.png` — Estático
- **Posición:** x=950, y=370 — Escala 0.085
- **Verbo por defecto:** COGER
- **Flag de control:** `linterna_sin_pilas_recogida`

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "No tiene pilas." |
| COGER | Suena `step.ogg`. Pasa a inventario. Texto: "Me la llevo." Activa `linterna_sin_pilas_recogida = true`. |

#### Pilas

- **Archivo:** `pilas_linterna.png` — Estático
- **Posición:** x=1050, y=370 — Escala 0.08
- **Verbo por defecto:** COGER
- **Flag de control:** `pilas_recogidas`

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Pilas alcalinas." |
| COGER | Suena `step.ogg`. Pasan a inventario. Texto: "Pa la saca." Activa `pilas_recogidas = true`. |

#### Pala Pesada

- **Archivo:** `objects_pala.png` — Estático
- **Posición:** x=570, y=360 — Escala 0.1
- **Verbo por defecto:** COGER
- **Flag de control:** `pala_recogida`

| Verbo | Personaje | Texto / Resultado |
|---|---|---|
| MIRAR | Gilo | "Es de hierro macizo. Necesito a Bart." |
| MIRAR | Bart | "Una pala robusta. Ideal para mis músculos." |
| COGER | Gilo | "Pesa demasiado. Necesito a Bart." — No pasa a inventario. |
| COGER | Bart | Suena `medal.ogg`. Pasa a inventario. Texto: "¡Humpf! Pesa un quintal, pero yo puedo con todo." Activa `pala_recogida = true`. |
| USAR | Cualquiera | "No puedo usarla aquí." |
| EMPUJAR | Cualquiera | "Está muy firme." |

#### Cuervo volador (ambiente)

- **Archivo:** `crow8.gif` — 8 frames, 120ms/frame
- **Comportamiento:** Vuela desde x=-50, y=110 hasta x=1700, y=140 a velocidad 95, en bucle perpetuo.
- **Nombre visible:** "Pájarraco" (solo en modo debug/ayuda)
- **Sin interacción directa.**

#### NPC Bart (si juegas con Gilo) / NPC Gilo (si juegas con Bart)

El personaje que no controlas aparece como NPC en x=200, y=360.

| Verbo | Personaje NPC | Texto / Resultado |
|---|---|---|
| MIRAR | Bart | "Es mi colega Bart. Parece fuerte." |
| HABLAR | Bart | "Eh, Bart. ¿Qué pasa?" |
| EMPUJAR | Bart | "¡Eh! ¡Sin empujar!" |
| USAR | Bart | Cambia el control al personaje Bart. Texto: "¡Ahora controlo a Bart!" Gilo queda como NPC en la escena. |
| MIRAR | Gilo | "Ahí está Gilo, pensando en sus cosas." |
| HABLAR | Gilo | "Sr Gilo ¿ha encontrado algo?" |
| EMPUJAR | Gilo | "¡Oye! Cuidado con el látigo." |
| USAR | Gilo | Cambia el control de vuelta a Gilo. |

#### NPC Garba (con árbol de diálogo)

- **Archivo:** `garba_tr.gif` — 6 frames, 250ms/frame (caminando)
- **Posición:** x=1250, y=360 — El jugador camina a x=1340, y=360
- **Escala:** 0.65
- **Verbo por defecto:** HABLAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "¿Qué miras? ¿Tengo monos en la cara?" |
| HABLAR | Abre árbol de diálogo (ver abajo). |
| DAR linterna con pilas A Garba | Suena `medal.ogg`. Elimina la linterna del inventario. Activa `linterna_dada_garba = true`. Texto: "Toma Garba, quédatela tú." |

**Árbol de diálogo de Garba:**

> Si el jugador tiene la linterna con pilas en el inventario, aparece una opción extra al inicio.

**Nodo `start`:**

| Opción del jugador | Respuesta de Garba | Siguiente nodo |
|---|---|---|
| *(Solo si tiene linterna)* "¡Mira! Ya he conseguido ponerle pilas a la linterna." | "¡Genial! Sabía que eras un manitas." | `start` |
| "Hola Garba, ¿qué haces aquí?" | "Nada tío, viendo pasar el tiempo. Quiero una linterna con pilas." | `quiero_linterna` |
| "¿Has visto algo sospechoso?" | "Solo a ti corriendo de un lado a otro." | `start` |
| "Luego hablamos." | "Venga, hasta luego." | FIN |

**Nodo `quiero_linterna`:**

| Opción del jugador | Respuesta de Garba | Siguiente nodo |
|---|---|---|
| "¿Para qué quieres una linterna con pilas?" | "Para que cojas dos objetos y los unas en uno solo." | `quiero_linterna` |
| "Cambiemos de tema." | "Vale, dime." | `start` |

---

## ESCENA 4 — "Cuarto Oscuro"

**Tipo:** Escena oscura con efecto de linterna radial.
**Imágenes:** `darkness-room.jpg` / máscara `darkness-room_bm.jpg`
**Perspectiva:** mínimo 1.75 / máximo 2.2
**Spawn (desde Ayuntamiento):** x=80, y=360
**Pasos:** `step.ogg`
**Música:** No tiene sintonía propia.

**Efecto de oscuridad:** La escena se renderiza con un efecto de linterna circular centrado en el jugador. El radio de visión depende de si el jugador lleva en el inventario el `farol` o la `linterna_con_pilas`. Sin ninguno de los dos, el radio de luz es muy pequeño.

**Mensaje al entrar (primera vez, si no se tiene luz):** "¡No veo un pimiento! Necesito luz." (blanco, 3.5 segundos, sigue al jugador).

### Salidas

| Dirección | Destino | Transición | Spawn en destino |
|---|---|---|---|
| Izquierda (x=0, ancho 60) | Ayuntamiento | SLIDE_RIGHT | x=700, y=390 |

### Hotspots — Objetos en pantalla

#### Mapa Viejo

- **Archivo:** `mapa1.png` — Estático
- **Posición:** x=400, y=360 — Escala 0.12
- **Verbo por defecto:** MIRAR
- **Flag de control:** `tengo_mapa`

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Un mapa turístico." |
| COGER | Suena `step.ogg`. Pasa a inventario como `mapa1.png`. Texto: "Me lo llevo." Activa `tengo_mapa = true`. |

> **Nota:** Con el mapa en el inventario y los verbos USAR, ABRIR o MIRAR sobre él desde el inventario, se abre el **Mapa Interactivo de Viaje** (ver sección Mapa).

---

## ESCENA 5 — "Bosque Parallax" (Escena final)

**Tipo:** Escena con parallax multicapa y auto-scroll.
**Imágenes (capas):**
- Fondo lejano (cielo estático, factor 0.0): `parallax_far.webp`
- Capa media / suelo principal (factor 1.0): `parallax_middle.webp` / máscara `parallax_middle_bm.webp`
- Primer plano (factor 1.6): `parallax_near.webp`
- Capa extra decorativa: `parallax_near2.webp`

**Auto-scroll:** −15 px/s (movimiento continuo sutil hacia la izquierda, efecto de nubes en movimiento)
**Perspectiva:** mínimo 1.5 / máximo 2.0
**Spawn (desde Mapa):** x=590, y=370
**Pasos:** `step_grass.ogg`
**Música:** `fores_bird_pymapge.ogg` (sonido ambiental de bosque/pájaros)
**Mensaje al entrar (primera vez):** "ESTA ES LA PANTALLA FINAL" (amarillo claro, 4 segundos).

### Salidas

No tiene salida directa por zonas de la pantalla. Se llega aquí exclusivamente a través del Mapa Interactivo.

### Hotspots — Objetos en pantalla

#### Marca en el suelo (La X del tesoro)

- **Archivo:** `x_the_end.png` — Estático
- **Posición:** x=620, y=400 — Escala 0.4
- **El jugador camina a:** x=570, y=400
- **Verbo por defecto:** MIRAR

| Verbo | Texto / Resultado |
|---|---|
| MIRAR | "Una X gigante pintada en el suelo. Como en los mapas piratas." |
| USAR (sin objeto) | "Necesito algo para cavar." |
| EMPUJAR | "La tierra está muy dura." |
| USAR pala CON marca | Suena `medal.ogg`. Texto: "¡Crac! He dado con algo sólido." Activa flag `juego_completado = true` → **desencadena la secuencia de victoria** (ver Final del juego). |

---

## ACCIONES DE COMBINACIÓN (CRAFTING)

Las siguientes combinaciones se realizan arrastrando un objeto del inventario sobre otro:

| Objeto A | Objeto B | Resultado | Texto / Efecto |
|---|---|---|---|
| Linterna sin pilas | Pilas | Linterna Encendida (`linterna_con_pilas.png`) | Suena `medal.ogg`. Texto: "He combinado [nombre A] con [nombre B]." Activa `linterna_con_pilas_recogida = true`. |
| Cualquier otro par | — | Sin resultado | "No tiene sentido." |

---

## MAPA INTERACTIVO DE VIAJE

Se activa usando, abriendo o mirando el objeto **Mapa Viejo** desde el inventario.

Fondo: `mapa1.jpg`. Se muestran cinco pines de viaje:

| Destino | Posición en el mapa | Spawn al llegar |
|---|---|---|
| Cuarto Oscuro | x=250, y=350 | x=400, y=390 |
| Avenida de la Paz | x=400, y=500 | x=400, y=390 |
| Ayuntamiento | x=200, y=300 | x=435, y=420 |
| Panorámica | x=500, y=360 | x=975, y=400 |
| Bosque Parallax | x=375, y=250 | x=590, y=370 |

Hacer clic en un pin anima el recorrido sobre el mapa y lanza una transición **ZOOM** a la escena de destino.

---

## FINAL DEL JUEGO

Cuando se activa `juego_completado = true` (cavar en la X con la pala), el juego lanza automáticamente la **cinemática de final**:

| # | Imagen | Texto en subtítulo | Efecto | Música |
|---|---|---|---|---|
| 1 | (completar) | "Y así, tras desenterrar el secreto..." | Ninguno | Silencio |
| 2 | (completar) | "La ciudad volvió a la normalidad." | Ninguno | Silencio |
| 3 | (completar) | "GRACIAS POR JUGAR" | Zoom out | `sintonia3.ogg` |

Al terminar la cinemática final, el juego vuelve a la **Pantalla de Título**.

---

## CRÉDITOS

La pantalla de créditos tiene scroll automático sobre fondo negro con estrellas. Se cierra con clic o tecla.

| Sección | Contenido |
|---|---|
| Título | TyCAPGE |
| Subtítulo | Online Classic Adventure Point and Click Game Engine |
| Desarrollado en TypeScript | Portado de PyCAPGE por Garba — www.eduardogarbayo.com |
| Apoyo técnico | Incubadora de proyectos — www.zainder.com |
| Colaboración en los gráficos | www.riojawebs.com |
| Web | TypeScript + HTML5 Canvas 2D — Vite · Tailwind CSS · Howler.js |
| Special thanks | Python Community, Pygame Developers, LucasArts (For inspiration), Chir (Indy Java MAGE) |
| Licencia | GPLv3 · Open Source — (CC) 2024-2026 — Garba, Spain |
| Cierre | GRACIAS POR JUGAR |

---

## CONTROLES (ESCRITORIO)

| Entrada | Acción |
|---|---|
| **Clic izquierdo** | Caminar / Ejecutar verbo seleccionado sobre hotspot o ítem |
| **Clic derecho** | Ejecutar el verbo principal del hotspot directamente |
| **Doble clic en salida** | Viaje rápido instantáneo (sin caminar) |
| **Doble clic en hotspot** | Acción principal rápida |
| **Rueda del ratón** | Desplazar opciones de diálogo |
| **Espacio / Enter** | Saltar o limpiar texto flotante |
| **F1** | Activar/desactivar overlay de pistas (rectángulos de hotspots y salidas) |
| **F2** | Abrir menú Guardar / Cargar (5 slots) |
| **F3** | Abrir menú de Ajustes (cursor, velocidad texto, tamaño texto, idioma, sonido) |
| **F4** | Activar/desactivar modo Debug completo (walkmask, hitboxes, coordenadas, stats) |
| **Escape** | Cancelar verbo / Cerrar mapa o diálogo / Saltar cutscene |

---

## FLAGS GLOBALES DEL JUEGO (`variables.ts`)

| Flag | Valor inicial | Qué controla |
|---|---|---|
| `martillo_recogido` | false | Oculta el hotspot del martillo al cogerlo |
| `farol_recogido` | false | Oculta el hotspot del farol al cogerlo |
| `pilas_linterna_recogidas` | false | Oculta el hotspot de las pilas al cogerlas |
| `linterna_sin_pilas_recogida` | false | Oculta la linterna vacía al cogerla |
| `linterna_con_pilas_recogida` | false | Se activa al combinar linterna + pilas |
| `pala_recogida` | false | Oculta el hotspot de la pala al cogerla |
| `tengo_mapa` | false | Oculta el hotspot del mapa al cogerlo |
| `puzzle_campana_resuelto` | false | Se activa al usar martillo con campana |
| `intro_ayuntamiento_vista` | false | Evita repetir la cutscene del ayuntamiento |
| `controlando_gilo` | true | True = Gilo es el jugador (NPC Gilo oculto) |
| `controlando_bart` | false | False = Bart es NPC (NPC Bart visible) |
| `juego_completado` | false | Se activa al cavar en la X → lanza final |

---

## NOTAS PARA CREAR TU PROPIO JUEGO
3. **Los assets gráficos** van en `public/assets/` en la subcarpeta que corresponda. Tras hacer `npm run build` se copian automáticamente a `dist/`.
4. **Las máscaras walkable** (`*_bm.*`) son imágenes donde los píxeles blancos indican zonas por las que puede caminar el personaje. Las zonas negras son obstáculos.
5. **Los lightmaps** (`*_light.*`) son imágenes oscuras superpuestas al fondo para simular iluminación ambiente.
6. **Un personaje jugable** necesita estos sprites en `public/assets/items/`: `{prefix}_wd.gif`, `_wl.gif`, `_wr.gif`, `_wu.gif` (caminar), `_td.gif`, `_tl.gif`, `_tr.gif`, `_tu.gif` (hablar), `_d.gif` (idle), `_pick.gif`, `_push.gif`, `_pull.gif`, `_open.gif`, `_close.gif`, `_give.gif`, `_cool.gif`.
