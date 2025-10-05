import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  try {
    const file = path.join(process.cwd(), 'graph.json');
    if (!fs.existsSync(file)) return res.status(404).json({ error: 'Graph not built yet' });
    const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
}
