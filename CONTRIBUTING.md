# Contributing to NASA Bio Dashboard

Thank you for your interest in contributing to the NASA Bio Dashboard project! 🚀

## 🌿 Branch Strategy

We follow a structured branching model:

- **`main`** - Production-ready code, stable releases only
- **`develop`** - Integration branch for features, default branch for PRs
- **`feature/*`** - New features (e.g., `feature/search-optimization`)
- **`fix/*`** - Bug fixes (e.g., `fix/embedding-errors`)
- **`docs/*`** - Documentation updates (e.g., `docs/api-guide`)
- **`refactor/*`** - Code refactoring (e.g., `refactor/database-layer`)

## 🚀 Getting Started

### 1. Fork & Clone

```bash
git clone https://github.com/Farouk-Osman/nasa-bio-dashboard.git
cd nasa-bio-dashboard
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment

```bash
cp .env.example .env.local
# Edit .env.local with your configuration
```

### 4. Run Development Server

```bash
npm run dev
```

## 📝 Development Workflow

### Creating a Feature Branch

```bash
# Switch to develop
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/your-feature-name
```

### Making Changes

1. Write clean, documented code
2. Follow existing code style
3. Add tests if applicable
4. Update documentation

### Commit Messages

Follow conventional commits:

```
feat: add semantic search functionality
fix: resolve embedding generation timeout
docs: update API documentation
refactor: optimize database queries
style: format code with prettier
test: add unit tests for clustering
chore: update dependencies
```

### Submitting Pull Request

```bash
# Push your branch
git push origin feature/your-feature-name

# Create PR to develop branch (not main!)
```

**PR Checklist:**
- [ ] Code follows project style
- [ ] Tests pass (`npm test` if available)
- [ ] Documentation updated
- [ ] No console errors
- [ ] Commits are clean and descriptive

## 🏗️ Project Structure

```
nasa-bio-dashboard/
├── backend/
│   ├── models/          # MongoDB schemas
│   ├── scripts/         # Training & utility scripts
│   └── utils/           # Helper functions
├── frontend/
│   ├── pages/           # Next.js pages & API routes
│   ├── components/      # React components
│   └── utils/           # Frontend utilities
├── docs/                # Documentation
└── public/              # Static assets
```

## 🧪 Testing

```bash
# Run tests (when available)
npm test

# Check code quality
npm run lint

# Format code
npm run format
```

## 📊 AI Model Development

### Training the Model

```bash
# Full training pipeline
npm run train

# Check model quality
npm run check-quality

# Fix data issues
npm run fix-keywords
```

### Best Practices

1. **Embeddings**: Use OpenAI for best quality, local models for fallback
2. **Clustering**: K-means++ with silhouette optimization
3. **Summaries**: GPT-4o-mini for cost-effective AI summaries
4. **Keywords**: Extract from title + summary, filter stop words

## 🐛 Reporting Issues

Use GitHub Issues with:

- **Bug Report**: Describe issue, steps to reproduce, expected vs actual
- **Feature Request**: Describe feature, use case, potential implementation
- **Question**: Ask for clarification or help

## 💡 Code Style

- **JavaScript**: ES6+ modules, async/await over promises
- **Components**: Functional components with hooks
- **Naming**: camelCase for variables, PascalCase for components
- **Comments**: JSDoc for functions, inline for complex logic

## 🎯 Performance Guidelines

- Batch process large datasets (50-100 items)
- Use checkpoints for long-running tasks
- Implement rate limiting for API calls
- Cache expensive computations
- Index database queries

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [MongoDB Atlas](https://www.mongodb.com/atlas)
- [OpenAI API](https://platform.openai.com/docs)
- [NASA Open Data](https://data.nasa.gov/)

## 🤝 Community

- Be respectful and inclusive
- Help others learn and grow
- Share knowledge and insights
- Credit contributions

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to space bioscience research! 🌌🔬**
