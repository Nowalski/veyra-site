# Veyra website

The [English](https://nowalski.github.io/veyra-site/) and [German](https://nowalski.github.io/veyra-site/de/) pages run on GitHub Pages. Publishing to `main` updates the public site and its [help center](https://nowalski.github.io/veyra-site/help/).

## Find a guide

| Task | English | Deutsch |
|---|---|---|
| Server settings, uploads and mailboxes | [Manage a server](help/index.html#server-panel) | [Server verwalten](de/help/index.html#server-panel) |
| Share files from a PC or NAS | [My storage](help/index.html#own-files) | [Mein Speicher](de/help/index.html#own-files) |
| Continue an interrupted export | [Resume an export](help/index.html#your-data-retry) | [Export fortsetzen](de/help/index.html#your-data-retry) |
| Understand private chat delivery | [Offline messages](help/index.html#private-chats-off) | [Offline-Nachrichten](de/help/index.html#private-chats-off) |
| Read Windows call measurements | [After a call](help/index.html#calls-memory) | [Nach dem Anruf](de/help/index.html#calls-memory) |

## Try it locally

Run `python3 -m http.server 8080 --bind 127.0.0.1` from this directory and visit [localhost:8080](http://127.0.0.1:8080/). The compiled sky ships in `assets/sky.wasm`. No compiler or package install is needed to view it.

Move your pointer to form constellations, tap the sky for sparks or select one of the floating chat and voice invitations. Use the arrows beneath the island or swipe across it to switch communities. Each has its own chat history, voice room and soundscape. Select **Sound off** to turn on locally synthesized audio. The pause button controls visual motion, independently of the sound.

For a copy that opens from disk, run `python3 tools/portable.py ../Veyra-Blood.zip`. Extract the archive and open `index.html`. The exporter embeds the Wasm module and fonts and rewrites directory links for local browsing.

## Change the sky

[Blood](https://github.com/anomalyco/blood) drives the animation. The frame function in [sky/main.blood](sky/main.blood) computes the stars, meteors, orbital flight, pointer connections and tap effects. [twilight.js](twilight.js) supplies three Canvas 2D primitives, passes in the rendered illustration bounds and pauses the frame loop offscreen or in hidden tabs. Reduced motion keeps the scene still. If Wasm is unavailable, the artwork, page and demos continue to work. [atmosphere.js](atmosphere.js) handles optional Web Audio separately.

To change this code, use Blood 0.0.26 with Clang and wasm-ld (tested with LLVM 19). Follow the [Blood skill](https://github.com/anomalyco/blood/blob/main/skills/blood/SKILL.md) for setup. If needed, set `BLOOD_CC` and `BLOOD_WASM_LD` to the compiler and linker paths. From the site root, run

```sh
cd sky
blood test --engine vm
blood check
blood lint
blood build sky.frame --target wasm32-unknown-unknown --emit cdylib -o ../assets/sky.wasm
cd ..
node sky/smoke.mjs
```

The VM tests exercise the calculations. The Node smoke test checks the actual browser module, including its imports, finite coordinates, orbit alignment in both layouts, pointer lines and tap burst. Keep the emitted Wasm and Blood source together in the same change. The linker allows unresolved symbols for the three host functions, so check the import list before shipping.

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
- Check labels in both languages against the corresponding desktop and launcher builds. The date in the footer identifies the build the instructions cover. Keep it when only the writing changes.
- Add search terms to the closest heading with `data-keys`. A setting name like `mailbox.on` should take the reader straight to its control.
- Check the homepage links in the roadmap and above the footer. Keep public examples free of private hostnames, real invites, account details and login links.

## Artwork

The three miniature worlds, galaxy background and closing landscapes in `assets/` are original AI-generated illustrations encoded as WebP. Keep each island centered on a transparent square. The orbit is defined in a 1000 × 1000 SVG in `index.html` and in the Blood flight calculations. Update both if you move the path. The chat attachment is `assets/camp.svg`. When the hero changes, refresh the 1200 × 630 link previews in `assets/share.png` and `assets/share-de.png`. Check the logo, headline and invitations in each language.

Gabarito, Inter and Instrument Serif are under the SIL Open Font License (see `assets/`).

## Checking a change

From the repository root, check the generated translations without rewriting them, then verify local links, preview images, article navigation, heading IDs and both languages’ anchors.

```sh
python3 tools/german.py --check
python3 tools/check.py
for file in site.js showcase.js twilight.js atmosphere.js help/help.js
do
  node --check "$file" || exit 1
done
node sky/smoke.mjs
```

In Help, search for `8 MiB`, `mailbox.on`, `RAM` and `NAS offline`. Open a result with Enter and switch languages. The translated page should show the same heading. Check that an empty result clears the previous selection and that Escape closes the list.

Try the homepage at phone and desktop widths in both languages. Swipe through all three islands, change the selection with the keyboard, and check that the app rail reflects the choice. Try turning the sound on and off and switching tabs. The sky and audio should pause when the browser tab is hidden. Verify that the feature tabs work with arrow keys and that links to individual controls open their tab.

In the example chat, start a draft, switch channels, and return to check it. Send a message, immediately select another channel, then verify the delayed reply and unread count belong to the original one. Try the channel selector on a narrow screen. In the bot directory, search for a missing name and then for Ticket Desk. Check that Back keeps the query. Guide requests one permission and Ticket Desk requests two.

In the example chat type `/ti` or `/gu`, press the down arrow and Enter. Follow a ticket to the transcript, search for a help topic, then try granting and removing each permission. These examples run locally and should never ask for credentials or contact a bot. Check Escape in the mobile menu, the animation pause control and reduced motion. In Help, search for `ticketpanel` and open the matching section.
