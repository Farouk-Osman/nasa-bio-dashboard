# Quick Push Script
# Pushes main and develop branches to GitHub

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/2] Pushing main branch..." -ForegroundColor Yellow
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "      Main branch pushed successfully" -ForegroundColor Green
} else {
    Write-Host "      ERROR: Failed to push main branch" -ForegroundColor Red
    Write-Host ""
    Write-Host "Make sure you've created the GitHub repository:" -ForegroundColor Yellow
    Write-Host "https://github.com/new" -ForegroundColor Cyan
    exit 1
}

Write-Host ""
Write-Host "[2/2] Pushing develop branch..." -ForegroundColor Yellow
git push -u origin develop

if ($LASTEXITCODE -eq 0) {
    Write-Host "      Develop branch pushed successfully" -ForegroundColor Green
} else {
    Write-Host "      ERROR: Failed to push develop branch" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Push Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Repository URL:" -ForegroundColor Yellow
Write-Host "https://github.com/Farouk-Osman/nasa-bio-dashboard" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Step:" -ForegroundColor Yellow
Write-Host "Set 'develop' as default branch in GitHub Settings" -ForegroundColor White
Write-Host ""
