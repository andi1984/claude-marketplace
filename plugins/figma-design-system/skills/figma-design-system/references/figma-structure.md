# Figma organization (several products, Professional plan)

```
Team (one personal team)
  <App>/                          ← one folder per product / repo
    <App> — Design System         ← the library (published from here)
    <App> — <Feature>             ← one file per bigger feature, consumes the library
```

- Folders are unlimited on Pro, but **can't be created through the API**: ask the user to
  create them and send the folder URL (`figma.com/files/team/<teamId>/folder/<folderId>`).
  `create_new_file` takes that folder id as `projectId`; without it the file lands in Drafts.
- **A library can't be published from Drafts.** The file must be in a folder. Publishing is a
  manual click (Assets → Publish), which the API can't do.
- Libraries publish to this one team; cross-team publishing needs Organization.
- Variable collections: up to 4 modes on Pro (Light/Dark fits).
- **Code Connect on Pro: one active library + one active framework** (Dev or Full seat).
  With several repos on different stacks, Code Connect goes to one. The others still get the
  full library, variables with code syntax, and component descriptions naming the source file,
  plus the repo-side component map. That covers the design-first workflow without it.
- Branching is not available on Pro: iterate in the feature file, not in the library.

## Library file pages

```
Cover · Getting started · Changelog
——— FOUNDATIONS ———
Colors · Typography · Spacing & Radius · Effects · Icons
——— COMPONENTS ———
<one page per component family, in dependency order>
——— UTILITIES ———
_Scratch          ← proposed components from feature work
```

`scripts/figma/create-pages.js` creates this (idempotent). Set the page canvas to the app's
darkest surface for dark-first apps, so components are judged on their real background.

## Feature files

Name `<App> — <Feature>`. Pages: `Cover`, `Flows`, `Screens`, `Ready for dev`. Build only
from library instances; when a frame is approved, move it to `Ready for dev` and link its
`node-id` URL in the issue.
