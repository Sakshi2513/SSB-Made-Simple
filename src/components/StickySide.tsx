"use client";

import { useEffect, useRef } from "react";

// A side column that follows the page without a scrollbar of its own. When it is taller than
// the screen, it scrolls along until its bottom is visible and stays there.
export default function StickySide({ id, className = "", children }: { id?: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      el.style.top = `${Math.min(96, window.innerHeight - el.offsetHeight - 16)}px`;
    };
    const watch = new ResizeObserver(place);
    watch.observe(el);
    window.addEventListener("resize", place);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <aside ref={ref} id={id} className={`lg:sticky lg:top-24 ${className}`}>
      {children}
    </aside>
  );
}
