import React, { useEffect, useRef, useState } from 'react';
import { FFMonogram } from '../formula-frenzy/ui/brand/FFMonogram';
import { WordyMonogram } from '../wordy/ui/WordyLogo';
import { MountainMonogram } from '../mountain-madness/ui/MountainLogo';
import { TownMonogram } from '../cobblecrest/ui/TownLogo';
import { VinylRushMonogram } from '../vinyl-rush/ui/VinylLogo';

const COPY = {
  en: {
    tag: 'Interactive Arcade',
    title: 'Games',
    subtitle: 'Original browser games built for solo play, local sessions and online rooms.',
    play: 'Play now',
    planned: 'Planned',
    cards: [
      {
        id: 'formula-frenzy',
        title: 'Formula Frenzy',
        badge: '2D / 3D · Online',
        accent: '#F43F5E',
        gradient: 'from-[#2A1921] to-[#16191F]',
        href: '#formula-frenzy',
        sub: 'Motorsport board game on a 3D Alpine figure-8 circuit with 24 real tracks, start lights, rain and online rooms.',
        live: true,
      },
      {
        id: 'tourist-trap',
        title: 'Tourist Trap',
        badge: '2D / 3D · Online',
        accent: '#5EEAD4',
        gradient: 'from-[#172B29] to-[#16191F]',
        href: '#tourist-trap',
        sub: 'World-travel board game with 45+ landmarks, auctions, trading and Firebase online rooms.',
        live: true,
      },
      {
        id: 'chess-3d',
        title: '3D Chess',
        badge: '3D · Online',
        accent: '#F59E0B',
        gradient: 'from-[#272219] to-[#16191F]',
        href: '#chess-3d',
        sub: 'Medieval castle 3D chess with live on-board statue capture sequences, AI levels and Firebase online rooms.',
        live: true,
      },
      {
        id: 'wordy',
        title: 'Wordy',
        badge: 'Crossword',
        accent: '#84CC16',
        gradient: 'from-[#1B2619] to-[#16191F]',
        href: '#wordy',
        sub: 'Calibrated 5 to 8 letter word deduction and simultaneous intersecting Crossword Wordy puzzles.',
        live: true,
      },
      {
        id: 'mountain-madness',
        title: 'Mountain Madness',
        badge: '3D · Online',
        accent: '#38BDF8',
        gradient: 'from-[#182534] to-[#16191F]',
        href: '#mountain-madness',
        sub: 'Monument-Valley mountain climb with trapdoors, mine shafts, secret pocket combos and a 3D Castle Throne Room finale.',
        live: true,
      },
      {
        id: 'cobblecrest',
        title: 'Cobblecrest',
        badge: '3D Town · 5 Modes',
        accent: '#F59E0B',
        gradient: 'from-[#2A2018] to-[#16191F]',
        href: '#cobblecrest',
        sub: '3D multi-district town with enterable houses, church, castle and selectable play radius for Tag, Hide & Seek, Bow & Arrow and CTF.',
        live: true,
      },
      {
        id: 'vinyl-rush',
        title: 'Vinyl Rush',
        badge: 'New · Music · Online Rooms',
        accent: '#EC4899',
        gradient: 'from-[#2B142C] to-[#16191F]',
        href: '#vinyl-rush',
        sub: 'Neon 80s timeline music party game with private rooms, 10s steal buzzer, fuzzy artist + title tokens and Host Spotify live audio broadcast.',
        live: true,
      },
    ],
  },
  de: {
    tag: 'Interaktive Spielhalle',
    title: 'Spiele',
    subtitle: 'Eigene Browser-Spiele für Solo-Partien, lokale Runden und Online-Räume.',
    play: 'Jetzt spielen',
    planned: 'Geplant',
    cards: [
      {
        id: 'formula-frenzy',
        title: 'Formula Frenzy',
        badge: '2D / 3D · Online',
        accent: '#F43F5E',
        gradient: 'from-[#2A1921] to-[#16191F]',
        href: '#formula-frenzy',
        sub: 'Motorsport-Brettspiel auf einer 3D-Alpen-Rennstrecke mit 24 echten Kursen, Startampel, Regen und Online-Räumen.',
        live: true,
      },
      {
        id: 'tourist-trap',
        title: 'Tourist Trap',
        badge: '2D / 3D · Online',
        accent: '#5EEAD4',
        gradient: 'from-[#172B29] to-[#16191F]',
        href: '#tourist-trap',
        sub: 'Weltreise-Brettspiel mit über 45 Wahrzeichen, Auktionen, Handel und Firebase-Online-Räumen.',
        live: true,
      },
      {
        id: 'chess-3d',
        title: '3D-Schach',
        badge: '3D · Online',
        accent: '#F59E0B',
        gradient: 'from-[#272219] to-[#16191F]',
        href: '#chess-3d',
        sub: '3D-Burgschach mit direkten Schlag-Sequenzen auf dem Brett, KI-Stufen und Firebase-Online-Räumen.',
        live: true,
      },
      {
        id: 'wordy',
        title: 'Wordy',
        badge: 'Kreuzwort',
        accent: '#84CC16',
        gradient: 'from-[#1B2619] to-[#16191F]',
        href: '#wordy',
        sub: 'Knackiges Worträtsel für 5 bis 8 Buchstaben und simultane Kreuzwort-Puzzles mit variabler Länge.',
        live: true,
      },
      {
        id: 'mountain-madness',
        title: 'Mountain Madness',
        badge: '3D · Online',
        accent: '#38BDF8',
        gradient: 'from-[#182534] to-[#16191F]',
        href: '#mountain-madness',
        sub: 'Monument-Valley Bergaufstieg mit Falltüren, Minenschächten, geheimen Taschen-Kombos und 3D-Thronsaal-Finale.',
        live: true,
      },
      {
        id: 'cobblecrest',
        title: 'Cobblecrest',
        badge: '3D-Stadt · 5 Modi',
        accent: '#F59E0B',
        gradient: 'from-[#2A2018] to-[#16191F]',
        href: '#cobblecrest',
        sub: '3D-Stadt mit begehbaren Häusern, Kirche, Burg und wählbarem Spielradius für Fangen, Verstecken, Pfeil & Bogen und Capture the Flag.',
        live: true,
      },
      {
        id: 'vinyl-rush',
        title: 'Vinyl Rush',
        badge: 'Neu · Musik · Online-Räume',
        accent: '#EC4899',
        gradient: 'from-[#2B142C] to-[#16191F]',
        href: '#vinyl-rush',
        sub: 'Neon-80er Musik-Zeitleisten-Spiel für private Räume mit 10s-Steal-Buzzer, Bonus-Tokens und Live-Spotify-Audio-Stream.',
        live: true,
      },
    ],
  },
};

