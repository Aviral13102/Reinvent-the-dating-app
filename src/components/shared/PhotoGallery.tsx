"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function PhotoGallery({
  photos,
  alt,
  badgeSlot,
}: {
  photos: string[];
  alt: string;
  badgeSlot?: React.ReactNode;
}) {
  const safePhotos = photos.length > 0 ? photos : [];
  const [index, setIndex] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);

  if (safePhotos.length === 0) return null;

  const prev = () => setIndex((i) => (i - 1 + safePhotos.length) % safePhotos.length);
  const next = () => setIndex((i) => (i + 1) % safePhotos.length);

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    if (safePhotos.length <= 1 || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== "number") return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) next();
      else prev();
    }
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-[#E6DBCC] bg-[#F4ECE1] group shadow-sm select-none"
    >
      <img
        key={safePhotos[index]}
        src={safePhotos[index]}
        alt={`${alt} photo ${index + 1}`}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover animate-pop-in"
      />
      {/* Touch tap zones on phones (left 35% = prev, right 65% = next) */}
      {safePhotos.length > 1 && (
        <div className="sm:hidden absolute inset-0 z-[5] flex" aria-hidden="true">
          <button type="button" onClick={prev} className="w-[35%] h-full cursor-pointer" tabIndex={-1} />
          <button type="button" onClick={next} className="w-[65%] h-full cursor-pointer" tabIndex={-1} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1C1613]/65 via-[#1C1613]/15 to-transparent" />

      {/* Top progress bars */}
      {safePhotos.length > 1 && (
        <div className="absolute inset-x-3 top-3 flex gap-1.5 z-10">
          {safePhotos.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`View photo ${i + 1}`}
              className="h-1 flex-1 rounded-full bg-white/35 overflow-hidden cursor-pointer"
            >
              <span
                className={`block h-full rounded-full bg-white transition-all duration-300 ${
                  i === index ? "w-full" : i < index ? "w-full opacity-75" : "w-0"
                }`}
              />
            </button>
          ))}
        </div>
      )}

      {/* Prev / Next arrows */}
      {safePhotos.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full glass-panel text-[#1C1613] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full glass-panel text-[#1C1613] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {badgeSlot && (
        <div className="absolute inset-x-4 bottom-4 z-10">{badgeSlot}</div>
      )}
    </div>
  );
}
