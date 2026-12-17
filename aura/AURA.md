# Aura v1.0 · Sistema de diseño de VUELVE

Aura es el **lenguaje visual** de VUELVE, no una cuarta skin. Se aplica sobre las tres skins existentes (Jardín, Bruma, Sage) y sus modos claro y oscuro, y conserva el logotipo, la tipografía Montserrat, las ilustraciones y la navegación.

- Primera implementación oficial: sección de **Ejercicio** (panel, registro, rutinas, programa, entreno activo, cronómetro, catálogo, historial).
- Navegación principal: **Hoy** (Comidas · Menú · Ciclo) · **Ejercicio** · **Progreso** · **Retos**.
- Secciones con Aura: **Ejercicio** · **Hoy** (Comidas, Menú, Ciclo). Pendientes: Progreso, Retos, ajustes.
- Referencia visual viva: `/aura-lab.html` (no indexada).
- Código: bloque `AURA v1.0` al final del primer `<style>` de `index.html`.
- Regla: las nuevas pantallas **reutilizan** estos tokens, materiales y componentes; no se crean tratamientos visuales nuevos por separado.

---

## 1. Cómo funcionan los colores (importante)

El motor de temas reescribe los colores de la hoja de estilos según la skin y el modo:

| Forma del color | Skin Bruma | Skin Sage | Modo oscuro |
|---|---|---|---|
| `#hex` | se remapea | se remapea | se invierte |
| `rgba(r,g,b,a)` | se conserva | se remapea | se invierte |
| `hsl(...)` | se conserva | se conserva | **se conserva** |
| `#711944` (vino) | se conserva | **se conserva** (excepción) | se invierte |

Por tanto:
- **Claro:** escribe los colores en `#hex`/`rgba` de Jardín; Bruma y Sage se adaptan solos. Para un acento que debe seguir siendo vino en Sage, usa `#711944` o `var(--aura-wine)`.
- **Oscuro:** los colores propios de Aura Dark se escriben en `hsl()` bajo `html[data-oscuro="1"]`, para que el motor no los invierta.
- Atributos `data-gris="1"` = Bruma, `data-sage="1"` = Sage, `data-oscuro="1"` = oscuro.

## 2. Tokens de color por skin

### Acentos de marca
| Token | Claro (las 3 skins) | Oscuro |
|---|---|---|
| `--aura-wine` (fondos de botón) | `#711944` | `hsl(334 34% 40%)` ≈ `#884361` (6,9:1 con blanco), igual en las 3 skins oscuras |
| `--aura-wine-text` (texto, contornos) | `#711944` | `hsl(334 40% 77%)` |
| `--aura-rest` (descanso y completado) | `#285958` | `hsl(177 40% 32%)` / `hsl(178 40% 30%)` / `hsl(170 38% 30%)` |
| `--aura-rest-text` | `#285958` | `hsl(174 35% 66%)` / `hsl(176 38% 64%)` / `hsl(165 35% 64%)` |
| `--aura-ink` | `#3a3538` | `hsl(330 18% 94%)` / `hsl(190 18% 93%)` / `hsl(140 18% 93%)` |
| `--aura-muted` | `#5f5659` (Sage: `hsl(150 5% 33%)`) | `hsl(325 12% 75%)` / `hsl(192 10% 74%)` / `hsl(145 10% 74%)` |

El vino es la identidad (acción principal, en curso, progreso, «Finalizar», añadir). El petróleo acompaña: descanso y estados completados.

### Base y luz ambiental
| | Jardín | Bruma | Sage |
|---|---|---|---|
| Claro · base | `#fbf7f1` | `rgba(239,241,242,1)` | `rgba(250,252,249,1)` |
| Claro · luz | crema/ámbar arriba, melocotón-coral abajo, rosa tenue | neblina petróleo arriba, gris frío, toque vino | blanco arriba, salvia y verde eucalipto abajo |
| Oscuro · base | `hsl(312 12% 8%)` | `hsl(196 22% 7.5%)` | `hsl(156 20% 7.5%)` |
| Oscuro · luz | ciruela, burdeos, atardecer ámbar | petróleo, grafito, vino tenue | verde bosque, eucalipto |

Tokens: `--aura-base`, `--aura-atm` (gradientes radiales). Oscuro: `--d-*` (ver CSS).

## 3. Materiales

Combinar materiales es la clave: si todo es cristal, nada destaca.

