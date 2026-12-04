function createPhotoReveal({ dialog, hero, ribbon, wall, motionPreference }) {
  const wash = dialog.querySelector(".photo-wash");
  const flights = dialog.querySelector(".photo-flights");
  const toolbar = dialog.querySelector(".portfolio-window-toolbar");
  const figure = dialog.querySelector(".portfolio-photo-figure");
  const photoControls = dialog.querySelector(".portfolio-photo-controls");
  const header = document.querySelector(".site-header");
  const intro = hero.querySelector(".hero-intro");
  const scene = hero.querySelector(".scene");
  const heroControls = hero.querySelector(".gallery-bar");
  const skills = hero.querySelector(".skill-field");
  const rows = [...wall.querySelectorAll(".marquee-row")];
  const middleRow = rows[1];
  const duration = 2360;
  const lift = .29;
  const dock = .86;
  const ease = "cubic-bezier(.28,.07,.23,1)";
  const step = "steps(1,end)";
  let animations = [];
  let phase = "closed";
  let revision = 0;
  let resizeFrame = 0;
  let resolveClosing;

  function clearTimeline() {
    revision += 1;
    for (const animation of animations) animation.cancel();
    animations = [];
    flights.replaceChildren();
  }

  function reset() {
    clearTimeline();
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
    phase = "closed";
    photoControls.inert = false;
    dialog.removeAttribute("data-photo-static");
    const resolve = resolveClosing;
    resolveClosing = undefined;
    resolve?.();
  }

  function showStatic() {
    clearTimeline();
    phase = "open";
    photoControls.inert = false;
    dialog.setAttribute("data-photo-static", "");
  }

  function overlaps(rect, boundary, minimum = 0) {
    return Math.min(rect.right, boundary.right) - Math.max(rect.left, boundary.left) > minimum
      && Math.min(rect.bottom, boundary.bottom) - Math.max(rect.top, boundary.top) > minimum;
  }

  function makeTimeline(time) {
    clearTimeline();
    const plane = flights.getBoundingClientRect();
    const rowRect = middleRow.getBoundingClientRect();
    const wallRect = wall.getBoundingClientRect();
    const stripRect = photoControls.getBoundingClientRect();
    const stripLeft = stripRect.left + photoControls.clientLeft;
    const stripTop = stripRect.top + photoControls.clientTop;
    const thumbStrip = {
      left: Math.max(plane.left, stripLeft),
      top: Math.max(plane.top, stripTop),
      right: Math.min(plane.right, stripLeft + photoControls.clientWidth),
      bottom: Math.min(plane.bottom, stripTop + photoControls.clientHeight),
    };
    const rowClip = {
      left: Math.max(plane.left, rowRect.left, wallRect.left),
      top: Math.max(plane.top, rowRect.top, wallRect.top),
      right: Math.min(plane.right, rowRect.right, wallRect.right),
      bottom: Math.min(plane.bottom, rowRect.bottom, wallRect.bottom),
    };
    const sources = [...middleRow.querySelectorAll(".marquee-card")].map((card) => ({
      rect: card.getBoundingClientRect(),
      image: card.querySelector("img"),
      radius: getComputedStyle(card).borderRadius,
    })).filter(({ rect, image }) => image && overlaps(rect, rowClip, 5)).sort((a, b) => a.rect.left - b.rect.left);
    const targets = [...photoControls.querySelectorAll("[data-photo-choice]")].flatMap((button) => {
      const image = button.querySelector("img");
      const rect = image?.getBoundingClientRect();
      if (!rect || !overlaps(rect, thumbStrip)) return [];
      const style = getComputedStyle(button);
      return [{ rect, image, radius: style.borderRadius, opacity: Number(style.opacity) }];
    }).sort((a, b) => a.rect.left - b.rect.left);
    if (!plane.width || !plane.height || !sources.length || !targets.length) return false;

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

    function withdraw(element, transform, end) {
      between(element, 0, end, { transform: "translate3d(0,0,0)", opacity: 1 }, { transform, opacity: 0 });
    }

    withdraw(header, "translateY(-100%)", .23);
    withdraw(intro, "translateY(calc(-100% - var(--header-height)))", .26);
    withdraw(scene, "translateY(100%)", .26);
    withdraw(heroControls, "translateY(calc(100% + 4rem))", .23);
    withdraw(rows[0], "translateX(-100vw)", .26);
    withdraw(rows[2], "translateX(100vw)", .26);
    between(ribbon, 0, .23, { opacity: 1 }, { opacity: 0 });
    between(skills, 0, .23, { opacity: 1 }, { opacity: 0 });
    between(middleRow, 0, lift, { opacity: 1 }, { opacity: 0 }, step);
    between(wash, lift, .50, { opacity: 0 }, { opacity: 1 });
    between(photoControls, 0, dock, { opacity: 0 }, { opacity: 1 }, step);
    between(toolbar, .80, .93, { opacity: 0, transform: "translateY(-.45rem)" }, { opacity: 1, transform: "translateY(0)" });
    between(figure, dock + .014, 1, { opacity: 0, transform: "translateY(.9rem)" }, { opacity: 1, transform: "translateY(0)" });

    function tileFrame(rect, radius, clipPath = "inset(0px 0px 0px 0px)") {
      return {
        transform: `translate3d(${rect.left - plane.left}px, ${rect.top - plane.top}px, 0)`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: radius,
        clipPath,
      };
    }

    function clipTo(rect, boundary) {
      const top = Math.max(0, boundary.top - rect.top);
      const right = Math.max(0, rect.right - boundary.right);
      const bottom = Math.max(0, rect.bottom - boundary.bottom);
      const left = Math.max(0, boundary.left - rect.left);
      return `inset(${top}px ${right}px ${bottom}px ${left}px)`;
    }

    const squareSize = Math.min(64, plane.width / (targets.length * 1.52));
    const gap = Math.min(15, squareSize * .235);
    const squareStripWidth = targets.length * squareSize + (targets.length - 1) * gap;
    const squareLeft = plane.left + (plane.width - squareStripWidth) / 2;
    const squareTop = plane.top + (plane.height - squareSize) / 2;

    targets.forEach((target, index) => {
      const position = index / Math.max(1, targets.length - 1);
      // Small screens show fewer marquee cards, so copies can fan out from one visible card.
      const source = sources[Math.round(position * (sources.length - 1))];
      const start = tileFrame(source.rect, source.radius, clipTo(source.rect, rowClip));
      const square = tileFrame({
        left: squareLeft + index * (squareSize + gap),
        top: squareTop,
        width: squareSize,
        height: squareSize,
      }, ".35rem");
      const landing = tileFrame(target.rect, target.radius, clipTo(target.rect, thumbStrip));
      const flight = document.createElement("div");
      flight.className = "photo-flight";
      const sourceImage = new Image();
      sourceImage.alt = "";
      sourceImage.src = source.image.currentSrc || source.image.src;
      sourceImage.style.objectPosition = getComputedStyle(source.image).objectPosition;
      sourceImage.style.filter = getComputedStyle(source.image).filter;
      const targetImage = new Image();
      targetImage.alt = "";
      targetImage.src = target.image.currentSrc || target.image.src;
      targetImage.style.objectPosition = getComputedStyle(target.image).objectPosition;
      flight.append(sourceImage, targetImage);
      flights.append(flight);

      add(flight, [
        { ...start, opacity: 0, offset: 0, easing: step },
        { ...start, opacity: 1, offset: lift },
        { ...start, opacity: 1, offset: lift + .015 + position * .025, easing: ease },
        { ...square, opacity: 1, offset: .51 + position * .035 },
        { ...square, opacity: 1, offset: .655 + position * .035, easing: "cubic-bezier(.45,.04,.72,1)" },
        { ...landing, opacity: target.opacity, offset: .81 + position * .037, easing: step },
        { ...landing, opacity: 0, offset: dock },
        { ...landing, opacity: 0, offset: 1 },
      ]);
      between(targetImage, .55, .64, { opacity: 0 }, { opacity: 1 });
    });
    return true;
  }

  function play(direction) {
    const run = ++revision;
    for (const animation of animations) {
      animation.playbackRate = direction;
      animation.play();
    }

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (run !== revision) return;
      if (direction < 0) reset();
      else {
        phase = "open";
        photoControls.inert = false;
      }
    });
  }

  function open() {
    reset();
    if (motionPreference.matches || typeof dialog.animate !== "function" || !makeTimeline(0)) {
      showStatic();
      return;
    }
    phase = "opening";
    photoControls.inert = true;
    play(1);
  }

  function close() {
    const time = Math.min(duration, animations[0]?.currentTime ?? 0);
    if (motionPreference.matches || time <= 0 || !makeTimeline(time)) {
      reset();
      return Promise.resolve();
    }
    phase = "closing";
    photoControls.inert = true;
    const closing = new Promise((resolve) => { resolveClosing = resolve; });
    play(-1);
    return closing;
  }

  function refreshTimeline() {
    if (resizeFrame || (phase !== "opening" && phase !== "closing")) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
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
  photoControls.addEventListener("scroll", refreshTimeline, { passive: true });
  if (typeof ResizeObserver === "function") new ResizeObserver(refreshTimeline).observe(photoControls);

  motionPreference.addEventListener("change", (event) => {
    if (!event.matches || !animations.length) return;
    if (phase === "closing") reset();
    else showStatic();
  });

  return { open, close, reset };
}
