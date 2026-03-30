# GitHub Actions Workflows

## Workflows

| File | Trigger | Purpose |
|------|---------|---------|
| `ci.yml` | PR → `main` | Lint + typecheck + unit tests (required to merge) |
| `eas-build-staging.yml` | Push to `main` | Internal distribution builds for iOS + Android |
| `eas-build-production.yml` | Push tag `v*.*.*` | Production builds + auto-submit to stores |

---

## Required Repository Secrets

Set these in **Settings > Secrets and variables > Actions > Repository secrets**.

| Secret | Used By | How to Obtain |
|--------|---------|---------------|
| `EXPO_TOKEN` | `eas-build-staging.yml`, `eas-build-production.yml` | [expo.dev](https://expo.dev) > Account Settings > Access Tokens > Create token |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | `eas-build-production.yml` | Google Play Console > Setup > API access > Create service account > Download JSON |

> **CI (`ci.yml`) requires no secrets** — it only runs linting, type checking, and unit tests using cached dependencies.

---

## Required GitHub Environment

Before the production workflow can run, create a GitHub Environment named **`production`**:

1. Settings > Environments > New environment
2. Name it `production`
3. Add **required reviewers** (at least one person must approve before the workflow runs)
4. This prevents accidental production submissions from an unreviewed tag push

---

## Branch Protection Setup

After the first CI run, configure branch protection for `main`:

1. Settings > Branches > Add branch protection rule
2. Branch name pattern: `main`
3. ✅ Require status checks to pass before merging
4. Add `quality-gate` as a required status check
5. ✅ Require branches to be up to date before merging
6. ✅ Restrict force pushes

---

## Triggering a Production Release

```bash
# Make sure main is clean and tested
git checkout main && git pull

# Tag the release (semantic versioning)
git tag v1.0.0
git push origin v1.0.0
# → triggers eas-build-production.yml
# → requires "production" environment approval
# → builds iOS + Android and auto-submits to stores
```

---

## Secrets NOT in This Repo

CI secrets live in GitHub, not in `.env` files. The following are GitHub-only:
- `EXPO_TOKEN`
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`

App runtime secrets live in `.env.development` / `.env.production` (git-ignored) and in EAS environment variables (set via `eas env:create`). See `.env.example` for the full list of runtime keys.
