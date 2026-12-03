/**
 * A product picture on the radar is a window, not a poster: it sits in a fixed frame
 * at a readable size, and clicking it opens the picture at its own resolution.
 *
 * A cropped card is a summary of an image the reader cannot see, which is worse than
 * no image at all — the whole point of showing a plugin's face is that the reader can
 * study it if they want to.
 */
const FRAME_CLASS = "product-figure--zoomable";

function buildDialog() {
  const dialog = document.createElement("dialog");
  dialog.className = "product-lightbox";
  dialog.innerHTML = `
    <figure>
      <img alt="">
      <figcaption></figcaption>
    </figure>
    <form method="dialog">
      <button type="submit" aria-label="Close">Close</button>
    </form>
  `;
  dialog.addEventListener("click", (event) => {
    // Clicking the backdrop closes; clicking the picture does not.
    if (event.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  return dialog;
}

let dialog = null;

function open(image) {
  dialog ??= buildDialog();
  const picture = dialog.querySelector("img");
  picture.src = image.currentSrc || image.src;
  picture.alt = image.alt ?? "";
  dialog.querySelector("figcaption").textContent = image.alt ?? "";
  dialog.showModal();
}

export function enhanceProductFigures(root = document) {
  for (const figure of root.querySelectorAll("figure.product-figure")) {
    const image = figure.querySelector("img");
    if (!image) continue;

    figure.classList.add(FRAME_CLASS);
    figure.tabIndex = 0;
    figure.setAttribute("role", "button");
    figure.setAttribute("aria-label", `Open the image: ${image.alt || "product picture"}`);

    figure.addEventListener("click", (event) => {
      event.preventDefault();
      open(image);
    });
    figure.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(image);
      }
    });
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => enhanceProductFigures());
  } else {
    enhanceProductFigures();
  }
}
