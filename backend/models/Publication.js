import mongoose from "mongoose";

const PublicationSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    index: true,
    trim: true
  },
  year: { 
    type: Number,
    min: 1900,
    max: 2100,
    index: true
  },
  summary: { 
    type: String,
    trim: true
  },
  summaryMeta: {
    provider: { type: String, enum: ['openai', 'hf', 'local', 'fallback'] },
    model: String,
    updatedAt: Date,
    version: { type: Number, default: 1 }
  },
  embeddingMeta: {
    provider: { type: String, enum: ['openai', 'hf', 'local', 'hash'], index: true },
    dim: Number,
    createdAt: { type: Date, default: Date.now }
  },
  categories: { type: [String], index: true },
  topic: { type: Number, index: true },
  topicLabel: { type: String, trim: true },
  link: { 
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Link must be a valid URL'
    }
  },
  embedding: {
    type: [Number],
    validate: {
      validator: function(v) {
        return !v || v.length === 0 || (v.length >= 128 && v.length <= 3072);
      },
      message: 'Embedding dimension must be between 128 and 3072'
    }
  },
  enhancedSummary: { type: String, trim: true },
  focusKeywords: { 
    type: [String],
    validate: {
      validator: function(v) {
        return !v || v.length <= 50;
      },
      message: 'Focus keywords cannot exceed 50 items'
    }
  },
}, { 
  timestamps: true,
  strict: true
});

// Compound indexes for common queries
PublicationSchema.index({ topic: 1, year: -1 });
PublicationSchema.index({ 'embeddingMeta.provider': 1, topic: 1 });
PublicationSchema.index({ categories: 1, year: -1 });

// Text index for full-text search
PublicationSchema.index({ title: 'text', summary: 'text' });

// Virtual for embedding quality score
PublicationSchema.virtual('embeddingQuality').get(function() {
  if (!this.embeddingMeta?.provider) return 0;
  const scores = { openai: 100, hf: 80, local: 60, hash: 20 };
  return scores[this.embeddingMeta.provider] || 0;
});

// Method to check if publication has valid embedding
PublicationSchema.methods.hasValidEmbedding = function() {
  return this.embedding && this.embedding.length >= 128 && 
         this.embeddingMeta?.provider && this.embeddingMeta.provider !== 'hash';
};

export default mongoose.models.Publication || mongoose.model("Publication", PublicationSchema);