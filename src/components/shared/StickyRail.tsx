"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface StickyRailProps {
  children: React.ReactNode;
  className?: string;
  topOffset?: number;
  bottomOffset?: number;
}

/**
 * Sticks a column on desktop (`lg+`) using CSS `position: sticky`.
 * - If the rail fits inside the viewport, it pins at `topOffset`.
 * - If the rail is taller than the viewport, it scrolls naturally until its
 *   bottom-most element reaches the viewport bottom, then stays pinned there
 *   while the right-hand content keeps scrolling.
 */
export function StickyRail({
  children,
  className,
  topOffset = 20,
  bottomOffset = 20,
}: StickyRailProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [stickyTop, setStickyTop] = React.useState<number>(topOffset);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const recalc = () => {
      if (window.innerWidth < 1024) {
        setStickyTop(topOffset);
        return;
      }
      const vh = window.innerHeight;
      const height = el.getBoundingClientRect().height;
      const nextTop =
        height + topOffset + bottomOffset <= vh
          ? topOffset
          : Math.round(vh - height - bottomOffset);
      setStickyTop((prev) => (prev === nextTop ? prev : nextTop));
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    window.addEventListener("resize", recalc, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", recalc);
    };
  }, [topOffset, bottomOffset]);

  return (
    <div
      ref={ref}
      className={cn("lg:sticky lg:self-start", className)}
      style={{ top: stickyTop }}
    >
      {children}
    </div>
  );
}
