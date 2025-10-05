import dbConnect from "../../../utils/dbConnect";
import Publication from "../../../backend/models/Publication";

export default async function handler(req, res) {
  await dbConnect();
  try {
    const pipeline = [
      { $match: { year: { $exists: true, $ne: null } } },
      { $group: { _id: "$year", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ];
    const yearly = await Publication.aggregate(pipeline);
    // Very simple term frequency from titles (could be improved later)
    const docs = await Publication.find({}, { title: 1 }).limit(1000);
    const freq = {};
    const stop = new Set(["the","and","of","in","to","for","a","on","with","by","an","via","from","at","is"]);
    docs.forEach(d => {
      (d.title || "").toLowerCase().split(/[^a-z0-9]+/).forEach(w=>{
        if (w && w.length>2 && !stop.has(w)) freq[w]=(freq[w]||0)+1;
      });
    });
    const topTerms = Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,25).map(([term,count])=>({term,count}));
    res.json({ yearly, topTerms });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
}
