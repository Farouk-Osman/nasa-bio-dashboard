import dbConnect from "../../../utils/dbConnect";
import Publication from "../../../backend/models/Publication";
import { cacheStats } from "../../../services/hybridSearch";

// Cache overview data for 5 minutes
let cachedData = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export default async function handler(req, res) {
  try {
    // Return cached data if fresh
    const now = Date.now();
    if (cachedData && (now - cacheTime) < CACHE_TTL) {
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.json(cachedData);
    }

    await dbConnect();
    const total = await Publication.countDocuments({});
    const withEmbedding = await Publication.countDocuments({ embedding: { $exists: true, $ne: [] } });
    const withCategories = await Publication.countDocuments({ categories: { $exists: true, $ne: [] } });
    const withTopic = await Publication.countDocuments({ topic: { $exists: true } });
    const summariesAgg = await Publication.aggregate([
      { $match: { summary: { $exists: true, $ne: '' } } },
      { $project: { len: { $strLenCP: '$summary' } } },
      { $group: { _id: null, avgLen: { $avg: '$len' }, count: { $sum: 1 } } }
    ]);
    const avgSummaryLength = summariesAgg[0]?.avgLen ? Math.round(summariesAgg[0].avgLen) : null;
    const summariesCount = summariesAgg[0]?.count || 0;
    const providerAgg = await Publication.aggregate([
      { $group: { _id: '$summaryMeta.provider', count: { $sum: 1 } } }
    ]);
    const enhancedCount = await Publication.countDocuments({ enhancedSummary: { $exists: true, $ne: '' } });
    const focusKwCount = await Publication.countDocuments({ focusKeywords: { $exists: true, $ne: [] } });
    const topicsAgg = await Publication.aggregate([
      { $match: { topic: { $exists: true } } },
      { $group: { _id: '$topic', label: { $first: '$topicLabel' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const embeddingCoverage = total ? Number(((withEmbedding / total) * 100).toFixed(1)) : 0;
    const summaryCoverage = total ? Number(((summariesCount / total) * 100).toFixed(1)) : 0;
    const clusters = topicsAgg.length;
    
    const result = {
      counts: { total, withEmbedding, withCategories, withTopic, summaries: summariesCount },
      totalPublications: total,
      embeddingCoverage,
      summaryCoverage,
      avgSummaryLength,
      clusters,
      summaryProviders: providerAgg.map(p => ({ provider: p._id || 'unknown', count: p.count })),
      topics: topicsAgg.map(t => ({ topic: t._id, label: t.label, count: t.count })),
      cache: cacheStats ? cacheStats() : null,
      enhanced: {
        enhancedSummaryCoverage: total ? Number(((enhancedCount/total)*100).toFixed(1)) : 0,
        focusKeywordsCoverage: total ? Number(((focusKwCount/total)*100).toFixed(1)) : 0
      }
    };
    
    // Update cache
    cachedData = result;
    cacheTime = now;
    
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.json(result);
  } catch (e) {
    console.error('[overview] error', e);
    res.status(500).json({ error: 'Server error' });
  }
}
