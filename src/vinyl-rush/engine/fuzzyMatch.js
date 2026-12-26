/* ============================================================================
   VINYL RUSH — FUZZY ARTIST & TITLE MATCHER
   - Case-insensitive, accent-insensitive, punctuation-insensitive
   - Strips leading "the"/"a"/"an", remaster/feat suffixes, "&" vs "and"
   - Levenshtein typo tolerance so a missing 's' or minor slip counts!
   ============================================================================ */

export function normalizeMusicText(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*-\s*(remaster|remastered|radio|single|live|mono|stereo|edit|version|deluxe|anniversary).*$/i, '')
    .replace(/\b(feat\.?|ft\.?|featuring)\b.*$/i, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array(n + 1);

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function allowedTypos(len) {
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  if (len <= 13) return 2;
  return 3;
}

/**
 * Check if a user's single field guess (artist OR title) matches any accepted candidate.
 */
export function isFuzzyFieldMatch(guess, canonical, aliases = []) {
  const g = normalizeMusicText(guess);
  if (!g) return false;

  const candidates = [canonical, ...(aliases || [])]
    .map((c) => normalizeMusicText(c))
    .filter(Boolean);

  // Also accept primary artist if canonical is "Artist A & Artist B"
  const splitParts = String(canonical || '')
    .split(/\s*(?:&|,|\band\b|\bfeat\.?\b|\bft\.?\b|\bx\b)\s*/i)
    .map((s) => normalizeMusicText(s))
    .filter((s) => s.length >= 3);
  if (splitParts.length > 1) {
    candidates.push(splitParts[0]);
  }

  for (const cand of candidates) {
    if (g === cand) return true;
    // Direct spaceless match (e.g. "acdc" == "ac dc", "sexyback" == "sexy back")
    const gCompact = g.replace(/\s+/g, '');
    const cCompact = cand.replace(/\s+/g, '');
    if (gCompact === cCompact) return true;

    const maxLen = Math.max(g.length, cand.length);
    const maxDist = allowedTypos(maxLen);
    if (Math.abs(g.length - cand.length) <= maxDist + 1) {
      if (levenshtein(g, cand) <= maxDist) return true;
      if (levenshtein(gCompact, cCompact) <= maxDist) return true;
    }

    // Handle trailing plural 's' missing/added on short words (e.g. "beatle" vs "beatles")
    if (gCompact.length >= 4 && (`${gCompact}s` === cCompact || gCompact === `${cCompact}s`)) {
      return true;
    }
  }

  return false;
}

/**
 * Joel's rule: +1 bonus token ONLY when BOTH artist AND title match (with fuzzy typo tolerance).
 */
export function evaluateArtistTitleBonus(guessArtist, guessTitle, track) {
  const artistOk = isFuzzyFieldMatch(guessArtist, track.artist, track.artistAliases);
  const titleOk = isFuzzyFieldMatch(guessTitle, track.title, track.titleAliases);
  return {
    artistOk,
    titleOk,
    bothOk: artistOk && titleOk,
  };
}