| Material | Clase | Uso | Rasgos |
|---|---|---|---|
| **Luz ambiental** | `.aura-atmos` | fondo de pantallas Aura | `::before` con `--aura-atm`, sin interacción |
| **Aura Liquid** | `.aura-liquid` | cronómetro flotante, controles flotantes compactos | muy translúcido, blur 20–24px, saturación 165–185%, reflejo curvo superior, borde iluminado (máscara), sombra contenida e interior inferior |
| **Aura Frosted** | `.aura-frosted` | cronómetro desplegado, ejercicio activo, menús ⋯, ventanas | translucidez media (≈0.55–0.76), blur 32–40px, línea de luz superior, lectura cómoda |
| **Aura Solid** | `.aura-solid` | tablas, series editables, listas, catálogo | casi opaco (0.94–0.97), línea fina, sombra mínima |
| Sólidos | `.aura-btn` | botones principales | color pleno |

Reglas técnicas:
- Los reflejos van en `::before`/`::after` con `pointer-events:none`; `isolation:isolate` para que queden detrás del contenido.
- No anidar cristal dentro de cristal (el desenfoque interior solo vería al padre).
- Los velos de modal deben ser ligeros (`rgba(30,25,28,.12)` claro, `hsl(0 0% 0% / .3–.4)` oscuro) para que el cristal tenga algo que filtrar.
- Fallback sin `backdrop-filter`: superficie casi opaca.

## 4. Tipografía (Montserrat)

| Token | Tamaño | Uso |
|---|---|---|
| `--aura-fs-display` | 60px, peso 300, cifras tabulares | cronómetro |
| `--aura-fs-h1` | 22px | títulos de pantalla |
| `--aura-fs-h2` | 17px, 600 | nombre del ejercicio activo |
| `--aura-fs-body` | 15px | texto y botones |
| `--aura-fs-small` | 13px | secundarios |
| `--aura-fs-caption` | 12px | cabeceras de tabla (600), etiquetas |
| `--aura-fs-micro` | 11px, 600, mayúsculas, 0.07em | rótulos de sección (`.aura-label`) |

Números siempre con `font-variant-numeric: tabular-nums` (`.aura-num`).

## 5. Espacio, radios y objetivos táctiles

- Espacio base 4: `--aura-sp-1…8` = 4, 8, 12, 16, 20, 24, 32px.
- Radios: `--aura-r-xs` 9 · `sm` 12 · `md` 16 · `lg` 22 · `xl` 28 · `pill` 999.
- Toques: mínimo `--aura-tap` 44px; acciones principales `--aura-tap-lg` 52px.

## 6. Bordes, sombras y transparencias

- Bordes: 1px; claro `rgba(58,53,56,.07–.08)` o blanco 0.55–0.66 en cristal; oscuro `hsl(... / .1–.2)`.
- Sombras: suaves y difusas (`0 12px 30px -14px` con alfa ≤ .24 en claro). Nada de sombras duras.
- Transparencias: Liquid 0.10–0.50 · Frosted 0.42–0.76 · Solid 0.94–0.97.

## 7. Componentes

| Componente | Clase | Notas |
|---|---|---|
| Botón principal | `.aura-btn` (`.au-btn` en ejercicio) | vino; `--rest` en petróleo para descanso |
| Botón secundario | `.aura-btn--secondary` | cristal discreto |
| Acción ligera | `.aura-btn--quiet` | texto vino (p. ej. «+ Añadir serie») |
| Campo | `.aura-input` | foco con contorno vino |
| Selector segmentado | `.au-seg` | |
| Tarjeta | `.au-card` | |
| Hoja inferior | `mxSheet()` → `.sheet.mxsheet` (Frosted) | asa de arrastre, 44px |
| Modal centrado (escritorio) | `.modal.aqcenter` + `.aqsheet` | |
| Rótulo de sección | `.aura-label` | |

## 8. Estados

| Estado | Señal (nunca solo color) |
|---|---|
| En curso | punto vino + «En curso · 2/6», borde vino en la fila actual |
| Pendiente | superficie neutra, menos énfasis |
| Completado | tinte petróleo + check relleno; ejercicios completados plegados en «Completados» (se pueden abrir) |
| Descanso | anillo de cuenta atrás petróleo + icono pausa |
| Cambio de material | anillo discontinuo + icono de flechas, ámbar |
| Pulsado | `scale(.96–.98)`, 120ms |
| Cerrar el día | verde claro `hsl(146 48% 86%)` con texto e icono `hsl(158 55% 16%)` (≈10:1), igual en todas las skins y modos |

## 9. ExerciseThumbnail

`ExerciseThumbnail(n, t, size)` o `exThumbCls(size)` sobre un contenedor existente. Fondo porcelana `hsl(38 40% 97%)` también en oscuro, `object-fit: contain`, centrado, padding uniforme, sin recortes; la foto se funde con el fondo (`mix-blend-mode: multiply`) para que no haya franjas blancas; el motor de color no recolorea ni invierte su contenido.

