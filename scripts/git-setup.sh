#!/bin/bash

# NASA Bio Dashboard - Git Setup Script
# This script initializes the repository with proper branching structure

echo "🚀 NASA Bio Dashboard - Git Setup"
echo "=================================="
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "📦 Initializing Git repository..."
    git init
    echo "✅ Git initialized"
else
    echo "✅ Git already initialized"
fi

# Create .gitignore if it doesn't exist
if [ ! -f ".gitignore" ]; then
    echo "⚠️  .gitignore not found - please create it first"
    exit 1
fi

# Check if .env.local exists and is not tracked
if [ -f ".env.local" ] && ! git check-ignore -q .env.local; then
    echo "⚠️  Warning: .env.local should be in .gitignore"
    echo "   Run: echo '.env.local' >> .gitignore"
fi

# Stage all files
echo ""
echo "📝 Staging files..."
git add .

# Create initial commit
echo ""
echo "💾 Creating initial commit..."
git commit -m "chore: initial commit - NASA Bio Dashboard with AI training system

Features:
- Next.js 15.5 frontend with Tailwind CSS
- MongoDB database with optimized schema
- Hybrid search (semantic + keyword)
- AI model training pipeline
- K-means++ clustering with silhouette optimization
- GPT-4o-mini summaries
- Auto-retraining system
- Performance optimizations (indexes, caching)
- Dark mode UI
- Comprehensive documentation"

echo "✅ Initial commit created"

# Create develop branch
echo ""
echo "🌿 Creating develop branch..."
git branch develop
echo "✅ Develop branch created"

# Add remote (update with your username)
echo ""
echo "🔗 Setting up remote..."
git remote add origin https://github.com/Farouk-Osman/nasa-bio-dashboard.git
echo "✅ Remote added: https://github.com/Farouk-Osman/nasa-bio-dashboard.git"

echo ""
echo "=================================="
echo "🎉 Git setup complete!"
echo ""
echo "Next steps:"
echo "1. Create repository on GitHub: https://github.com/new"
echo "   - Name: nasa-bio-dashboard"
echo "   - Description: AI-powered semantic search for NASA bioscience publications"
echo "   - Public repository"
echo "   - Don't initialize with README, .gitignore, or license (we have them)"
echo ""
echo "2. Push to GitHub:"
echo "   git push -u origin main"
echo "   git push -u origin develop"
echo ""
echo "3. Set develop as default branch on GitHub"
echo ""
echo "=================================="
