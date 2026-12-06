# Foresight Website: variant preview

This branch is a **review build**: four versions of the site side by side, with a floating
**Horizon / Horizon v2 / Horizon v7 / Video** switch (`switch.js`, not part of the site) that jumps to the same page
and scroll position in another version.

| Folder | Version | Built from branch |
| --- | --- | --- |
| `horizon/` | Horizon hero: planet's edge, meridians rising to one node, drawn live in canvas | `horizon` |
| `horizon-v2/` | Horizon, title on one line centred at the top, dome lower | `horizon-v2` |
| `horizon-v7/` | Horizon, 80px one-line title; labelled lines, click a line to add a finding | `horizon-v7` |
| `video/` | Hybrid: coded video hero sequence | `hybrid-1` |

The root `index.html` opens `horizon/`. Each folder is a complete static copy of its branch (plain HTML/CSS/JS,
no build step). Every view has a white ground.
