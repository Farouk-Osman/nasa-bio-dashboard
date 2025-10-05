import dbConnect from '../../utils/dbConnect';
import Publication from '../../backend/models/Publication';

export default async function handler(req,res){
  await dbConnect();
  try {
    const pipeline = [
      { $match: { topic: { $ne: null } } },
      { $group: { _id: { topic: '$topic', label: '$topicLabel' }, count: { $sum: 1 } } },
      { $project: { _id:0, topic: '$_id.topic', topicLabel: '$_id.label', count:1 } },
      { $sort: { count: -1 } }
    ];
    const data = await Publication.aggregate(pipeline);
    res.json(data);
  } catch(e){
    console.error('[topics] error', e);
    res.status(500).json({ error: 'Server error'});
  }
}
