(() => {
  const { projects, rows } = portfolioProjectData;
  const projectKeys = Object.keys(projects);
  const wall = document.querySelector("#project-wall");
  const hero = document.querySelector(".hero");
  const marqueeRows = [];
  const showcaseDialog = document.querySelector("#project-showcase");
  const showcaseBoard = showcaseDialog.querySelector(".showcase-board");
  const showcaseHeader = showcaseDialog.querySelector(".showcase-chrome");
  const showcaseCardTemplate = document.querySelector("#showcase-card-template").content.firstElementChild;

  function createProjectImage({ cover }) {
    const image = new Image();
    image.src = cover;
    image.decoding = "async";
    image.alt = "";
    return image;
  }

  for (const id of projectKeys) {
    const project = projects[id];
    const card = showcaseCardTemplate.cloneNode(true);
    card.dataset.project = id;
    card.querySelector("[data-showcase-photo]").append(createProjectImage(project));
    card.querySelector(".showcase-name").textContent = project.name;
    showcaseBoard.append(card);
  }

  for (const { order, duration, phase, direction } of rows) {
    const row = document.createElement("div");
    row.className = "marquee-row";
    const track = document.createElement("div");
    track.className = "marquee-track";
    const set = document.createElement("div");
    set.className = "marquee-set";

    const configuredOrder = order.filter((id) => Object.hasOwn(projects, id));
    const cardIds = configuredOrder.length ? configuredOrder : projectKeys;
    const repeats = Math.ceil(15 / (cardIds.length || 1));
    const loopCards = Array.from({ length: repeats }, () => cardIds).flat();
    for (const id of loopCards) {
      const card = document.createElement("button");
      card.className = "marquee-card";
      card.type = "button";
      card.tabIndex = -1;
      card.dataset.project = id;
      card.title = projects[id].name;
      const image = createProjectImage(projects[id]);
      const name = document.createElement("span");
      name.textContent = projects[id].name;
      card.append(image, name);
      set.append(card);
    }
    track.append(set, set.cloneNode(true));
    row.append(track);
    wall.append(row);

    const reverse = direction === "reverse";
    const start = -phase / duration;
    const marquee = {
      track,
      position: reverse ? 1 - start : start,
      travelPerMs: (reverse ? -1 : 1) / (duration * 1000),
      speed: 1,
      hovered: false,
    };
    drawMarquee(marquee);
    marqueeRows.push(marquee);

    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") marquee.hovered = true;
    });
    function releaseMarquee(event) {
      if (event.pointerType === "mouse") marquee.hovered = false;
    }
    row.addEventListener("pointerleave", releaseMarquee);
    row.addEventListener("pointercancel", releaseMarquee);
  }

  const ribbon = hero.querySelector(".hero-ribbon");
  const stage = wall.parentElement;
  const scene = stage.querySelector(".scene");
  const mountain = scene.querySelector(".mountain");
  const portraitStack = scene.querySelector(".portrait-stack");
  const openArmsPortrait = scene.querySelector(".portrait--open-arms");
  const greetingPortrait = scene.querySelector(".portrait--greeting");
  const bowPortrait = scene.querySelector(".portrait--bow");
  const dialog = document.querySelector("#portfolio-dialog");
  const portraitPointer = matchMedia("(hover: hover) and (pointer: fine)");
  let greetingReady = false;
  let greetingExit;
  let marqueeFrame;
  let previousMarqueeTime;

  function drawMarquee({ track, position }) {
    // One repeat is half the track width. The two sets meet at the same offset.
    track.style.transform = `translate3d(${-50 * position}%, 0, 0)`;
  }

  function moveMarquees(time) {
    // Skip excess elapsed time after a stalled frame so the photos never catch up in a jump.
    const elapsed = Math.min(time - (previousMarqueeTime ?? time), 40);
    previousMarqueeTime = time;
    for (const marquee of marqueeRows) {
      const { speed, hovered, travelPerMs } = marquee;
      const nextSpeed = hovered ? Math.max(0, speed - elapsed / 200) : Math.min(1, speed + elapsed / 240);
      if (elapsed === 0 || speed + nextSpeed === 0) continue;

      marquee.position += travelPerMs * elapsed * (speed + nextSpeed) / 2;
      marquee.position -= Math.floor(marquee.position);
      marquee.speed = nextSpeed;
      drawMarquee(marquee);
    }
    marqueeFrame = requestAnimationFrame(moveMarquees);
  }

  function syncMarqueeMotion() {
    const paused = hero.dataset.paused === "true" || dialog.open
      || document.body.hasAttribute("data-showcase-open") || document.body.hasAttribute("data-project-view");
    if (paused) {
      cancelAnimationFrame(marqueeFrame);
      marqueeFrame = undefined;
      previousMarqueeTime = undefined;
    } else if (marqueeFrame === undefined) {
      marqueeFrame = requestAnimationFrame(moveMarquees);
    }
  }

  function imageHitTest(image, fallbackInset, hitArea = image) {
    let alpha;
    let width;
    let height;

    function prepareMask() {
      if (!image.naturalWidth) return;
      const mask = document.createElement("canvas");
      width = mask.width = 120;
      height = mask.height = Math.round(width * image.naturalHeight / image.naturalWidth);
      const drawing = mask.getContext("2d");
      if (!drawing) return;
      try {
        drawing.drawImage(image, 0, 0, width, height);
        alpha = drawing.getImageData(0, 0, width, height).data;
      } catch {
        // Browsers may restrict reading local file pixels. Fall back to the middle of the image.
      }
    }

    if (image.complete) prepareMask();
    else image.addEventListener("load", prepareMask, { once: true });

    return (event, sceneBounds) => {
      // Use the unscaled layout so the zoom cannot move the hover target under the cursor.
      const { offsetWidth, offsetHeight, offsetLeft, offsetTop } = hitArea;
      if (!offsetWidth || !offsetHeight || !image.naturalWidth) return false;
      const left = sceneBounds.left + offsetLeft - offsetWidth / 2;
      const top = sceneBounds.top + offsetTop;
      const x = (event.clientX - left) / offsetWidth;
      const y = (event.clientY - top) / offsetHeight;
      if (x < 0 || x >= 1 || y < 0 || y >= 1) return false;
      if (!alpha) return x >= fallbackInset && x <= 1 - fallbackInset;

      const pixel = Math.floor(y * height) * width + Math.floor(x * width);
      return alpha[pixel * 4 + 3] >= 104;
    };
  }

  const onMountain = imageHitTest(mountain, .18);
  const onOpenArms = imageHitTest(openArmsPortrait, .32, portraitStack);
  const onGreeting = imageHitTest(greetingPortrait, .32, portraitStack);

  function resetPortraitHover() {
    clearTimeout(greetingExit);
    greetingExit = undefined;
    scene.removeAttribute("data-portrait-hover");
  }

  greetingPortrait.decode().then(() => { greetingReady = true; }).catch(() => {});
  bowPortrait.decode().then(() => { scene.setAttribute("data-portrait-bow-ready", ""); }).catch(() => {});

  stage.addEventListener("pointermove", (event) => {
    const homeIsActive = !document.body.hasAttribute("data-project-view")
      && !document.body.hasAttribute("data-showcase-open") && !dialog.open;
    if (!homeIsActive || !greetingReady || !portraitPointer.matches || event.pointerType !== "mouse") {
      resetPortraitHover();
      return;
    }

    const greeting = scene.hasAttribute("data-portrait-hover");
    const bounds = scene.getBoundingClientRect();
    if (onOpenArms(event, bounds) || onMountain(event, bounds) || (greeting && onGreeting(event, bounds))) {
      clearTimeout(greetingExit);
      greetingExit = undefined;
      scene.setAttribute("data-portrait-hover", "");
    } else if (greeting && !greetingExit) {
      // Hold briefly across the transparent pixels between the shoes and the rock.
      greetingExit = setTimeout(resetPortraitHover, 90);
    }
  }, { passive: true });

  stage.addEventListener("pointerleave", resetPortraitHover);
  stage.addEventListener("pointercancel", resetPortraitHover);
  portraitPointer.addEventListener("change", resetPortraitHover);

  const homeDialogStates = new MutationObserver(() => {
    resetPortraitHover();
    syncMarqueeMotion();
  });
  homeDialogStates.observe(document.body, { attributeFilter: ["data-project-view", "data-showcase-open"] });
  homeDialogStates.observe(dialog, { attributeFilter: ["open"] });

  function sizeStage() {
    stage.style.setProperty("--stage-top", `${stage.getBoundingClientRect().top}px`);
  }

  sizeStage();
  if ("ResizeObserver" in window) {
    const stageResize = new ResizeObserver(sizeStage);
    stageResize.observe(hero);
    stageResize.observe(stage);
  } else {
    window.addEventListener("resize", sizeStage);
  }

  const toggleMotion = document.querySelector(".motion-toggle");
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const menuToggle = document.querySelector(".menu-toggle");
  const projectLink = document.querySelector('.site-nav [data-open-window="du-an"]');

  function restoreFocus(opener) {
    const control = [opener, projectLink, menuToggle].find((element) =>
      element?.tabIndex === 0 && element.getClientRects().length && getComputedStyle(element).visibility === "visible");
    control?.focus({ preventScroll: true });
  }

  const showcase = createProjectShowcase({ hero, wall, motionPreference, restoreFocus });
  let manuallySetMotion = false;

  function setMotionPaused(paused) {
    hero.dataset.paused = String(paused);
    toggleMotion.dataset.paused = String(paused);
    const label = paused ? "Phát chuyển động" : "Tạm dừng chuyển động";
    toggleMotion.setAttribute("aria-label", label);
    toggleMotion.title = label;
    syncMarqueeMotion();
  }
  setMotionPaused(motionPreference.matches);
  toggleMotion.addEventListener("click", () => {
    manuallySetMotion = true;
    setMotionPaused(hero.dataset.paused !== "true");
  });
  motionPreference.addEventListener("change", (event) => {
    if (!manuallySetMotion) setMotionPaused(event.matches);
  });

  const fullscreenButton = document.querySelector(".fullscreen-toggle");
  const fullscreenStatus = document.querySelector(".fullscreen-status");

  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    fullscreenButton.hidden = false;
    fullscreenButton.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        fullscreenStatus.textContent = "Trình duyệt chưa cho phép chuyển sang toàn màn hình.";
      }
    });

    document.addEventListener("fullscreenchange", () => {
      const fullscreen = Boolean(document.fullscreenElement);
      fullscreenButton.setAttribute("aria-pressed", String(fullscreen));
      fullscreenButton.title = fullscreen ? "Thoát toàn màn hình" : "Toàn màn hình";
      fullscreenStatus.textContent = "";
    });
  }

  const windowNames = {
    "gioi-thieu": "Về tôi",
    "ky-nang": "Skills",
    "lien-he": "Liên hệ",
    "thu-vien-anh": "Thư viện ảnh",
    menu: "Menu",
  };
  const headerMore = document.querySelector(".header-more");
  const moreToggle = headerMore.querySelector(".more-toggle");
  const moreMenu = headerMore.querySelector(".more-menu");
  const revealContext = { dialog, hero, ribbon, wall, motionPreference };
  const editorialReveal = createAboutReveal(revealContext);
  const windowReveals = {
    "gioi-thieu": editorialReveal,
    "ky-nang": createSkillsReveal(revealContext),
    "lien-he": editorialReveal,
    "thu-vien-anh": createPhotoReveal(revealContext),
  };
  const windowTitle = dialog.querySelector("#window-title");
  const windowBody = dialog.querySelector("[data-window-body]");
  const windowClose = dialog.querySelector("[data-window-close]");
  const windowPanels = [...dialog.querySelectorAll("[data-window-panel]")];
  let activeWindow = null;
  let windowTrigger = null;
  let skipWindowRestore = false;

  function setMoreOpen(open) {
    if (open === !moreMenu.hidden) return;
    moreToggle.setAttribute("aria-expanded", String(open));
    moreMenu.hidden = !open;
  }

  moreToggle.addEventListener("click", () => setMoreOpen(moreMenu.hidden));
  headerMore.addEventListener("focusout", (event) => {
    if (!headerMore.contains(event.relatedTarget)) setMoreOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !moreMenu.hidden) {
      event.preventDefault();
      moreToggle.focus({ preventScroll: true });
      setMoreOpen(false);
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (!headerMore.contains(event.target)) setMoreOpen(false);
  });

  function openShowcase(trigger, afterClose = null) {
    if (dialog.open) {
      trigger = windowTrigger;
      skipWindowRestore = true;
      dialog.close();
    }
    showcase.open(trigger, afterClose);
  }

  function renderWindow(view) {
    activeWindow = view;
    dialog.dataset.view = view;
    dialog.toggleAttribute("data-editorial-view", windowReveals[view] === editorialReveal);
    menuToggle.setAttribute("aria-expanded", String(view === "menu"));
    windowTitle.textContent = windowNames[view];
    for (const panel of windowPanels) panel.hidden = panel.dataset.windowPanel !== view;
    windowBody.scrollTop = 0;
  }

  function openWindow(view, trigger) {
    const previousReveal = windowReveals[activeWindow];
    const entering = !dialog.open;
    if (entering) windowTrigger = trigger;
    renderWindow(view);
    if (entering) {
      dialog.showModal();
      windowBody.scrollTop = 0;
    }
    if (windowReveals[view] !== previousReveal) windowReveals[view]?.open();
    windowTitle.focus({ preventScroll: true });
  }

  async function leaveWindowReveal(after) {
    if (dialog.hasAttribute("data-window-leaving")) return;
    dialog.setAttribute("data-window-leaving", "");
    await windowReveals[activeWindow].close();
    dialog.removeAttribute("data-window-leaving");
    after();
  }

  function openProjectsFromEditorial(trigger) {
    const previousView = activeWindow;
    const scrollTop = windowBody.scrollTop;
    const previousTrigger = windowTrigger;
    leaveWindowReveal(() => openShowcase(trigger, () => {
      openWindow(previousView, previousTrigger);
      windowBody.scrollTop = scrollTop;
      trigger.focus({ preventScroll: true });
    }));
  }

  async function closeWindow() {
    if (windowReveals[activeWindow]) {
      leaveWindowReveal(() => dialog.close());
      return;
    }
    if (dialog.hasAttribute("data-drawer-closing")) return;
    if (activeWindow !== "menu" || motionPreference.matches || !dialog.getAnimations) {
      dialog.close();
      return;
    }

    dialog.style.setProperty("--drawer-start", getComputedStyle(dialog).transform);
    dialog.setAttribute("data-drawer-closing", "");
    const animations = dialog.getAnimations();
    await Promise.allSettled(animations.map((animation) => animation.finished));
    dialog.close();
  }

  windowClose.addEventListener("click", closeWindow);
  dialog.addEventListener("cancel", (event) => {
    if (activeWindow !== "menu" && !windowReveals[activeWindow]) return;
    event.preventDefault();
    closeWindow();
  });

  function renderProject(panel, id) {
    const project = projects[id];
    viewedProjectPhotos = project.photos?.length ? project.photos : [{ src: project.cover, alt: project.coverAlt }];
    projectPairStart = 0;
    panel.querySelector("[data-project-title]").textContent = project.name;
    panel.querySelector("[data-project-category]").textContent = `Dự án ý tưởng / ${project.category}`;
    panel.querySelector("[data-project-description]").textContent = project.description;
    panel.querySelector("[data-project-position]").textContent = `${projectKeys.indexOf(id) + 1} / ${projectKeys.length}`;
    renderProjectPhotoPair();
  }

  function steppedProject(id, step) {
    const index = projectKeys.indexOf(id);
    return projectKeys[(index + step + projectKeys.length) % projectKeys.length];
  }

  const projectView = stage.querySelector("#project-view");
  const projectViewTitle = projectView.querySelector("[data-project-title]");
  const projectViewScroll = projectView.querySelector(".project-view-scroll");
  const projectPhotoPair = projectView.querySelector(".project-view-pair");
  const projectPhotoFrames = [...projectPhotoPair.querySelectorAll(".project-view-frame")];
  const projectPairNav = projectView.querySelector(".project-view-nav");
  const projectPairButtons = [...projectPairNav.querySelectorAll("[data-step]")];
  const projectGalleryPosition = projectView.querySelector("[data-project-gallery-position]");
  const projectFullDialog = document.querySelector("#project-full-dialog");
  const projectFullTitle = projectFullDialog.querySelector("#project-full-title");
  const projectFullImage = projectFullDialog.querySelector("[data-project-full-image]");
  const projectFullStage = projectFullDialog.querySelector("[data-project-full-stage]");
  const projectFullThumbnails = projectFullDialog.querySelector("[data-project-full-thumbnails]");
  const projectViewHome = [
    ...document.querySelectorAll(".site-header, .skip-link"),
    ...hero.querySelectorAll(".hero-intro, .hero-ribbon, .scene, .gallery-bar"),
  ];
  let viewedProject;
  let viewedProjectPhotos = [];
  let projectPairStart = 0;
  let projectPhotoOpener;
  let projectFullIndex = 0;
  let projectFullSwipe;
  let projectViewHost;
  let projectViewOpener;

  function renderProjectPhotoPair() {
    for (const [offset, frame] of projectPhotoFrames.entries()) {
      const index = projectPairStart + offset;
      const photo = viewedProjectPhotos[index];
      const image = frame.querySelector("[data-project-image]");
      frame.hidden = !photo;
      if (photo) {
        image.alt = photo.alt;
        image.src = photo.src;
        frame.setAttribute("aria-label", `Xem đầy đủ ảnh ${index + 1}. ${photo.alt}`);
      } else {
        image.alt = "";
        image.removeAttribute("src");
      }
    }

    const first = projectPairStart + 1;
    const last = Math.min(projectPairStart + projectPhotoFrames.length, viewedProjectPhotos.length);
    const range = first === last ? String(first) : `${first}–${last}`;
    projectGalleryPosition.textContent = `Ảnh ${range} / ${viewedProjectPhotos.length}`;
    for (const button of projectPairButtons) button.disabled = viewedProjectPhotos.length <= projectPhotoFrames.length;
  }

  function keepProjectThumbnailVisible() {
    const thumbnail = projectFullThumbnails.children[projectFullIndex];
    const strip = projectFullThumbnails.getBoundingClientRect();
    const bounds = thumbnail.getBoundingClientRect();
    const left = strip.left + projectFullThumbnails.clientLeft;
    const right = left + projectFullThumbnails.clientWidth;
    if (bounds.left < left) projectFullThumbnails.scrollLeft += bounds.left - left;
    else if (bounds.right > right) projectFullThumbnails.scrollLeft += bounds.right - right;
  }

  function renderProjectFullPhoto(index) {
    const count = viewedProjectPhotos.length;
    projectFullIndex = (index + count) % count;
    const photo = viewedProjectPhotos[projectFullIndex];
    projectFullTitle.textContent = `${projects[viewedProject].name} · Ảnh ${projectFullIndex + 1} / ${count}`;
    projectFullImage.alt = photo.alt;
    projectFullImage.src = photo.src;

    for (const [offset, thumbnail] of [...projectFullThumbnails.children].entries()) {
      if (offset === projectFullIndex) thumbnail.setAttribute("aria-current", "true");
      else thumbnail.removeAttribute("aria-current");
    }
    if (projectFullDialog.open) keepProjectThumbnailVisible();
  }

  function createProjectFullThumbnails() {
    const thumbnails = viewedProjectPhotos.map((photo, index) => {
      const button = document.createElement("button");
      button.className = "project-full-thumbnail";
      button.type = "button";
      button.dataset.projectFullThumb = String(index);
      button.setAttribute("aria-label", `Ảnh ${index + 1}. ${photo.alt}`);
      button.setAttribute("aria-controls", "project-full-image");
      const image = new Image();
      image.src = photo.src;
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      button.append(image);
      return button;
    });
    projectFullThumbnails.replaceChildren(...thumbnails);
  }

  function openProjectView(id, trigger) {
    if (projectViewHost?.dataset.projectView === "closing") return;
    const entering = projectView.hidden;
    if (entering || viewedProject !== id) {
      viewedProject = id;
      renderProject(projectView, id);
    }
    projectViewScroll.scrollTop = 0;
    if (!entering) return;

    const fromShowcase = showcaseDialog.contains(trigger);
    projectViewHost = fromShowcase ? showcaseDialog : document.body;
    projectViewOpener = fromShowcase ? trigger : null;
    if (fromShowcase) {
      showcaseDialog.append(projectView);
      showcaseDialog.setAttribute("aria-labelledby", projectViewTitle.id);
      showcaseHeader.inert = true;
    } else {
      for (const element of projectViewHome) element.inert = true;
    }
    projectView.hidden = false;
    projectView.inert = false;
    // Give the revealed panel a starting style before applying the split.
    projectView.getBoundingClientRect();
    projectViewHost.dataset.projectView = "open";
    projectViewTitle.focus({ preventScroll: true });
  }

  async function closeProjectView() {
    if (projectViewHost?.dataset.projectView !== "open") return;
    const fromShowcase = projectViewHost === showcaseDialog;
    projectViewHost.dataset.projectView = "closing";
    projectView.inert = true;
    if (projectFullDialog.open) projectFullDialog.close();
    if (fromShowcase) showcaseBoard.inert = true;
    const returning = fromShowcase ? showcaseHeader : wall.firstElementChild;
    const transitions = returning.getAnimations?.() ?? [];
    await Promise.allSettled(transitions.map((animation) => animation.finished));

    projectView.hidden = true;
    delete projectViewHost.dataset.projectView;
    if (fromShowcase) {
      stage.append(projectView);
      showcaseDialog.setAttribute("aria-labelledby", "showcase-title");
      showcaseHeader.inert = false;
      showcaseBoard.inert = false;
    } else {
      for (const element of projectViewHome) element.inert = false;
    }
    restoreFocus(projectViewOpener);
    projectViewHost = null;
    projectViewOpener = null;
  }

  projectView.querySelector("[data-project-view-close]").addEventListener("click", closeProjectView);
  projectPhotoPair.addEventListener("load", (event) => {
    const image = event.target;
    if (image.naturalHeight) {
      image.parentElement.style.setProperty("--photo-ratio", image.naturalWidth / image.naturalHeight);
    }
  }, true);
  projectPhotoPair.addEventListener("click", (event) => {
    const frame = event.target.closest(".project-view-frame");
    const offset = projectPhotoFrames.indexOf(frame);
    const index = projectPairStart + offset;
    if (offset < 0 || !viewedProjectPhotos[index] || projectFullDialog.open) return;

    projectPhotoOpener = frame;
    createProjectFullThumbnails();
    renderProjectFullPhoto(index);
    projectFullDialog.showModal();
    projectFullThumbnails.scrollLeft = 0;
    keepProjectThumbnailVisible();
  });
  projectFullThumbnails.addEventListener("click", (event) => {
    const thumbnail = event.target.closest("[data-project-full-thumb]");
    if (!thumbnail) return;
    const index = Number(thumbnail.dataset.projectFullThumb);
    if (index !== projectFullIndex) renderProjectFullPhoto(index);
  });
  projectFullDialog.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || viewedProjectPhotos.length < 2) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    const focusThumb = projectFullThumbnails.contains(document.activeElement);
    renderProjectFullPhoto(projectFullIndex + (event.key === "ArrowRight" ? 1 : -1));
    if (focusThumb) projectFullThumbnails.children[projectFullIndex].focus({ preventScroll: true });
  });
  projectFullStage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) {
      projectFullSwipe = null;
      return;
    }
    if (event.button !== 0 || viewedProjectPhotos.length < 2) return;

    projectFullSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (event.pointerType === "mouse") projectFullStage.setPointerCapture(event.pointerId);
  });
  projectFullStage.addEventListener("pointerup", (event) => {
    if (event.pointerId !== projectFullSwipe?.id) return;
    const dx = event.clientX - projectFullSwipe.x;
    const dy = event.clientY - projectFullSwipe.y;
    projectFullSwipe = null;

    const threshold = Math.min(74, Math.max(36, projectFullStage.clientWidth * .08));
    if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
    renderProjectFullPhoto(projectFullIndex + (dx < 0 ? 1 : -1));
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    projectFullStage.addEventListener(type, (event) => {
      if (event.pointerId === projectFullSwipe?.id) projectFullSwipe = null;
    });
  }
  projectFullDialog.querySelector("[data-project-full-close]").addEventListener("click", () => projectFullDialog.close());
  projectFullDialog.addEventListener("close", () => {
    if (projectFullDialog.open) return;
    projectFullSwipe = null;
    const frame = projectPhotoOpener;
    projectPhotoOpener = null;
    if (frame?.isConnected && !frame.hidden && projectViewHost?.dataset.projectView === "open") frame.focus({ preventScroll: true });
  });
  projectPairNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step]");
    if (!button || button.disabled) return;

    const size = projectPhotoFrames.length;
    const pairs = Math.ceil(viewedProjectPhotos.length / size);
    const current = projectPairStart / size;
    const next = (current + Number(button.dataset.step) + pairs) % pairs;
    projectPairStart = next * size;
    renderProjectPhotoPair();
  });
  projectView.querySelector(".project-view-switch").addEventListener("click", (event) => {
    const button = event.target.closest("[data-project-step]");
    if (button) openProjectView(steppedProject(viewedProject, Number(button.dataset.projectStep)));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !projectFullDialog.open && document.body.dataset.projectView === "open") {
      event.preventDefault();
      closeProjectView();
    }
  });
  showcaseDialog.addEventListener("cancel", closeProjectView);

  document.addEventListener("click", (event) => {
    const windowAction = event.target.closest("[data-open-window]");
    if (windowAction && (dialog.hasAttribute("data-drawer-closing") || dialog.hasAttribute("data-window-leaving"))) return;
    const opener = windowAction && moreMenu.contains(windowAction) ? moreToggle : windowAction;
    const currentReveal = dialog.open ? windowReveals[activeWindow] : null;
    if (windowAction) setMoreOpen(false);
    if (windowAction?.dataset.openWindow === "du-an") {
      if (currentReveal === editorialReveal) openProjectsFromEditorial(opener);
      else openShowcase(opener);
      return;
    }
    if (windowAction && Object.hasOwn(windowNames, windowAction.dataset.openWindow)) {
      const view = windowAction.dataset.openWindow;
      if (currentReveal && currentReveal !== windowReveals[view]) {
        leaveWindowReveal(() => openWindow(view, opener));
      } else {
        openWindow(view, opener);
      }
      return;
    }

    const trigger = event.target.closest("[data-project]");
    if (!trigger || !Object.hasOwn(projects, trigger.dataset.project)) return;
    setMoreOpen(false);
    openProjectView(trigger.dataset.project, trigger);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeWindow();
    }
  });
  dialog.addEventListener("close", () => {
    windowReveals[activeWindow]?.reset();
    dialog.removeAttribute("data-window-leaving");
    dialog.removeAttribute("data-drawer-closing");
    dialog.style.removeProperty("--drawer-start");
    menuToggle.setAttribute("aria-expanded", "false");
    if (!skipWindowRestore) restoreFocus(windowTrigger);
    skipWindowRestore = false;
    windowTrigger = null;
    activeWindow = null;
  });

  const linkedWindow = location.hash.slice(1);
  if (linkedWindow === "du-an") openShowcase(null);
  else if (linkedWindow !== "menu" && Object.hasOwn(windowNames, linkedWindow)) openWindow(linkedWindow, null);
})();
