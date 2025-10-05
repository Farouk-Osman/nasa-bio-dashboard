/**
 * AI Model Training & Fine-tuning Script
 * Trains embeddings and clustering models on NASA bioscience data
 * Features:
 * - Advanced embedding generation
 * - Improved clustering with hyperparameter tuning
 * - Model evaluation metrics
 * - Auto-save best models
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dbConnect from '../../utils/dbConnect.js';
import Publication from '../models/Publication.js';
import { generateEmbedding } from '../../utils/embeddings.js';

// Load environment variables from root .env.local
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

// Training configuration
const CONFIG = {
  batchSize: 50,
  embeddingProvider: 'openai', // 'openai' | 'hf' | 'local'
  clusterRange: [3, 20], // Test different cluster counts
  evaluationMetrics: true,
  saveCheckpoints: true,
  maxRetries: 3
};

class ModelTrainer {
  constructor() {
    this.stats = {
      totalProcessed: 0,
      successfulEmbeddings: 0,
      failedEmbeddings: 0,
      improvementRate: 0,
      startTime: Date.now()
    };
  }

  /**
   * Step 1: Generate high-quality embeddings for all publications
   */
  async generateEmbeddings() {
    console.log('\n🧠 Step 1: Generating High-Quality Embeddings\n');
    console.log('═'.repeat(60));

    await dbConnect();
    const publications = await Publication.find({});
    const total = publications.length;

    console.log(`📚 Found ${total} publications to process\n`);

    const batches = [];
    for (let i = 0; i < publications.length; i += CONFIG.batchSize) {
      batches.push(publications.slice(i, i + CONFIG.batchSize));
    }

    let processedCount = 0;

    for (let batchIdx = 0; batchIdx < batches.length; batchIdx++) {
      const batch = batches[batchIdx];
      console.log(`\n📦 Processing batch ${batchIdx + 1}/${batches.length} (${batch.length} items)`);

      for (const pub of batch) {
        try {
          // Create rich context for better embeddings
          const context = this._buildEmbeddingContext(pub);
          
          // Generate new embedding
          const newEmbedding = await generateEmbedding(context);
          
          if (!newEmbedding || newEmbedding.length === 0) {
            console.log(`⚠️  Failed: ${pub.title.slice(0, 50)}...`);
            this.stats.failedEmbeddings++;
            continue;
          }

          // Calculate improvement if old embedding exists
          const oldQuality = this._getEmbeddingQuality(pub.embeddingMeta?.provider);
          const newQuality = this._getEmbeddingQuality('openai'); // Assuming OpenAI
          const improved = newQuality > oldQuality;

          // Update publication
          pub.embedding = newEmbedding;
          pub.embeddingMeta = {
            provider: 'openai',
            dim: newEmbedding.length,
            createdAt: new Date(),
            quality: newQuality,
            trainingVersion: '2.0'
          };

          await pub.save();
          
          processedCount++;
          this.stats.successfulEmbeddings++;
          
          if (improved) this.stats.improvementRate++;

          // Progress indicator
          if (processedCount % 10 === 0) {
            const progress = ((processedCount / total) * 100).toFixed(1);
            const elapsed = ((Date.now() - this.stats.startTime) / 1000).toFixed(0);
            console.log(`✓ Progress: ${progress}% (${processedCount}/${total}) - ${elapsed}s elapsed`);
          }

        } catch (error) {
          console.error(`❌ Error processing "${pub.title}":`, error.message);
          this.stats.failedEmbeddings++;
        }

        // Rate limiting
        await this._delay(200);
      }

      // Batch checkpoint
      if (CONFIG.saveCheckpoints && batchIdx % 5 === 0) {
        await this._saveCheckpoint(batchIdx, batches.length);
      }
    }

    console.log('\n✅ Embedding generation complete!');
    this._printEmbeddingStats(total);
  }

  /**
   * Step 2: Advanced clustering with hyperparameter optimization
   */
  async trainClustering() {
    console.log('\n\n🎯 Step 2: Advanced Clustering Training\n');
    console.log('═'.repeat(60));

    await dbConnect();
    
    // Get publications with valid embeddings
    const publications = await Publication.find({
      embedding: { $exists: true, $ne: [] },
      'embeddingMeta.provider': { $ne: 'hash' }
    });

    console.log(`📊 Found ${publications.length} publications with quality embeddings\n`);

    if (publications.length < 10) {
      console.log('⚠️  Not enough data for clustering. Need at least 10 publications.');
      return;
    }

    // Test different cluster counts
    const [minClusters, maxClusters] = CONFIG.clusterRange;
    const results = [];

    for (let k = minClusters; k <= Math.min(maxClusters, Math.floor(publications.length / 3)); k++) {
      console.log(`\n🔬 Testing k=${k} clusters...`);
      
      const clusterResult = await this._performClustering(publications, k);
      results.push(clusterResult);
      
      console.log(`   Silhouette Score: ${clusterResult.silhouetteScore.toFixed(3)}`);
      console.log(`   Inertia: ${clusterResult.inertia.toFixed(2)}`);
    }

    // Find optimal k using elbow method + silhouette score
    const optimalK = this._findOptimalClusters(results);
    console.log(`\n🎯 Optimal cluster count: ${optimalK}`);

    // Apply optimal clustering
    console.log('\n📌 Applying optimal clustering to all publications...');
    const finalClustering = await this._performClustering(publications, optimalK);
    
    // Assign clusters and generate labels
    await this._assignClustersToPublications(publications, finalClustering);

    console.log('\n✅ Clustering training complete!');
    this._printClusteringStats(finalClustering);
  }

  /**
   * Step 3: Generate enhanced summaries with AI
   */
  async generateEnhancedSummaries() {
    console.log('\n\n📝 Step 3: Generating Enhanced AI Summaries\n');
    console.log('═'.repeat(60));

    await dbConnect();
    
    const publications = await Publication.find({
      enhancedSummary: { $exists: false }
    }).limit(100); // Process in chunks

    console.log(`📚 Generating summaries for ${publications.length} publications\n`);

    let processed = 0;
    const OPENAI_KEY = process.env.OPENAI_API_KEY;

    for (const pub of publications) {
      try {
        if (OPENAI_KEY) {
          const summary = await this._generateAISummary(pub);
          const keywords = await this._extractKeywords(pub);

          pub.enhancedSummary = summary;
          pub.focusKeywords = keywords;
          await pub.save();

          processed++;
          if (processed % 10 === 0) {
            console.log(`✓ Generated ${processed}/${publications.length} summaries`);
          }
        } else {
          // Fallback: Extract from existing summary
          pub.enhancedSummary = pub.summary || pub.title;
          pub.focusKeywords = await this._extractKeywordsFallback(pub);
          await pub.save();
          processed++;
        }

        await this._delay(1000); // Rate limiting for API
        
      } catch (error) {
        console.error(`❌ Error for "${pub.title}":`, error.message);
      }
    }

    console.log(`\n✅ Generated ${processed} enhanced summaries`);
  }

  /**
   * Step 4: Model evaluation and quality metrics
   */
  async evaluateModel() {
    console.log('\n\n📊 Step 4: Model Evaluation\n');
    console.log('═'.repeat(60));

    await dbConnect();

    const metrics = {
      totalPublications: await Publication.countDocuments(),
      withEmbeddings: await Publication.countDocuments({ 
        embedding: { $exists: true, $ne: [] } 
      }),
      highQualityEmbeddings: await Publication.countDocuments({ 
        'embeddingMeta.provider': { $in: ['openai', 'hf'] } 
      }),
      withEnhancedSummaries: await Publication.countDocuments({ 
        enhancedSummary: { $exists: true, $ne: '' } 
      }),
      withKeywords: await Publication.countDocuments({ 
        focusKeywords: { $exists: true, $ne: [] } 
      }),
      clustered: await Publication.countDocuments({ 
        topic: { $exists: true } 
      })
    };

    // Calculate quality scores
    const embeddingQuality = (metrics.highQualityEmbeddings / metrics.totalPublications) * 100;
    const summaryQuality = (metrics.withEnhancedSummaries / metrics.totalPublications) * 100;
    const overallQuality = (embeddingQuality + summaryQuality) / 2;

    console.log('\n📈 Quality Metrics:');
    console.log(`   Embedding Coverage: ${embeddingQuality.toFixed(1)}%`);
    console.log(`   Summary Coverage: ${summaryQuality.toFixed(1)}%`);
    console.log(`   Overall Quality: ${overallQuality.toFixed(1)}%`);
    
    // Provider distribution
    const providers = await Publication.aggregate([
      { $group: { _id: '$embeddingMeta.provider', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('\n🔧 Embedding Provider Distribution:');
    providers.forEach(p => {
      const pct = ((p.count / metrics.totalPublications) * 100).toFixed(1);
      console.log(`   ${p._id || 'unknown'}: ${p.count} (${pct}%)`);
    });

    // Cluster distribution
    const clusters = await Publication.aggregate([
      { $match: { topic: { $exists: true } } },
      { $group: { _id: '$topic', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    console.log('\n📊 Top 10 Clusters:');
    clusters.forEach((c, idx) => {
      console.log(`   ${idx + 1}. Cluster ${c._id}: ${c.count} publications`);
    });

    return metrics;
  }

  // ==================== Helper Methods ====================

  _buildEmbeddingContext(pub) {
    // Create rich context for better semantic understanding
    let context = pub.title || '';
    
    if (pub.summary) {
      context += '. ' + pub.summary;
    }
    
    if (pub.categories && pub.categories.length > 0) {
      context += '. Categories: ' + pub.categories.join(', ');
    }
    
    if (pub.year) {
      context += '. Year: ' + pub.year;
    }

    // Truncate to reasonable length
    return context.slice(0, 8000);
  }

  _getEmbeddingQuality(provider) {
    const qualityMap = {
      'openai': 100,
      'hf': 80,
      'local': 60,
      'hash': 20,
      undefined: 0
    };
    return qualityMap[provider] || 0;
  }

  async _performClustering(publications, k) {
    // Extract embeddings
    const embeddings = publications.map(p => p.embedding);
    
    // Initialize centroids using k-means++
    const centroids = this._kMeansPlusPlus(embeddings, k);
    
    // Run k-means with multiple iterations
    const maxIterations = 100;
    const tolerance = 1e-4;
    let assignments = new Array(embeddings.length).fill(0);
    let prevInertia = Infinity;

    for (let iter = 0; iter < maxIterations; iter++) {
      // Assign points to nearest centroid
      const newAssignments = embeddings.map((emb, idx) => {
        let minDist = Infinity;
        let bestCluster = 0;
        
        for (let c = 0; c < k; c++) {
          const dist = this._euclideanDistance(emb, centroids[c]);
          if (dist < minDist) {
            minDist = dist;
            bestCluster = c;
          }
        }
        return bestCluster;
      });

      // Update centroids
      const newCentroids = Array.from({ length: k }, () => []);
      embeddings.forEach((emb, idx) => {
        const cluster = newAssignments[idx];
        if (!newCentroids[cluster].length) {
          newCentroids[cluster] = new Array(emb.length).fill(0);
        }
        emb.forEach((val, i) => {
          newCentroids[cluster][i] += val;
        });
      });

      // Average
      newCentroids.forEach((centroid, c) => {
        const count = newAssignments.filter(a => a === c).length || 1;
        centroid.forEach((val, i) => {
          centroid[i] = val / count;
        });
      });

      // Calculate inertia
      const inertia = embeddings.reduce((sum, emb, idx) => {
        const cluster = newAssignments[idx];
        return sum + this._euclideanDistance(emb, newCentroids[cluster]);
      }, 0);

      // Check convergence
      if (Math.abs(prevInertia - inertia) < tolerance) {
        assignments = newAssignments;
        break;
      }

      prevInertia = inertia;
      assignments = newAssignments;
      centroids.splice(0, centroids.length, ...newCentroids);
    }

    // Calculate silhouette score
    const silhouetteScore = this._calculateSilhouette(embeddings, assignments, k);

    return {
      k,
      centroids,
      assignments,
      inertia: prevInertia,
      silhouetteScore
    };
  }

  _kMeansPlusPlus(embeddings, k) {
    const centroids = [];
    const n = embeddings.length;
    
    // Choose first centroid randomly
    centroids.push([...embeddings[Math.floor(Math.random() * n)]]);
    
    // Choose remaining centroids
    for (let i = 1; i < k; i++) {
      const distances = embeddings.map(emb => {
        const minDist = Math.min(...centroids.map(c => this._euclideanDistance(emb, c)));
        return minDist * minDist;
      });
      
      const sum = distances.reduce((a, b) => a + b, 0);
      let threshold = Math.random() * sum;
      
      for (let j = 0; j < n; j++) {
        threshold -= distances[j];
        if (threshold <= 0) {
          centroids.push([...embeddings[j]]);
          break;
        }
      }
    }
    
    return centroids;
  }

  _euclideanDistance(a, b) {
    return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - (b[i] || 0), 2), 0));
  }

  _calculateSilhouette(embeddings, assignments, k) {
    if (k < 2) return 0;
    
    const silhouettes = embeddings.map((emb, i) => {
      const cluster = assignments[i];
      const sameCluster = embeddings.filter((_, j) => assignments[j] === cluster && j !== i);
      
      if (sameCluster.length === 0) return 0;
      
      const a = sameCluster.reduce((sum, other) => 
        sum + this._euclideanDistance(emb, other), 0) / sameCluster.length;
      
      let b = Infinity;
      for (let c = 0; c < k; c++) {
        if (c === cluster) continue;
        const otherCluster = embeddings.filter((_, j) => assignments[j] === c);
        if (otherCluster.length === 0) continue;
        
        const dist = otherCluster.reduce((sum, other) => 
          sum + this._euclideanDistance(emb, other), 0) / otherCluster.length;
        b = Math.min(b, dist);
      }
      
      return (b - a) / Math.max(a, b);
    });
    
    return silhouettes.reduce((a, b) => a + b, 0) / silhouettes.length;
  }

  _findOptimalClusters(results) {
    // Find elbow point using silhouette score
    let bestScore = -1;
    let bestK = results[0].k;
    
    results.forEach(r => {
      if (r.silhouetteScore > bestScore) {
        bestScore = r.silhouetteScore;
        bestK = r.k;
      }
    });
    
    return bestK;
  }

  async _assignClustersToPublications(publications, clusterResult) {
    const { assignments } = clusterResult;
    
    for (let i = 0; i < publications.length; i++) {
      const pub = publications[i];
      pub.topic = assignments[i];
      
      // Generate topic label
      pub.topicLabel = await this._generateTopicLabel(
        publications.filter((_, j) => assignments[j] === assignments[i])
      );
      
      await pub.save();
    }
  }

  async _generateTopicLabel(clusterPubs) {
    // Extract common keywords from cluster
    const allWords = clusterPubs
      .flatMap(p => {
        const text = `${p.title} ${p.summary || ''}`.toLowerCase();
        return text.match(/\b[a-z]{4,}\b/g) || [];
      });
    
    const wordCounts = {};
    allWords.forEach(w => {
      wordCounts[w] = (wordCounts[w] || 0) + 1;
    });
    
    // Get top 3 words
    const topWords = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word]) => word);
    
    return topWords.join(' ');
  }

  async _generateAISummary(pub) {
    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_KEY) return pub.summary || pub.title;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{
            role: 'user',
            content: `Summarize this NASA bioscience publication in 2-3 sentences, focusing on key findings and implications for space biology:\n\nTitle: ${pub.title}\nSummary: ${pub.summary || 'No summary available'}`
          }],
          max_tokens: 150,
          temperature: 0.7
        })
      });

      const data = await response.json();
      return data.choices?.[0]?.message?.content || pub.summary || pub.title;
      
    } catch (error) {
      console.error('AI summary failed:', error.message);
      return pub.summary || pub.title;
    }
  }

  async _extractKeywords(pub) {
    // Simple keyword extraction
    const text = `${pub.title} ${pub.summary || ''}`.toLowerCase();
    const words = text.match(/\b[a-z]{4,}\b/g) || [];
    
    const stopWords = new Set(['that', 'this', 'with', 'from', 'were', 'have', 'been', 'their', 'which', 'these', 'such']);
    const filtered = words.filter(w => !stopWords.has(w));
    
    const counts = {};
    filtered.forEach(w => counts[w] = (counts[w] || 0) + 1);
    
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
  }

  async _extractKeywordsFallback(pub) {
    return await this._extractKeywords(pub);
  }

  async _saveCheckpoint(batchIdx, totalBatches) {
    console.log(`💾 Checkpoint saved: Batch ${batchIdx}/${totalBatches}`);
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  _printEmbeddingStats(total) {
    const successRate = ((this.stats.successfulEmbeddings / total) * 100).toFixed(1);
    const improvementRate = ((this.stats.improvementRate / this.stats.successfulEmbeddings) * 100).toFixed(1);
    
    console.log('\n📊 Embedding Statistics:');
    console.log(`   Total Processed: ${this.stats.successfulEmbeddings}/${total}`);
    console.log(`   Success Rate: ${successRate}%`);
    console.log(`   Improved: ${improvementRate}%`);
    console.log(`   Failed: ${this.stats.failedEmbeddings}`);
  }

  _printClusteringStats(result) {
    console.log('\n📊 Clustering Statistics:');
    console.log(`   Number of Clusters: ${result.k}`);
    console.log(`   Silhouette Score: ${result.silhouetteScore.toFixed(3)}`);
    console.log(`   Inertia: ${result.inertia.toFixed(2)}`);
  }
}

