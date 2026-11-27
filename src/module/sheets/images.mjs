const FALLBACK_IMG = "icons/svg/item-bag.svg";

// One capturing listener per window replaces any image that fails to load, now or after re-renders.
export function replaceBrokenImages(element) {
  element.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (img.tagName !== "IMG" || img.src.endsWith(FALLBACK_IMG)) return;
      img.src = FALLBACK_IMG;
    },
    true,
  );
}
