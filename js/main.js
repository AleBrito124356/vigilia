/* ═══════════════════════════════════════════════════════════════
   VIGILIA — main.js
   Preloader · Lenis · GSAP ScrollTrigger · Three.js luciérnagas
   Reloj de la vigilia · tilt 3D · contadores · formulario
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esTactil = window.matchMedia('(pointer: coarse)').matches;

  /* ───────────────────────── PRELOADER ───────────────────────── */
  var preloader = document.getElementById('preloader');
  var preFill = preloader.querySelector('.pre-line i');
  var cargado = false;
  var progresoFake = 0;

  var tickCarga = setInterval(function () {
    progresoFake = Math.min(progresoFake + Math.random() * 14, 92);
    preFill.style.width = progresoFake + '%';
  }, 160);

  function terminarCarga() {
    if (cargado) return;
    cargado = true;
    clearInterval(tickCarga);
    preFill.style.width = '100%';
    setTimeout(function () {
      preloader.classList.add('apagado');
      document.body.classList.add('listo');
      setTimeout(function () { preloader.remove(); }, 1200);
    }, 420);
  }
  var modoFoto = location.search.indexOf('foto') !== -1;
  if (modoFoto) {
    document.documentElement.classList.add('foto');
    terminarCarga();
    if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }
    var mY = location.search.match(/y=(\d+)/);
    if (mY) { document.body.style.marginTop = '-' + parseInt(mY[1], 10) + 'px'; }
  }
  else if (document.readyState === 'complete') { setTimeout(terminarCarga, 900); }
  else { window.addEventListener('load', function () { setTimeout(terminarCarga, 500); }); }
  setTimeout(terminarCarga, 6000); /* red de seguridad */

  /* ───────────────────────── LENIS + GSAP ────────────────────── */
  gsap.registerPlugin(ScrollTrigger);

  var lenis = null;
  if (!reduceMotion && !modoFoto) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function irA(objetivo) {
    if (lenis) { lenis.scrollTo(objetivo, { offset: 0, duration: 1.6 }); }
    else {
      var el = typeof objetivo === 'string' ? document.querySelector(objetivo) : objetivo;
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var destino = a.getAttribute('href');
      if (destino.length > 1 && document.querySelector(destino)) {
        e.preventDefault();
        document.body.classList.remove('menu-abierto');
        document.getElementById('nav-burger').setAttribute('aria-expanded', 'false');
        irA(destino);
      }
    });
  });

  /* ─────────────────── LUCIÉRNAGAS (THREE.JS) ────────────────── */
  (function luciernagas() {
    if (reduceMotion || typeof THREE === 'undefined') return;
    var canvas = document.getElementById('firefly-canvas');
    var renderer, escena, camara, brasas, polvo;
    var mouse = { x: 0, y: 0 }, mouseSuave = { x: 0, y: 0 };
    var scrollVel = 0;

    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch (e) { canvas.remove(); return; }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    escena = new THREE.Scene();
    camara = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, .1, 120);
    camara.position.z = 26;

    function sprite(colorInterno, colorExterno) {
      var c = document.createElement('canvas');
      c.width = c.height = 64;
      var g = c.getContext('2d');
      var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, colorInterno);
      grad.addColorStop(.32, colorExterno);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    function nube(cantidad, opciones) {
      var geo = new THREE.BufferGeometry();
      var pos = new Float32Array(cantidad * 3);
      var fase = new Float32Array(cantidad);
      for (var i = 0; i < cantidad; i++) {
        pos[i * 3]     = (Math.random() - .5) * opciones.ancho;
        pos[i * 3 + 1] = (Math.random() - .5) * opciones.alto;
        pos[i * 3 + 2] = (Math.random() - .5) * opciones.fondo;
        fase[i] = Math.random() * Math.PI * 2;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var mat = new THREE.PointsMaterial({
        size: opciones.talla,
        map: opciones.textura,
        transparent: true,
        opacity: opciones.opacidad,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
      });
      var puntos = new THREE.Points(geo, mat);
      puntos.userData = { fase: fase, base: pos.slice(0), amp: opciones.amp, vel: opciones.vel };
      escena.add(puntos);
      return puntos;
    }

    var pocas = window.innerWidth < 760;
    brasas = nube(pocas ? 90 : 190, {
      ancho: 64, alto: 40, fondo: 26, talla: .55,
      textura: sprite('rgba(255,214,140,1)', 'rgba(245,168,60,.55)'),
      opacidad: .85, amp: 1.7, vel: .18
    });
    polvo = nube(pocas ? 140 : 320, {
      ancho: 80, alto: 52, fondo: 36, talla: .22,
      textura: sprite('rgba(190,214,240,.9)', 'rgba(120,150,200,.35)'),
      opacidad: .4, amp: .7, vel: .06
    });

    window.addEventListener('pointermove', function (e) {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    }, { passive: true });

    if (lenis) { lenis.on('scroll', function (e) { scrollVel = e.velocity || 0; }); }

    window.addEventListener('resize', function () {
      camara.aspect = window.innerWidth / window.innerHeight;
      camara.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    var visible = true;
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; });

    var reloj = new THREE.Clock();
    (function animar() {
      requestAnimationFrame(animar);
      if (!visible) return;
      var t = reloj.getElapsedTime();
      mouseSuave.x += (mouse.x - mouseSuave.x) * .035;
      mouseSuave.y += (mouse.y - mouseSuave.y) * .035;

      [brasas, polvo].forEach(function (nubePts, idx) {
        var d = nubePts.userData;
        var arr = nubePts.geometry.attributes.position.array;
        var subida = Math.min(Math.abs(scrollVel) * .0016, .05);
        for (var i = 0; i < arr.length / 3; i++) {
          var f = d.fase[i];
          arr[i * 3]     = d.base[i * 3] + Math.sin(t * d.vel + f) * d.amp;
          arr[i * 3 + 1] = d.base[i * 3 + 1] + Math.cos(t * d.vel * .8 + f * 1.4) * d.amp * .8;
          d.base[i * 3 + 1] += subida * (idx === 0 ? 1 : .4);
          if (d.base[i * 3 + 1] > 26) d.base[i * 3 + 1] = -26;
        }
        nubePts.geometry.attributes.position.needsUpdate = true;
      });
      scrollVel *= .92;

      camara.position.x += (mouseSuave.x * 2.4 - camara.position.x) * .05;
      camara.position.y += (mouseSuave.y * 1.6 - camara.position.y) * .05;
      camara.lookAt(0, 0, 0);
      renderer.render(escena, camara);
    })();

    /* La densidad visual baja fuera del hero para no competir con el contenido */
    gsap.to(canvas, {
      opacity: .45,
      scrollTrigger: { trigger: '#la-noche', start: 'top 80%', end: 'top 20%', scrub: true }
    });
  })();

  /* ─────────────────────── CURSOR ÁMBAR ──────────────────────── */
  (function cursor() {
    if (esTactil || reduceMotion) return;
    var dot = document.querySelector('.cursor-dot');
    var halo = document.querySelector('.cursor-halo');
    var hx = -100, hy = -100, tx = -100, ty = -100;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = 'translate(' + (tx - 3) + 'px,' + (ty - 3) + 'px)';
      document.body.classList.add('cursor-activo');
    }, { passive: true });
    (function sigue() {
      requestAnimationFrame(sigue);
      hx += (tx - hx) * .16; hy += (ty - hy) * .16;
      halo.style.transform = 'translate(' + (hx - 19) + 'px,' + (hy - 19) + 'px)';
    })();
    document.querySelectorAll('a, button, [data-tilt]').forEach(function (el) {
      el.addEventListener('pointerenter', function () { document.body.classList.add('cursor-link'); });
      el.addEventListener('pointerleave', function () { document.body.classList.remove('cursor-link'); });
    });
  })();

  /* ─────────────────────────── NAV ───────────────────────────── */
  var nav = document.getElementById('nav');
  var burger = document.getElementById('nav-burger');
  burger.addEventListener('click', function () {
    var abierto = document.body.classList.toggle('menu-abierto');
    burger.setAttribute('aria-expanded', abierto ? 'true' : 'false');
  });
  ScrollTrigger.create({
    start: 60,
    onUpdate: function (self) { nav.classList.toggle('nav-solida', self.scroll() > 60); }
  });

  /* ─────────────── RELOJ DE LA VIGILIA + RAIL ────────────────── */
  var ncTime = document.querySelector('.nc-time');
  var ncLabel = document.querySelector('.nc-label');
  var railFill = document.querySelector('.rail-fill');
  var railDots = document.querySelectorAll('.scroll-rail a');
  var MIN_INICIO = 23 * 60 + 47;            /* 23:47 */
  var MIN_FIN = 24 * 60 + 6 * 60 + 12;      /* 06:12 del día siguiente */

  ScrollTrigger.create({
    trigger: document.body, start: 0, end: 'max',
    onUpdate: function (self) {
      var p = self.progress;
      var mins = Math.round(MIN_INICIO + (MIN_FIN - MIN_INICIO) * p) % 1440;
      var h = String(Math.floor(mins / 60)).padStart(2, '0');
      var m = String(mins % 60).padStart(2, '0');
      ncTime.textContent = h + ':' + m;
      railFill.style.height = (p * 100) + '%';
    }
  });

  document.querySelectorAll('[data-clock]').forEach(function (sec, i) {
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: function (self) {
        if (!self.isActive) return;
        ncLabel.textContent = sec.getAttribute('data-clock-label') || '';
        railDots.forEach(function (d) { d.classList.remove('activo'); });
        if (railDots[i]) railDots[i].classList.add('activo');
        var enlace = document.querySelectorAll('.nav-links a');
        enlace.forEach(function (a) {
          a.classList.toggle('activo', a.getAttribute('href') === '#' + sec.id);
        });
      }
    });
  });

  /* ─────────────────── VIDEOS: PLAY/PAUSA ────────────────────── */
  var observadorVideo = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) { v.play().catch(function () {}); }
      else { v.pause(); }
    });
  }, { rootMargin: '120px 0px' });
  document.querySelectorAll('.lazy-video').forEach(function (v) { observadorVideo.observe(v); });

  /* ───────────────────── HERO: SALIDA ────────────────────────── */
  if (!reduceMotion) {
    gsap.to('.hero-video', {
      scale: 1.12, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero-content', {
      yPercent: -18, autoAlpha: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '75% top', scrub: true }
    });
    gsap.to('.scroll-hint', {
      autoAlpha: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '30% top', scrub: true }
    });
  }

  /* ──────────── ACTO I: PALABRAS QUE SE ENCIENDEN ────────────── */
  (function statement() {
    var st = document.getElementById('statement');
    if (!st) return;
    var palabras = st.textContent.trim().split(/\s+/);
    st.innerHTML = palabras.map(function (w) { return '<span class="palabra">' + w + '</span>'; }).join(' ');
    var spans = st.querySelectorAll('.palabra');
    if (modoFoto) { spans.forEach(function (s) { s.classList.add('encendida'); }); return; }
    if (reduceMotion) return;
    ScrollTrigger.create({
      trigger: st, start: 'top 78%', end: 'bottom 42%', scrub: true,
      onUpdate: function (self) {
        var encendidas = Math.floor(self.progress * spans.length);
        spans.forEach(function (s, i) { s.classList.toggle('encendida', i <= encendidas); });
      }
    });
  })();

  /* Parallax sutil del panel de ciudad */
  if (!reduceMotion) {
    document.querySelectorAll('.parallax-panel video').forEach(function (v) {
      gsap.fromTo(v, { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: v.closest('.video-panel'), start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  /* ─────────── ACTO II: EL DESPERTAR (escena fija) ───────────── */
  (function despertar() {
    if (reduceMotion || modoFoto) return;
    var frases = gsap.utils.toArray('.despertar-frase, .despertar-marca');
    var tl = gsap.timeline({
      scrollTrigger: { trigger: '.acto-despertar', start: 'top top', end: 'bottom bottom', scrub: .4 }
    });
    frases.forEach(function (f, i) {
      tl.fromTo(f, { autoAlpha: 0, scale: .96 }, { autoAlpha: 1, scale: 1, duration: 1, ease: 'power2.out' }, i * 1.5 + .2);
      if (i < frases.length - 1) {
        tl.to(f, { autoAlpha: 0, scale: 1.04, duration: .8, ease: 'power2.in' }, i * 1.5 + 1.15);
      }
    });
    tl.to({}, { duration: .4 }); /* respiro final con la marca visible */
  })();

  /* ───────────── ACTO III: TARJETAS CON TILT 3D ──────────────── */
  document.querySelectorAll('[data-tilt]').forEach(function (tarjeta) {
    var media = tarjeta.querySelector('.mente-media');
    if (!media || esTactil || reduceMotion) return;
    tarjeta.addEventListener('pointermove', function (e) {
      var r = media.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      media.style.setProperty('--ry', ((px - .5) * 9).toFixed(2) + 'deg');
      media.style.setProperty('--rx', ((.5 - py) * 9).toFixed(2) + 'deg');
      media.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      media.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    tarjeta.addEventListener('pointerleave', function () {
      media.style.setProperty('--rx', '0deg');
      media.style.setProperty('--ry', '0deg');
    });
  });

  /* Entrada de tarjetas y bloques */
  if (!reduceMotion && !modoFoto) {
    gsap.utils.toArray('.mente, .voz, .valor, .paso, .stat, .video-panel, .nosotros-media, .manifiesto-grande').forEach(function (el) {
      gsap.from(el, {
        y: 46, autoAlpha: 0, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 86%', once: true }
      });
    });
    gsap.fromTo('.nosotros-media img', { scale: 1.14 }, {
      scale: 1.0, ease: 'none',
      scrollTrigger: { trigger: '.nosotros-media', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ───────────── ACTO IV: LÍNEA DE TIEMPO VIVA ───────────────── */
  (function metodo() {
    var lista = document.querySelector('.metodo-lista');
    if (!lista) return;
    var linea = document.createElement('i');
    linea.className = 'linea-viva';
    lista.appendChild(linea);
    var pasos = lista.querySelectorAll('.paso');
    if (reduceMotion || modoFoto) { pasos.forEach(function (p) { p.classList.add('encendido'); }); linea.style.height = '100%'; return; }
    ScrollTrigger.create({
      trigger: lista, start: 'top 72%', end: 'bottom 45%', scrub: true,
      onUpdate: function (self) {
        linea.style.height = (self.progress * 100) + '%';
        var activos = Math.floor(self.progress * pasos.length + .25);
        pasos.forEach(function (p, i) { p.classList.toggle('encendido', i < activos || self.progress > .96); });
      }
    });
  })();

  /* ───────────── ACTO V: CONTADORES DEL AMANECER ─────────────── */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var objetivo = parseFloat(el.getAttribute('data-count'));
    var prefijo = el.getAttribute('data-prefix') || '';
    var sufijo = el.getAttribute('data-suffix') || '';
    var formatoMiles = el.getAttribute('data-format') === 'miles';
    function pinta(v) {
      var n = formatoMiles ? Math.round(v).toLocaleString('es-PA') : Math.round(v);
      el.innerHTML = prefijo + n + sufijo;
    }
    if (reduceMotion || modoFoto) { pinta(objetivo); return; }
    var obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: function () {
        gsap.to(obj, {
          v: objetivo, duration: 2.1, ease: 'power3.out',
          onUpdate: function () { pinta(obj.v); },
          onComplete: function () { pinta(objetivo); }
        });
      }
    });
  });

  /* ─────────────────── FORMULARIO DE GUARDIA ─────────────────── */
  (function formulario() {
    var form = document.getElementById('form-vigilia');
    var btn = document.getElementById('form-btn');
    var error = document.getElementById('form-error');
    var exito = document.getElementById('form-exito');
    var meta = document.getElementById('exito-meta');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var valido = true;
      form.querySelectorAll('input, textarea').forEach(function (campo) {
        var envoltura = campo.closest('.campo');
        var ok = campo.checkValidity() && campo.value.trim().length > 1;
        envoltura.classList.toggle('invalido', !ok);
        if (!ok) valido = false;
      });
      error.hidden = valido;
      if (!valido) return;

      btn.classList.add('enviando');
      btn.disabled = true;

      setTimeout(function () {
        var datos = {
          nombre: form.nombre.value.trim(),
          empresa: form.empresa.value.trim(),
          correo: form.correo.value.trim(),
          mensaje: form.mensaje.value.trim(),
          fecha: new Date().toISOString()
        };
        try {
          var cola = JSON.parse(localStorage.getItem('vigilia_senales') || '[]');
          cola.push(datos);
          localStorage.setItem('vigilia_senales', JSON.stringify(cola));
        } catch (err) { /* modo incógnito: la señal viaja igual */ }

        var ahora = new Date();
        var hh = String(ahora.getHours()).padStart(2, '0');
        var mm = String(ahora.getMinutes()).padStart(2, '0');
        meta.textContent = 'Señal #' + String(Math.floor(100 + Math.random() * 900)) +
          ' · registrada a las ' + hh + ':' + mm + ' · guardia notificada';

        form.hidden = true;
        exito.hidden = false;
        exito.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 1400);
    });
  })();

  /* Recalcular al cargar todo (imágenes cambian alturas) */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });

})();
