# NASA Bio Dashboard - GitHub Repository Guide

## 📝 Step-by-Step Setup

### 1️⃣ Create GitHub Repository

1. Go to: **https://github.com/new**
2. Fill in repository details:
   - **Repository name**: `nasa-bio-dashboard`
   - **Description**: `AI-powered semantic search engine for NASA bioscience publications with intelligent clustering and automated training`
   - **Visibility**: ✅ Public
   - **Initialize**: ⚠️ **DO NOT** check any initialization options (README, .gitignore, license)
3. Click **"Create repository"**

### 2️⃣ Push Code to GitHub

```bash
# Option A: Run the push script
.\scripts\git-push.ps1

# Option B: Manual push
git push -u origin main
git push -u origin develop
```

### 3️⃣ Configure Repository Settings

1. Go to repository **Settings** > **Branches**
2. Change default branch to **`develop`**
3. Add branch protection rules (optional):
   - ✅ Require pull request before merging
   - ✅ Require status checks to pass
   - ✅ Require conversation resolution before merging

### 4️⃣ Add Repository Topics

Go to **About** (top right) and add topics:
- `nasa`
- `bioscience`
- `semantic-search`
- `ai`
- `machine-learning`
- `nextjs`
- `mongodb`
- `research`
- `space-biology`
- `clustering`

### 5️⃣ Update Repository Description

**Short description:**
```
🚀 AI-powered semantic search for NASA bioscience publications with GPT-4o-mini summaries, K-means++ clustering, and automated model training
```

**Website:** (if you deploy)
```
https://nasa-bio-dashboard.vercel.app
```

---

## 🌿 Branch Strategy

### Main Branches

- **`main`** - Production-ready code
  - Protected branch
  - Only merge from `develop` via PR
  - Tagged releases

- **`develop`** - Integration branch (DEFAULT)
  - All feature branches merge here
  - Active development
  - CI/CD runs on push

### Feature Branches

Create from `develop`:

```bash
# Features
git checkout develop
git checkout -b feature/advanced-filters

# Bug fixes
git checkout -b fix/search-timeout

# Documentation
git checkout -b docs/api-endpoints

# Refactoring
git checkout -b refactor/database-queries
```

---

## 🚀 Workflow Example

### Adding a New Feature

```bash
# 1. Start from develop
git checkout develop
git pull origin develop

# 2. Create feature branch
git checkout -b feature/export-results

# 3. Make changes and commit
git add .
git commit -m "feat: add CSV export functionality"

# 4. Push to GitHub
git push origin feature/export-results

# 5. Create Pull Request on GitHub
#    - Base: develop
#    - Compare: feature/export-results
#    - Add description, screenshots
#    - Request review

# 6. After PR approval and merge
git checkout develop
git pull origin develop
git branch -d feature/export-results
```

---

## 📦 Release Process

### Creating a Release

```bash
# 1. Ensure develop is stable
git checkout develop
npm run build
npm run check-quality

# 2. Merge to main
git checkout main
git merge develop

# 3. Tag version
git tag -a v1.0.0 -m "Release v1.0.0: Initial production release"

# 4. Push main and tags
git push origin main
git push origin --tags

# 5. Create GitHub Release
#    - Go to Releases > Draft new release
#    - Choose tag v1.0.0
#    - Add release notes
#    - Publish release
```

---

## 🔒 Branch Protection Rules

### For `main` branch:

- ✅ Require pull request reviews (1 approver)
- ✅ Dismiss stale pull request approvals
- ✅ Require status checks to pass before merging
- ✅ Require conversation resolution
- ✅ Do not allow bypassing the above settings

### For `develop` branch:

- ✅ Require pull request reviews (optional, 0 approvers for solo)
- ✅ Require status checks to pass
- ⚠️ Allow force pushes (for rebasing)

---

## 📊 GitHub Actions (CI/CD)

The repository includes automated workflows:

### On Push to `main` or `develop`:
- ✅ Install dependencies
- ✅ Run build
- ✅ Run linter (if configured)
- ✅ Check for vulnerabilities

### On Pull Request:
- ✅ Same as above
- ✅ Comment with build status

---

## 🎨 Repository Customization

### Add Banner Image

1. Create `docs/banner.png` (1280x640px recommended)
2. Update README.md:
   ```markdown
   <p align="center">
     <img src="docs/banner.png" alt="NASA Bio Dashboard" />
   </p>
   ```

### Add Badges

```markdown
![Build](https://github.com/Farouk-Osman/nasa-bio-dashboard/workflows/CI/badge.svg)
![License](https://img.shields.io/github/license/Farouk-Osman/nasa-bio-dashboard)
![Stars](https://img.shields.io/github/stars/Farouk-Osman/nasa-bio-dashboard)
```

---

## 📱 Social Preview

Configure social preview image:
1. **Settings** > **Options** > **Social preview**
2. Upload image (1200x630px recommended)
3. Shows when sharing on Twitter, LinkedIn, etc.

---

## 🤝 Collaboration

### For Contributors:

1. **Fork** the repository
2. Create feature branch from `develop`
3. Make changes and test
4. Submit **Pull Request** to `develop` (not `main`!)
5. Wait for review and approval

### Review Checklist:

- [ ] Code follows project style
- [ ] Tests pass (when added)
- [ ] Documentation updated
- [ ] No breaking changes
- [ ] Commit messages follow convention

---

## 📚 Resources

- **GitHub Docs**: https://docs.github.com
- **Git Flow**: https://nvie.com/posts/a-successful-git-branching-model/
- **Semantic Versioning**: https://semver.org/
- **Conventional Commits**: https://www.conventionalcommits.org/

---

**Ready to push!** 🚀

Run: `.\scripts\git-push.ps1`
