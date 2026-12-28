# Veyra website

The public page for Veyra, a chat app in development. Static pages without a build step: `index.html`, `style.css` and `site.js`, and the same in German under `de/`. Pushing to `main` updates the site.

## German

The pages in `de/` are written by a script from the English ones and the texts in `tools/de.txt`. Never change them by hand. After any change to the English pages or to a text in a script:

    python3 tools/german.py

It lists every text that has no German version yet and writes nothing until `tools/de.txt` has them all. In the scripts, a text people see goes through `t('…')`.

## Moving the roadmap along

Keep the latest dated stops visible and move older cards into the expandable history in `.early`. The visible stops are the list items in `#route` in `index.html`. When something ships, move it out of the stop with `id="now"` into a new dated stop above it. The boat stops at `id="now"` by itself, and stops after it have `class="next"`.

## What to update after each round of work

- The roadmap, as above.
- The supported engines and number of rule sets in `#code`.
- The feature tiles in `#features`, and the three questions in `rules` in `site.js` if one of those rules changes.
- The notes on what is and isn't encrypted in `#private`.

Everything that moves has to stop with the pause button and with reduced motion, and the text has to be readable without scripts.

## Help section

`help/` is one page with every article in it: `index.html` has the text, `help.js` shows one article at a time and searches all of them. The Veyra app opens `help/`, so that address and the `id` of each article have to stay the same.

- To add an article, write an `<article id="...">` and link it in `#topics` (the list at the side, which also sets the order) and in one of the front page's cards.
- Every `<h2>`, `<details>` and glossary entry needs its own `id`. Search and links use it.
- `data-keys` holds other words people may search for.
- The names in bold are the labels in the app, in both languages. Check them when the app changes, and update the version date in the footer.

## Artwork

The coast and campsite are drawn in `assets/coast.svg` and `assets/camp.svg`. When the demo changes, refresh the 1200 × 630 link previews in `assets/share.png` and `assets/share-de.png`. Check the logo, headline and conversation in each language.

Gabarito and Inter are both under the SIL Open Font License (see `assets/`).

## Checking a change

After generating the German pages, run `python3 tools/check.py` to check local links, language-specific social cards, article order, duplicate IDs and matching English and German anchors. Run `node --check site.js` and `node --check help/help.js` for script syntax.

Try the homepage at phone and desktop widths in both languages. In the example chat, start a draft, switch channels, and return to check it. Send a message, immediately select another channel, then verify the delayed reply and unread count belong to the original one. Try the channel selector on a narrow screen. In the bot directory, search for a missing name and then for Ticket Desk. Check that Back keeps the query. Guide requests one permission and Ticket Desk requests two.

In the example chat type `/ti` or `/gu`, press the down arrow and Enter. Follow a ticket to the transcript, search for a help topic, then try granting and removing each permission. These examples run locally and should never ask for credentials or contact a bot. Check Escape in the mobile menu, the animation pause control and reduced motion. In Help, search for `ticketpanel` and open the matching section.
