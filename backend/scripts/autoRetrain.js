/**
 * Auto-Retraining System
 * Monitors data changes and triggers automatic model retraining
 * Features:
 * - Scheduled retraining (daily/weekly)
 * - Trigger on data threshold (e.g., 100 new publications)
 * - Quality degradation detection
 * - Incremental training support
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';
import dbConnect from '../../utils/dbConnect.js';
import Publication from '../models/Publication.js';
import trainModel from './trainModel.js';

// Load environment variables from root .env.local
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

const RETRAIN_CONFIG = {
  schedule: '0 2 * * 0', // Every Sunday at 2 AM
  newPublicationsThreshold: 100,
  qualityThreshold: 70, // Retrain if quality drops below 70%
  enableAutoRetrain: true
};

class AutoRetrainSystem {
  constructor() {
    this.lastTrainingDate = null;
    this.lastPublicationCount = 0;
  }

  /**
   * Start monitoring and auto-retraining
   */
  async start() {
    console.log('🤖 Auto-Retrain System Starting...');
    console.log('Schedule:', RETRAIN_CONFIG.schedule);
    console.log('Threshold:', RETRAIN_CONFIG.newPublicationsThreshold, 'new publications');

    await dbConnect();
    
    // Get initial state
    this.lastPublicationCount = await Publication.countDocuments();
    console.log('Initial publication count:', this.lastPublicationCount);

    // Schedule periodic retraining
    if (RETRAIN_CONFIG.enableAutoRetrain) {
      cron.schedule(RETRAIN_CONFIG.schedule, async () => {
        console.log('\n⏰ Scheduled retraining triggered');
        await this.checkAndRetrain();
      });

      console.log('✅ Auto-retrain scheduler started');
    }

    // Monitor for changes every hour
    setInterval(() => this.monitorChanges(), 60 * 60 * 1000);
  }

  /**
   * Monitor for data changes
   */
  async monitorChanges() {
    try {
      await dbConnect();
      
      const currentCount = await Publication.countDocuments();
      const newPublications = currentCount - this.lastPublicationCount;

      if (newPublications >= RETRAIN_CONFIG.newPublicationsThreshold) {
        console.log(`\n📊 Detected ${newPublications} new publications`);
        console.log('Triggering automatic retraining...');
        await this.checkAndRetrain();
      }

      // Check quality
      const quality = await this.checkQuality();
      if (quality < RETRAIN_CONFIG.qualityThreshold) {
        console.log(`\n⚠️  Quality dropped to ${quality}%`);
        console.log('Triggering quality improvement retraining...');
        await this.checkAndRetrain();
      }

    } catch (error) {
      console.error('Error monitoring changes:', error);
    }
  }

  /**
   * Check current model quality
   */
  async checkQuality() {
    const total = await Publication.countDocuments();
    const highQuality = await Publication.countDocuments({
      'embeddingMeta.provider': { $in: ['openai', 'hf'] }
    });

    return (highQuality / total) * 100;
  }

  /**
   * Check conditions and trigger retraining
   */
  async checkAndRetrain() {
    try {
      console.log('\n🔄 Starting model retraining...');
      console.log('Timestamp:', new Date().toISOString());

      await trainModel();

      this.lastTrainingDate = new Date();
      this.lastPublicationCount = await Publication.countDocuments();

      console.log('✅ Retraining completed successfully');
      
    } catch (error) {
      console.error('❌ Retraining failed:', error);
    }
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const system = new AutoRetrainSystem();
  system.start().catch(console.error);
}

export default AutoRetrainSystem;
