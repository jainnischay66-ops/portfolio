/**
 * Single Source of Truth for Codeforces & Portfolio Stats
 * 1. Renders instantly from the bundled snapshot (matching data/stats.json).
 * 2. Background-fetches data/stats.json and /api/cf-stats; updates in place if newer.
 * 3. Silently keeps bundled values on any fetch failure (never shows 0/NaN/error).
 */
window.PORTFOLIO_STATS = {
  handle: 'insaneNischay',
  profileUrl: 'https://codeforces.com/profile/insaneNischay',
  rating: 1157,
  maxRating: 1227,
  rank: 'Newbie',
  maxRank: 'Pupil',
  nextRank: 'Pupil',
  goal: 'Goal: Pupil',
  contests: 11,
  bestRank: 1648,
  biggestGain: 428,
  totalSolved: 345,
  totalSolvedDisplay: '345+',
  solved30d: 119,
  solved30dDisplay: '115+',
  solved90d: 342,
  solved90dDisplay: '340+',
  activeDays30d: 28,
  isDailyActive: true,
  topicCounts: [
    { key: 'bitwise', label: 'Bitwise & Number Theory', count: 159, display: '155+' },
    { key: 'twopointers', label: 'Prefix Sums & Two Pointers', count: 4, display: '4' },
    { key: 'greedy', label: 'Greedy & Constructive', count: 117, display: '115+' },
    { key: 'dp', label: 'Dynamic Programming', count: 12, display: '10+' },
    { key: 'bsearch', label: 'Binary Search & Sliding Window', count: 6, display: '6' }
  ],
  ratingBands: [
    { label: '≤800', count: 122, display: '120+' },
    { label: '900–1100', count: 169, display: '165+' },
    { label: '1200–1400', count: 26, display: '25+' },
    { label: '1500+', count: 12, display: '10+' }
  ],
  focusTags: [
    { tag: 'implementation', count60d: 145 },
    { tag: 'math', count60d: 123 },
    { tag: 'greedy', count60d: 81 }
  ],
  nextUpTags: ['trees', 'dsu'],
  hardestProblem: {
    contestId: 20,
    index: 'B',
    name: 'Equation',
    rating: 2000,
    mainTag: 'math'
  },
  hackathonsCount: 1,
  updatedAt: '2026-12-14T11:56:38.265Z'
};

window.loadLivePortfolioStats = async function (onUpdate) {
  function isValidStats(s) {
    return (
      s &&
      typeof s.totalSolved === 'number' &&
      Number.isFinite(s.totalSolved) &&
      s.totalSolved > 0 &&
      typeof s.rating === 'number' &&
      Number.isFinite(s.rating) &&
      Array.isArray(s.topicCounts) &&
      typeof s.updatedAt === 'string'
    );
  }

  function isNewer(incoming, current) {
    const tIn = Date.parse(incoming.updatedAt);
    const tCur = Date.parse(current.updatedAt);
    if (Number.isNaN(tIn)) return false;
    if (Number.isNaN(tCur)) return true;
    return tIn > tCur;
  }

  for (const url of ['./data/stats.json', '/api/cf-stats']) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) continue;
      const data = await res.json();
      if (isValidStats(data) && isNewer(data, window.PORTFOLIO_STATS)) {
        window.PORTFOLIO_STATS = data;
        if (typeof onUpdate === 'function') onUpdate(data);
      }
    } catch {
      // Keep bundled snapshot silently on network/endpoint errors
    }
  }
};
