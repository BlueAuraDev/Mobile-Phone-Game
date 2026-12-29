/**
 * progress.js — local campaign save: stars, lives, unlocks, tools.
 * Pure helpers. Persistence lives in the platform storage module.
 */

export const MAX_LIVES = 5;
export const LIFE_MS = 8 * 60 * 1000;

export const UNLOCKS = [
  { stars: 0, id: 'palette-meadow', type: 'palette', name: 'Meadow' },
  { stars: 0, id: 'skin-classic', type: 'skin', name: 'Classic blooms' },
  { stars: 6, id: 'palette-orchard', type: 'palette', name: 'Orchard' },
  { stars: 12, id: 'skin-dew', type: 'skin', name: 'Dew drops' },
  { stars: 15, id: 'tool-shears', type: 'tool', name: 'Shears' },
  { stars: 24, id: 'palette-glass', type: 'palette', name: 'Greenhouse' },
  { stars: 36, id: 'skin-moon', type: 'skin', name: 'Moon petals' },
  { stars: 48, id: 'tool-shuffle', type: 'tool', name: 'Garden breeze' },
  { stars: 54, id: 'palette-night', type: 'palette', name: 'Moonlit' },
  { stars: 72, id: 'skin-gold', type: 'skin', name: 'Gold edge' },
  { stars: 90, id: 'palette-bloom', type: 'palette', name: 'Full Bloom' },
];

export function defaultProgress() {
  return {
    version: 2,
    stars: {},
    unlockedLevel: 1,
    lives: MAX_LIVES,
    lifeAt: 0,
    tools: { can: 2, shears: 0, shuffle: 0 },
    palette: 'meadow',
    skin: 'classic',
    daily: null,
    endlessBest: 0,
    tutorialDone: false,
    seenIntro: {},
    totalClears: 0,
  };
}

export function totalStars(progress) {
  let n = 0;
  for (const v of Object.values(progress.stars || {})) n += v | 0;
  return n;
}

export function unlockedIds(progress) {
  const stars = totalStars(progress);
  return UNLOCKS.filter((u) => stars >= u.stars).map((u) => u.id);
}

export function newlyUnlocked(beforeStars, afterStars) {
  return UNLOCKS.filter((u) => beforeStars < u.stars && afterStars >= u.stars);
}

/** Apply elapsed time to lives. `now` is ms. */
export function refillLives(progress, now) {
  const p = { ...progress, tools: { ...progress.tools } };
  if (p.lives >= MAX_LIVES) {
    p.lives = MAX_LIVES;
    p.lifeAt = 0;
    return p;
  }
  if (!p.lifeAt) p.lifeAt = now;
  const gained = Math.floor((now - p.lifeAt) / LIFE_MS);
  if (gained > 0) {
    p.lives = Math.min(MAX_LIVES, p.lives + gained);
    p.lifeAt = p.lives >= MAX_LIVES ? 0 : p.lifeAt + gained * LIFE_MS;
  }
  return p;
}

export function msToNextLife(progress, now) {
  if (progress.lives >= MAX_LIVES || !progress.lifeAt) return 0;
  const elapsed = now - progress.lifeAt;
  return Math.max(0, LIFE_MS - (elapsed % LIFE_MS));
}

export function spendLife(progress, now) {
  const p = refillLives(progress, now);
  if (p.lives <= 0) return p;
  p.lives -= 1;
  if (!p.lifeAt) p.lifeAt = now;
  return p;
}

export function recordWin(progress, levelId, stars) {
  const p = {
    ...progress,
    stars: { ...progress.stars },
    tools: { ...progress.tools },
    seenIntro: { ...progress.seenIntro },
  };
  const prev = p.stars[levelId] || 0;
  if (stars > prev) p.stars[levelId] = stars;
  if (typeof levelId === 'number' && levelId >= p.unlockedLevel) {
    p.unlockedLevel = Math.min(36, levelId + 1);
  }
  // A clear always restocks one watering can, capped.
  p.tools.can = Math.min(5, (p.tools.can || 0) + 1);
  const starCount = totalStars(p);
  if (starCount >= 15) p.tools.shears = Math.min(5, (p.tools.shears || 0) + (stars === 3 ? 1 : 0));
  if (starCount >= 48 && stars >= 2) p.tools.shuffle = Math.min(3, (p.tools.shuffle || 0) + 1);
  if (levelId === 1) p.tutorialDone = true;
  return p;
}

export function canPlayLevel(progress, levelId) {
  return levelId >= 1 && levelId <= progress.unlockedLevel;
}

export function dailyUnlocked(progress) {
  return (progress.unlockedLevel || 1) > 3 || (progress.stars && progress.stars[3]);
}

export function endlessUnlocked(progress) {
  return (progress.unlockedLevel || 1) > 6 || (progress.stars && progress.stars[6]);
}

export function repairProgress(raw) {
  const base = defaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  const p = { ...base, ...raw, stars: { ...(raw.stars || {}) }, tools: { ...base.tools, ...(raw.tools || {}) } };
  p.unlockedLevel = Math.max(1, Math.min(36, p.unlockedLevel | 0 || 1));
  p.lives = Math.max(0, Math.min(MAX_LIVES, p.lives | 0));
  p.endlessBest = Math.max(0, p.endlessBest | 0);
  return p;
}
