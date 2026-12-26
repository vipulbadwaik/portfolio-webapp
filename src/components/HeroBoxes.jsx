'use client';

import { memo, useEffect, useRef } from 'react';

const ROWS = 30;
const COLS = 84; // 32px cells -> covers ~2700px wide, 960px tall
// Violet-led palette so the lit cells stay on-theme, with a couple of cool/warm accents.
const COLORS = ['#8f8bff', '#a7a4ff', '#6d68e8', '#c4b5fd', '#7c3aed', '#f0abfc', '#7dd3fc'];

const Cells = memo(function Cells() {
  return Array.from({ length: ROWS }, (_, r) => (
    <div key={r} className="hb-row">
      {Array.from({ length: COLS }, (_, c) => (
        <div key={c} data-cell className="hb-cell" />
      ))}
    </div>
  ));
});

/**
 * Aceternity-style "Background Boxes" on a flat square grid (same 32px cells as the original hero grid): cells light up in random colours under the
 * cursor and fade back out slowly. Decorative only; hover-driven, so it's static on touch devices.
 * The pointer is tracked on the parent (hero) and hit-tested with elementsFromPoint, because the hero
 * content sits above this layer. The layer must NOT be pointer-events-none (elementsFromPoint skips those);
 * it can't block clicks because the content is stacked on top.
 */
const HeroBoxes = () => {
  const ref = useRef(null);

  useEffect(() => {
    const layer = ref.current;
    const host = layer?.parentElement; // the hero wrapper (ref is on the outer layer)
    if (!host) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let prev = null;
    let lastCell = null;
    const hit = (x, y) => document.elementsFromPoint(x, y).find((el) => el.hasAttribute('data-cell'));
    const light = (cell) => {
      cell.style.transition = 'none';
      cell.style.backgroundColor = COLORS[Math.floor(Math.random() * COLORS.length)];
      // release after two frames so the CSS transition fades it back out
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          cell.style.transition = '';
          cell.style.backgroundColor = '';
        })
      );
    };
    const move = (e) => {
      // walk from the previous pointer position so fast moves don't skip cells
      const from = prev || { x: e.clientX, y: e.clientY };
      const dist = Math.hypot(e.clientX - from.x, e.clientY - from.y);
      const steps = Math.min(40, Math.max(1, Math.ceil(dist / 14)));
      for (let i = 1; i <= steps; i++) {
        const cell = hit(from.x + ((e.clientX - from.x) * i) / steps, from.y + ((e.clientY - from.y) * i) / steps);
        if (cell && cell !== lastCell) light(cell);
        if (cell) lastCell = cell;
      }
      prev = { x: e.clientX, y: e.clientY };
    };
    const leave = () => {
      prev = null;
      lastCell = null;
    };

    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    return () => {
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="hero-boxes absolute inset-0 overflow-hidden">
      <div className="hb-grid">
        <Cells />
      </div>
    </div>
  );
};

export default HeroBoxes;
