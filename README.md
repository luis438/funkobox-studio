# FunkoBox Studio Web · Mimo3D

Aplicación web 100 % estática (HTML5, CSS3 y JavaScript moderno, sin backend ni dependencias externas) para diseñar, personalizar y exportar plantillas armables (*dielines* / troqueles) de cajas coleccionables estilo **Funko Pop** listas para imprimir a **escala real 1:1 en milímetros**.

---

## Características principales

- **Tamaños reales en milímetros (1:1):**
  - Presets rápidos: **Estándar 4"** (`115 × 160 × 90 mm`), **Pocket / Mini** (`65 × 95 × 50 mm`), **6-Inch / Grande** (`165 × 205 × 140 mm`) y **2-Pack / Dúo Ancho** (`205 × 160 × 90 mm`).
  - **Modo Personalizado:** Medidas libres en `mm` para ancho, alto, profundidad y pestañas con recálculo en tiempo real.
- **Modos Individual y Dúo con recorte automático:**
  - **Individual:** 1 imagen de personaje.
  - **Dúo:** Imagen conjunta o dos imágenes separadas (Personaje A y Personaje B) con controles deslizantes de **separación horizontal** y **altura relativa**.
  - **Procesamiento en el navegador (Canvas 2D):** Eliminación automática de fondo sólido desde los bordes con tolerancia ajustable y auto-recorte estricto al contorno (`auto-trim`).
- **Edición interactiva directa en la plantilla 2D:**
  - Haz clic en la figura de cualquier cara (frente, laterales, reverso o tapa) para **mover, escalar sin deformar, girar libremente o a ±90°/180°, y voltear horizontal/verticalmente**, con opción de aplicar a una sola cara o a todas.
- **Estética clásica de caja Funko Pop:**
  - Marco perimetral blanco limpio, globo cómic `POP!`, categoría, círculo numérico, busto asomado en la esquina inferior izquierda con contorno blanco tipo troquel y **4 estilos de fondo** (*Degradado*, *Patrón*, *Marco clásico* y *Sólido*).
  - **Ventana envolvente para acetato:** Se extiende del frente al lateral derecho contiguo con línea guía de corte visible en ambas caras y reflejo de acetato opcional en vista previa.
  - **Reverso editorial limpio** con ficha de serie/edición y **base con marca `Mimo3D`**, logo integrado y **código QR real escaneable** (`ISO/IEC 18004`) hacia [@mimo._3d](https://www.instagram.com/mimo._3d?fqnt=ZnowdjdmZGdpejl2).
- **Vista previa 3D y exportación 1:1 a 300 DPI:**
  - **Vista 3D armada** interactiva para revisar todas las caras.
  - **División automática en hojas Carta o A4** (vertical u horizontal), cortes inteligentes que evitan partir caras, ventanas o textos, desplazamiento manual de cuadrícula (`X/Y`) y **pestañas físicas de pegado** entre hojas con instrucciones claras.
  - **Exportación directa a PDF multipágina (1:1, 300 DPI)** y **PNG de alta resolución (300 DPI)** con marcas de registro en esquinas y **regla de calibración de 50 mm**.

---

## Estructura del proyecto

```text
FunkoBoxStudioWeb/
├── index.html          # Interfaz principal de estudio y controles
├── styles.css          # Tema oscuro, layout responsive y barra flotante 2D
├── app.js              # Estado de la aplicación, interacción 2D, vista 3D y exportación
├── dieline-svg.js      # Motor SVG del troquel en mm, caras y división en hojas
├── image-processor.js  # Eliminación de fondo, auto-trim y composición de dúos
├── pdf-exporter.js     # Rasterización a 300 DPI y escritor PDF multipágina propio
├── qr-code.js          # Generador QR autónomo (ISO/IEC 18004, modo Byte, nivel M)
├── brand-logo.js       # Logo Mimo3D embebido para vista y exportación sin CORS
└── mimo3d-logo.jpg     # Archivo fuente del logo Mimo3D
```

---

## Cómo usar

### En local
Abre `index.html` directamente en cualquier navegador moderno (Chrome, Edge, Firefox) o sírvelo con cualquier servidor estático. No requiere instalación ni conexión a internet.

### En GitHub Pages
1. Sube todos los archivos del proyecto a un repositorio público en GitHub.
2. Ve a **Settings → Pages**.
3. En **Source**, selecciona **Deploy from a branch**, elige la rama `main` y carpeta `/ (root)` y guarda los cambios.

---

## Recomendaciones para imprimir a escala real

1. Exporta en **PDF multipágina (1:1, 300 DPI)**.
2. En el diálogo de impresión, selecciona **Tamaño real / 100 %** (desactiva *"Ajustar a página"* o *"Reducir para ajustar"*).
3. Mide con una regla física la **barra de calibración de 50 mm** en el margen inferior de la hoja para confirmar la escala exacta antes de recortar y armar.
