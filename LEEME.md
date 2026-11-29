# Para mi niño hermoso ♥

## Estructura

```
pagina-amor/
├── html/index.html        ← abre este archivo
├── css/styles.css
├── js/main.js             ← toda la animación (textos al inicio del archivo)
├── js/vendor/three.min.js ← Three.js r149 (incluido, funciona sin internet)
└── assets/
    ├── img/foto.jpg       ← la foto que aparece en la carta
    └── audio/             ← (opcional) pon aquí cancion.mp3
```

## Cómo verla
Doble clic en `html/index.html`. Funciona directamente en el navegador, sin servidor.

## Personalizar
- **Foto:** reemplaza `assets/img/foto.jpg` (mismo nombre).
- **Música:** guarda una canción como `assets/audio/cancion.mp3`. Si no existe, la página funciona igual, sin sonido.
- **Textos:** edita el objeto `TEXTOS` al inicio de `js/main.js`.

## Publicarla (Netlify)
Sube la carpeta completa `pagina-amor` y entra a `/html/`, o en Netlify configura
el directorio de publicación como la raíz y comparte el enlace terminado en `/html/`.
