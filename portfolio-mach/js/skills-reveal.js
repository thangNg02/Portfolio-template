function createSkillsReveal({ dialog, hero, ribbon, wall, motionPreference }) {
  const wash = dialog.querySelector(".skills-wash");
  const flights = dialog.querySelector(".skills-flights");
  const panel = dialog.querySelector('[data-window-panel="ky-nang"]');
  const windowBody = dialog.querySelector("[data-window-body]");
  const toolbar = dialog.querySelector(".portfolio-window-toolbar");
  const title = dialog.querySelector("#window-title");
  const header = document.querySelector(".site-header");
  const intro = hero.querySelector(".hero-intro");
  const scene = hero.querySelector(".scene");
  const controls = hero.querySelector(".gallery-bar");
  const field = hero.querySelector(".skill-field");
  const duration = 3120;
  const lift = .25;
  const firstDock = .44;
  const lastDock = .67;
  const ease = "cubic-bezier(.28,.07,.23,1)";
  const step = "steps(1,end)";
  let animations = [];
  let phase = "closed";
  let revision = 0;
  let frameRequest = 0;
  let resolveClosing;
  let heldPlanes = [];

  for (const row of panel.querySelectorAll("[data-skills-row]")) {
    const score = Math.min(100, Math.max(0, Number(row.dataset.skillsRow) || 0));
    row.style.setProperty("--skill-level", score / 100);
    row.querySelector(".skills-track").setAttribute("aria-valuenow", String(score));
    row.querySelector(".skills-value").textContent = `${score}%`;
  }

  function holdSourcePlanes() {
    heldPlanes = [...field.querySelectorAll(".skill-plane")].map((plane) => ({
      plane,
      transform: plane.style.transform,
      transition: plane.style.transition,
      current: getComputedStyle(plane).transform,
    }));
    for (const { plane, current } of heldPlanes) {
      plane.style.transition = "none";
      plane.style.transform = current;
    }
  }

  function releaseSourcePlanes() {
    for (const { plane, transform, transition } of heldPlanes) {
      plane.style.transform = transform;
      plane.style.transition = transition;
    }
    heldPlanes = [];
  }

  function clearTimeline() {
    revision += 1;
    for (const animation of animations) animation.cancel();
    animations = [];
    flights.replaceChildren();
  }

  function reset() {
    clearTimeline();
    releaseSourcePlanes();
    if (frameRequest) cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    phase = "closed";
    const resolve = resolveClosing;
    resolveClosing = undefined;
    resolve?.();
  }

  function showStatic() {
    clearTimeline();
    releaseSourcePlanes();
    phase = "open";
  }

  function labelKey(text) {
    return text.trim().replace(/\s+/g, " ").toLowerCase();
  }

  function typeStyle(style) {
    return {
      color: style.color,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontStyle: style.fontStyle,
      fontWeight: style.fontWeight,
      letterSpacing: style.letterSpacing,
      lineHeight: style.lineHeight,
      filter: style.filter,
      textShadow: style.textShadow,
      textTransform: style.textTransform,
    };
  }

  function makeTimeline(time) {
    clearTimeline();
    const plane = flights.getBoundingClientRect();
    const fieldRect = field.getBoundingClientRect();
    const sourceWords = [...field.querySelectorAll(".skill-word")];
    const wordsByName = new Map(sourceWords.map((word) => [labelKey(word.textContent), word]));
    const rows = [...panel.querySelectorAll("[data-skills-row]")].map((row) => {
      const name = row.querySelector(".skills-name");
      return {
        name,
        nameRect: name.getBoundingClientRect(),
        source: wordsByName.get(labelKey(name.textContent)),
        groupTitle: row.closest(".skills-group")?.querySelector("[data-skills-group-title]"),
        icon: row.querySelector(".skills-icon"),
        track: row.querySelector(".skills-track"),
        fill: row.querySelector(".skills-fill"),
        value: row.querySelector(".skills-value"),
      };
    });
    if (!plane.width || !plane.height || !rows.length || !sourceWords.length) return false;

    function add(element, frames) {
      const animation = element.animate(frames, { duration, fill: "both" });
      animation.pause();
      animation.currentTime = time;
      animations.push(animation);
    }

    function between(element, start, end, from, to, easing = ease) {
      if (!element) return;
      add(element, [
        { ...from, offset: 0 },
        { ...from, offset: start, easing },
        { ...to, offset: end },
        { ...to, offset: 1 },
      ]);
    }

    function withdraw(element, transform) {
      between(element, 0, .22, { transform: "translate3d(0,0,0)", opacity: 1 }, { transform, opacity: 0 });
    }

    function place(rect) {
      return `translate3d(${rect.left - plane.left}px, ${rect.top - plane.top}px, 0)`;
    }

    function sourceClip(rect) {
      const top = Math.max(0, fieldRect.top - rect.top);
      const right = Math.max(0, rect.right - fieldRect.right);
      const bottom = Math.max(0, rect.bottom - fieldRect.bottom);
      const left = Math.max(0, fieldRect.left - rect.left);
      return `inset(${top}px ${right}px ${bottom}px ${left}px)`;
    }

    withdraw(header, "translateY(-100%)");
    withdraw(intro, "translateY(calc(-100% - var(--header-height)))");
    withdraw(scene, "translateY(100%)");
    withdraw(controls, "translateY(calc(100% + 4rem))");
    [...wall.children].forEach((row, index) => withdraw(row, `translateX(${index % 2 ? "100vw" : "-100vw"})`));
    between(ribbon, 0, .22, { opacity: 1 }, { opacity: 0 });
    between(toolbar, .06, .26, { opacity: 0, transform: "translateY(-.5rem)" }, { opacity: 1, transform: "translateY(0)" });
    between(title, .69, .77, { opacity: 0 }, { opacity: 1 });
    between(wash, lift, .47, { opacity: 0 }, { opacity: 1 });

    const retainedWords = new Set(rows.map(({ source }) => source));
    for (const word of sourceWords) {
      if (!retainedWords.has(word)) between(word, .17, lift, { opacity: Number(getComputedStyle(word).opacity) }, { opacity: 0 });
    }
    between(field, 0, lift, { opacity: 1 }, { opacity: 0 }, step);

    const animatedGroupTitles = new Set();
    rows.forEach(({ name, nameRect, source, groupTitle, icon, track, fill, value }, index) => {
      const order = index / Math.max(1, rows.length - 1);
      const dock = firstDock + (lastDock - firstDock) * order;
      if (groupTitle && !animatedGroupTitles.has(groupTitle)) {
        animatedGroupTitles.add(groupTitle);
        between(groupTitle, dock - .022, dock + .04, { opacity: 0 }, { opacity: 1 });
      }
      const depart = dock - .145;
      const handoff = dock + .013;
      const sourceRect = source?.getBoundingClientRect();
      const hasOrigin = sourceRect?.width && sourceRect.height;
      const targetType = typeStyle(getComputedStyle(name));
      const sourceStyle = hasOrigin ? getComputedStyle(source) : null;
      const start = {
        ...(sourceStyle ? typeStyle(sourceStyle) : targetType),
        transform: place(hasOrigin ? sourceRect : { left: nameRect.left - 12, top: nameRect.top + 9 }),
        clipPath: hasOrigin ? sourceClip(sourceRect) : "inset(0px 0px 0px 0px)",
      };
      let drift = start;
      if (hasOrigin) {
        const fallSeconds = Number.parseFloat(getComputedStyle(source.parentElement).animationDuration) || 24;
        const fallPixelsPerSecond = fieldRect.height / fallSeconds;
        const distance = Math.min(28, fallPixelsPerSecond * (depart - lift) * duration / 1000);
        const driftingRect = {
          left: sourceRect.left,
          right: sourceRect.right,
          top: sourceRect.top + distance,
          bottom: sourceRect.bottom + distance,
        };
        drift = { ...start, transform: place(driftingRect), clipPath: sourceClip(driftingRect) };
      }
      const end = { ...targetType, transform: place(nameRect), clipPath: "inset(0px 0px 0px 0px)" };
      const sourceOpacity = sourceStyle ? Number(sourceStyle.opacity) : 0;
      const flight = document.createElement("span");
      flight.className = "skills-flight";
      flight.textContent = name.textContent.trim();
      flights.append(flight);

      add(flight, [
        { ...start, opacity: 0, offset: 0, easing: step },
        { ...start, opacity: sourceOpacity, offset: lift, easing: "linear" },
        { ...drift, opacity: sourceOpacity, offset: depart, easing: ease },
        { ...end, opacity: 1, offset: dock },
        { ...end, opacity: 1, offset: dock + .005, easing: step },
        { ...end, opacity: 0, offset: handoff },
        { ...end, opacity: 0, offset: 1 },
      ]);
      between(name, 0, handoff, { opacity: 0 }, { opacity: 1 }, step);
      between(icon, handoff, handoff + .04, { opacity: 0, transform: "scale(.84)" }, { opacity: 1, transform: "scale(1)" });
      between(track, .705, .75, { opacity: 0 }, { opacity: 1 });
      between(fill, .75 + order * .035, .873 + order * .027, { transform: "scaleX(0)" }, { transform: "scaleX(var(--skill-level))" });
      between(value, .915, .982, { opacity: 0 }, { opacity: 1 });
    });
    return true;
  }

  function play(direction) {
    const run = ++revision;
    for (const animation of animations) {
      animation.playbackRate = direction < 0 ? -1.6 : 1;
      animation.play();
    }

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (run !== revision) return;
      if (direction < 0) reset();
      else phase = "open";
    });
  }

  function open() {
    reset();
    if (motionPreference.matches || typeof dialog.animate !== "function") {
      showStatic();
      return;
    }
    holdSourcePlanes();
    if (!makeTimeline(0)) {
      showStatic();
      return;
    }
    phase = "opening";
    play(1);
  }

  function close() {
    const time = Math.min(duration, animations[0]?.currentTime ?? 0);
    if (motionPreference.matches || time <= 0 || !makeTimeline(time)) {
      reset();
      return Promise.resolve();
    }
    phase = "closing";
    const closing = new Promise((resolve) => { resolveClosing = resolve; });
    play(-1);
    return closing;
  }

  function refreshTimeline() {
    if (frameRequest || (phase !== "opening" && phase !== "closing")) return;
    frameRequest = requestAnimationFrame(() => {
      frameRequest = 0;
      if (phase !== "opening" && phase !== "closing") return;
      const time = animations[0]?.currentTime ?? 0;
      if (!makeTimeline(time)) {
        if (phase === "closing") reset();
        else showStatic();
        return;
      }
      play(phase === "closing" ? -1 : 1);
    });
  }

  window.addEventListener("resize", refreshTimeline);
  windowBody?.addEventListener("scroll", refreshTimeline, { passive: true });
  document.fonts?.addEventListener("loadingdone", refreshTimeline);
  if (typeof ResizeObserver === "function") {
    const resize = new ResizeObserver(refreshTimeline);
    resize.observe(panel);
    resize.observe(field);
  }

  motionPreference.addEventListener("change", (event) => {
    if (!event.matches || !animations.length) return;
    if (phase === "closing") reset();
    else showStatic();
  });

  return { open, close, reset };
}
