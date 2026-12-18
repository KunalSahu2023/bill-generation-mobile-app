# GramConnect Bills: Daily GitHub Push Plan

Repo: `github.com/KunalSahu2023/bill-generation-mobile-app` · Project: `~/Documents/Dev/ownPractice/FullStackDev/bill-generator-app`

**Rhythm:** one commit and push per day. When a branch's days are done, open a **Pull Request (PR)** into `main`, merge it, then start the next branch from the updated `main`.

---

## 📍 Progress tracker (update after every push)

| Day | Branch → PR | Commit | Status |
|---|---|---|---|
| 0 | `main` | first push (identity + `KunalSahu2023@` remote) | ✅ 13 Dec |
| 0b | `chore/remove-license` → **PR #1** | remove template MIT license · repo made **private** | ✅ 13 Dec (merged `af15559`) |
| 1 | `chore/project-setup` → PR #2 | project config | ✅ `880eb72` |
| 2 | 〃 | remove Expo template starter files | ✅ `bb63fee` |
| 3 | 〃 | icons and images | ✅ `0ebcc77` · **PR #2 merged** (`8280fa9`) |
| 4 | `feature/core-data-services` → PR #3 | types, utils, logic, data, config | ✅ `b23c052` |
| 5 | 〃 | services | ✅ `d3aad88` (accidentally also contains Day 6 files: store + theme) |
| 6 | 〃 | store, session, theme | ⚠️ already inside Day 5 commit: leave it, or split (see below) → then **open PR #3** |
| 7 | `feature/ui-screens` → PR #4 | shared components | ☐ |
| 8 | 〃 | root layout | ☐ |
| 9 | 〃 | tabs | ☐ |
| 10 | 〃 | bill screens | ☐ |
| 11 | 〃 | contacts, advances, settings | ☐ → open PR #4 |
| 12 | `feature/desktop-pwa` → PR #5 | PWA build script | ☐ → open PR #5 |
| 13 | `docs/project-documentation` → PR #6 | docs, README | ☐ → open PR #6 |

> **14 Dec, Day 6 note:** `src/store` + `src/theme.ts` were already staged when Day 5 was committed, so Day 6 had nothing to commit ("nothing to commit" / "Everything up-to-date"). Either keep it as is and open PR #3, or split before opening the PR:
> ```bash
> git reset --soft HEAD~1 && git restore --staged src/store src/theme.ts
> git commit -m "feat: services - hashed login + Keychain/Keystore, reminders, PDF invoice, backup, diagnostic logger"
> git add src/store src/theme.ts && git commit -m "feat: on-device store (Zustand + AsyncStorage), session lock state, light/dark theme"
> git push --force-with-lease      # only on your own feature branch, never on main
> ```
> **Pending cleanup:** `git branch -d chore/remove-license chore/project-setup && git push origin --delete chore/remove-license chore/project-setup && git fetch --prune`

**Old-branch cleanup** (run once; deletes the merged branches locally and on GitHub):
```bash
git switch main && git pull
git branch -d chore/remove-license
git push origin --delete chore/remove-license
git status -sb        # expect: ## main...origin/main
```

---

## Branch names (good practice)

**Format:** `type/short-description`: lowercase, words joined with `-`, no spaces, no capitals.

| Prefix | Use for | Example |
|---|---|---|
| `feature/` | New functionality | `feature/core-data-services` |
| `fix/` | Bug fixes | `fix/date-timezone-ist` |
| `chore/` | Setup, config, cleanup, dependencies | `chore/project-setup` |
| `docs/` | Documentation only | `docs/project-documentation` |
| `refactor/` | Code changes without new behaviour | `refactor/theme-hooks` |
| `release/` | Preparing a version | `release/v1.0.0` |

**Rules:**
- One branch = one topic = one PR.
- Always branch from the **latest `main`**.
- Delete the branch after merging.

Commit messages use the same idea (Conventional Commits): `feat: …`, `fix: …`, `chore: …`, `docs: …`.

> Last time (JWT project) you used names like `backend_security_JWT`. That works, but `feature/backend-security` is the more standard style, and GitHub, PR lists and tools group it better.

---

## Overview: branches → PRs

