# Quran Reading Path

A set of pages for learning to read the Quran as an adult, starting from the Arabic alphabet. The sounds are written right to left under each Arabic word, so your eyes move the same way as the Arabic.

## What's here

- `index.html` is the home page. Start here.
- `path.html` is the 16-week plan, about 25 minutes a day, with a daily checklist and flashcards.
- `reader.html` has all 114 surahs with the sounds under every word and the English meaning.
- `study-plan.md` is the written study plan: the phases, what you need, and how to practice.

## Put it on your phone

**iPhone or iPad:** open https://chowdhurynebras-tech.github.io/Quran/ in Safari. Tap Share (on newer iPhones, tap the ••• button first), then Add to Home Screen. Leave "Open as Web App" on and tap Add.

**Android:** open the same address in Chrome, tap the ⋮ menu, then Add to Home screen or Install app.

It opens full screen from its own icon. The first time, keep it open for a minute while you're online so it can save all 114 surahs. After that the plan, flashcards and reader work offline. Audio and video links still need a connection. The reader's settings show how many surahs are saved.

## On a computer

Open the same address in any browser. You can also download the files and open `index.html`. No install or build step is needed.

## Saving your progress

Your ticks, flashcard boxes, bookmarks and settings are saved on the device you use, in that browser or app. Clearing your browser data clears them, and so does deleting the app from your phone.

An iPhone keeps a home screen app's data separate from Safari's. When you add the app from Safari (iOS 17.2 or later), your progress comes with it: Safari keeps a short copy of it in a cookie for this site, and the app reads that once and deletes its own copy. To move progress any other way, open the plan, go to Settings, tap "Copy my progress", then tap "Paste progress" in the other place. Pasting adds to what's there and removes nothing.

## Changing the site

Edit the files and push to `main`. The app gets the new pages the next time it opens online, and shows a refresh button if it was already open. There is no version number to change.

- `manifest.webmanifest` and `icons/` hold the app's name and icon. An iPhone only reads these when the app is added.
- `pwa.js` handles saved progress and updates.
- `sw.js` handles offline use. A new page has to be added to its `PAGES` list to work offline.
- `text/` and `fonts/` hold the Quran text and fonts, so nothing has to load from other sites.

## Credits

Quran text and English meaning: [quran-json](https://github.com/risan/quran-json) 3.1.2, CC BY-SA 4.0. Fonts: Amiri, Amiri Quran and Source Sans 3, SIL Open Font License 1.1.
