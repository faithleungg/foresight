# Foresight Website: variant preview

This branch is a **review build**: ten versions of the site side by side, with a floating switch
(`switch.js`, not part of the site) that jumps to the same page and scroll position in another version.

| Folder | Version | Built from branch |
| --- | --- | --- |
| `brain-light-v2/` | Top bar, full-width sections, inverted brain hero with floating particles | `brain-light-v2` |
| `lobby/` | Brain light v2 layout, sunlit glass lobby photo hero | `lobby` |
| `lab/` | Brain light v2 layout, equipment room photo hero | `lab` |
| `lagoon/` | Brain light v2 layout, white architecture on water hero | `lagoon` |
| `bench/` | Brain light v2 layout, overhead clinicians on a bench hero | `bench` |
| `tablet/` | Brain light v2 layout, clinician with tablet hero | `tablet` |
| `corridor/` | Brain light v2 layout, blurred hospital corridor hero | `corridor` |
| `mayo/` | Brain light v2 layout, hospital campus at sunset hero | `mayo` |
| `glass/` | Glass form hero | `glass` |
| `video/` | Hybrid: coded video hero sequence | `hybrid-1` |

The root `index.html` opens `brain-light-v2/`. Each folder is a complete static copy of its branch (plain HTML/CSS/JS,
no build step).
