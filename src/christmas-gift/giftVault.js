/* ============================================================================
   CHRISTMAS GIFT — ENCRYPTED MESSAGE VAULT & SHA-256 RIDDLE VERIFIER
   - Answers are verified via SHA-256 (zero plaintext answers in public repo)
   - Personal Christmas message is AES-256-GCM encrypted using PBKDF2-SHA256
     (200,000 iterations) derived from the 3 solved answers combined
   ============================================================================ */

export function normalizeAnswer(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export const GIFT_RIDDLES = [
  {
    id: 'q1',
    type: 'choice',
    question: "What did we eat for lunch on Valentine's Day 2024?",
    options: ['Italian', 'Indian', 'Sushi', 'Thai'],
    answerHash: 'fb9ebf18103e119e819b5ebbd637958db338fe2821156a51e1b691015615e984',
    wrongHint: 'Delicious, but not that lunch — try another one ✨',
  },
  {
    id: 'q2',
    type: 'choice',
    question: 'Where did we see a rainbow together?',
    options: ['Notre-Dame', 'Sacré-Cœur', 'Sainte-Chapelle', 'Panthéon'],
    answerHash: '7b2a3d675502f19d7478901d84156e61cdde94f7ab4382c96a3426000cff3ee6',
    wrongHint: 'Beautiful spot, but look a little higher over Paris ✨',
  },
  {
    id: 'q3',
    type: 'text',
    question: 'Where did we go on our first trip together?',
    answerHash: '1670f2e42fefa5044d59a65349e47c566009488fc57d7b4376dd5787b59e3c57',
    wrongHint: 'Think of the City of Light ✨',
  },
];

const ENCRYPTED_GIFT_CARD = {
  version: 1,
  alg: 'AES-256-GCM',
  kdf: 'PBKDF2-SHA256',
  iterations: 200000,
  salt: '83ChcntM3TflQVrqcUJRKA==',
  iv: 'MYjs4TOMNc1e4iS2',
  ciphertext:
    'H6I0cvYSMk6zTgOwp3wCASBMdNKtCmLdh4Zn80CdWTEGnTKTGXsAqNDmz96IIJwZ60uVgCsVZQ2JKJUSlJWDHJumzEK6zyXlUQM3KqT/WsSxlvdSDE79GU5qPLL61XrePQVPdGybGuBrcEO53QMZT7Pzso8m7b7vcuxGQOrd8TWPTjkX2m9tfqPEMMPpWnz1YFz1/rIAOLMRQpyA+YGdInqg7mJ707QW+rM5ls4=',
};

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function sha256Hex(str) {
  const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyRiddleAnswer(riddle, rawCandidate) {
  const hash = await sha256Hex(normalizeAnswer(rawCandidate));
  return hash === riddle.answerHash;
}

export async function decryptGiftMessage(normalizedAnswers) {
  const passphrase = normalizedAnswers.join('|');
  const salt = base64ToBytes(ENCRYPTED_GIFT_CARD.salt);
  const iv = base64ToBytes(ENCRYPTED_GIFT_CARD.iv);
  const ciphertext = base64ToBytes(ENCRYPTED_GIFT_CARD.ciphertext);

  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const key = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: ENCRYPTED_GIFT_CARD.iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  return JSON.parse(new TextDecoder().decode(plainBuf));
}
