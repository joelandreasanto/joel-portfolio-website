/* ============================================================================
   CHRISTMAS GIFT — PRIVATE HUB MODULE ENTRY (FLOW A)
   Act 1: 3-Question Personal Schnitzeljagd (SHA-256 + AES-256-GCM decrypt)
   Act 2: Interactive 3D Christmas Present Unwrapping
   Act 3: Elevated Nighttime Paris Hotel Balcony + Sparkling 330m Eiffel Tower
          + Blonde Figure Holding Red & White Roses
   ============================================================================ */

import React, { Suspense, lazy, useEffect, useState } from 'react';
import RiddleHunt from './ui/RiddleHunt.jsx';
import { giftAudio } from './giftAudio.js';

const GiftUnwrapStage = lazy(() => import('./ui/GiftUnwrapStage.jsx'));
const ParisBalconyStage = lazy(() => import('./ui/ParisBalconyStage.jsx'));

export default function ChristmasGift({ onBackToHub }) {
  const [stage, setStage] = useState('riddles'); // 'riddles' | 'unwrap' | 'paris'
  const [decryptedCard, setDecryptedCard] = useState(null);

  useEffect(() => {
    const unlock = () => giftAudio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      giftAudio.stopWaltz();
    };
  }, []);

  if (stage === 'riddles') {
    return (
      <RiddleHunt
        onBackToHub={onBackToHub}
        onComplete={(msg) => {
          setDecryptedCard(msg);
          setStage('unwrap');
        }}
      />
    );
  }

  if (stage === 'unwrap') {
    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-[#090d1b] text-sm text-amber-200">
            Wrapping your Christmas present...
          </div>
        }
      >
        <GiftUnwrapStage
          onBackToHub={onBackToHub}
          onUnwrapped={() => setStage('paris')}
        />
      </Suspense>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#070b1a] text-sm text-amber-200">
          Stepping onto the Paris balcony...
        </div>
      }
    >
      <ParisBalconyStage
        messageData={decryptedCard}
        onBackToHub={onBackToHub}
        onReplay={() => setStage('unwrap')}
      />
    </Suspense>
  );
}