| PR | Branch | Layer | Days |
|---|---|---|---|
| #1 ✅ | `chore/remove-license` | Removed template license (Day 0b) | done |
| #2 | `chore/project-setup` | Config, template cleanup, icons | Day 1–3 |
| #3 | `feature/core-data-services` | **"Backend" of the app:** types, logic, sample data, storage store, login/security, notifications, PDF, backup, logs | Day 4–6 |
| #4 | `feature/ui-screens` | **Frontend:** components, splash/onboarding/lock, all screens | Day 7–11 |
| #5 | `feature/desktop-pwa` | Installable desktop web app | Day 12 |
| #6 | `docs/project-documentation` | Dev log, roadmap, test plan, guides, README | Day 13 |

---

## Daily routine (copy every day)

```bash
cd ~/Documents/Dev/ownPractice/FullStackDev/bill-generator-app
git status -sb                     # 1. which branch am I on? anything odd?
git add <today's files>            # 2. ONLY today's files (never "git add .")
git diff --cached --stat           # 3. check exactly what will be committed
git commit -m "<today's message>"  # 4. commit
git push                           # 5. push (first push of a new branch: git push -u origin <branch>)
```

## Starting a new branch (after the previous PR is merged)

```bash
git switch main
git pull                            # get the merged PR
git switch -c <new-branch-name>     # e.g. git switch -c feature/core-data-services
```
Your not-yet-committed files come with you when you switch branches. That's expected, because they're the files for the coming days.

## Finishing a branch (open and merge the PR)
1. GitHub → repo → **"Compare & pull request"** (yellow banner), or **Pull requests → New** → base `main` ← compare `<branch>`.
2. Title: the branch topic, e.g. `Core data & services`. Description: the list of that branch's commits and what was checked.
3. **Create pull request → Merge pull request → Confirm** (merge commit, like last time).
4. **Delete branch** (button on the merged PR page), then locally:
```bash
git switch main
git pull
git branch -d <branch-name>
git push origin --delete <branch-name>   # only if you forgot the GitHub button
git fetch --prune                        # tidy up deleted remote branches
```

---

## ✅ Day 0: one-time fix and first push of `main` (done 13 Dec: remote uses `KunalSahu2023@`, `main` tracks `origin/main`)
```bash
git remote set-url origin https://KunalSahu2023@github.com/KunalSahu2023/bill-generation-mobile-app.git
git push -u origin main            # password = your personal access token (classic, repo scope)
git status -sb                     # expect: ## main...origin/main
```

---

