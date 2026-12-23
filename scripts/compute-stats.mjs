import { pathToFileURL } from 'node:url';

const RANK_LADDER = [
  'newbie',
  'pupil',
  'specialist',
  'expert',
  'candidate master',
  'master',
  'international master',
  'grandmaster',
  'international grandmaster',
  'legendary grandmaster',
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function titleCase(str) {
  if (!str) return '';
  return str
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ');
}

function getNextRank(rank) {
  const normalized = (rank || 'newbie').toLowerCase();
  const idx = RANK_LADDER.indexOf(normalized);
  if (idx === -1) return 'Pupil';
  if (idx >= RANK_LADDER.length - 1) return titleCase(RANK_LADDER[idx]);
  return titleCase(RANK_LADDER[idx + 1]);
}

function roundDisplay(n) {
  if (n < 10) return String(n);
  return `${Math.floor(n / 5) * 5}+`;
}

async function fetchJsonWithRetry(url, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'PortfolioStatsUpdater/1.0' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${url}`);
      }
      const data = await res.json();
      if (data.status !== 'OK') {
        throw new Error(`Codeforces API error for ${url}: ${data.comment || data.status}`);
      }
      return data.result;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await sleep(2100);
      }
    }
  }
  throw lastError;
}

export async function computeStats(handle = 'insaneNischay') {
  const encoded = encodeURIComponent(handle);

  const userInfoArr = await fetchJsonWithRetry(
    `https://codeforces.com/api/user.info?handles=${encoded}`
  );
  if (!Array.isArray(userInfoArr) || userInfoArr.length === 0) {
    throw new Error(`No user.info returned for ${handle}`);
  }
  const userInfo = userInfoArr[0];

  await sleep(2100);
  const userRating = await fetchJsonWithRetry(
    `https://codeforces.com/api/user.rating?handle=${encoded}`
  );

  await sleep(2100);
  const userStatus = await fetchJsonWithRetry(
    `https://codeforces.com/api/user.status?handle=${encoded}`
  );

  const rating = userInfo.rating ?? 0;
  const maxRating = userInfo.maxRating ?? 0;
  const rank = titleCase(userInfo.rank || 'newbie');
  const maxRank = titleCase(userInfo.maxRank || 'newbie');
  const nextRank = getNextRank(userInfo.rank);
  const goal = `Goal: ${nextRank}`;

  const contests = Array.isArray(userRating) ? userRating.length : 0;
  const bestRank =
    contests > 0 ? Math.min(...userRating.map((c) => c.rank)) : null;
  const biggestGain =
    contests > 0
      ? Math.max(...userRating.map((c) => c.newRating - c.oldRating))
      : null;

  const nowSec = Math.floor(Date.now() / 1000);
  const daySec = 86400;
  const problems = new Map();
  const activeDays30dSet = new Set();

  for (const sub of userStatus) {
    if (sub.verdict !== 'OK') continue;
    const prob = sub.problem || {};
    const cid = prob.contestId;
    const idx = prob.index;
    if (cid === undefined || cid === null || idx === undefined || idx === null) continue;

    const ts = sub.creationTimeSeconds || 0;
    if (nowSec - ts <= 30 * daySec) {
      const dateStr = new Date(ts * 1000).toISOString().slice(0, 10);
      activeDays30dSet.add(dateStr);
    }

    const pid = `${cid}-${idx}`;
    const existing = problems.get(pid);
    if (!existing) {
      problems.set(pid, {
        contestId: cid,
        index: idx,
        name: prob.name,
        rating: prob.rating ?? null,
        tags: Array.isArray(prob.tags) ? prob.tags : [],
        earliestTs: ts,
      });
    } else if (ts < existing.earliestTs) {
      existing.earliestTs = ts;
    }
  }

  const allProblems = Array.from(problems.values());
  const totalSolved = allProblems.length;
  const totalSolvedDisplay = roundDisplay(totalSolved);

  const topicDefs = [
    { key: 'bitwise', label: 'Math, Number Theory & Bitmasks', tags: new Set(['bitmasks', 'math', 'number theory']) },
    { key: 'twopointers', label: 'Prefix Sums & Two Pointers', tags: new Set(['two pointers']) },
    { key: 'greedy', label: 'Greedy & Constructive', tags: new Set(['greedy', 'constructive algorithms']) },
    { key: 'dp', label: 'Dynamic Programming', tags: new Set(['dp']) },
    { key: 'bsearch', label: 'Binary Search & Sliding Window', tags: new Set(['binary search']) },
  ];

  const topicCounts = topicDefs.map((def) => {
    const count = allProblems.filter((p) => p.tags.some((t) => def.tags.has(t))).length;
    return {
      key: def.key,
      label: def.label,
      count,
      display: roundDisplay(count),
    };
  });

  let b800 = 0;
  let b900 = 0;
  let b1200 = 0;
  let b1500 = 0;
  for (const p of allProblems) {
    if (p.rating === null || p.rating === undefined) continue;
    if (p.rating <= 800) b800++;
    else if (p.rating <= 1100) b900++;
    else if (p.rating <= 1400) b1200++;
    else b1500++;
  }

  const ratingBands = [
    { label: '≤800', count: b800, display: roundDisplay(b800) },
    { label: '900–1100', count: b900, display: roundDisplay(b900) },
    { label: '1200–1400', count: b1200, display: roundDisplay(b1200) },
    { label: '1500+', count: b1500, display: roundDisplay(b1500) },
  ];

  const solved30d = allProblems.filter((p) => nowSec - p.earliestTs <= 30 * daySec).length;
  const solved90d = allProblems.filter((p) => nowSec - p.earliestTs <= 90 * daySec).length;
  const activeDays30d = activeDays30dSet.size;
  const isDailyActive = activeDays30d >= 20;

  const tagCounts60d = new Map();
  for (const p of allProblems) {
    if (nowSec - p.earliestTs <= 60 * daySec) {
      for (const t of p.tags) {
        tagCounts60d.set(t, (tagCounts60d.get(t) || 0) + 1);
      }
    }
  }
  const focusTags = Array.from(tagCounts60d.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([tag, count60d]) => ({ tag, count60d }));

  const rated = allProblems.filter((p) => p.rating !== null && p.rating !== undefined);
  rated.sort((a, b) => b.rating - a.rating || b.earliestTs - a.earliestTs);
  const hardest = rated[0] || null;
  const hardestProblem = hardest
    ? {
        contestId: hardest.contestId,
        index: hardest.index,
        name: hardest.name,
        rating: hardest.rating,
        mainTag: hardest.tags[0] || null,
      }
    : null;

  const candidateTags = [
    'graphs',
    'dfs and similar',
    'data structures',
    'strings',
    'trees',
    'sortings',
    'implementation',
    'dsu',
  ];
  const candCounts = candidateTags.map((tag) => ({
    tag,
    count: allProblems.filter((p) => p.tags.includes(tag)).length,
  }));
  candCounts.sort((a, b) => a.count - b.count || a.tag.localeCompare(b.tag));
  const nextUpTags = candCounts.slice(0, 2).map((c) => c.tag);

  return {
    handle,
    profileUrl: `https://codeforces.com/profile/${handle}`,
    rating,
    maxRating,
    rank,
    maxRank,
    nextRank,
    goal,
    contests,
    bestRank,
    biggestGain,
    totalSolved,
    totalSolvedDisplay,
    solved30d,
    solved30dDisplay: roundDisplay(solved30d),
    solved90d,
    solved90dDisplay: roundDisplay(solved90d),
    activeDays30d,
    isDailyActive,
    topicCounts,
    ratingBands,
    focusTags,
    nextUpTags,
    hardestProblem,
    hackathonsCount: 1,
    updatedAt: new Date().toISOString(),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const handle = process.argv[2] || 'insaneNischay';
  computeStats(handle)
    .then((stats) => {
      console.log(JSON.stringify(stats, null, 2));
    })
    .catch((err) => {
      console.error('Failed to compute Codeforces stats:', err.message);
      process.exit(1);
    });
}
