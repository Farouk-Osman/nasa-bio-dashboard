import dbConnect from "../../../utils/dbConnect";
import Publication from "../../../backend/models/Publication";

export default async function handler(req, res) {
  await dbConnect();
  try {
    const total = await Publication.countDocuments();
    const withSummary = await Publication.countDocuments({ summary: { $exists: true, $ne: "" } });
    const withEmbedding = await Publication.countDocuments({ embedding: { $exists: true, $not: { $size: 0 } } });
    res.json({ total, withSummary, withEmbedding, missingEmbedding: total - withEmbedding });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
}
