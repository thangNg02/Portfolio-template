function createAboutReveal({ dialog, hero, ribbon, wall, motionPreference }) {
  const sourceTrack = ribbon.querySelector(".hero-ribbon-track");
  const wash = dialog.querySelector(".about-wash");
  const ribbonPair = dialog.querySelector(".about-ribbon-pair");
  const leftHalf = ribbonPair.querySelector('[data-edge="left"]');
  const rightHalf = ribbonPair.querySelector('[data-edge="right"]');
  const ribbonPieces = [leftHalf, rightHalf];
  const frame = dialog.querySelector(".portfolio-window-frame");
  const header = document.querySelector(".site-header");
  const intro = hero.querySelector(".hero-intro");
  const scene = hero.querySelector(".scene");
  const controls = hero.querySelector(".gallery-bar");
  const skills = hero.querySelector(".skill-field");
  const duration = 1300;
  const ease = "cubic-bezier(.3,.03,.21,1)";
  const withdrawEase = "ease-in-out";
  const withdrawEnd = .46;
  const split = withdrawEnd + .04;
  const opened = .97;
  const ribbonSize = typeof ResizeObserver === "function" ? new ResizeObserver(syncRibbon) : null;
  let animations = [];

  function syncRibbon() {
    const offset = getComputedStyle(sourceTrack).transform;
    for (const piece of ribbonPieces) {
      if (piece.firstElementChild) piece.firstElementChild.style.transform = offset;
    }

    // Both paper edges share the same full-height cut.
    const teeth = Math.max(10, Math.round(ribbon.clientHeight / 18));
    const offsets = [0, -9, 6, -5, 12, -11, 5, -14, 10, -6, 8, -10, 7, -12, 13, -4];
    const pitch = [0, .18, -.14, .09, -.07];
    const cut = Array.from({ length: teeth + 1 }, (_, index) => {
      const x = 50 + offsets[index % offsets.length];
      const depth = index === teeth ? teeth : index + pitch[index % pitch.length];
      return `${x}% ${(depth * 100 / teeth).toFixed(3)}%`;
    }).join(", ");
    leftHalf.style.clipPath = `polygon(0 0, ${cut}, 0 100%)`;
    rightHalf.style.clipPath = `polygon(100% 0, ${cut}, 100% 100%)`;
  }

  function add(element, start, end, from, to, easing = ease) {
    animations.push(element.animate([
      { ...from, offset: 0 },
      { ...from, offset: start, easing },
      { ...to, offset: end },
      { ...to, offset: 1 },
    ], { duration, fill: "both" }));
  }

  function open() {
    for (const piece of ribbonPieces) {
      const track = sourceTrack.cloneNode(true);
      piece.replaceChildren(track);
    }
    syncRibbon();
    ribbonSize?.observe(ribbon);

    if (motionPreference.matches || typeof frame.animate !== "function") {
      dialog.setAttribute("data-about-static", "");
      return;
    }

    const stationary = { transform: "translate(0, 0)", opacity: 1 };
    add(header, 0, withdrawEnd * .90, stationary, { transform: "translateY(-100%)", opacity: 0 }, withdrawEase);
    add(intro, .025, withdrawEnd, stationary, { transform: "translateY(calc(-100% - var(--header-height)))", opacity: 0 }, withdrawEase);
    add(scene, 0, withdrawEnd, stationary, { transform: "translateY(100%)", opacity: 0 }, withdrawEase);
    add(controls, 0, withdrawEnd * .82, stationary, { transform: "translateY(calc(100% + 4rem))", opacity: 0 }, withdrawEase);
    add(skills, .02, withdrawEnd * .93, { opacity: 1 }, { opacity: 0 }, withdrawEase);
    [...wall.children].forEach((row, index) => {
      add(row, .035 + .02 * index, withdrawEnd, stationary, {
        transform: index % 2 ? "translateX(100vw)" : "translateX(-100vw)",
        opacity: 0,
      }, withdrawEase);
    });

    const swapRibbon = "steps(1, end)";
    add(ribbon, 0, split, { opacity: 1 }, { opacity: 0 }, swapRibbon);
    add(ribbonPair, 0, split, { opacity: 0 }, { opacity: 1 }, swapRibbon);
    add(wash, split, split + .16, { opacity: 0 }, { opacity: 1 });
    add(leftHalf, split, opened, { transform: "translateX(-4px)" }, { transform: "translateX(calc(-1 * var(--about-travel)))" });
    add(rightHalf, split, opened, { transform: "translateX(4px)" }, { transform: "translateX(var(--about-travel))" });
    add(frame, split, opened, { clipPath: "inset(0 50%)" }, { clipPath: "inset(0 0%)" });
    add(frame, split + .075, opened - .045, { opacity: 0 }, { opacity: 1 });
  }

  function reset() {
    for (const animation of animations) animation.cancel();
    animations = [];
    ribbonSize?.disconnect();
    for (const piece of ribbonPieces) piece.replaceChildren();
    dialog.removeAttribute("data-about-static");
  }

  async function close() {
    if (animations.length && !motionPreference.matches) {
      syncRibbon();
      const time = Math.min(opened * duration, animations[0].currentTime ?? 0);
      if (time > 0) {
        for (const animation of animations) {
          animation.currentTime = time;
          animation.updatePlaybackRate(-1.2);
          animation.play();
        }
        await Promise.allSettled(animations.map((animation) => animation.finished));
      }
    }
    reset();
  }

  return { open, close, reset };
}