## ✅ Day 0b: make the repo private + remove the template license (done 13 Dec: PR #1 merged as `af15559`, repo private)
**Private:** GitHub → repo → **Settings → General → Danger Zone → Change repository visibility → Change to private** → confirm. (Free accounts can't use GitHub Pages on private repos, so use Netlify for the desktop demo.)

**Remove license** (the `LICENSE` file is Expo's template MIT license, "© 650 Industries (Expo)"):
```bash
git switch main && git pull && git switch -c chore/remove-license
git rm LICENSE && git diff --cached --stat        # only LICENSE should be listed
git commit -m "chore: remove Expo template MIT license (private project)"
git push -u origin chore/remove-license
```
→ PR `chore/remove-license` → main → **Merge → Delete branch**, then:
```bash
git switch main && git pull && git branch -d chore/remove-license
```
Optional (Day 1, with package.json): add `"license": "UNLICENSED"`.

---

## Branch 1: `chore/project-setup` → PR #2
```bash
git switch -c chore/project-setup
```

### ☐ Day 1: project config
```bash
git add .gitignore package.json package-lock.json tsconfig.json app.json app.config.ts eas.json eslint.config.js
git commit -m "chore: project config (Expo SDK 58, TypeScript, EAS profiles, lint)"
git push -u origin chore/project-setup
```

### ☐ Day 2: remove the Expo template's starter files
```bash
git add -u -- src/components src/constants src/hooks src/global.css src/app/explore.tsx src/app/index.tsx scripts/reset-project.js
git commit -m "chore: remove Expo template starter files"
git push
```
`-u` stages only deletions and changes of files git already knows. In `src/components` that means only the old template files; the new components wait for Day 7.

### ☐ Day 3: icons and images
```bash
git add assets
git commit -m "feat: app icons, splash, notification, demo and PWA icons"
git push
```
➡️ **Open PR #2 `chore/project-setup` → main, merge, delete the branch.**

---

## Branch 2: `feature/core-data-services` → PR #3 (the app's "backend")
```bash
git switch main && git pull && git switch -c feature/core-data-services
```

### ☐ Day 4: models, logic, defaults, sample data, build variants
```bash
git add src/types.ts src/utils src/data src/domain src/config
git commit -m "feat: bill types, money/date utils, bill status logic, defaults, demo sample data, app variant config"
git push -u origin feature/core-data-services
```

### ☐ Day 5: services (security, notifications, PDF, backup, logs)
```bash
git add src/services
git commit -m "feat: services - hashed login + Keychain/Keystore, reminders, PDF invoice, backup, diagnostic logger"
git push
```

### ☐ Day 6: local storage store, session, theme
```bash
git add src/store src/theme.ts
git commit -m "feat: on-device store (Zustand + AsyncStorage), session lock state, light/dark theme"
git push
```
➡️ **Open PR #3, merge, delete the branch.**

---

## Branch 3: `feature/ui-screens` → PR #4 (the app's "frontend")
```bash
git switch main && git pull && git switch -c feature/ui-screens
```

### ☐ Day 7: shared UI components
```bash
git add src/components
git commit -m "feat: shared UI - themed text, cards, buttons, fields, splash, onboarding, lock screen, markdown"
git push -u origin feature/ui-screens
```

### ☐ Day 8: root layout (splash → onboarding → login → app)
```bash
git add src/app/_layout.tsx
git commit -m "feat: root layout - animated splash, onboarding, lock, auto-lock, theme, crash screen"
git push
```

### ☐ Day 9: main tabs
```bash
git add "src/app/(tabs)"
git commit -m "feat: dashboard, bills, reminders and notes tabs"
git push
```
Keep the quotes: zsh treats `(…)` specially.

### ☐ Day 10: bill screens
```bash
git add src/app/bill
git commit -m "feat: create/edit bill, bill detail, record payment"
git push
```

### ☐ Day 11: contacts, advances, settings
```bash
git add src/app/contacts src/app/advances src/app/settings.tsx
git commit -m "feat: contacts, advances and settings (security, backup, help & logs)"
git push
```
➡️ **Before the PR:** check the full app builds:
```bash
npx tsc --noEmit && npx expo lint
```
**Open PR #4, merge, delete the branch.** After this PR, `main` contains the complete working app.

---

## Branch 4: `feature/desktop-pwa` → PR #5
```bash
git switch main && git pull && git switch -c feature/desktop-pwa
```

### ☐ Day 12: installable desktop web app
```bash
git add scripts/make-pwa.mjs
git commit -m "feat: installable desktop web app (PWA) build script"
git push -u origin feature/desktop-pwa
```
➡️ **Open PR #5, merge, delete the branch.**

---

## Branch 5: `docs/project-documentation` → PR #6
```bash
git switch main && git pull && git switch -c docs/project-documentation
```

### ☐ Day 13: docs inside the repo
Copy the docs into the project (copy, so the original folder stays where Claude updates the dev log):
```bash
mkdir -p docs && cp -R ../gramconnect-bills/GramConnect-Docs/. docs/
# first replace the Expo template README.md with a real project README
git add docs dashboard-preview.svg README.md
git commit -m "docs: dev log, roadmap, build commands, test plan, desktop guide, push plan"
git push -u origin docs/project-documentation
```
➡️ **Open PR #6, merge, delete the branch.** 🎉 All work is on `main`.

---

## Final check
```bash
git switch main && git pull
git status            # expect: nothing to commit, working tree clean
git log --oneline --graph -25
npx tsc --noEmit && npx expo lint
```

## After that: every new change
```bash
git switch main && git pull
git switch -c fix/<short-name>        # or feature/<short-name>
# ... change, commit, push ...
# open PR → merge → delete branch
```
Optional, for releases: tag versions so you can tell which code a client has.
```bash
git tag v1.0.0 && git push origin v1.0.0
```

## Never commit
`node_modules/`, `android/`, `ios/`, `dist/`, `dist-demo/`, `*.apk`, keystores, tokens or `.env` files. The `.gitignore` already excludes the folders; always check with `git diff --cached --stat` before committing.
