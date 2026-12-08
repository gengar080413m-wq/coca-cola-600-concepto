/* Coca-Cola 600 ml · sistema cinematográfico (fase 3, paso 3)
   Requiere GSAP 3 (js/vendor/gsap.min.js). Si no carga, cada pantalla funciona
   como antes con sus entradas .a de CSS.

   Lenguaje común
   - Ritmo: el protagonista entra con expo.out (≈1,3 s), los apoyos con power3.out
     (≈1 s, escalonados 0,08–0,1 s) y los revelados de tipografía con power3.inOut.
     La luz cruza una sola vez (≈2,4 s). Nada se repite en bucle.
   - Entrada: empieza cuando la pantalla recibe .is-in (main.js), a la vez que las
     botellas, que conservan su entrada .a, su flotación y el parallax.
   - Salida (solo escritorio): ligada al desplazamiento, por capas. Lo cercano se
     adelanta y lo lejano se queda atrás (yPercent); el producto es el ancla.
   - Al volver a una pantalla desde abajo no se repite la entrada: la salida se deshace.

   Un solo sistema por elemento
   - Las capas que anima GSAP reciben .is-cine: se desactiva su transición .a y
     GSAP pasa a ser el dueño de su opacidad, transform y clip-path.
   - Entrada: x, y, scale, rotation, opacity y clip-path. Salida: solo yPercent.
   - No se tocan: las botellas (<img class="bottle">), las gotas (main.js), la flecha
     de 01 ni la pantalla 02, que tiene su propia coreografía (js/s2-cine.js).
   - Movimiento reducido: no se crea nada y queda el sistema .a de CSS. */