| Variante | Tamaño | Uso |
|---|---|---|
| `mini` | 36×32 | resumen de sesión (escritorio) |
| `row` | 52×46 | filas plegadas, lista del programa |
| `preview` | 58×50 | cronómetro («Siguiente») |
| `reco` | 58×50 | entreno recomendado |
| `card` | 66×58 | registro por series |
| `active` | 84×74 (96×84 escritorio) | ejercicio en curso |
| `catalog` | 96×80 | catálogo y selector |
| `hero` | 104×92 | ficha del ejercicio |
| `detail` | 100%×200 (máx. 320) | detalle ampliado |

## 10. Iconografía (AuraIcon)

- **Fuentes:** Iconoir v7.12.2 (principal), Lucide v1.94.0 (complemento) y 7 iconos dibujados a medida en la misma rejilla donde ninguna librería tenía un equivalente fiel: bici estática, spinning, remo (remo/pala), peso (báscula de baño) y medallas 1.º/2.º/3.º (numeradas). «Día cerrado» conserva el brote original como detalle de marca.
- **Uso:** `ico(nombre, clase)` o `auraIcon(nombre, clase)`. Los SVG están incrustados en `ICO_AURA` (sin URLs externas). Para añadir uno: copiar el interior del SVG de `iconoir/icons/regular/*.svg` o `lucide-static/icons/*.svg` sin atributos de trazo.
- **Estilo:** 24×24, `fill:none`, `stroke:currentColor`, extremos y uniones redondeados. El trazo se mide en píxeles de pantalla (`vector-effect: non-scaling-stroke`) para que Iconoir y Lucide pesen igual a cualquier tamaño.
- **Grosor:** 1,5px por defecto; **1,75px** en navegación (barra inferior/lateral, pestañas), cabecera e iconos pequeños (`.mi`, ≤20px).
- **Color y estados:** heredan el color del texto; activo = color del control activo; inactivo = `--aura-muted`; desactivado = 40%.
- **Selección aprobada (Lucide):** Hoy book-open · Menú utensils · Pasos footprints · Pasos automáticos zap · Cambio de material arrow-left-right · Código de barras scan-barcode · Recetas book-open-text · Celebración party-popper · Muy mal angry · Medidas ruler · Calorías exactas target · Longevidad heart-pulse · Volumen biceps-flexed · Recomposición scale · Capricho chocolate-bar · Escaladora stairs-arrow-up-right. Progreso graph-up y Retos group de Iconoir.
- **No se tocan:** logotipo, ilustraciones de ejercicios, mapas anatómicos ni arte decorativo.
- Tablero de comparación: artefacto «VUELVE · Iconografía Aura».

## 11. Comportamiento responsive

- Móvil: cronómetro desplegado como hoja inferior (≈65% de alto, scroll interno, safe area); flotante centrado con `env(safe-area-inset-bottom)`; contenido con margen inferior suficiente.
- ≥ 900px: hojas como modales centrados.
- ≥ 1000px: entreno en dos columnas (panel principal ≤ 760px + panel lateral con cronómetro y resumen).
- ≤ 359px: rejillas y miniaturas compactas.

## 12. Cómo se activa Aura en una sección

`renderApp()` pone la clase `aura-on` en `<html>` cuando la vista está en `AURA_V` (hoy: Hoy + Ejercicio). Con ella:
- `html.aura-on body` lleva la luz ambiental fija detrás de todo.
- Dentro de `#view`: el panel principal de cada pestaña es **Frosted** (`.dsum`, `.ctop`, `.chigh`, `.axsum`); el resto de tarjetas (`.card`, `.au-card`, `.wkc`) es **Solid**; el selector flotante (`.ctabs.stuck`) es **Liquid**.
- Botones principales (`.btn`, `.au-btn`) y el día seleccionado en vino `var(--aura-wine)`.
- La cabecera y la navegación global no cambian hasta que todas las secciones estén migradas.

Para migrar otra sección: añadir sus vistas a la condición de `aura-on`, elegir un único panel Frosted por pantalla, dejar el resto en Solid y comprobar contraste en las 6 combinaciones.

## 13. Pruebas antes de publicar

La verificación (Playwright, fuera del repositorio) cubre: 3 skins × claro/oscuro, 320–1920px, desbordes, objetivos táctiles, contraste ≥ 4.5:1 del texto funcional, y flujos (registro, rutinas, programa, sesión, cronómetro, historial, pasos). Safari (WebKit) debe comprobarse en un iPhone real. En escritorio, ninguna tarjeta debe quedar por debajo de 220px de ancho (evita columnas aplastadas).
