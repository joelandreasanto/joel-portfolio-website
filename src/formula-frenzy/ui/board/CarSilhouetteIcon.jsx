import React from 'react';

/**
 * Recognizable badge-free top-down SVG silhouettes for all 8 Formula Frenzy cars.
 * Oriented pointing UP (-y) so rotating by track heading aligns them cleanly.
 */
export function CarSilhouetteIcon({ carId = 'modern-formula', color = '#EF4444', size = 28, className = '' }) {
  const dark = '#0F172A';
  const glass = '#38BDF8';
  const tyre = '#111827';

  return (
    <svg
      width={size}
      height={size}
      viewBox="-20 -30 40 60"
      className={className}
      aria-hidden="true"
    >
      {/* Wheels */}
      <rect x="-15.5" y="-17" width="5.5" height="11" rx="2" fill={tyre} stroke="#334155" strokeWidth="0.9" />
      <rect x="10" y="-17" width="5.5" height="11" rx="2" fill={tyre} stroke="#334155" strokeWidth="0.9" />
      <rect x="-16.5" y="7" width="6" height="12.5" rx="2" fill={tyre} stroke="#334155" strokeWidth="0.9" />
      <rect x="10.5" y="7" width="6" height="12.5" rx="2" fill={tyre} stroke="#334155" strokeWidth="0.9" />

      {carId === 'modern-formula' && (
        <>
          {/* Wide front wing */}
          <path d="M-15 -24 H15 L13 -19 H-13 Z" fill={color} stroke={dark} strokeWidth="1" />
          {/* Tapered nose + sculpted sidepods */}
          <path
            d="M-3.5 -23 L3.5 -23 L6 -8 L11 -3 L10 13 L5 21 H-5 L-10 13 L-11 -3 L-6 -8 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Cockpit + Halo */}
          <ellipse cx="0" cy="2" rx="3.4" ry="5.5" fill={dark} />
          <path d="M0 -4 V1 M-3 2 Q0 -5 3 2" stroke="#E2E8F0" strokeWidth="1.3" fill="none" />
          {/* Rear wing */}
          <rect x="-12" y="20.5" width="24" height="5" rx="1.2" fill={dark} stroke={color} strokeWidth="1.1" />
        </>
      )}

      {carId === 'classic-formula' && (
        <>
          {/* Exposed front suspension arms */}
          <path d="M-12 -11 H12 M-12 13 H12" stroke="#94A3B8" strokeWidth="1.6" />
          {/* Narrow 60s cigar fuselage */}
          <path
            d="M0 -26 C6 -25 7.5 -10 7.5 4 C7.5 16 5 24 0 25 C-5 24 -7.5 16 -7.5 4 C-7.5 -10 -6 -25 0 -26 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Classic nose intake + racing stripe */}
          <rect x="-1.6" y="-23" width="3.2" height="16" rx="1" fill="#F8FAFC" opacity="0.85" />
          <ellipse cx="0" cy="4" rx="3.8" ry="5.2" fill={dark} />
          <circle cx="0" cy="4" r="2.2" fill="#F8FAFC" />
        </>
      )}

      {carId === 'f40' && (
        <>
          {/* Low wide Italian supercar body */}
          <path
            d="M-11 -22 Q0 -26 11 -22 L13 -4 L13 19 Q0 22 -13 19 L-13 -4 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Sloped glasshouse + louvred rear engine cover */}
          <path d="M-8 -8 Q0 -12 8 -8 L7 4 H-7 Z" fill={glass} opacity="0.72" />
          <path d="M-6 7 H6 M-6 10.5 H6 M-6 14 H6" stroke={dark} strokeWidth="1.3" />
          {/* Iconic integrated tall F40 rear wing */}
          <rect x="-13.5" y="17.5" width="27" height="4.5" rx="1" fill={color} stroke={dark} strokeWidth="1.2" />
        </>
      )}

      {carId === '250-gto' && (
        <>
          {/* Curvaceous long-hood 60s GT body */}
          <path
            d="M-10 -20 C-7 -26 7 -26 10 -20 C13 -10 12.5 8 11 19 C6 23 -6 23 -11 19 C-12.5 8 -13 -10 -10 -20 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Triple hood vents */}
          <path d="M-4 -17 H-1.5 M-0.5 -17 H2 M3 -17 H5" stroke={dark} strokeWidth="1.3" />
          {/* Set-back fastback cabin */}
          <path d="M-7 -2 Q0 -7 7 -2 L6 12 Q0 15 -6 12 Z" fill={glass} opacity="0.72" />
        </>
      )}

      {carId === '917k' && (
        <>
          {/* Sculpted endurance prototype body */}
          <path
            d="M-11 -21 Q0 -27 11 -21 L13.5 -2 L12.5 21 H-12.5 L-13.5 -2 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Teardrop center cockpit */}
          <ellipse cx="0" cy="-4" rx="5.8" ry="8.5" fill={glass} opacity="0.76" />
          {/* Twin short-tail stabilizer fins */}
          <rect x="-12" y="10" width="2.4" height="12" fill="#F8FAFC" opacity="0.85" />
          <rect x="9.6" y="10" width="2.4" height="12" fill="#F8FAFC" opacity="0.85" />
          <rect x="-5" y="11" width="10" height="8" rx="2" fill={dark} opacity="0.65" />
        </>
      )}

      {carId === '911-classic' && (
        <>
          {/* Rounded classic coupe with flared rear haunches */}
          <path
            d="M-9.5 -21 C-6 -26 6 -26 9.5 -21 L11 -6 L13 10 C12.5 19 8 23 0 23 C-8 23 -12.5 19 -13 10 L-11 -6 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Round headlamp bumps */}
          <circle cx="-7.5" cy="-19" r="2.1" fill="#FEF08A" />
          <circle cx="7.5" cy="-19" r="2.1" fill="#FEF08A" />
          {/* Sloping fastback roof */}
          <path d="M-7 -7 Q0 -11 7 -7 L6.5 9 Q0 13 -6.5 9 Z" fill={glass} opacity="0.72" />
          {/* Ducktail */}
          <path d="M-8 17.5 Q0 19.5 8 17.5" stroke={dark} strokeWidth="2" fill="none" />
        </>
      )}

      {carId === 'zonda-cinque' && (
        <>
          {/* Sharp hypercar silhouette */}
          <path
            d="M-6 -25 H6 L12.5 -13 L13 16 L8 22 H-8 L-13 16 L-12.5 -13 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Carbon center stripe + roof scoop */}
          <rect x="-2.2" y="-24" width="4.4" height="44" fill={dark} opacity="0.7" />
          <ellipse cx="0" cy="-4" rx="6" ry="8" fill={glass} opacity="0.78" />
          <rect x="-2" y="2" width="4" height="8" rx="1" fill="#F8FAFC" opacity="0.85" />
          {/* Tall GT wing */}
          <rect x="-13" y="18.5" width="26" height="3.8" rx="1" fill={dark} stroke={color} strokeWidth="1" />
        </>
      )}

      {carId === 'countach' && (
        <>
          {/* Razor-sharp angular wedge */}
          <path
            d="M-11 -24 H11 L13.5 -6 L14 20 H-14 L-13.5 -6 Z"
            fill={color}
            stroke={dark}
            strokeWidth="1.1"
          />
          {/* Steep flat windscreen & geometric cabin */}
          <polygon points="-8,-12 8,-12 7,3 -7,3" fill={glass} opacity="0.75" />
          {/* Angular engine deck vents */}
          <rect x="-7.5" y="6" width="5.5" height="9" fill={dark} opacity="0.7" />
          <rect x="2" y="6" width="5.5" height="9" fill={dark} opacity="0.7" />
          {/* Classic V-wing */}
          <polygon points="-14.5,17 0,19.5 14.5,17 13,22 -13,22" fill={color} stroke={dark} strokeWidth="1.1" />
        </>
      )}
    </svg>
  );
}