(() => {
  "use strict";
  if (!window.gsap) return;

  const ESCRITORIO = "(min-width: 821px) and (min-height: 541px) and (min-aspect-ratio: 4001/3000)";
  const REDUCIDO = "(prefers-reduced-motion: reduce)";
  // gsap.matchMedia solo ejecuta el bloque si se cumple alguna condición: esta cubre la columna
  const MOVIMIENTO = "(prefers-reduced-motion: no-preference)";
  const $ = (s, sel) => s.querySelector(sel);
  const $$ = (s, sel) => [...s.querySelectorAll(sel)];

  /* ---------- Vocabulario ---------- */
  const PROTA = { duration: 1.3, ease: "expo.out" };
  const APOYO = { duration: 1, ease: "power3.out" };
  const REVELA = { duration: 1.1, ease: "power3.inOut" };
  // Recorte final más amplio que la caja: no corta ascendentes ni descendentes
  const ABIERTO = "inset(-30% -8% -30% -8%)";
  const DESDE = {
    abajo: "inset(130% -8% -30% -8%)",     // aparece de abajo arriba
    arriba: "inset(-30% -8% 130% -8%)",    // aparece de arriba abajo
    izquierda: "inset(-30% 108% -30% -8%)", // de izquierda a derecha
    derecha: "inset(-30% -8% -30% 108%)",   // de derecha a izquierda
    centro: "inset(-30% 50% -30% 50%)",     // desde el eje hacia los lados
  };
  const W = (s) => ($(s, ".stage") || s).clientWidth; // ancho del escenario

  /* Revelado de tipografía: recorte y desplazamiento corto, y al final sin recorte */
  const revela = (tl, el, desde, pos, extra = {}) => {
    tl.fromTo(el, { clipPath: DESDE[desde] }, { clipPath: ABIERTO, ...REVELA, ...extra }, pos)
      .set(el, { clipPath: "none" }, ">");
  };
  /* Aparición simple (también la de la columna) */
  const sube = (tl, els, pos, { y = 28, stagger = 0.08, ...rest } = {}) =>
    tl.fromTo(els, { y, opacity: 0 }, { y: 0, opacity: 1, stagger, ...APOYO, ...rest }, pos);
  /* Luz que cruza la pantalla una vez */
  const luz = (tl, el, pos) => {
    if (!el) return;
    tl.fromTo(el, { xPercent: -130 }, { xPercent: 290, duration: 2.4, ease: "power1.inOut" }, pos)
      .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power1.out" }, pos)
      .to(el, { opacity: 0, duration: 0.6, ease: "power1.in" }, pos + 1.8);
  };

  /* ---------- Escenas ----------
     Cada escena recibe { s, esc, own, tl, sal } y define su entrada (tl) y, en
     escritorio, su salida (sal, de 0 a 1 según cuánto ha salido la pantalla). */
  const ESCENAS = {
    /* 01 · Apertura (intensidad alta): las barras crecen, el logotipo se "escribe"
       de izquierda a derecha y una luz cruza el rojo. */
    s1({ s, esc, own, tl, sal }) {
      const bars = $(s, ".s1__bars"), logo = $(s, ".s1__logo"), tag = $(s, ".s1__tag");
      own(bars, logo, tag);
      if (!esc) {
        sube(tl, [bars, logo, tag], 0, { stagger: 0.12 });
      } else {
        tl.fromTo(bars, { x: () => -W(s) * 0.05, opacity: 0 }, { x: 0, opacity: 1, ...APOYO }, 0)
          .fromTo(logo, { scale: 1.04, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.6, ease: "power2.out" }, 0.25)
          .fromTo(tag, { y: 22, opacity: 0 }, { y: 0, opacity: 1, ...APOYO }, 1.05);
        revela(tl, logo, "izquierda", 0.25, { duration: 1.5 });
      }
      tl.fromTo($$(s, ".s1__bars i"), { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.9, ease: "power3.out", stagger: 0.1 }, 0.1);
      luz(tl, $(s, ".cine-light"), 0.9);
      if (sal) sal.to(logo, { yPercent: -22 }, 0).to(tag, { yPercent: -30 }, 0).to(bars, { yPercent: 10 }, 0);
    },

    /* 03 · Splash (intensidad media-alta): la palabra de fondo se ordena por filas,
       el círculo estalla desde la botella y el titular se revela de abajo arriba. */
    s3({ s, esc, own, tl, sal }) {
      const bg = $(s, ".bgword"), filas = $$(s, ".bgword span"), gotas = $(s, ".s3__drops");
      const titulo = $(s, ".s3__title"), circ = $(s, ".s3__circle"), textos = $$(s, ".s3__circle p");
      own(titulo, circ, gotas);
      if (esc) own(bg); // en columna la palabra de fondo reposa al 45 % (CSS): se respeta
      tl.fromTo(filas, { x: (i) => (i % 2 ? 1 : -1) * W(s) * 0.05 }, { x: 0, duration: 1.4, ease: "power3.out", stagger: 0.09 }, 0);
      if (esc) {
        tl.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power1.out" }, 0)
          .fromTo(circ, { scale: 0.7, rotation: -6, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, rotation: 0, opacity: 1, ...PROTA }, 0.15)
          .fromTo(titulo, { y: 24 }, { y: 0, ...REVELA }, 0.3)
          .fromTo(gotas, { scale: 0.85, opacity: 0, transformOrigin: "35% 70%" }, { scale: 1, opacity: 1, duration: 1.2, ease: "power2.out" }, 0.45);
        revela(tl, titulo, "abajo", 0.3);
      } else {
        sube(tl, [titulo, circ], 0.1).fromTo(gotas, { opacity: 0 }, { opacity: 1, duration: 1 }, 0.4);
      }
      tl.fromTo(textos, { y: 14, opacity: 0 }, { y: 0, opacity: 1, ...APOYO, stagger: 0.08 }, esc ? 0.55 : 0.45);
      if (sal) sal.to(titulo, { yPercent: -45 }, 0).to(circ, { yPercent: -9 }, 0).to(bg, { yPercent: 7 }, 0);
    },

    /* 04 · Ambiente (intensidad baja): se encienden las luces sobre el fondo oscuro,
       la foto se asienta con un acercamiento lento y el texto llega con calma. */
    s4({ s, esc, own, tl, sal }) {
      const bg = $(s, ".bgword"), filas = $$(s, ".bgword span"), titulo = $(s, ".s4__title"), texto = $(s, ".s4__text");
      const silueta = $(s, ".s4__silhouette"), foto = $(s, ".s4__photo"), img = $(s, ".s4__photo img");
      own(titulo, texto, silueta, foto);
      if (esc) own(bg);
      tl.fromTo($(s, ".s4__amb"), { opacity: 0 }, { opacity: 1, duration: 2.4, ease: "power1.inOut" }, 0)
        .fromTo(filas, { x: () => -W(s) * 0.03 }, { x: 0, duration: 2, ease: "power2.out", stagger: 0.12 }, 0)
        .fromTo(img, { scale: 1.07 }, { scale: 1, duration: 2.2, ease: "power2.out" }, 0.15);
      if (esc) {
        tl.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power1.out" }, 0)
          .fromTo(foto, { y: 50, rotation: 2.5, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.5, ease: "expo.out" }, 0.15)
          .fromTo(titulo, { x: -30 }, { x: 0, ...REVELA }, 0.25)
          .fromTo(texto, { y: 18, opacity: 0 }, { y: 0, opacity: 1, ...APOYO }, 0.5)
          .fromTo(silueta, { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 1.3, ease: "power2.out" }, 0.65);
        revela(tl, titulo, "izquierda", 0.25);
      } else {
        sube(tl, [titulo, texto, silueta, foto], 0.1);
      }
      luz(tl, $(s, ".cine-light"), 0.7);
      if (sal) sal.to(foto, { yPercent: -10 }, 0).to(titulo, { yPercent: -20 }, 0).to(bg, { yPercent: 6 }, 0);
    },

    /* 05 · Composición (intensidad media): primero la luz del pedestal, después los
       titulares por orden de lectura, las tarjetas y la columna derecha. */
    s5({ s, esc, own, tl, sal }) {
      const titulos = $$(s, ".s5__titles .title"), cardImg = $(s, ".s5__card-img"), cardTxt = $(s, ".s5__card-text");
      const haz = $(s, ".s5__beam"), sombra = $(s, ".s5__shadow"), rt = $(s, ".s5__rtitle"), cards = $$(s, ".s5__c1, .s5__c2, .s5__c3");
      own(titulos, cardImg, cardTxt, haz, sombra, rt, cards);
      tl.fromTo(haz, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.9, ease: "power3.inOut" }, 0)
        .fromTo(sombra, { scaleX: 0.5, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.8, ease: "power2.out" }, 0.75)
        .fromTo($(s, ".s5__card-img img"), { scale: 1.08 }, { scale: 1, duration: 1.6, ease: "power2.out" }, 0.3);
      if (esc) {
        tl.fromTo(titulos, { y: 30 }, { y: 0, ...REVELA, stagger: 0.1 }, 0.1);
        titulos.forEach((t, i) => revela(tl, t, "abajo", 0.1 + i * 0.1));
        sube(tl, [cardImg, cardTxt], 0.35, { y: 40 });
        sube(tl, [rt, ...cards], 0.3, { y: 30, stagger: 0.1 });
      } else {
        sube(tl, [...titulos, cardImg, cardTxt, rt, ...cards], 0.1, { stagger: 0.06 });
      }
      if (sal) sal.to(titulos, { yPercent: -40 }, 0).to([rt, ...cards], { yPercent: -10 }, 0).to([cardImg, cardTxt], { yPercent: -6 }, 0);
    },

    /* 06 · Editorial (intensidad baja): el anillo se abre despacio detrás de la
       botella y el bloque informativo se compone de arriba abajo. */
    s6({ s, esc, own, tl, sal }) {
      const anillo = $(s, ".s6__ring"), titulo = $(s, ".s6__title"), caja = $(s, ".s6__box"), pill = $(s, ".s6__pill");
      const texto = $(s, ".s6__text"), parrafos = $$(s, ".s6__text p");
      own(titulo, caja, pill, texto);
      // Solo en escritorio. En la columna el anillo se centra con la propiedad CSS
      // `translate` (!important) y GSAP la sumaría a su transform: quedaba 176 px a la
      // izquierda. Allí conserva su aparición CSS (.a--fade). Corregido en el cierre.
      if (esc) {
        own(anillo);
        tl.fromTo(anillo, { scale: 0.6, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: 2, ease: "power2.out" }, 0.1);
      }
      if (esc) {
        tl.fromTo(titulo, { x: -24 }, { x: 0, ...REVELA }, 0.1)
          .fromTo(caja, { y: 30, opacity: 0 }, { y: 0, opacity: 1, ...APOYO }, 0.3)
          .fromTo(texto, { y: 0, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, 0.55);
        revela(tl, titulo, "izquierda", 0.1);
        revela(tl, pill, "izquierda", 0.45, { duration: 0.9 });
      } else {
        sube(tl, [titulo, caja, pill], 0.1).fromTo(texto, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.3);
      }
      tl.fromTo(parrafos, { y: 16, opacity: 0 }, { y: 0, opacity: 1, ...APOYO, stagger: 0.1 }, esc ? 0.55 : 0.35);
      if (sal) sal.to(anillo, { yPercent: 12 }, 0).to(titulo, { yPercent: -40 }, 0).to(caja, { yPercent: -8 }, 0);
    },

    /* 07 · Mensaje (intensidad media): el titular gigante se abre desde el eje de la
       botella y las dos columnas suben en vertical, sin acercarse a los puntos. */
    s7({ s, esc, own, tl, sal }) {
      const titulo = $(s, ".s7__title"), cajas = $$(s, ".s7__box-l, .s7__box-r"), parrafos = $$(s, ".s7__p-l, .s7__p-r");
      own(titulo, cajas, parrafos);
      if (esc) {
        tl.fromTo(titulo, { scale: 1.06, opacity: 0 }, { scale: 1, opacity: 1, ...PROTA }, 0);
        revela(tl, titulo, "centro", 0, { duration: 1.3 });
        sube(tl, cajas, 0.35, { y: 40, stagger: 0.08 });
        sube(tl, parrafos, 0.6, { y: 20, stagger: 0.06 });
      } else {
        sube(tl, [titulo, cajas[0], parrafos[0], cajas[1], parrafos[1]], 0.05);
      }
      tl.fromTo($$(s, ".redbox h3, .redbox p"), { y: 12, opacity: 0 }, { y: 0, opacity: 1, ...APOYO, stagger: 0.06 }, esc ? 0.5 : 0.3);
      if (sal) sal.to(titulo, { yPercent: 25 }, 0).to(cajas, { yPercent: -7 }, 0).to(parrafos, { yPercent: -16 }, 0);
    },

    /* 08 · Cierre (intensidad alta y luego calma): la salpicadura se asienta, las
       gotas caen a su sitio, "Gracias" baja, la línea se traza y el resto se posa. */
    s8({ s, esc, own, tl }) {
      const gotas = $(s, ".drops"), foto = $(s, ".s8__photo"), img = $(s, ".s8__photo img"), titulo = $(s, ".s8__title");
      const linea = $(s, ".s8__line"), pill = $(s, ".s8__pill"), texto = $(s, ".s8__text"), legal = $(s, ".s8__legal");
      own(gotas, foto, titulo, linea, pill, texto, legal);
      tl.fromTo(img, { scale: 1.1 }, { scale: 1, duration: 2.2, ease: "power2.out" }, 0)
        .fromTo(gotas, { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: "power2.out" }, 0.3);
      if (esc) {
        tl.fromTo(foto, { scale: 0.92, y: 40, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 1.4, ease: "expo.out" }, 0)
          .fromTo(titulo, { y: -30 }, { y: 0, ...REVELA }, 0.2)
          .fromTo(linea, { scaleX: 0, transformOrigin: "100% 50%" }, { scaleX: 1, duration: 0.9, ease: "power3.inOut" }, 0.45)
          .fromTo(texto, { y: 20, opacity: 0 }, { y: 0, opacity: 1, ...APOYO }, 0.7);
        // El aviso legal se retiró el 7-dic-2026 a petición del usuario; si vuelve, se anima igual
        if (legal) tl.fromTo(legal, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power1.out" }, 0.95);
        revela(tl, titulo, "arriba", 0.2);
        revela(tl, pill, "derecha", 0.55, { duration: 0.9 });
      } else {
        sube(tl, [foto, titulo, linea, pill, texto, legal].filter(Boolean), 0.05);
      }
    },
  };

  /* ---------- Motor común ---------- */
  const mm = gsap.matchMedia();
  mm.add({ esc: ESCRITORIO, red: REDUCIDO, mov: MOVIMIENTO }, (ctx) => {
    const { esc, red } = ctx.conditions;
    if (red) return; // estado final directo con el fundido .a de siempre

    const limpieza = [];
    const salidas = [];
    const recienCargada = performance.now() < 4000;

    Object.entries(ESCENAS).forEach(([id, escena]) => {
      const s = document.getElementById(id);
      if (!s) return;
      const propias = new Set();
      const own = (...els) => els.flat().filter(Boolean).forEach((e) => { e.classList.add("is-cine"); propias.add(e); });
      const tl = gsap.timeline({ paused: true });
      const sal = esc && id !== "s8" ? gsap.timeline({ paused: true, defaults: { ease: "none", duration: 1 } }) : null;
      escena({ s, esc, own, tl, sal });
      // En reposo no queda ningún transform en línea: la pantalla se ve exactamente
      // como con CSS (el texto se rasteriza igual)
      const objetivos = [...new Set(tl.getChildren(true, true, false).flatMap((t) => t.targets()))];
      const aReposo = () => { if (!tl.isActive() && (!sal || sal.progress() === 0)) gsap.set(objetivos, { clearProps: "transform" }); };
      tl.eventCallback("onComplete", aReposo);

      const arranca = () => {
        if (!s.classList.contains("is-in")) { if (tl.progress() > 0 || tl.isActive()) tl.pause(0); return; }
        if (tl.progress() > 0 || tl.isActive()) return;
        // Entra por arriba (volviendo desde la siguiente): no se repite, se deshace la salida
        if (s.getBoundingClientRect().top < -2) { tl.progress(1); aReposo(); }
        else tl.play(0);
      };
      // Estado inicial: si la pantalla ya está a la vista, se respeta lo que se ve.
      // Excepción: la apertura de la página, que se reproduce entera.
      if (s.classList.contains("is-in") && !(recienCargada && s.getBoundingClientRect().top >= -2)) { tl.progress(1); aReposo(); }
      else { tl.pause(0); arranca(); }
      const mo = new MutationObserver(arranca);
      mo.observe(s, { attributes: true, attributeFilter: ["class"] });
      limpieza.push(() => { mo.disconnect(); propias.forEach((e) => e.classList.remove("is-cine")); });
      if (sal) salidas.push([s, sal, aReposo]);
    });

    /* Salidas ligadas al desplazamiento: un solo cálculo por fotograma para todas */
    let raf = 0;
    const actualiza = () => {
      raf = 0;
      const p = salidas.map(([s]) => { const r = s.getBoundingClientRect(); return gsap.utils.clamp(0, 1, -r.top / r.height); });
      salidas.forEach(([, sal, aReposo], i) => {
        if (p[i] === sal.progress()) return;
        sal.progress(p[i]);
        if (p[i] === 0) aReposo();
      });
    };
    const pide = () => { if (!raf) raf = requestAnimationFrame(actualiza); };
    if (salidas.length) {
      addEventListener("scroll", pide, { passive: true });
      addEventListener("resize", pide, { passive: true });
      actualiza();
    }

    return () => {
      limpieza.forEach((f) => f());
      removeEventListener("scroll", pide);
      removeEventListener("resize", pide);
      if (raf) cancelAnimationFrame(raf);
    };
  });
})();
