import dbConnect from '../../utils/dbConnect';
import Publication from '../../backend/models/Publication';

// GET /api/focusKeywords?limit=30
export default async function handler(req,res){
  try {
    await dbConnect();
    const limit = Math.min(200, parseInt(req.query.limit||'30',10) || 30);
    const pipeline = [
      { $match: { focusKeywords: { $exists: true, $ne: [] } } },
      { $unwind: '$focusKeywords' },
      { $group: { _id: { $toLower: '$focusKeywords' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
      { $project: { _id:0, keyword: '$_id', count:1 } }
    ];
    const data = await Publication.aggregate(pipeline);
    res.json(data);
  } catch(e){
    console.error('[focusKeywords] error', e);
    res.status(500).json({ error: 'Server error' });
  }
}
