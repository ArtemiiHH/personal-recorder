# Pulling upstream updates

`origin` is your fork and `upstream` is webadderallorg/Recordly. Merge rather than rebase, so
personal commits keep their history.

    git switch personal-edition && git status      # must be clean
    git switch -c update-$(date +%F)
    git fetch upstream && git merge upstream/main
    npm ci --ignore-scripts && npm run install:ffmpeg
    npm run typecheck && npx vitest --run src/personal   # do the overrides still fit?
    npm run personal:build && npm test && npm run lint

Then build and check the Windows app (WINDOWS.md) and merge the branch into `personal-edition`.

If `upstream` is missing: `git remote add upstream https://github.com/webadderallorg/Recordly.git`

## When a check fails

| Message | Meaning and fix |
| --- | --- |
| `patch for <file> matched 0 times` | Upstream reworded that code. Find its new form and update `find` in `scripts/personal/edition.ts`. |
| `targets are no longer part of the … build` | A file moved, was removed, or is now used elsewhere. Update its path, or drop the entry if the feature is gone. |
| Type error in `src/personal/contracts.ts` | A replaced module changed its exports. Update the stand-in. |
| Merge conflict | Only the shared files listed in CLAUDE.md should conflict. Keep upstream's change and re-add the personal lines. |

## Look for new unwanted features

The checks catch changes to what is already overridden, not new additions. After a merge:

    git diff ORIG_HEAD HEAD --stat -- electron/ipc/register src/components/billing src/components/auth src/components/announcements
    git diff ORIG_HEAD HEAD -- src electron | grep -E '^\+.*(https?://|watermark)'

Then run `scripts/personal/e2e/tour.mjs`: its remote host list must be empty.
