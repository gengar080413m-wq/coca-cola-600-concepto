/* Pantalla 02 · prueba cinematográfica (fase 3, paso 2)
   Requiere GSAP 3 (CDN, en index.html). Si no carga, 02 queda como antes.

   Reparto de propiedades, para no animar lo mismo desde dos sistemas:
   - <img class="bottle …">: entrada .a (opacidad y desplazamiento), flotación CSS
     (propiedad translate) y parallax de main.js (márgenes). No se toca aquí.
   - .s2__hero (contenedor de la botella): solo GSAP. Entrada: y, escala y giro.
     Salida hacia 03: xPercent, yPercent y opacidad.
   - .s2__texture (fondo y gotas): solo GSAP. Entrada: escala ("enfoque").
     Salida: yPercent (se queda atrás: profundidad). Las gotas siguen con su
     animación propia (main.js) y su pausa fuera de la ventana.
   - .s2__halo y .s2__light: capas nuevas de luz, solo GSAP.
   Movimiento reducido: no se crea nada; queda el reposo de CSS. */
(() => {
  "use strict";
  const s2 = document.getElementById("s2");
  if (!window.gsap || !s2) return;
  const hero = s2.querySelector(".s2__hero");
  const halo = s2.querySelector(".s2__halo");
  const light = s2.querySelector(".s2__light");
  const texture = s2.querySelector(".s2__texture");
  if (!hero || !halo || !light || !texture) return;

  // Escritorio = lo contrario de la composición en columna (css/styles.css y COLUMNA en main.js)
  const mm = gsap.matchMedia();
  mm.add({
    escritorio: "(min-width: 821px) and (min-height: 541px) and (min-aspect-ratio: 4001/3000)",
    reducido: "(prefers-reduced-motion: reduce)",
    // Sin esta condición, en la columna no se cumplía ninguna y no se ejecutaba nada (corregido en el paso 3)
    movimiento: "(prefers-reduced-motion: no-preference)",
  }, (ctx) => {
    const { escritorio, reducido } = ctx.conditions;
    if (reducido) return; // estado final directo (el fundido .a de siempre)

    gsap.set(hero, { transformOrigin: "50% 100%" });

    /* ---------- Entrada (al recibir .is-in, como el resto de la pantalla) ---------- */
    const entrada = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } })
      // El fondo y sus gotas se "enfocan" (escala hacia 1, nunca por encima)
      .fromTo(texture, { scale: 1.035 }, { scale: 1, duration: 1.6, ease: "power2.out" }, 0)
      // La botella sube y se asienta sobre su base; escala ≤ 1 (no pierde nitidez)
      .fromTo(hero,
        { y: () => hero.offsetHeight * (escritorio ? 0.07 : 0.05), scale: escritorio ? 0.94 : 0.96, rotation: escritorio ? -3 : 0 },
        { y: 0, scale: 1, rotation: 0, duration: 1.35 }, 0.1)
      // El halo se enciende detrás de la botella
      .fromTo(halo, { autoAlpha: 0, scale: 0.75 }, { autoAlpha: 1, scale: 1, duration: 1.4, ease: "power2.out" }, 0.3)
      // Una franja de luz cruza el fondo (por encima de las gotas, por debajo de todo lo demás)
      .fromTo(light, { xPercent: -130 }, { xPercent: 290, duration: 2.2, ease: "power1.inOut" }, 0.45)
      .fromTo(light, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power1.out" }, 0.45)
      .to(light, { opacity: 0, duration: 0.6, ease: "power1.in" }, 2.05);

    const start = () => {
      if (!s2.classList.contains("is-in")) { entrada.pause(0); return; }
      if (entrada.progress() > 0 || entrada.isActive()) return;
      // Al volver desde 03 (02 entra por arriba) no se repite: la salida se deshace sola
      if (s2.getBoundingClientRect().top < 0) entrada.progress(1);
      else entrada.play(0);
    };
    // Si GSAP llega cuando 02 ya está a la vista, se respeta lo que se ve (sin saltos)
    if (s2.classList.contains("is-in")) entrada.progress(1); else entrada.pause(0);
    const mo = new MutationObserver(start);
    mo.observe(s2, { attributes: true, attributeFilter: ["class"] });

    /* ---------- Salida hacia 03, ligada al desplazamiento (solo escritorio) ---------- */
    let onScroll = null;
    if (escritorio) {
      const salida = gsap.timeline({ paused: true, defaults: { ease: "none" } })
        .to(hero, { yPercent: -12, xPercent: 7, duration: 1 }, 0)
        .to(hero, { opacity: 0, duration: 0.5, ease: "power1.in" }, 0.4)
        .to(texture, { yPercent: 9, duration: 1 }, 0);
      let raf = 0;
      const update = () => {
        raf = 0;
        const r = s2.getBoundingClientRect();
        const p = gsap.utils.clamp(0, 1, -r.top / r.height);
        if (p !== salida.progress()) salida.progress(p);
      };
      onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", onScroll, { passive: true });
      update();
    }

    return () => {
      mo.disconnect();
      if (onScroll) { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); }
    };
  });
})();
