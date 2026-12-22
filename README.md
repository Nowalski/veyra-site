# Veyra website

The public page for Veyra, a chat app in development. One static page without a build step: `index.html`, `style.css` and `site.js`. Pushing to `main` updates the site.

## Moving the roadmap along

The stops are the list items in `#route` in `index.html`. When something ships, move it out of the stop with `id="now"` into a new dated stop above it. The boat stops at `id="now"` by itself, and stops after it have `class="next"`.

Fonts: Gabarito and Inter, both under the SIL Open Font License (see `assets/`).