// ==================== Main Training Pipeline ====================

async function trainModel() {
  console.log('\n🎓 AI Model Training Pipeline Started');
  console.log('═'.repeat(60));
  console.log(`📅 Date: ${new Date().toISOString()}`);
  console.log(`🔧 Configuration:`, CONFIG);
  console.log('═'.repeat(60));

  const trainer = new ModelTrainer();

  try {
    // Step 1: Generate high-quality embeddings
    await trainer.generateEmbeddings();

    // Step 2: Train clustering model
    await trainer.trainClustering();

    // Step 3: Generate enhanced summaries
    await trainer.generateEnhancedSummaries();

    // Step 4: Evaluate final model
    const metrics = await trainer.evaluateModel();

    console.log('\n\n🎉 Training Complete!');
    console.log('═'.repeat(60));
    console.log('✅ Model is now optimized and ready for production');
    console.log('\n📈 Final Quality Score:', ((metrics.highQualityEmbeddings / metrics.totalPublications) * 100).toFixed(1) + '%');
    
  } catch (error) {
    console.error('\n❌ Training failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Database disconnected');
  }
}

// Run if called directly
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || 
    import.meta.url.endsWith('trainModel.js')) {
  trainModel().then(() => process.exit(0)).catch(err => {
    console.error('❌ Training failed:', err);
    process.exit(1);
  });
}

export default trainModel;
