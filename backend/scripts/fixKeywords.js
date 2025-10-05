/**
 * Fix Focus Keywords Script
 * Regenerates focusKeywords for publications that have invalid data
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

// Extract keywords from text
function extractKeywords(pub) {
  const text = `${pub.title} ${pub.summary || ''}`.toLowerCase();
  const words = text.match(/\b[a-z]{4,}\b/g) || [];
  
  const stopWords = new Set([
    'that', 'this', 'with', 'from', 'were', 'have', 'been', 'their', 
    'which', 'these', 'such', 'also', 'into', 'other', 'more', 'than',
    'when', 'will', 'some', 'only', 'about', 'after', 'before', 'between'
  ]);
  
  const filtered = words.filter(w => !stopWords.has(w));
  
  const counts = {};
  filtered.forEach(w => counts[w] = (counts[w] || 0) + 1);
  
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}

async function fixKeywords() {
  console.log('\n🔧 Fixing Focus Keywords\n');
  console.log('═══════════════════════════════════════════════════════════');
  
  try {
    // Connect to database
    await dbConnect();
    console.log('✅ Connected to database\n');

    // Find all publications
    const publications = await Publication.find({});
    console.log(`📚 Found ${publications.length} publications\n`);

    let fixed = 0;
    let skipped = 0;
    let errors = 0;

    for (const pub of publications) {
      try {
        // Check if focusKeywords is valid
        const isValid = Array.isArray(pub.focusKeywords) && 
                       pub.focusKeywords.length > 0 &&
                       pub.focusKeywords.every(k => typeof k === 'string');

        if (!isValid) {
          // Extract new keywords
          const keywords = extractKeywords(pub);
          
          // Update publication
          pub.focusKeywords = keywords;
          pub.enhancedSummary = pub.enhancedSummary || pub.summary || pub.title;
          
          await pub.save({ validateBeforeSave: true });
          
          fixed++;
          if (fixed % 50 === 0) {
            console.log(`✓ Fixed ${fixed} publications...`);
          }
        } else {
          skipped++;
        }
      } catch (error) {
        errors++;
        console.error(`❌ Error for "${pub.title?.substring(0, 50)}...": ${error.message}`);
      }
    }

    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('📊 Summary:');
    console.log(`   ✅ Fixed: ${fixed}`);
    console.log(`   ⏭️  Skipped (already valid): ${skipped}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log('═══════════════════════════════════════════════════════════\n');

    if (errors === 0) {
      console.log('🎉 All keywords fixed successfully!\n');
    }

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Database disconnected\n');
  }
}

// Run
fixKeywords()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ Script failed:', err);
    process.exit(1);
  });
