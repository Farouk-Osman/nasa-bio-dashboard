/**
 * Check Training Quality
 * Displays statistics about the trained model
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dbConnect from '../../utils/dbConnect.js';
import Publication from '../models/Publication.js';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

async function checkQuality() {
  console.log('\n📊 AI Model Quality Check\n');
  console.log('═══════════════════════════════════════════════════════════');
  
  try {
    await dbConnect();

    const total = await Publication.countDocuments();
    const withEmbedding = await Publication.countDocuments({ 
      embedding: { $exists: true, $ne: null, $ne: [] }
    });
    const withCluster = await Publication.countDocuments({ 
      topic: { $exists: true, $ne: null, $gte: 0 }
    });
    const withTopicLabel = await Publication.countDocuments({ 
      topicLabel: { $exists: true, $ne: null, $ne: '' }
    });
    const withSummary = await Publication.countDocuments({ 
      enhancedSummary: { $exists: true, $ne: null, $ne: '' }
    });
    const withKeywords = await Publication.countDocuments({ 
      focusKeywords: { $exists: true, $ne: [], $type: 'array' }
    });

    // Provider distribution
    const providers = await Publication.aggregate([
      { $match: { 'embeddingMetadata.provider': { $exists: true } } },
      { $group: { _id: '$embeddingMetadata.provider', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Cluster distribution
    const clusters = await Publication.aggregate([
      { $match: { topic: { $exists: true, $gte: 0 } } },
      { $group: { _id: '$topic', count: { $sum: 1 }, label: { $first: '$topicLabel' } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    console.log('\n📈 Coverage Statistics:');
    console.log(`   Total Publications: ${total}`);
    console.log(`   With Embeddings: ${withEmbedding} (${(withEmbedding/total*100).toFixed(1)}%)`);
    console.log(`   With Clustering: ${withCluster} (${(withCluster/total*100).toFixed(1)}%)`);
    console.log(`   With Topic Labels: ${withTopicLabel} (${(withTopicLabel/total*100).toFixed(1)}%)`);
    console.log(`   With AI Summaries: ${withSummary} (${(withSummary/total*100).toFixed(1)}%)`);
    console.log(`   With Keywords: ${withKeywords} (${(withKeywords/total*100).toFixed(1)}%)`);

    console.log('\n🔧 Embedding Providers:');
    providers.forEach(p => {
      const pct = (p.count/total*100).toFixed(1);
      console.log(`   ${p._id}: ${p.count} (${pct}%)`);
    });

    console.log('\n🎯 Top 10 Clusters:');
    clusters.forEach((c, i) => {
      const pct = (c.count/total*100).toFixed(1);
      const label = c.label || 'Unlabeled';
      console.log(`   ${i+1}. Cluster ${c._id} (${label}): ${c.count} pubs (${pct}%)`);
    });

    // Sample keywords
    const samplePubs = await Publication.find({ 
      focusKeywords: { $exists: true, $ne: [] }
    }).limit(5).select('title focusKeywords');

    console.log('\n🔑 Sample Keywords:');
    samplePubs.forEach(pub => {
      const title = pub.title.substring(0, 60);
      const keywords = pub.focusKeywords.slice(0, 5).join(', ');
      console.log(`   "${title}..."\n   → ${keywords}\n`);
    });

    console.log('═══════════════════════════════════════════════════════════\n');

    // Overall quality score
    const qualityScore = (
      (withEmbedding/total * 30) +
      (withCluster/total * 20) +
      (withTopicLabel/total * 20) +
      (withSummary/total * 15) +
      (withKeywords/total * 15)
    );

    console.log(`🎓 Overall Quality Score: ${qualityScore.toFixed(1)}%`);
    
    if (qualityScore >= 90) {
      console.log('✅ Excellent! Model is production-ready\n');
    } else if (qualityScore >= 70) {
      console.log('⚠️  Good, but could use improvement\n');
    } else {
      console.log('❌ Needs retraining\n');
    }

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

checkQuality()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ Failed:', err);
    process.exit(1);
  });
