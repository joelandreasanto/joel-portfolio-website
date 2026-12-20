/* ============================================================================
   TOURIST TRAP — BOT CHATTER & CHAT EMOTES (Section 3, Room Chat)
   Short travel quips bots post to the Room Chat when something happens to
   them. Lines are picked deterministically (no game RNG), rate-limited in
   engine/chat.js and can be muted by each viewer.
   ============================================================================ */

/** Quick reactions in the chat composer (the Phase 4 3D tile emotes reuse them). */
export const CHAT_EMOTES = ['📸', '👏', '😱', '💸', '✈️'];

export const BOT_LINES = {
  payFee: [
    'That ticket price is daylight robbery.',
    'I came for the view, not the invoice.',
    'Does this ticket at least include the audio guide?',
    'My travel budget just sighed loudly.',
  ],
  collectFee: [
    'Enjoy the tour! The gift shop is on your left. 🎟️',
    'Thank you for visiting. Please come again!',
    'Tickets, please! 🎟️',
    'Another happy visitor. Mind the velvet ropes.',
  ],
  scammed: [
    'Did that taxi meter just do a backflip? 😱',
    'I KNEW that “free” bracelet was not free.',
    'Lesson learned: always ask the price first.',
    'Note to self: read the menu before ordering.',
  ],
  bought: [
    'Adding this one to my postcard collection. 📸',
    'Every trip needs a souvenir. This one has a gift shop.',
    'Signed, stamped, mine.',
  ],
  setComplete: [
    'Full set! Cue the tour buses. 🚌',
    'That is the whole collection. Ticket prices are going up.',
    'Complete set unlocked. Time to print the brochures.',
  ],
  jail: [
    'This is all a big misunderstanding about my visa.',
    'Can someone please call my embassy?',
    'At least the jail has a view of the harbor.',
  ],
  bankrupt: [
    'I will be backpacking home. Bon voyage, everyone! 🎒',
    'Out of cash, full of memories.',
    'Well, that was a trip. Literally.',
  ],
  dealDone: [
    'Pleasure doing business. 🤝',
    'Deal! Send me a postcard.',
    'Shake on it. 🤝',
  ],
  dealDeclined: [
    'Thanks, but I will keep my tickets.',
    'Not at that price, my friend.',
    'Tempting… but no.',
  ],
  auctionWin: [
    'Going, going… mine! 🔨',
    'Sold to the traveler with the sun hat!',
    'A bargain! Do not tell the auctioneer.',
  ],
  jackpot: [
    'Free lounge snacks AND a jackpot? Best layover ever.',
    'The lounge pays out! Drinks are on me. 🥂',
    'I could get used to this layover.',
    'Somebody’s fines just paid for my upgrade. ✈️',
  ],
};