function TTMonogramSmall() {
  return (
    <svg width="46" height="40" viewBox="0 0 64 56" fill="none" aria-label="Tourist Trap">
      <path d="M8 14H56" stroke="#5EEAD4" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 14V46" stroke="#F1F5F9" strokeWidth="6" strokeLinecap="round" />
      <path d="M42 14V38C42 43 45.5 46 50 46" stroke="#5EEAD4" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function ChessEmblemSmall() {
  return (
    <svg width="42" height="40" viewBox="0 0 48 48" fill="none" aria-label="3D Chess">
      <path
        d="M14 38H34M16 34H32L30 22C30 18 33 15 33 12C30 10 26 9 22 10L17 15L20 17L16 22L18 34Z"
        stroke="#F59E0B"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="14" r="1.4" fill="#FDE68A" />
    </svg>
  );
}

/**
 * Animated aerial-circuit backdrop inspired by Formula Frenzy's figure-8 track,
 * alpine ridge contours on the north side and rolling hills on the south.
 */
function AerialCircuitBackdrop({ accent }) {
  const canvasRef = useRef(null);
  const accentRef = useRef(accent);

  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId = 0;

    // Normalized figure-8 circuit control points (matches Formula Frenzy's silhouette)
    const pts = [
      [-0.36, 0.28],
      [-0.06, 0.28],
      [0.24, 0.24],
      [0.42, 0.08],
      [0.36, -0.18],
      [0.14, -0.28],
      [-0.04, -0.12],
      [-0.14, 0.06],
      [-0.32, -0.22],
      [-0.44, -0.02],
    ];

    const sampleSpline = (t) => {
      const n = pts.length;
      const u = ((t % 1) + 1) % 1;
      const scaled = u * n;
      const i1 = Math.floor(scaled) % n;
      const f = scaled - Math.floor(scaled);
      const p0 = pts[(i1 - 1 + n) % n];
      const p1 = pts[i1];
      const p2 = pts[(i1 + 1) % n];
      const p3 = pts[(i1 + 2) % n];
      const f2 = f * f;
      const f3 = f2 * f;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * f +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * f2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * f3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * f +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * f2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * f3);
      return [x, y];
    };

    const trackSamples = Array.from({ length: 220 }, (_, i) => sampleSpline(i / 220));
    const cars = [
      { t: 0.05, speed: 0.00018, color: '#F43F5E' },
      { t: 0.34, speed: 0.00015, color: '#5EEAD4' },
      { t: 0.68, speed: 0.000165, color: '#F59E0B' },
    ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    const render = (now) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      ctx.clearRect(0, 0, w, h);

      // Subtle topographic contour lines (alpine north, soft rolling south)
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
      ctx.lineWidth = 1;
      for (let r = 0; r < 6; r += 1) {
        ctx.beginPath();
        const baseY = h * (0.1 + r * 0.055);
        for (let x = 0; x <= w; x += 28) {
          const ridge = Math.sin(x * 0.006 + r * 0.9) * 26 + Math.cos(x * 0.015 - r) * 12;
          if (x === 0) ctx.moveTo(x, baseY + ridge);
          else ctx.lineTo(x, baseY + ridge);
        }
        ctx.stroke();
      }
      ctx.restore();

      const cx = w * 0.5;
      const cy = h * 0.52;
      const scaleX = Math.min(w * 0.92, 1180);
      const scaleY = Math.min(h * 0.85, 680);

      const toScreen = ([nx, ny]) => [cx + nx * scaleX, cy + ny * scaleY];

      // Outer kerbs glow
      ctx.save();
      ctx.beginPath();
      trackSamples.forEach((pt, idx) => {
        const [sx, sy] = toScreen(pt);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.strokeStyle = `${accentRef.current}18`;
      ctx.lineWidth = 34;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Asphalt ribbon
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.lineWidth = 22;
      ctx.stroke();

      // Center racing line
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
      ctx.setLineDash([10, 12]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving car lights along the circuit
      cars.forEach((car) => {
        car.t = (car.t + car.speed * dt) % 1;
        const [sx, sy] = toScreen(sampleSpline(car.t));
        const [px, py] = toScreen(sampleSpline(car.t - 0.012));

        // Short light trail
        const grad = ctx.createLinearGradient(px, py, sx, sy);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, car.color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        ctx.fillStyle = car.color;
        ctx.shadowColor = car.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
      aria-hidden="true"
    />
  );
}

export default function GamesHub({ lang = 'en' }) {
  const t = COPY[lang] || COPY.en;
  const [hoveredAccent, setHoveredAccent] = useState('#5EEAD4');

  return (
    <div className="relative min-h-[calc(100vh-4.5rem)] overflow-hidden flex flex-col items-center justify-center px-6 pt-24 pb-28">
      <AerialCircuitBackdrop accent={hoveredAccent} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(11,13,17,0.32) 0%, rgba(11,13,17,0.86) 72%, rgba(11,13,17,0.97) 100%)',
        }}
      />

      <div className="relative z-10 max-w-6xl w-full flex flex-col items-center space-y-12">
        <div className="text-center space-y-3 max-w-xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#5EEAD4]">{t.tag}</div>
          <h1 className="text-3xl sm:text-4xl font-light tracking-[0.18em] uppercase text-[#F1F5F9]">
            {t.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">{t.subtitle}</p>
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {t.cards.map((card) => {
            const inner = (
              <>
                <div className="w-full flex items-center justify-between gap-2">
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                    style={{
                      borderColor: `${card.accent}55`,
                      color: card.accent,
                      backgroundColor: `${card.accent}12`,
                    }}
                  >
                    {card.badge}
                  </span>
                  {card.live && (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      className="w-4 h-4 text-[#64748B] group-hover:text-[#F1F5F9] group-hover:translate-x-0.5 transition"
                    >
                      <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>

                <div className="my-5 w-16 h-16 rounded-2xl bg-[#0E1117]/80 border border-[#2A303B] group-hover:border-white/20 flex items-center justify-center transition">
                  {card.id === 'formula-frenzy' && <FFMonogram size={48} />}
                  {card.id === 'tourist-trap' && <TTMonogramSmall />}
                  {card.id === 'chess-3d' && <ChessEmblemSmall />}
                  {card.id === 'wordy' && <WordyMonogram size={44} />}
                  {card.id === 'mountain-madness' && <MountainMonogram size={44} />}
                  {card.id === 'cobblecrest' && <TownMonogram size={44} />}
                  {card.id === 'vinyl-rush' && <VinylRushMonogram size={46} />}
                </div>

                <div className="text-center space-y-2">
                  <h2 className="text-lg font-medium text-[#F1F5F9] tracking-wide">{card.title}</h2>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{card.sub}</p>
                </div>

                <div className="mt-6 w-full">
                  {card.live ? (
                    <div
                      className="w-full py-2.5 rounded-xl text-center text-xs font-semibold tracking-wide transition"
                      style={{
                        backgroundColor: `${card.accent}20`,
                        color: card.accent,
                        border: `1px solid ${card.accent}45`,
                      }}
                    >
                      {t.play}
                    </div>
                  ) : (
                    <div className="w-full py-2.5 rounded-xl text-center text-xs font-mono uppercase tracking-wider text-[#64748B] bg-[#14171D] border border-[#2A303B]">
                      {t.planned}
                    </div>
                  )}
                </div>
              </>
            );

            if (card.live) {
              return (
                <a
                  key={card.id}
                  href={card.href}
                  onMouseEnter={() => setHoveredAccent(card.accent)}
                  className={`group relative rounded-2xl bg-gradient-to-b ${card.gradient} backdrop-blur-md border border-[#2A303B] hover:border-white/25 p-6 flex flex-col items-center justify-between transition-all duration-300 hover:-translate-y-1.5 shadow-xl`}
                >
                  {inner}
                </a>
              );
            }

            return (
              <div
                key={card.id}
                onMouseEnter={() => setHoveredAccent(card.accent)}
                className={`relative rounded-2xl bg-gradient-to-b ${card.gradient} backdrop-blur-md border border-[#2A303B]/80 p-6 flex flex-col items-center justify-between opacity-75`}
              >
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
