import mongoose from 'mongoose';
import Publication from '../models/Publication.js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load env
const root = path.resolve(process.cwd());
const envLocal = path.join(root, '.env.local');
if (fs.existsSync(envLocal)) dotenv.config({ path: envLocal });

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('[enhance] Missing MONGO_URI');
  process.exit(1);
}

// Simple entity patterns
const genePattern = /\b(ADRB2|TP53|IL-6|IL6|TNF|IFN-?γ|IFNG|VEGF|HIF1A)\b/ig;
const dosePattern = /(\d+(?:\.\d+)?)\s*Gy\b/ig;
const microgravityPattern = /microgravity|weightlessness|0g|zero-?g/i;
const drugPattern = /isoproterenol|epinephrine|norepinephrine/i;
const radiationPattern = /radiation|gamma|γ-?radiation|ionizing/i;

function uniqueLower(arr){ return [...new Set(arr.map(s=>s.toLowerCase()))]; }

function extractEntities(text='') {
  const genes = []; let m;
  while((m = genePattern.exec(text))) genes.push(m[1] || m[0]);
  const doses = []; dosePattern.lastIndex=0;
  while((m = dosePattern.exec(text))) doses.push(m[0]);
  const factors = [];
  if (microgravityPattern.test(text)) factors.push('microgravity');
  if (drugPattern.test(text)) factors.push('isoproterenol');
  if (radiationPattern.test(text)) factors.push('radiation');
  return { genes: uniqueLower(genes), doses: uniqueLower(doses), factors: uniqueLower(factors) };
}

function buildEnhancedSummary(pub, entities){
  const title = pub.title || '';
  const base = pub.summary || title;
  const cellType = /PBMC|peripheral blood mononuclear/i.test(base+title) ? 'resting human PBMCs' : 'immune cells';
  const { genes, doses, factors } = entities;
  const synergy = factors.length >= 2; // naive heuristic
  const sentences = [];
  const factorPhrase = factors.length ? factors.join(' + ') : 'multiple spaceflight-relevant stressors';
  sentences.push(`This study investigates the ${synergy? 'synergistic ':''}impact of ${factorPhrase} on ${cellType}.`);
  if (doses.length) sentences.push(`Exposure included doses ${doses.join(', ')} applied under simulated conditions.`);
  // Gene / pathway
  if (genes.length) {
    sentences.push(`Key gene signals affected: ${genes.slice(0,4).join(', ')}.`);
  } else {
    sentences.push('Gene expression modulation was observed in stress / receptor pathways.');
  }
  if (synergy) sentences.push('Combined factors produced amplified responses beyond single-factor exposure.');
  sentences.push('Findings inform multi-factor risk assessment for space biosciences.');
  let out = sentences.join(' ');
  if (out.length > 650) out = out.slice(0,647)+'…';
  return out;
}

function deriveFocusKeywords(pub, entities){
  const kw = new Set();
  entities.factors.forEach(f=>kw.add(f));
  entities.genes.forEach(g=>kw.add(g));
  entities.doses.forEach(d=>kw.add(d));
  if (/PBMC/i.test(pub.title+pub.summary)) kw.add('pbmcs');
  if (/DNA damage|DNA repair/i.test(pub.summary)) kw.add('dna_damage_response');
  return Array.from(kw);
}

async function run(){
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS:8000 });
  console.log('[enhance] Connected');
  const cursor = Publication.find({ $or:[ { enhancedSummary: { $exists:false } }, { enhancedSummary: '' } ] }).cursor();
  let processed=0, updated=0;
  for await (const doc of cursor){
    processed++;
    try {
      const entities = extractEntities((doc.title||'')+' '+(doc.summary||''));
      const enhanced = buildEnhancedSummary(doc, entities);
      const focus = deriveFocusKeywords(doc, entities);
      await Publication.updateOne({ _id: doc._id }, { $set: { enhancedSummary: enhanced, focusKeywords: focus } });
      updated++;
      if (processed % 25 === 0) console.log(`[enhance] processed=${processed} updated=${updated}`);
    } catch(e){
      console.warn('[enhance] failed doc', doc._id.toString(), e.message);
    }
  }
  console.log(`[enhance] DONE processed=${processed} updated=${updated}`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch(e=>{ console.error('[enhance] fatal', e); process.exit(1); });
