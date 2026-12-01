# Foresight Website: variant preview

This branch is a **review build**: five versions of the site side by side, with a floating
**Video / Doctor / Doctor v2 / Hospital / Brain** switch (`switch.js`, not part of the site) that jumps to the same page
and scroll position in another version.

| Folder | Version | Built from branch |
| --- | --- | --- |
| `video/` | Hybrid: light paper and black bands, coded video hero sequence | `hybrid-1` |
| `doctor/` | Image hero: doctor, centred | `doctor` |
| `doctor-v2/` | Doctor hero, nav links centred vertically | `doctor-v2` |
| `hospital/` | Full-bleed hospital image, nav sits on the bench | `hospital` |
| `brain/` | Brain image hero, pinned right | `brain` |

The root `index.html` opens `video/`. Each folder is a complete static copy of its branch (plain HTML/CSS/JS,
no build step). The live site is still `main`; this branch only feeds a preview deployment.
