const collapsed = "inset(0 0 100%)";
const revealed = "inset(0)";

export function animateDropdown(details: HTMLDetailsElement, panel: HTMLElement) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let expanded = details.open;
  let animation: Animation | undefined;

  const setExpanded = (open: boolean) => {
    if (expanded === open) return;
    expanded = open;

    const from = animation
      ? getComputedStyle(panel).clipPath
      : details.open ? revealed : collapsed;
    animation?.cancel();
    animation = undefined;

    if (reducedMotion.matches || typeof panel.animate !== "function") {
      details.open = open;
      return;
    }

    if (open) details.open = true;

    const next = panel.animate(
      [{ clipPath: from }, { clipPath: open ? revealed : collapsed }],
      { duration: 240, easing: open ? "ease-out" : "ease-in", fill: "both" },
    );
    animation = next;

    void next.finished.then(() => {
      if (animation !== next) return;
      details.open = open;
      animation = undefined;
      next.cancel();
    }, () => {
      // A new toggle may cancel an animation before it finishes.
    });
  };

  return {
    get expanded() {
      return expanded;
    },
    setExpanded,
  };
}
