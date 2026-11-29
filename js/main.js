/* =========================================================
   Para mi niño hermoso — animación principal
   Requiere: js/vendor/three.min.js (Three.js r149)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     1. Textos (cámbialos aquí si quieres)
     --------------------------------------------------------- */
  const TEXTOS = {
    el: 'Mi niño hermoso',
    yo: 'Cejitas',
    anillo: 'Te amo mucho mi amor',
    frases: {
      el: 'Mi niño hermoso, por su lado.',
      yo: 'Cejitas, por el mío.',
      nada: 'Sin saber nada…',
      dia: 'Hasta que un día…',
      caminos: 'Todos mis caminos me llevaban a ti.',
      hoy: 'Y hoy quiero que nunca lo olvides…'
    },
    // Cada elemento es un párrafo. El texto entre *asteriscos* se resalta.
    carta: [
      'Te amo mucho, mi vida. Quiero que nunca se te olvide esto: *no estás solo. Me tienes a mí*, hoy, mañana y todos los días que vengan.',
      'Sé que hay momentos en los que todo pesa y el mundo se siente demasiado grande. En esos momentos búscame. Cuando quieras hablar, cuando no sepas qué decir, o cuando solo necesites que alguien te escuche, *siempre voy a estar*.',
      'Creo en ti, en tu corazón y en todo lo que eres. Te apoyo en cada paso, en cada duda y en cada sueño. Lo que te toque vivir no lo vas a vivir solo: *lo vamos a vivir juntos*.',
      'Gracias por existir, por tu sonrisa y por dejarme quererte como te quiero.'
    ]
  };

  /* ---------------------------------------------------------
     2. Referencias al DOM
     --------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  const lienzo = $('escena');
  const lienzoFx = $('efectos');
  const elFrase = $('frase');
  const elDestello = $('destello');
  const elAnillo = $('anillo');
  const elTextoAnillo = $('texto-anillo');
  const elEtiquetaEl = $('etiqueta-el');
  const elEtiquetaYo = $('etiqueta-yo');
  const elInicio = $('inicio');
  const elCarta = $('carta');
  const elTarjeta = $('tarjeta');
  const elMensaje = $('mensaje');
  const elFirma = $('firma');
  const btnAbrir = $('boton-abrir');
  const btnRepetir = $('boton-repetir');
  const btnMusica = $('boton-musica');
  const musica = $('musica');

  elEtiquetaEl.textContent = TEXTOS.el;
  elEtiquetaYo.textContent = TEXTOS.yo;
  elTextoAnillo.textContent = Array(5).fill(TEXTOS.anillo + ' ♥').join('  ') + '  ';

  /* ---------------------------------------------------------
     3. Utilidades
     --------------------------------------------------------- */
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
  const salida = (t) => 1 - Math.pow(1 - t, 3); // easeOutCubic

  // Mini-motor de interpolaciones
  const tweens = [];
  function animar(obj, clave, destino, duracion, easing) {
    return new Promise((resolver) => {
      tweens.push({
        obj, clave, desde: obj[clave], destino,
        duracion: duracion * 1000, inicio: performance.now(),
        easing: easing || suave, resolver
      });
    });
  }
  function actualizarTweens(ahora) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const t = clamp01((ahora - tw.inicio) / tw.duracion);
      tw.obj[tw.clave] = lerp(tw.desde, tw.destino, tw.easing(t));
      if (t >= 1) {
        tweens.splice(i, 1);
        tw.resolver();
      }
    }
  }

  // Estado animable
  const estado = {
    vida: 0,        // planeta oscuro (0) → planeta vivo (1)
    corazon: 0,     // corazón de flores sobre el planeta
    converger: 0,   // las dos estrellas se acercan
    trazo: 0,       // dibujo del corazón con las estelas
    trazoAlpha: 1,  // desvanecer el dibujo
    estrellas: 1,   // visibilidad de las estrellas
    etiquetas: 0,   // visibilidad de los nombres
    destello: 0,
    giro: 0,        // rotación del planeta
    modoGiro: 'libre'
  };

  /* ---------------------------------------------------------
     4. Escena Three.js
     --------------------------------------------------------- */
  const R = 1.6; // radio del planeta
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x07040f, 1);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  const tanMedio = Math.tan(THREE.MathUtils.degToRad(42 / 2));

  // Textura circular suave para partículas
  function texturaBrillo() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.18, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    return t;
  }
  const TEX_BRILLO = texturaBrillo();

  // ---------- Fondo: nebulosa ----------
  const ruidoGLSL = `
    float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x){
      vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i + vec3(0.0,0.0,0.0)), hash(i + vec3(1.0,0.0,0.0)), f.x),
                     mix(hash(i + vec3(0.0,1.0,0.0)), hash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0.0,0.0,1.0)), hash(i + vec3(1.0,0.0,1.0)), f.x),
                     mix(hash(i + vec3(0.0,1.0,1.0)), hash(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z);
    }
    float fbm(vec3 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  `;

  const nebulosa = new THREE.Mesh(
    new THREE.SphereGeometry(120, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTiempo: { value: 0 }, uVida: { value: 0 } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: ruidoGLSL + `
        uniform float uTiempo; uniform float uVida; varying vec3 vDir;
        void main(){
          vec3 d = vDir;
          float n = fbm(d * 2.4 + vec3(0.0, 0.0, uTiempo * 0.012));
          float n2 = fbm(d * 5.0 - vec3(uTiempo * 0.01));
          vec3 base = vec3(0.025, 0.012, 0.055);
          vec3 violeta = vec3(0.22, 0.06, 0.38);
          vec3 magenta = vec3(0.55, 0.08, 0.35);
          vec3 col = base;
          col = mix(col, violeta, smoothstep(0.35, 0.8, n) * 0.85);
          col = mix(col, magenta, smoothstep(0.55, 0.9, n2) * (0.35 + 0.3 * uVida));
          float centro = smoothstep(-0.2, 1.0, -d.z);
          col *= 0.55 + 0.6 * centro;
          gl_FragColor = vec4(col, 1.0);
        }`
    })
  );
  escena.add(nebulosa);

  // ---------- Fondo: estrellas ----------
  const nEstrellas = 2600;
  const posE = new Float32Array(nEstrellas * 3);
  const colE = new Float32Array(nEstrellas * 3);
  for (let i = 0; i < nEstrellas; i++) {
    const r = 40 + Math.random() * 60;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    posE[i * 3] = r * Math.sin(ph) * Math.cos(th);
    posE[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    posE[i * 3 + 2] = r * Math.cos(ph);
    const tinte = Math.random();
    const c = tinte < 0.15 ? [1, 0.75, 0.88] : tinte < 0.28 ? [1, 0.92, 0.75] : [0.9, 0.9, 1];
    const b = 0.4 + Math.random() * 0.6;
    colE[i * 3] = c[0] * b; colE[i * 3 + 1] = c[1] * b; colE[i * 3 + 2] = c[2] * b;
  }
  const geoE = new THREE.BufferGeometry();
  geoE.setAttribute('position', new THREE.BufferAttribute(posE, 3));
  geoE.setAttribute('color', new THREE.BufferAttribute(colE, 3));
  const cielo = new THREE.Points(geoE, new THREE.PointsMaterial({
    size: 0.55, map: TEX_BRILLO, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  escena.add(cielo);

  // ---------- Planeta ----------
  const grupoPlaneta = new THREE.Group();
  escena.add(grupoPlaneta);

  const matPlaneta = new THREE.ShaderMaterial({
    uniforms: {
      uTiempo: { value: 0 },
      uVida: { value: 0 },
      uCorazon: { value: 0 },
      uDestello: { value: 0 }
    },
    vertexShader: `
      varying vec3 vPos; varying vec3 vNormal; varying vec3 vVista;
      void main(){
        vPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vVista = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: ruidoGLSL + `
      uniform float uTiempo; uniform float uVida; uniform float uCorazon; uniform float uDestello;
      varying vec3 vPos; varying vec3 vNormal; varying vec3 vVista;

      float corazonF(vec2 q){
        float a = q.x * q.x + q.y * q.y - 1.0;
        return a * a * a - q.x * q.x * q.y * q.y * q.y;
      }

      void main(){
        vec3 p = normalize(vPos);
        float continentes = fbm(p * 2.1 + 3.7);
        float detalle = fbm(p * 22.0);
        float fino = noise(p * 70.0);

        // Planeta vivo: océano + vegetación
        vec3 oceano = mix(vec3(0.03, 0.22, 0.48), vec3(0.12, 0.55, 0.78), fbm(p * 6.0));
        vec3 pasto = mix(vec3(0.07, 0.34, 0.09), vec3(0.42, 0.78, 0.22), detalle);
        float tierra = smoothstep(0.47, 0.52, continentes);
        vec3 vivo = mix(oceano, pasto, tierra);
        vivo = mix(vivo, vec3(0.95, 0.85, 0.55), smoothstep(0.47, 0.49, continentes) * (1.0 - smoothstep(0.49, 0.53, continentes)) * 0.6);

        // Corazón de flores (mirando a la cámara)
        float escala = mix(0.001, 0.6, uCorazon);
        vec2 q = p.xy / escala; q.y += 0.12;
        vec2 q2 = p.xy / (escala * 1.13); q2.y += 0.12;
        float frente = smoothstep(0.0, 0.15, p.z);
        float dentro = (1.0 - smoothstep(-0.02, 0.02, corazonF(q))) * frente;
        float borde = (1.0 - smoothstep(-0.02, 0.02, corazonF(q2))) * frente;
        vec3 flores = mix(vec3(1.0, 0.36, 0.62), vec3(1.0, 0.7, 0.86), detalle);
        flores = mix(flores, vec3(1.0, 0.95, 0.97), smoothstep(0.72, 0.9, fino));
        vec3 arcoiris = mix(vec3(1.0, 0.86, 0.25), vec3(1.0, 0.55, 0.2), smoothstep(-0.5, 0.5, p.x));
        arcoiris = mix(arcoiris, vec3(0.55, 0.9, 0.3), smoothstep(0.3, 0.7, -p.y));
        vivo = mix(vivo, arcoiris, borde * uCorazon);
        vivo = mix(vivo, flores, dentro);

        // Planeta oscuro del inicio
        vec3 oscuro = vec3(0.018, 0.024, 0.02) + vec3(0.05, 0.09, 0.035) * detalle * detalle;

        vec3 col = mix(oscuro, vivo, uVida);

        // Iluminación con relieve falso
        vec3 luz = normalize(vec3(-0.45, 0.55, 0.75));
        float dif = clamp(dot(vNormal, luz), 0.0, 1.0);
        float relieve = 0.72 + 0.55 * detalle + 0.2 * (fino - 0.5);
        col *= (0.32 + 0.85 * dif) * relieve;

        // Borde luminoso
        float fres = pow(1.0 - clamp(dot(vNormal, vVista), 0.0, 1.0), 3.0);
        col += fres * mix(vec3(0.35, 0.12, 0.5), vec3(1.0, 0.45, 0.75), uVida) * 0.9;

        col += uDestello * vec3(1.0, 0.9, 0.95);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const planeta = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), matPlaneta);
  grupoPlaneta.add(planeta);

  // Atmósfera
  const atmosfera = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.16, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uVida: { value: 0 } },
      vertexShader: `varying vec3 vNormal; void main(){ vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uVida; varying vec3 vNormal;
        void main(){
          float i = pow(clamp(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 4.0);
          vec3 c = mix(vec3(0.45, 0.2, 0.85), vec3(1.0, 0.42, 0.72), uVida);
          gl_FragColor = vec4(c * i * (0.55 + 0.45 * uVida), 1.0);
        }`
    })
  );
  escena.add(atmosfera);

  // ---------- Las dos estrellas (él y yo) ----------
  function crearEstrella(color) {
    const grupo = new THREE.Group();
    const nucleo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TEX_BRILLO, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    nucleo.scale.setScalar(0.32);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TEX_BRILLO, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    halo.scale.setScalar(1.1);
    grupo.add(halo, nucleo);
    escena.add(grupo);

    // Estela
    const N = 90;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const estela = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.16, map: TEX_BRILLO, vertexColors: true, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    estela.frustumCulled = false;
    escena.add(estela);

    return {
      grupo, nucleo, halo, estela, N, pos, col,
      color: new THREE.Color(color),
      historial: [],
      posicion: new THREE.Vector3()
    };
  }

  const estrellaEl = crearEstrella(0xffc93e); // dorada — Mi niño hermoso
  const estrellaYo = crearEstrella(0xff4fa0); // rosa — Cejitas

  function actualizarEstela(e, visible) {
    e.historial.unshift(e.posicion.clone());
    if (e.historial.length > e.N) e.historial.pop();
    for (let i = 0; i < e.N; i++) {
      const p = e.historial[Math.min(i, e.historial.length - 1)];
      const jitter = i * 0.0016;
      e.pos[i * 3] = p.x + (Math.random() - 0.5) * jitter;
      e.pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * jitter;
      e.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * jitter;
      const f = Math.pow(1 - i / e.N, 1.6) * visible;
      e.col[i * 3] = e.color.r * f;
      e.col[i * 3 + 1] = e.color.g * f;
      e.col[i * 3 + 2] = e.color.b * f;
    }
    e.estela.geometry.attributes.position.needsUpdate = true;
    e.estela.geometry.attributes.color.needsUpdate = true;
  }

  // ---------- Corazón dibujado por las estrellas ----------
  // Curva paramétrica clásica del corazón, ajustada al corazón del shader
  function puntoCorazon(t) {
    const x = Math.pow(Math.sin(t), 3);
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
    const X = x * 1.14;
    const Y = y * 1.34 + 0.26;
    const wx = X * 0.6 * R;
    const wy = (Y - 0.12) * 0.6 * R;
    const wz = Math.sqrt(Math.max(R * R - wx * wx - wy * wy, 0)) + 0.06;
    return new THREE.Vector3(wx, wy, wz);
  }

  function crearTrazo(color, desde, hasta) {
    const N = 420;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const c = new THREE.Color(color);
    for (let i = 0; i < N; i++) {
      const p = puntoCorazon(lerp(desde, hasta, i / (N - 1)));
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      const b = 0.32 + Math.random() * 0.3;
      col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.PointsMaterial({
      size: 0.11, map: TEX_BRILLO, vertexColors: true, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const puntos = new THREE.Points(geo, mat);
    puntos.frustumCulled = false;
    escena.add(puntos);
    return { puntos, N, desde, hasta };
  }
  // Él sube por la izquierda, yo por la derecha. Ambos salen de la punta.
  const trazoEl = crearTrazo(0xffd35a, Math.PI, 2 * Math.PI);
  const trazoYo = crearTrazo(0xff5fae, Math.PI, 0);
  const puntoEncuentro = puntoCorazon(Math.PI);

  // ---------- Chispas del choque ----------
  const nChispas = 420;
  const chispasPos = new Float32Array(nChispas * 3);
  const chispasCol = new Float32Array(nChispas * 3);
  const chispasVel = [];
  const geoCh = new THREE.BufferGeometry();
  geoCh.setAttribute('position', new THREE.BufferAttribute(chispasPos, 3));
  geoCh.setAttribute('color', new THREE.BufferAttribute(chispasCol, 3));
  const chispas = new THREE.Points(geoCh, new THREE.PointsMaterial({
    size: 0.09, map: TEX_BRILLO, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  chispas.frustumCulled = false;
  escena.add(chispas);
  let chispasVida = 0;
  const coloresChispa = [new THREE.Color(0xffd35a), new THREE.Color(0xff5fae), new THREE.Color(0xffffff)];

  function lanzarChispas(origen) {
    chispasVel.length = 0;
    for (let i = 0; i < nChispas; i++) {
      chispasPos[i * 3] = origen.x; chispasPos[i * 3 + 1] = origen.y; chispasPos[i * 3 + 2] = origen.z;
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize().multiplyScalar(1.2 + Math.random() * 3.2);
      chispasVel.push(v);
    }
    chispasVida = 1;
  }

  function actualizarChispas(dt) {
    if (chispasVida <= 0) return;
    chispasVida = Math.max(0, chispasVida - dt * 0.45);
    for (let i = 0; i < nChispas; i++) {
      const v = chispasVel[i];
      if (!v) continue;
      v.multiplyScalar(1 - dt * 1.6);
      chispasPos[i * 3] += v.x * dt;
      chispasPos[i * 3 + 1] += v.y * dt;
      chispasPos[i * 3 + 2] += v.z * dt;
      const c = coloresChispa[i % 3];
      const f = chispasVida * (0.6 + 0.4 * Math.sin(i * 12.9 + performance.now() * 0.02));
      chispasCol[i * 3] = c.r * f; chispasCol[i * 3 + 1] = c.g * f; chispasCol[i * 3 + 2] = c.b * f;
    }
    geoCh.attributes.position.needsUpdate = true;
    geoCh.attributes.color.needsUpdate = true;
  }

  /* ---------------------------------------------------------
     5. Tamaño y posición en pantalla
     --------------------------------------------------------- */
  let ancho = 0, alto = 0, dpr = 1;
  const ctxFx = lienzoFx.getContext('2d');

  function redimensionar() {
    ancho = window.innerWidth;
    alto = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;

    // Distancia para que el planeta + anillo quepan siempre
    const vertical = camara.aspect < 1;
    const horizontalBajo = !vertical && alto < 520; // celular acostado
    const distAlto = (R * (horizontalBajo ? 2.5 : 2.25)) / tanMedio;
    const distAncho = (R * (ancho < 400 ? 1.68 : 1.6)) / (tanMedio * camara.aspect);
    // "alzar" mueve la cámara hacia arriba → el planeta baja y deja sitio a las frases
    const alzar = R * (vertical ? 0.12 : horizontalBajo ? 0.5 : 0.3);
    camara.position.set(0, alzar, Math.max(distAlto, distAncho, 7));
    camara.lookAt(0, alzar, 0);
    camara.updateProjectionMatrix();

    lienzoFx.width = Math.round(ancho * dpr);
    lienzoFx.height = Math.round(alto * dpr);
    ctxFx.setTransform(dpr, 0, 0, dpr, 0, 0);

    anchoEtiquetaEl = elEtiquetaEl.offsetWidth;
    anchoEtiquetaYo = elEtiquetaYo.offsetWidth;
  }

  // Recalcular al girar el celular o cuando aparece/desaparece la barra del navegador
  let esperaResize = 0;
  function pedirRedimension() {
    cancelAnimationFrame(esperaResize);
    esperaResize = requestAnimationFrame(redimensionar);
  }
  let anchoEtiquetaEl = 0, anchoEtiquetaYo = 0;
  window.addEventListener('resize', pedirRedimension);
  window.addEventListener('orientationchange', () => setTimeout(redimensionar, 250));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', pedirRedimension);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redimensionar);
  redimensionar();

  const vTmp = new THREE.Vector3();
  function aPantalla(v) {
    vTmp.copy(v).project(camara);
    return { x: (vTmp.x * 0.5 + 0.5) * ancho, y: (-vTmp.y * 0.5 + 0.5) * alto };
  }

  function colocarAnillo() {
    const d = camara.position.length();
    const angulo = Math.asin(Math.min(R / d, 0.999));
    const radioPx = (Math.tan(angulo) / tanMedio) * (alto / 2);
    const tam = radioPx * 1.32 * (500 / 212);
    const centro = aPantalla(new THREE.Vector3(0, 0, 0));
    elAnillo.style.width = tam + 'px';
    elAnillo.style.height = tam + 'px';
    elAnillo.style.left = centro.x + 'px';
    elAnillo.style.top = centro.y + 'px';
  }

  function oculta(pos) {
    return pos.z < 0 && Math.hypot(pos.x, pos.y) < R;
  }

  function colocarEtiqueta(el, estrella) {
    const p = aPantalla(estrella.posicion);
    const visible = estado.etiquetas * estado.estrellas * (oculta(estrella.posicion) ? 0 : 1);
    el.style.opacity = visible.toFixed(3);
    // Mantener el nombre dentro de la pantalla en móviles
    const mitad = (el === elEtiquetaEl ? anchoEtiquetaEl : anchoEtiquetaYo) / 2 + 10;
    const x = mitad * 2 < ancho ? Math.min(Math.max(p.x, mitad), ancho - mitad) : p.x;
    const y = Math.max(p.y, 50);
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -150%)`;
  }

  /* ---------------------------------------------------------
     6. Bucle de animación 3D
     --------------------------------------------------------- */
  const reloj = new THREE.Clock();
  let tiempo = 0;
  const orbitaEl = new THREE.Vector3();
  const orbitaYo = new THREE.Vector3();

  function posicionOrbita(t, destino, radio, velocidad, fase, altura, onda) {
    const a = t * velocidad + fase;
    destino.set(Math.cos(a) * radio, altura + Math.sin(a * 0.7) * onda, Math.sin(a) * radio);
    return destino;
  }

  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    tiempo += dt;
    actualizarTweens(performance.now());

    // Rotación del planeta
    if (estado.modoGiro === 'libre') estado.giro += dt * 0.14;
    else if (estado.modoGiro === 'vaiven') estado.giro = Math.sin((tiempo - inicioVaiven) * 0.32) * 0.75;
    grupoPlaneta.rotation.y = estado.giro;

    // Uniforms
    matPlaneta.uniforms.uTiempo.value = tiempo;
    matPlaneta.uniforms.uVida.value = estado.vida;
    matPlaneta.uniforms.uCorazon.value = estado.corazon;
    matPlaneta.uniforms.uDestello.value = estado.destello * 0.8;
    atmosfera.material.uniforms.uVida.value = estado.vida;
    nebulosa.material.uniforms.uTiempo.value = tiempo;
    nebulosa.material.uniforms.uVida.value = estado.vida;
    cielo.rotation.y = tiempo * 0.006;
    elDestello.style.opacity = estado.destello.toFixed(3);

    // Estrellas: órbitas → encuentro → dibujo del corazón
    posicionOrbita(tiempo, orbitaEl, R * 1.42, 0.62, 0.0, 0.35, 0.55);
    posicionOrbita(tiempo, orbitaYo, R * 1.32, -0.5, Math.PI, -0.35, 0.45);

    const c = suave(clamp01(estado.converger));
    if (estado.trazo > 0) {
      const tr = clamp01(estado.trazo);
      estrellaEl.posicion.copy(puntoCorazon(lerp(trazoEl.desde, trazoEl.hasta, tr)));
      estrellaYo.posicion.copy(puntoCorazon(lerp(trazoYo.desde, trazoYo.hasta, tr)));
    } else {
      estrellaEl.posicion.copy(orbitaEl).lerp(puntoEncuentro.clone().add(new THREE.Vector3(-0.02, 0, 0)), c);
      estrellaYo.posicion.copy(orbitaYo).lerp(puntoEncuentro.clone().add(new THREE.Vector3(0.02, 0, 0)), c);
    }

    const pulso = 1 + Math.sin(tiempo * 4) * 0.08;
    [estrellaEl, estrellaYo].forEach((e) => {
      e.grupo.position.copy(e.posicion);
      e.halo.scale.setScalar(1.05 * pulso * estado.estrellas + 0.0001);
      e.nucleo.scale.setScalar(0.3 * estado.estrellas + 0.0001);
      e.halo.material.opacity = estado.estrellas;
      e.nucleo.material.opacity = estado.estrellas;
      actualizarEstela(e, estado.estrellas);
    });

    // Trazos del corazón
    [trazoEl, trazoYo].forEach((t) => {
      t.puntos.geometry.setDrawRange(0, Math.floor(clamp01(estado.trazo) * t.N));
      t.puntos.material.opacity = estado.trazoAlpha;
      t.puntos.visible = estado.trazoAlpha > 0.01;
    });

    actualizarChispas(dt);

    colocarEtiqueta(elEtiquetaEl, estrellaEl);
    colocarEtiqueta(elEtiquetaYo, estrellaYo);
    colocarAnillo();

    renderer.render(escena, camara);
    dibujarCorazones(dt);
    requestAnimationFrame(cuadro);
  }
  let inicioVaiven = 0;

  /* ---------------------------------------------------------
     7. Corazones 2D (explosión y corazones flotando)
     --------------------------------------------------------- */
  const corazones = [];
  let flotando = false;
  const paleta = ['#ff5fa8', '#ff2f7d', '#ffb3d6', '#ffd36b', '#ff86c0', '#ffffff'];

  function trazarCorazon(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(0, 0, -s * 0.5, -s * 0.05, -s * 0.5, s * 0.3);
    ctx.bezierCurveTo(-s * 0.5, s * 0.62, -s * 0.12, s * 0.78, 0, s);
    ctx.bezierCurveTo(s * 0.12, s * 0.78, s * 0.5, s * 0.62, s * 0.5, s * 0.3);
    ctx.bezierCurveTo(s * 0.5, -s * 0.05, 0, 0, 0, s * 0.3);
    ctx.closePath();
  }

  function nuevoCorazon(x, y, vx, vy, tam, vidaMax) {
    corazones.push({
      x, y, vx, vy, tam,
      rot: (Math.random() - 0.5) * 0.8,
      vr: (Math.random() - 0.5) * 1.5,
      vida: 0, vidaMax,
      color: paleta[(Math.random() * paleta.length) | 0],
      ondula: Math.random() * Math.PI * 2
    });
  }

  function explosionCorazones() {
    const cx = ancho / 2, cy = alto * 0.5;
    const total = Math.round(Math.min(220, 120 + ancho / 10));
    for (let i = 0; i < total; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 220 + Math.random() * Math.max(ancho, alto) * 0.9;
      nuevoCorazon(cx, cy, Math.cos(a) * v, Math.sin(a) * v - 60, 10 + Math.random() * 30, 2.2 + Math.random() * 1.8);
    }
  }

  let acumulador = 0;
  function dibujarCorazones(dt) {
    ctxFx.clearRect(0, 0, ancho, alto);

    if (flotando) {
      acumulador += dt;
      const intervalo = ancho < 700 ? 0.28 : 0.16;
      while (acumulador > intervalo) {
        acumulador -= intervalo;
        nuevoCorazon(Math.random() * ancho, alto + 30, (Math.random() - 0.5) * 20, -(40 + Math.random() * 70), 8 + Math.random() * 20, 9 + Math.random() * 6);
      }
    }

    for (let i = corazones.length - 1; i >= 0; i--) {
      const h = corazones[i];
      h.vida += dt;
      if (h.vida > h.vidaMax || h.y < -60) { corazones.splice(i, 1); continue; }
      h.vx *= 1 - dt * 1.1;
      h.vy = h.vy * (1 - dt * 1.1) - dt * 12;
      h.x += (h.vx + Math.sin(h.vida * 2 + h.ondula) * 14) * dt;
      h.y += h.vy * dt;
      h.rot += h.vr * dt;

      const entrada = clamp01(h.vida / 0.25);
      const salidaA = clamp01((h.vidaMax - h.vida) / 0.9);
      const alpha = Math.min(entrada, salidaA) * 0.9;

      ctxFx.save();
      ctxFx.translate(h.x, h.y);
      ctxFx.rotate(h.rot);
      ctxFx.translate(0, -h.tam / 2);
      ctxFx.globalAlpha = alpha;
      ctxFx.shadowColor = h.color;
      ctxFx.shadowBlur = h.tam * 0.8;
      ctxFx.fillStyle = h.color;
      trazarCorazon(ctxFx, h.tam);
      ctxFx.fill();
      ctxFx.restore();
    }
  }

  /* ---------------------------------------------------------
     8. Frases con letras que aparecen
     --------------------------------------------------------- */
  let fraseActual = '';
  async function mostrarFrase(texto) {
    if (fraseActual) await ocultarFrase();
    fraseActual = texto;
    elFrase.classList.remove('sale');
    elFrase.innerHTML = '';
    let i = 0;
    texto.split(' ').forEach((palabra, idx, arr) => {
      const span = document.createElement('span');
      span.style.display = 'inline-block';
      span.style.whiteSpace = 'nowrap';
      [...palabra].forEach((letra) => {
        const l = document.createElement('span');
        l.className = 'letra';
        l.textContent = letra;
        l.style.animationDelay = (i++ * 0.035) + 's';
        span.appendChild(l);
      });
      elFrase.appendChild(span);
      if (idx < arr.length - 1) {
        const esp = document.createElement('span');
        esp.className = 'espacio';
        elFrase.appendChild(esp);
      }
    });
    await esperar(900 + i * 35);
  }

  async function ocultarFrase() {
    if (!fraseActual) return;
    elFrase.classList.add('sale');
    fraseActual = '';
    await esperar(800);
    elFrase.innerHTML = '';
  }

  /* ---------------------------------------------------------
     9. Carta escrita letra por letra
     --------------------------------------------------------- */
  let saltarEscritura = false;
  elTarjeta.addEventListener('click', () => { saltarEscritura = true; });

  async function escribirCarta() {
    elMensaje.innerHTML = '';
    const cursor = document.createElement('span');
    cursor.className = 'cursor';

    for (const parrafo of TEXTOS.carta) {
      const p = document.createElement('p');
      elMensaje.appendChild(p);
      const trozos = parrafo.split('*');
      for (let k = 0; k < trozos.length; k++) {
        const destino = k % 2 === 1 ? document.createElement('span') : p;
        if (k % 2 === 1) { destino.className = 'destacado'; p.appendChild(destino); }
        const nodo = document.createTextNode('');
        destino.appendChild(nodo);
        for (const letra of trozos[k]) {
          nodo.data += letra;
          p.appendChild(cursor);
          if (!saltarEscritura) {
            const pausa = /[.,:;…]/.test(letra) ? 260 : 28 + Math.random() * 22;
            await esperar(pausa);
          }
        }
      }
      if (!saltarEscritura) await esperar(450);
    }
    cursor.remove();
  }

  /* ---------------------------------------------------------
     10. La historia completa
     --------------------------------------------------------- */
  async function historia() {
    lienzo.classList.add('es-visible');
    await esperar(1200);

    // Cada uno por su lado
    animar(estado, 'etiquetas', 1, 1.5);
    await mostrarFrase(TEXTOS.frases.el);
    await esperar(2600);
    await mostrarFrase(TEXTOS.frases.yo);
    await esperar(2600);
    await mostrarFrase(TEXTOS.frases.nada);
    await esperar(2400);

    // Hasta que un día… las estrellas se encuentran
    const vuelta = Math.PI * 2;
    const giroDestino = Math.ceil((estado.giro + 0.6) / vuelta) * vuelta;
    estado.modoGiro = 'manual';
    animar(estado, 'giro', giroDestino, 3.6, suave);
    mostrarFrase(TEXTOS.frases.dia);
    await animar(estado, 'converger', 1, 3.6, (t) => t * t * (3 - 2 * t));

    // ¡Choque!
    lanzarChispas(puntoEncuentro);
    estado.etiquetas = 0;
    await ocultarFrase();
    animar(estado, 'destello', 1, 0.28, salida);
    await esperar(300);
    animar(estado, 'destello', 0, 1.8, salida);
    animar(estado, 'vida', 1, 3.2, salida);

    // Dibujan juntos un corazón
    await esperar(500);
    await animar(estado, 'trazo', 1, 3.6, suave);

    // El corazón florece
    animar(estado, 'estrellas', 0, 1.4);
    animar(estado, 'trazoAlpha', 0, 2.4);
    await animar(estado, 'corazon', 1, 2.4, salida);

    estado.modoGiro = 'vaiven';
    inicioVaiven = tiempo;
    elAnillo.classList.add('es-visible');
    await mostrarFrase(TEXTOS.frases.caminos);
    await esperar(6500);

    await mostrarFrase(TEXTOS.frases.hoy);
    await esperar(2600);

    // Explosión de corazones y la carta
    await ocultarFrase();
    explosionCorazones();
    flotando = true;
    elAnillo.classList.remove('es-visible');
    elAnillo.classList.add('es-oculto');
    lienzo.classList.add('es-tenue');
    await esperar(1300);

    elCarta.classList.add('es-visible');
    elCarta.setAttribute('aria-hidden', 'false');
    await esperar(1900);
    await escribirCarta();
    elFirma.classList.add('es-visible');
    await esperar(1400);
    btnRepetir.classList.add('es-visible');
  }

  /* ---------------------------------------------------------
     11. Música (opcional) y botones
     --------------------------------------------------------- */
  const VOLUMEN = 0.7;
  let musicaFalla = false;
  let fundido = 0;
  musica.addEventListener('error', () => { musicaFalla = true; btnMusica.hidden = true; });

  // Sube el volumen poco a poco (en iPhone el volumen lo controla el teléfono)
  function fundirVolumen(destino, segundos) {
    clearInterval(fundido);
    const inicio = musica.volume;
    const pasos = Math.max(1, Math.round(segundos * 30));
    let n = 0;
    fundido = setInterval(() => {
      n++;
      musica.volume = Math.min(1, Math.max(0, inicio + (destino - inicio) * (n / pasos)));
      if (n >= pasos) clearInterval(fundido);
    }, 1000 / 30);
  }

  function marcarBoton() {
    btnMusica.classList.toggle('silenciado', musica.paused);
  }
  musica.addEventListener('play', marcarBoton);
  musica.addEventListener('pause', marcarBoton);

  function reproducir(conFundido) {
    if (musicaFalla) return;
    if (conFundido) musica.volume = 0;
    const p = musica.play();
    if (conFundido) fundirVolumen(VOLUMEN, 3);
    btnMusica.hidden = false;
    if (p && p.catch) p.catch(() => { musica.volume = VOLUMEN; marcarBoton(); });
  }

  btnMusica.addEventListener('click', () => {
    if (musica.paused) { musica.volume = VOLUMEN; reproducir(false); }
    else musica.pause();
  });

  btnAbrir.addEventListener('click', () => {
    elInicio.classList.add('es-oculto');
    reproducir(true); // se llama dentro del clic para que el navegador permita el sonido
    historia();
  }, { once: true });

  btnRepetir.addEventListener('click', () => window.location.reload());

  requestAnimationFrame(cuadro);
})();
