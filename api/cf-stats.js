module.exports = async function handler(req, res) {
  try {
    const { computeStats } = await import('../scripts/compute-stats.mjs');
    const handle = (req.query && req.query.handle) || 'insaneNischay';
    const stats = await computeStats(handle);

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json(stats);
  } catch (err) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(503).json({
      error: 'Unable to fetch live Codeforces stats at this time.',
    });
  }
};
