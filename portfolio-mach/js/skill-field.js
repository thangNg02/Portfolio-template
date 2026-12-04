(() => {
  const field = document.querySelector("#skill-field");
  if (!field) return;

  const hero = field.closest(".hero");
  const dialog = document.querySelector("#portfolio-dialog");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(any-pointer: fine)");

  // Each negative delay seeds a different height so the first frame has a full field.
  const planes = {
    far: [
      { text: "HTML", x: 9, phone: 11, size: 14, seconds: 14.4, phase: .09 },
      { text: "CSS", x: 92, phone: 89, size: 14, seconds: 15.7, phase: .14 },
      { text: "Layout", x: 41, phone: 37, size: 14, seconds: 14.8, phase: .27 },
      { text: "Accessibility", x: 84, size: 14, seconds: 13.9, phase: .43 },
      { text: "Responsive", x: 11, phone: 20, size: 14, seconds: 13.7, phase: .83 },
      { text: "Front-end", x: 88, phone: 85, size: 14, seconds: 15.6, phase: .94 },
      { text: "Grid", x: 59, size: 14, seconds: 15.3, phase: .71 },
      { text: "Color", x: 53, size: 14, seconds: 14.2, phase: .52 },
      { text: "Sketching", x: 28, size: 14, seconds: 13.4, phase: .33 },
    ],
    middle: [
      { text: "UX Research", x: 21, phone: 20, size: 18, seconds: 11.8, phase: .15 },
      { text: "JavaScript", x: 80, phone: 80, size: 17, seconds: 10.6, phase: .22 },
      { text: "UI Design", x: 13, phone: 15, size: 17, seconds: 11.1, phase: .56, shimmer: true },
      { text: "Design Systems", x: 87, phone: 78, size: 17, seconds: 12.3, phase: .76 },
      { text: "Brand Identity", x: 23, phone: 23, size: 17, seconds: 11.5, phase: .71 },
      { text: "Motion", x: 88, phone: 86, size: 19, seconds: 10.1, phase: .89 },
      { text: "Wireframes", x: 72, size: 15, seconds: 11.7, phase: .48 },
      { text: "Illustration", x: 18, size: 16, seconds: 12.7, phase: .44 },
      { text: "Interaction", x: 81, size: 16, seconds: 12.8, phase: .35 },
    ],
    near: [
      { text: "Art Direction", x: 14, phone: 18, size: 27, seconds: 8.8, phase: .29, editorial: true },
      { text: "Typography", x: 86, phone: 81, size: 27, seconds: 9.6, phase: .31, editorial: true, warm: true },
      { text: "Figma", x: 8, phone: 12, size: 21, seconds: 7.8, phase: .63, warm: true, shimmer: true },
      { text: "Creative Direction", x: 86, size: 19, seconds: 9.9, phase: .58, editorial: true },
      { text: "Web Design", x: 20, phone: 21, size: 27, seconds: 9.4, phase: .93, editorial: true },
      { text: "Prototyping", x: 77, phone: 81, size: 25, seconds: 8.4, phase: .81, editorial: true },
      { text: "Discovery", x: 12, size: 19, seconds: 9.3, phase: .38, shimmer: true },
      { text: "Development", x: 80, size: 18, seconds: 10.4, phase: .68 },
      { text: "Visual Design", x: 26, size: 21, seconds: 9.7, phase: .19, editorial: true, shimmer: true },
    ],
  };
  const respawnOffsets = [0, 1.7, -.85, 1.15, -1.45];

  for (const [depth, words] of Object.entries(planes)) {
    const plane = document.createElement("div");
    plane.className = `skill-plane skill-plane--${depth}`;

    for (const [index, settings] of words.entries()) {
      const { text, x, phone, size, seconds, phase, editorial, warm, shimmer } = settings;
      const duration = seconds * 2;
      const flight = document.createElement("span");
      flight.className = "skill-flight";
      if (phone === undefined) flight.classList.add("skill-flight--desktop");
      if (x > 33 && x < 67) flight.classList.add("skill-flight--central");
      flight.style.setProperty("--flight-x", `${x}%`);
      flight.style.setProperty("--flight-mobile-x", `${phone ?? x}%`);
      flight.style.setProperty("--flight-sway", index % 2 ? "-5px" : "5px");
      flight.style.setProperty("--flight-duration", `${duration}s`);
      flight.style.setProperty("--flight-delay", `${(-duration * phase).toFixed(3)}s`);

      const word = document.createElement("span");
      word.className = "skill-word";
      if (editorial) word.classList.add("skill-word--editorial");
      if (warm) word.classList.add("skill-word--warm");
      if (shimmer) word.classList.add("skill-word--shimmer");
      word.textContent = text;
      word.style.setProperty("--word-size", `${size}px`);
      flight.append(word);
      plane.append(flight);

      let spawn = 0;
      flight.addEventListener("animationiteration", (event) => {
        if (event.target !== flight) return;
        spawn = (spawn + 1) % respawnOffsets.length;
        const offset = respawnOffsets[(spawn * (index % 2 + 1)) % respawnOffsets.length];
        flight.style.setProperty("--flight-respawn-x", `${offset}%`);
      });
    }

    field.append(plane);
  }

  const summary = document.createElement("p");
  summary.className = "skill-summary";
  summary.textContent = "Kỹ năng: thiết kế nhận diện, thiết kế giao diện, nghiên cứu trải nghiệm người dùng, Figma, tạo mẫu, thiết kế chuyển động, HTML, CSS và JavaScript.";
  hero.append(summary);

  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;

  function setPointer(x, y) {
    pointerX = x;
    pointerY = y;
    if (frame) return;

    frame = requestAnimationFrame(() => {
      frame = 0;
      field.style.setProperty("--field-pointer-x", `${pointerX.toFixed(1)}px`);
      field.style.setProperty("--field-pointer-y", `${pointerY.toFixed(1)}px`);
    });
  }

  function canRespondToPointer() {
    return finePointer.matches && !reducedMotion.matches && hero.dataset.paused !== "true"
      && !dialog?.open && !document.body.hasAttribute("data-showcase-open")
      && !field.hasAttribute("data-offscreen");
  }

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !canRespondToPointer()) return;

    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    setPointer(x * -30, y * -21);
  }, { passive: true });

  hero.addEventListener("pointerleave", () => {
    if (canRespondToPointer()) setPointer(0, 0);
  });

  reducedMotion.addEventListener("change", () => setPointer(0, 0));

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      field.toggleAttribute("data-offscreen", !entry.isIntersecting);
      if (!entry.isIntersecting) setPointer(0, 0);
    });
    observer.observe(hero);
  }
})();
