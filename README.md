# Veyra website

The public page for Veyra, a chat app in development. One static page without a build step: `index.html`, `style.css` and `site.js`. Pushing to `main` updates the site.

## Moving the roadmap along

The stops are the list items in `#route` in `index.html`. When something ships, move it out of the stop with `id="now"` into a new dated stop above it. The boat stops at `id="now"` by itself, and stops after it have `class="next"`.

## What to update after each round of work

- The roadmap, as above.
- The line counts and the number of rule sets in `#code`. The Rust count leaves out third-party code.
- The feature tiles in `#features`, and the three questions in `rules` in `site.js` if one of those rules changes.
- The notes on what is and isn't encrypted in `#private`.

Everything that moves has to stop with the pause button and with reduced motion, and the text has to be readable without scripts.

Fonts: Gabarito and Inter, both under the SIL Open Font License (see `assets/`).
