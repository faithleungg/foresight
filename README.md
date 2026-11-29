# Foresight Website: variant preview

This branch is a **review build**: four versions of the site side by side, with a floating
**Hybrid 1 / Beige / People / No people / Centered** switch (`switch.js`, not part of the site) that jumps to the same page
and scroll position in another version.

| Folder | Version | Built from branch |
| --- | --- | --- |
| `hybrid-1/` | Hybrid: light paper and black bands, coded hero sequence | `hybrid-1` |
| `beige/` | Hybrid with sand accents and grain | `beige` |
| `people/` | Interactive three-rooms hero, with people | `illustration` |
| `no-people/` | Three-rooms hero, furniture only | `illustration4` |
| `centered/` | No people, illustration centred across the page | `illustration5` |

The root `index.html` opens `hybrid-1/`. Each folder is a complete static copy of its branch (plain HTML/CSS/JS,
no build step). The live site is still `main`; this branch only feeds a preview deployment.
