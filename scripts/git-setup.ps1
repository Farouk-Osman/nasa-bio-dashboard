# NASA Bio Dashboard - Git Setup Script (PowerShell)
# This script initializes the repository with proper branching structure

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "NASA Bio Dashboard - Git Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if git is initialized
if (-not (Test-Path ".git")) {
    Write-Host "[1/5] Initializing Git repository..." -ForegroundColor Yellow
    git init
    Write-Host "      Git initialized" -ForegroundColor Green
} else {
    Write-Host "[1/5] Git already initialized" -ForegroundColor Green
}

# Check if .gitignore exists
if (-not (Test-Path ".gitignore")) {
    Write-Host ""
    Write-Host "ERROR: .gitignore not found" -ForegroundColor Red
    exit 1
}

# Stage all files
Write-Host ""
Write-Host "[2/5] Staging files..." -ForegroundColor Yellow
git add .
Write-Host "      Files staged" -ForegroundColor Green

# Create initial commit
Write-Host ""
Write-Host "[3/5] Creating initial commit..." -ForegroundColor Yellow
$commitMessage = "chore: initial commit - NASA Bio Dashboard

- Next.js 15.5 frontend with Tailwind CSS
- MongoDB with optimized schema
- Hybrid search (semantic + keyword)
- AI training pipeline with GPT-4o-mini
- K-means++ clustering
- Auto-retraining system
- Dark mode UI
- Comprehensive documentation"

git commit -m $commitMessage
Write-Host "      Initial commit created" -ForegroundColor Green

# Create develop branch
Write-Host ""
Write-Host "[4/5] Creating develop branch..." -ForegroundColor Yellow
git branch develop
Write-Host "      Develop branch created" -ForegroundColor Green

# Add remote
Write-Host ""
Write-Host "[5/5] Setting up remote..." -ForegroundColor Yellow
git remote add origin https://github.com/Farouk-Osman/nasa-bio-dashboard.git
Write-Host "      Remote added" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Create GitHub repository:" -ForegroundColor White
Write-Host "   URL: https://github.com/new" -ForegroundColor Cyan
Write-Host "   Name: nasa-bio-dashboard"
Write-Host "   Description: AI-powered semantic search for NASA publications"
Write-Host "   Type: Public"
Write-Host "   Do NOT initialize with README/gitignore/license"
Write-Host ""
Write-Host "2. Push to GitHub:" -ForegroundColor White
Write-Host "   git push -u origin main" -ForegroundColor Cyan
Write-Host "   git push -u origin develop" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. Set default branch to 'develop' on GitHub" -ForegroundColor White
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
