import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Drag the handle (or anywhere on the picture) to switch between Before and After. */
export const BeforeAfterSlider: React.FC = () => {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div
      ref={box}
      className="relative mx-auto w-full max-w-4xl aspect-[1180/660] overflow-hidden rounded-3xl shadow-xl select-none touch-pan-y cursor-ew-resize"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        moveTo(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && moveTo(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <img src="/before-after-after.jpg" alt="After: sold pets, now rich" draggable={false}
        className="absolute inset-0 h-full w-full object-cover" />
      <img src="/before-after-before.jpg" alt="Before: rare pets but zero bucks" draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />

      <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,0.35)]"
        style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-[#007dfe] text-white shadow-lg">
          <ChevronLeft className="w-4 h-4 -mr-0.5" />
          <ChevronRight className="w-4 h-4 -ml-0.5" />
        </span>
      </div>

      <input type="range" min={0} max={100} value={Math.round(pos)} aria-label="Compare before and after"
        onChange={(e) => setPos(Number(e.target.value))}
        className="sr-only" />
    </div>
  );
};
