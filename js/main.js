/* Coca-Cola 600 ml · concepto visual no oficial
   - Activa la animación de entrada de cada pantalla al llegar a ella.
   - Cambia el color del fondo fijo y el tema de la navegación (transición tipo Morph).
   - Genera las gotas decorativas (R13) y la textura de condensación de la pantalla 02.
   - Navegación con teclado entre pantallas y parallax suave del producto con el puntero.
*/
(() => {
  "use strict";

  const screens = [...document.querySelectorAll(".screen")];
  const nav = document.querySelector(".nav");
  const dots = document.querySelector(".dots");
  const dotLinks = [...dots.querySelectorAll("a")];
  const backdrop = document.querySelector(".backdrop");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Composición en columna (móvil, tableta vertical y pantallas de poca altura).
  // Debe coincidir con la consulta del bloque de móvil de css/styles.css.
  const COLUMNA = window.matchMedia("(max-aspect-ratio: 4/3), (max-width: 820px), (max-height: 540px)");

  /* ---------- Gotas ---------- */
  // Generador determinista: las gotas quedan igual en cada visita.
  let seed = 600;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  document.querySelectorAll("[data-drops]").forEach((box) => {
    const n = Number(box.dataset.drops) || 20;
    const fine = box.classList.contains("drops--fine");
    const splash = box.classList.contains("drops--splash");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const d = document.createElement("span");
      d.className = "drop";
      const size = fine ? 2 + rand() * 9 : splash ? 4 + rand() * 18 : 6 + rand() * 26;
      // En la salpicadura de 03 las gotas se concentran alrededor del cuello de la botella
      const x = splash ? 18 + rand() * 75 : rand() * 100;
      const y = splash ? rand() * 70 : rand() * 100;
      d.style.cssText =
        `--s:${size.toFixed(1)}px;--x:${x.toFixed(2)}%;--y:${y.toFixed(2)}%;` +
        `--o:${(fine ? 0.35 + rand() * 0.5 : 0.75 + rand() * 0.25).toFixed(2)};` +
        `--t:${(4 + rand() * 5).toFixed(1)}s;--dl:${(-rand() * 6).toFixed(1)}s;` +
        `--ty:${(-2 - rand() * 8).toFixed(1)}px`;
      frag.appendChild(d);
    }
    box.appendChild(frag);
  });

  /* ---------- Animación de las gotas (fase 3, paso 1: rendimiento) ----------
     Mismo movimiento que la antigua animación CSS "twinkle" (duración --t, retraso --dl,
     curva --ease-inout, alterna y sin fin), pero con valores concretos por gota para que
     el navegador no recalcule estilos en cada fotograma. Las gotas de cada pantalla solo se
     animan mientras esa pantalla está en la ventana o a punto de entrar; fuera, en pausa.
     Se observa la pantalla y no el grupo de gotas porque en escritorio el grupo de 02 no
     tiene altura propia. */
  const dropScreens = new Map(); // pantalla → gotas
  document.querySelectorAll(".drop").forEach((d) => {
    const s = d.closest(".screen");
    if (!dropScreens.has(s)) dropScreens.set(s, []);
    dropScreens.get(s).push(d);
  });
  const dropAnims = new Map(); // pantalla → animaciones de sus gotas
  const dropsOn = new Set();   // pantallas en la ventana (o a punto de entrar)
  const animateDrops = () => {
    dropAnims.forEach((list) => list.forEach((a) => a.cancel()));
    dropAnims.clear();
    if (reduce.matches) return; // movimiento reducido: gotas quietas, como antes
    dropScreens.forEach((drops, screen) => {
      const list = drops.map((d) => {
        const v = (name) => d.style.getPropertyValue(name).trim();
        return d.animate(
          [{ transform: `translateY(${v("--ty")}) scale(.96)`, opacity: parseFloat(v("--o")) * 0.75 }],
          {
            duration: parseFloat(v("--t")) * 1000,
            delay: parseFloat(v("--dl")) * 1000,
            easing: "cubic-bezier(.65, 0, .35, 1)", // = --ease-inout
            iterations: Infinity,
            direction: "alternate",
          }
        );
      });
      if (!dropsOn.has(screen)) list.forEach((a) => a.pause());
      dropAnims.set(screen, list);
    });
  };
  const dropsIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) dropsOn.add(e.target); else dropsOn.delete(e.target);
      (dropAnims.get(e.target) || []).forEach((a) => (e.isIntersecting ? a.play() : a.pause()));
    }),
    { rootMargin: "15% 0px" }
  );
  animateDrops();
  dropScreens.forEach((_, screen) => dropsIO.observe(screen));
  reduce.addEventListener("change", animateDrops);

  /* ---------- Fondo propio de cada pantalla ----------
     Cada pantalla pinta su color (data-bg). Así, al desplazarse, la pantalla que
     entra ya se ve con su fondo y nunca hereda el de la anterior. */
  screens.forEach((s) => s.style.setProperty("--screen-bg", s.dataset.bg));

  /* ---------- Entrada del contenido (.is-in) ----------
     El contenido aparece en cuanto la pantalla entra en la ventana y no se apaga
     hasta que sale por completo. No depende de qué fracción de la pantalla se ve,
     así que funciona con pantallas más altas que la ventana (móvil). */
  const enterIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("is-in"); }),
    { rootMargin: "0px 0px -12% 0px" }
  );
  const exitIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (!e.isIntersecting) e.target.classList.remove("is-in"); })
  );
  screens.forEach((s) => { enterIO.observe(s); exitIO.observe(s); });

  /* ---------- Pantalla activa (puntos, fondo de respaldo, teclado) ----------
     Es la que ocupa el centro de la ventana. La barra toma el tema de la
     pantalla que queda justo debajo de ella. */
  let current = null;

  const screenAt = (y) =>
    screens.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }) ||
    (y < innerHeight / 2 ? screens[0] : screens[screens.length - 1]);

  function activate(screen) {
    if (screen === current) return;
    if (current) current.classList.remove("is-active");
    screen.classList.add("is-active");
    current = screen;

    backdrop.style.setProperty("--bg", screen.dataset.bg);
    dots.dataset.theme = screen.dataset.theme === "light" ? "light" : "dark";
    const idx = screens.indexOf(screen);
    dotLinks.forEach((a, i) => a.setAttribute("aria-current", i === idx ? "true" : "false"));
  }

  function setNav(screen) {
    nav.dataset.theme = screen.dataset.theme;
    nav.classList.toggle("is-hidden", screen.id === "s1");
    // En escritorio la barra no tiene fondo: se desvanece mientras el borde entre
    // dos pantallas está a la vista, para que el contenido no cruce por debajo.
    nav.classList.toggle("is-moving", !COLUMNA.matches && screens.some((s, i) => {
      if (i === 0) return false;
      const t = s.getBoundingClientRect().top;
      return t > 2 && t < innerHeight - 2;
    }));
  }

  let ticking = false;
  function update() {
    ticking = false;
    activate(screenAt(innerHeight / 2));
    setNav(screenAt(Math.min(nav.offsetHeight / 2, innerHeight / 2)));
  }
  const requestUpdate = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  window.addEventListener("scrollend", requestUpdate);
  window.addEventListener("load", requestUpdate); // al cargar con un #ancla
  update();

  /* ---------- Teclado: una pantalla por pulsación ---------- */
  function go(step) {
    // Si la pantalla actual sigue por debajo (o por encima) de la ventana, como en
    // la columna de móvil y tableta, la tecla desplaza la página de forma normal
    // para poder leerla entera (M-5).
    const r = current ? current.getBoundingClientRect() : null;
    if (r && (step > 0 ? r.bottom > innerHeight + 2 : r.top < -2)) return false;
    const idx = Math.max(0, screens.indexOf(current));
    const next = screens[Math.min(screens.length - 1, Math.max(0, idx + step))];
    next.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth" });
    return true;
  }
  window.addEventListener("keydown", (e) => {
    // Con el menú abierto, las teclas sirven para recorrer el menú.
    // En un botón, Espacio debe pulsar el botón.
    if (e.defaultPrevented || dots.classList.contains("is-open")) return;
    // Con Ctrl, Alt o Cmd la tecla pertenece al navegador (M-4)
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest("input, textarea, select, button, [contenteditable]")) return;
    if (["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey)) { if (go(1)) e.preventDefault(); }
    else if (["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey)) { if (go(-1)) e.preventDefault(); }
    else if (e.key === "Home") { e.preventDefault(); screens[0].scrollIntoView(); }
    else if (e.key === "End") { e.preventDefault(); screens[screens.length - 1].scrollIntoView(); }
  });

  /* ---------- Menú de pantallas en móvil y tableta ----------
     El botón de la barra muestra la lista de puntos (#pantallas) como un panel
     con el nombre de cada pantalla. Escape o un clic fuera lo cierran. */
  const toggle = document.querySelector(".nav__toggle");
  const isOpen = () => dots.classList.contains("is-open");
  function setMenu(open, returnFocus) {
    dots.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (open) (dotLinks.find((a) => a.getAttribute("aria-current") === "true") || dotLinks[0]).focus();
    else if (returnFocus) toggle.focus();
  }
  toggle.addEventListener("click", () => setMenu(!isOpen()));
  dotLinks.forEach((a) => a.addEventListener("click", () => { if (isOpen()) setMenu(false); }));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) { e.preventDefault(); setMenu(false, true); }
  });
  document.addEventListener("click", (e) => {
    if (isOpen() && !dots.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
  // Si se pasa a escritorio con el menú abierto, se cierra
  COLUMNA.addEventListener("change", (m) => { if (!m.matches && isOpen()) setMenu(false); requestUpdate(); });

  /* ---------- Parallax suave del producto (solo puntero fino) ---------- */
  const fine = window.matchMedia("(pointer: fine)");
  if (fine.matches && !reduce.matches) {
    let raf = 0;
    window.addEventListener("pointermove", (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!current) return;
        const px = e.clientX / innerWidth - 0.5;
        const py = e.clientY / innerHeight - 0.5;
        current.querySelectorAll(".bottle, .s4__photo, .s8__photo").forEach((el) => {
          el.style.marginLeft = `${(px * 14).toFixed(1)}px`;
          el.style.marginTop = `${(py * 10).toFixed(1)}px`;
        });
        current.querySelectorAll(".bgword, .drops").forEach((el) => {
          el.style.marginLeft = `${(px * -8).toFixed(1)}px`;
        });
      });
    }, { passive: true });
  }
})();
