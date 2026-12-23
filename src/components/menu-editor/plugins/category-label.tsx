import { useEffect, useRef } from "react";

export function CategoryLabel({ label }: { label: string }) {
  const viewportRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const text = textRef.current;
    if (!viewport || !text) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animation: Animation | undefined;
    function update() {
      animation?.cancel();
      if (!viewport || !text || reducedMotion.matches) return;
      const overflow = text.offsetWidth - viewport.clientWidth;
      if (overflow <= 0) return;

      const duration = Math.max(2800, overflow * 65 + 1400);
      const end = "translateX(" + -overflow + "px)";
      animation = text.animate(
        [
          { transform: "translateX(0)", offset: 0 },
          { transform: "translateX(0)", offset: 0.14 },
          { transform: end, offset: 0.86 },
          { transform: end, offset: 1 },
        ],
        { duration, direction: "alternate", iterations: Infinity }
      );
    }

    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(text);
    reducedMotion.addEventListener("change", update);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", update);
      animation?.cancel();
    };
  }, [label]);

  return (
    <span ref={viewportRef} className="block min-w-0 overflow-hidden">
      <span ref={textRef} className="block w-max whitespace-nowrap">
        {label}
      </span>
    </span>
  );
}
