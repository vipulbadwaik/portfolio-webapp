'use client';

import { useEffect, useRef, useState } from 'react';
import { startAstronaut } from '../lib/astronaut';

function prefersCalm() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowEnd =
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  return reducedMotion || lowEnd;
}

/** A small astronaut that drifts around the viewport and does random things. Decorative only. */
// Needs a side gutter beside the 768px content column (+ room for the rocket and astronaut).
const WIDE_QUERY = '(min-width: 1080px)';

const Astronaut = () => {
  const [wide, setWide] = useState(false);
  const rootRef = useRef(null);
  const rocketRef = useRef(null);
  const puffsRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const rocket = rocketRef.current;
    const puffs = puffsRef.current;
    if (!wide || !root || !rocket || !puffs || prefersCalm()) return;

    const stop = startAstronaut({
      root,
      rocket,
      puffs,
      bounds: () => ({ w: document.documentElement.clientWidth, h: window.innerHeight }),
    });
    return () => {
      stop();
      // hide + reset everything so nothing lingers when the window gets narrow
      [root, rocket].forEach((el) => { el.style.opacity = '0'; });
    };
  }, [wide]);

  return (
    <>
      {/* launch / landing dust */}
      <div ref={puffsRef} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[38]">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            data-r="puff"
            className="absolute left-0 top-0 h-5 w-5 rounded-full bg-white/40 opacity-0 blur-[3px]"
          />
        ))}
      </div>

      {/* rocket */}
      <div
        ref={rocketRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[39] h-16 w-[39px] opacity-0 md:h-[88px] md:w-[53px]"
        style={{ filter: 'drop-shadow(0 4px 10px rgba(143, 139, 255, 0.35))' }}
      >
        <svg viewBox="0 0 40 66" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="rocket-body" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#b8860b" />
              <stop offset="0.3" stopColor="#fff7a8" />
              <stop offset="0.55" stopColor="#fde047" />
              <stop offset="1" stopColor="#8a6508" />
            </linearGradient>
            <linearGradient id="rocket-fin" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#c9c7ff" />
              <stop offset="1" stopColor="#3b36a8" />
            </linearGradient>
            <linearGradient id="rocket-window" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#a7a4ff" />
              <stop offset="1" stopColor="#4b46c8" />
            </linearGradient>
          </defs>
          <g data-r="flame">
            <path d="M14 64 Q20 98 26 64 Z" fill="#8f8bff" opacity="0.9" />
            <path d="M17 64 Q20 84 23 64 Z" fill="#ffffff" />
          </g>
          <path d="M10 44 L1 66 L12 60 Z" fill="url(#rocket-fin)" />
          <path d="M30 44 L39 66 L28 60 Z" fill="url(#rocket-fin)" opacity="0.8" />
          <path d="M20 1 C30 11 32 30 30 62 L10 62 C8 30 10 11 20 1 Z" fill="url(#rocket-body)" stroke="#a87607" strokeWidth="1" />
          <path d="M20 1 C24 5 27 9 28.6 15 L11.4 15 C13 9 16 5 20 1 Z" fill="url(#rocket-fin)" />
          <rect x="10" y="47" width="20" height="4" fill="#8f8bff" opacity="0.85" />
          <circle cx="20" cy="30" r="6" fill="url(#rocket-window)" stroke="#ca8a04" strokeWidth="1.5" />
          <ellipse cx="22" cy="28" rx="1.8" ry="1" fill="#fff" opacity="0.55" transform="rotate(-30 22 28)" />
          <rect x="14" y="61" width="12" height="4" rx="1.5" fill="#ca8a04" />
        </svg>
      </div>

      <div
        ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-40 -ml-5 -mt-[22px] h-11 w-10 opacity-0 md:-ml-7 md:-mt-8 md:h-16 md:w-14"
      style={{ filter: 'drop-shadow(0 4px 10px rgba(143, 139, 255, 0.35))' }}
    >
      <span
        data-a="zzz"
        className="absolute -top-2 left-7 font-mono text-[10px] font-semibold tracking-tight text-accent-soft opacity-0 md:left-10 md:text-xs"
      >
        z<span className="text-[8px] md:text-[10px]">z</span>
        <span className="text-[6px] md:text-[8px]">z</span>
      </span>

      <div data-a="figure" className="h-full w-full">
        <svg viewBox="0 0 64 72" className="astro-bob h-full w-full overflow-visible">
          <defs>
            {/* 3D shading: every fill is a lit-from-top-left gradient instead of a flat colour */}
            <radialGradient id="astro-suit" cx="0.3" cy="0.25" r="0.9">
              <stop offset="0" stopColor="#fffbc2" />
              <stop offset="0.45" stopColor="#fde047" />
              <stop offset="1" stopColor="#b8860b" />
            </radialGradient>
            <radialGradient id="astro-suit-back" cx="0.3" cy="0.25" r="0.9">
              <stop offset="0" stopColor="#facc15" />
              <stop offset="1" stopColor="#8a6508" />
            </radialGradient>
            <linearGradient id="astro-limb-h" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff7a8" />
              <stop offset="0.45" stopColor="#fde047" />
              <stop offset="1" stopColor="#b8860b" />
            </linearGradient>
            <linearGradient id="astro-limb-v" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff7a8" />
              <stop offset="0.4" stopColor="#fde047" />
              <stop offset="1" stopColor="#b8860b" />
            </linearGradient>
            <linearGradient id="astro-limb-back" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#eab308" />
              <stop offset="1" stopColor="#7a5806" />
            </linearGradient>
            <linearGradient id="astro-pack" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8a6508" />
              <stop offset="0.5" stopColor="#d4a017" />
              <stop offset="1" stopColor="#6b4e06" />
            </linearGradient>
            <radialGradient id="astro-violet" cx="0.3" cy="0.25" r="0.9">
              <stop offset="0" stopColor="#d4d2ff" />
              <stop offset="0.5" stopColor="#8f8bff" />
              <stop offset="1" stopColor="#3b36a8" />
            </radialGradient>
            <radialGradient id="astro-helmet" cx="0.32" cy="0.25" r="0.85">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.3" stopColor="#fde047" />
              <stop offset="1" stopColor="#a87607" />
            </radialGradient>
            <radialGradient id="astro-visor" cx="0.3" cy="0.2" r="1">
              <stop offset="0" stopColor="#c9c7ff" />
              <stop offset="0.35" stopColor="#6d68e8" />
              <stop offset="1" stopColor="#14123f" />
            </radialGradient>
            <radialGradient id="astro-ao" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#5a4104" stopOpacity="0.55" />
              <stop offset="1" stopColor="#5a4104" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* jetpack flame (outer group is scaled for boosts, inner flickers via CSS) */}
          <g data-a="boost">
            <g className="astro-flame">
              <path d="M14 49 L20 49 L17 66 Z" fill="#8f8bff" opacity="0.85" />
              <path d="M15.5 49 L18.5 49 L17 59 Z" fill="#ffffff" />
            </g>
          </g>

          {/* backpack */}
          <rect x="10" y="26" width="15" height="24" rx="5" fill="url(#astro-pack)" />
          <rect x="11.5" y="27" width="5" height="21" rx="2.5" fill="#fff" opacity="0.18" />
          <rect x="13" y="30" width="9" height="3" rx="1.5" fill="url(#astro-violet)" />
          <rect x="12" y="45" width="11" height="2.5" rx="1.2" fill="#3b2a03" opacity="0.55" />

          {/* back arm + leg (darker, behind the torso) */}
          <g data-a="legB">
            <rect x="22" y="47" width="9" height="17" rx="4.5" fill="url(#astro-limb-back)" transform="rotate(-14 26 48)" />
          </g>
          <g data-a="armB">
            <rect x="20" y="28" width="16" height="8" rx="4" fill="url(#astro-limb-back)" transform="rotate(30 24 32)" />
          </g>

          {/* torso */}
          <rect x="20" y="26" width="23" height="25" rx="9" fill="url(#astro-suit)" />
          <path d="M22 34 Q21 44 27 50 Q33 52 41 49 Q43 40 42 34 Q36 46 22 34 Z" fill="#7a5806" opacity="0.22" />
          <rect x="22.5" y="29" width="5" height="14" rx="2.5" fill="#fff" opacity="0.28" />
          <ellipse cx="31" cy="28" rx="9" ry="4" fill="url(#astro-ao)" />
          <rect x="27" y="33" width="10" height="7" rx="2.5" fill="url(#astro-violet)" stroke="#3b36a8" strokeWidth="0.6" />
          <rect x="28" y="33.8" width="8" height="1.6" rx="0.8" fill="#fff" opacity="0.35" />
          <circle cx="30" cy="37.2" r="1" fill="#fff7a8" />
          <circle cx="34" cy="37.2" r="1" fill="#fff7a8" />
          <rect x="20" y="46" width="23" height="3" fill="#7a5806" opacity="0.35" />

          {/* front leg + boot */}
          <g data-a="legF">
            <rect x="32" y="47" width="9" height="17" rx="4.5" fill="url(#astro-limb-v)" transform="rotate(16 36 48)" />
            <rect x="37" y="60" width="10" height="6" rx="3" fill="url(#astro-violet)" transform="rotate(16 42 63)" />
          </g>

          {/* front arm + glove */}
          <g data-a="armF">
            <rect x="37" y="27" width="17" height="8" rx="4" fill="url(#astro-limb-h)" transform="rotate(-28 39 31)" />
            <circle cx="53" cy="21" r="4.2" fill="url(#astro-violet)" />
            <ellipse cx="51.8" cy="19.6" rx="1.4" ry="1" fill="#fff" opacity="0.6" />
          </g>

          {/* helmet */}
          <g data-a="head">
            <circle cx="32" cy="18" r="15" fill="url(#astro-helmet)" stroke="#a87607" strokeWidth="1" />
            <path d="M18.5 22 A15 15 0 0 0 44 27 A17 17 0 0 1 18.5 22 Z" fill="#6b4e06" opacity="0.28" />
            <ellipse cx="37" cy="18.5" rx="10.5" ry="9" fill="#a87607" />
            <ellipse cx="37" cy="18.5" rx="9.5" ry="8" fill="url(#astro-visor)" />
            <path d="M29.5 21 Q33 27 41 25.5" stroke="#8f8bff" strokeWidth="1" fill="none" opacity="0.5" />
            <ellipse cx="40.5" cy="15" rx="3.4" ry="1.8" fill="#ffffff" opacity="0.7" transform="rotate(-25 40.5 15)" />
            <circle cx="33.5" cy="21.5" r="0.9" fill="#fff" opacity="0.5" />
            <ellipse cx="23.5" cy="10.5" rx="4" ry="2.2" fill="#fff" opacity="0.5" transform="rotate(-35 23.5 10.5)" />
          </g>
        </svg>
      </div>
    </div>
    </>
  );
};

export default Astronaut;
