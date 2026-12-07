# Foresight Website: variant preview

This branch is a **review build**: two versions of the site side by side, with a floating
**Horizon / Horizon, no title line** switch (`switch.js`, not part of the site) that jumps to the same page
and scroll position in the other version.

| Folder | Version | Built from branch |
| --- | --- | --- |
| `horizon/` | Horizon hero: sideways dome of labelled lines, plus a second dome line facing the title | `horizon` |
| `horizon-no-line/` | The same, without the title-facing dome line | `horizon-no-line` |

The root `index.html` opens `horizon/`. Each folder is a complete static copy of its branch (plain HTML/CSS/JS,
no build step).
