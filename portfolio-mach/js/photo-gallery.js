(() => {
  const gallery = document.querySelector("[data-photo-gallery]");
  if (!gallery) return;

  const dialog = gallery.closest("dialog");
  const image = gallery.querySelector("[data-photo-image]");
  const backdrop = dialog.querySelector("[data-photo-backdrop]");
  const caption = gallery.querySelector("[data-photo-caption]");
  const filmstrip = gallery.querySelector(".portfolio-photo-controls");
  const choices = [...filmstrip.querySelectorAll("[data-photo-choice]")];
  let active = choices.findIndex((choice) => choice.getAttribute("aria-pressed") === "true");

  function revealThumbnail(choice) {
    const stripBounds = filmstrip.getBoundingClientRect();
    const choiceBounds = choice.getBoundingClientRect();
    if (choiceBounds.left < stripBounds.left) {
      filmstrip.scrollLeft += choiceBounds.left - stripBounds.left;
    } else if (choiceBounds.right > stripBounds.right) {
      filmstrip.scrollLeft += choiceBounds.right - stripBounds.right;
    }
  }

  function selectPhoto(index) {
    if (index === active) return;
    const choice = choices[index];
    const thumbnail = choice.querySelector("img");
    const { photoSrc, photoWidth, photoHeight, photoAlt } = choice.dataset;

    choices[active].setAttribute("aria-pressed", "false");
    choice.setAttribute("aria-pressed", "true");
    image.setAttribute("width", photoWidth);
    image.setAttribute("height", photoHeight);
    image.src = photoSrc;
    image.alt = photoAlt;
    if (backdrop) backdrop.src = thumbnail.getAttribute("src");
    caption.textContent = choice.getAttribute("aria-label");
    active = index;
    revealThumbnail(choice);
  }

  filmstrip.addEventListener("click", (event) => {
    const index = choices.indexOf(event.target.closest("[data-photo-choice]"));
    if (index >= 0) selectPhoto(index);
  });

  dialog.addEventListener("keydown", (event) => {
    if (!dialog.open || gallery.hidden || filmstrip.inert || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = (active + step + choices.length) % choices.length;
    const focusInStrip = filmstrip.contains(document.activeElement);
    selectPhoto(next);
    if (focusInStrip) choices[next].focus({ preventScroll: true });
  });
})();
