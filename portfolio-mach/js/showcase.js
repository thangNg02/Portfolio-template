function createProjectShowcase({ hero, wall, motionPreference, restoreFocus }) {
  const dialog = document.querySelector("#project-showcase");
  const heading = dialog.querySelector("#showcase-title");
  const closeButton = dialog.querySelector("[data-showcase-close]");
  const board = dialog.querySelector(".showcase-board");
  const fill = dialog.querySelector(".showcase-fill");
  const flightLayer = dialog.querySelector(".showcase-flights");
  const showcaseCards = [...board.querySelectorAll(".showcase-card")];
  const header = document.querySelector(".site-header");
  const intro = hero.querySelector(".hero-intro");
  const foreground = hero.querySelector(".scene");
  const controls = hero.querySelector(".gallery-bar");
  const skills = hero.querySelector(".skill-field");
  const ribbon = hero.querySelector(".hero-ribbon");

  const duration = 2440;
  const ease = "cubic-bezier(.38, .03, .19, 1)";
  const canAnimate = typeof dialog.animate === "function";
  let animations = [];
  let revision = 0;
  let resizeFrame = 0;
  let phase = "closed";
  let opener = null;
  let afterClose = null;

  function resetTimeline() {
    ++revision;
    for (const animation of animations) animation.cancel();
    animations = [];
    flightLayer.replaceChildren();
  }

  function makeTimeline(time) {
    resetTimeline();
    const viewport = dialog.getBoundingClientRect();
    const wallBounds = wall.getBoundingClientRect();
    const origins = [...wall.querySelectorAll(".marquee-card")].map((card) => ({
      card,
      rect: card.getBoundingClientRect(),
    }));

    function add(element, frames) {
      const animation = element.animate(frames, { duration, fill: "both" });
      animation.pause();
      animation.currentTime = time;
      animations.push(animation);
    }

    function leave(element, distance, end) {
      const start = { transform: "translateY(0)", opacity: 1 };
      const moved = { transform: `translateY(${distance}px)`, opacity: 0 };
      add(element, [{ ...start, offset: 0, easing: ease }, { ...moved, offset: end }, { ...moved, offset: 1 }]);
    }

    function reveal(element, start, end, from = 0) {
      add(element, [
        { opacity: from, offset: 0 },
        { opacity: from, offset: start, easing: "ease-out" },
        { opacity: 1 - from, offset: end },
        { opacity: 1 - from, offset: 1 },
      ]);
    }

    const headerHeight = header.getBoundingClientRect().height;
    for (const item of header.children) {
      if (item.getClientRects().length) leave(item, -headerHeight, .23);
    }
    const belowHeader = { transform: `translateY(${headerHeight}px)`, opacity: 0 };
    const insideHeader = { transform: "translateY(0)", opacity: 1 };
    for (const item of [heading, closeButton]) {
      add(item, [
        { ...belowHeader, offset: 0 },
        { ...belowHeader, offset: .18, easing: ease },
        { ...insideHeader, offset: .39 },
        { ...insideHeader, offset: 1 },
      ]);
    }
    leave(intro, -intro.getBoundingClientRect().bottom - 52, .31);
    leave(foreground, viewport.bottom - foreground.getBoundingClientRect().top + 42, .29);
    leave(controls, 88, .23);
    reveal(skills, .08, .34, 1);
    reveal(ribbon, .08, .34, 1);
    reveal(wall, .32, .59, 1);
    reveal(fill, .31, .58);

    const placements = showcaseCards.map((card) => {
      const photo = card.querySelector("[data-showcase-photo]");
      return { card, photo, target: photo.getBoundingClientRect() };
    }).sort((a, b) => b.target.top - a.target.top || a.target.left - b.target.left);
    const rows = [...new Set(placements.map(({ target }) => target.top))];
    const rowBeat = .65;
    const lastBeat = placements.length - 1 + (rows.length - 1) * rowBeat;

    placements.forEach(({ card, photo, target }, order) => {
      const source = findSource(origins, card.dataset.project, target, wallBounds);
      const sourceRect = source?.rect ?? target;
      // A card outside the clipped row enters from that edge instead of crossing empty space.
      const origin = {
        left: Math.min(viewport.right + 100, Math.max(viewport.left - sourceRect.width - 100, sourceRect.left)),
        top: sourceRect.top,
        width: sourceRect.width,
        height: sourceRect.height,
      };
      const sourceRadius = source ? getComputedStyle(source.card).borderRadius : "5px";
      const targetRadius = getComputedStyle(photo).borderRadius;
      const picture = source?.card.querySelector("img") ?? photo.querySelector("img");
      const flight = new Image();
      flight.className = "showcase-flight";
      flight.alt = "";
      flight.src = picture.currentSrc || picture.src;
      flightLayer.append(flight);

      const row = rows.indexOf(target.top);
      const progress = (order + row * rowBeat) / Math.max(1, lastBeat);
      const launch = .17 + progress * .34;
      const landing = .445 + progress * .475;
      const drop = Math.min(39, target.height * .22);
      const start = tileFrame(origin, viewport, sourceRadius);
      const aligned = tileFrame({
        left: target.left,
        top: target.top - drop,
        width: target.width,
        height: target.height,
      }, viewport, targetRadius);
      const land = tileFrame(target, viewport, targetRadius);

      if (source) reveal(source.card, launch, launch + .012, 1);
      reveal(card, landing, landing + .018);
      add(flight, [
        { ...start, opacity: 0, offset: 0 },
        { ...start, opacity: 0, offset: launch - .012 },
        { ...start, opacity: 1, offset: launch, easing: ease },
        { ...aligned, opacity: 1, offset: landing - .052, easing: "cubic-bezier(.5,.05,.76,.45)" },
        { ...land, opacity: 1, offset: landing },
        { ...land, opacity: 0, offset: landing + .024 },
        { ...land, opacity: 0, offset: 1 },
      ]);
    });
  }

  function completeOpen() {
    resetTimeline();
    phase = "open";
    document.body.dataset.showcaseOpen = "settled";
    board.inert = false;
  }

  function completeClose() {
    resetTimeline();
    dialog.close();
    delete document.body.dataset.showcaseOpen;
    phase = "closed";
    board.inert = false;
    const returnFocus = opener;
    const callback = afterClose;
    opener = null;
    afterClose = null;
    if (callback) callback();
    else restoreFocus(returnFocus);
  }

  function play(direction) {
    const currentRevision = ++revision;
    for (const animation of animations) {
      animation.playbackRate = direction;
      animation.play();
    }

    Promise.all(animations.map((animation) => animation.finished)).then(() => {
      if (currentRevision !== revision) return;
      if (direction === 1) completeOpen();
      else completeClose();
    }).catch(() => {
      // Resizing or changing motion preferences replaces the running timeline.
    });
  }

  function open(trigger, onClose = null) {
    if (dialog.open) return;
    opener = trigger;
    afterClose = onClose;
    phase = "opening";
    board.inert = true;
    document.body.dataset.showcaseOpen = "";
    dialog.showModal();
    heading.focus({ preventScroll: true });

    if (motionPreference.matches || !canAnimate) completeOpen();
    else {
      makeTimeline(0);
      play(1);
    }
  }

  function close() {
    if (!dialog.open || phase === "closing") return;
    phase = "closing";
    board.inert = true;

    if (motionPreference.matches || !canAnimate) {
      completeClose();
      return;
    }

    document.body.dataset.showcaseOpen = "";
    if (animations.length === 0) makeTimeline(duration);
    if (animations[0].currentTime <= 1) completeClose();
    else play(-1);
  }

  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (!dialog.dataset.projectView) close();
  });

  window.addEventListener("resize", () => {
    if (resizeFrame || !animations.length) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (!dialog.open || !animations.length) return;
      const time = animations[0].currentTime;
      makeTimeline(time);
      if (phase === "opening") play(1);
      else if (phase === "closing") {
        if (time <= 1) completeClose();
        else play(-1);
      }
    });
  });
  motionPreference.addEventListener("change", (event) => {
    if (!event.matches || !dialog.open) return;
    if (phase === "closing") completeClose();
    else completeOpen();
  });

  return { open };
}

function tileFrame(rect, viewport, radius) {
  return {
    transform: `translate3d(${rect.left - viewport.left}px, ${rect.top - viewport.top}px, 0)`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: radius,
  };
}

function findSource(origins, id, target, bounds) {
  const center = target.left + target.width / 2;
  let best = null;
  let bestScore = -Infinity;

  for (const origin of origins) {
    if (origin.card.dataset.project !== id || !origin.rect.width) continue;
    const { rect } = origin;
    const visible = Math.min(rect.right, bounds.right) - Math.max(rect.left, bounds.left);
    const score = visible - Math.abs(rect.left + rect.width / 2 - center) * .012;
    if (score > bestScore) {
      best = origin;
      bestScore = score;
    }
  }
  return best;
}
