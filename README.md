# NATO Speller

Say NATO code words and get the letters: "Mike Alpha Delta Echo" becomes **MADE**.

**[Try it live](https://northwindapps.github.io/nato-speller/)**. It runs in the browser on phone and desktop, with nothing to install.

![A list of dictated code words, each followed by its letters](docs/screenshot.png)

It is for taking down names, codes and serial numbers that someone spells out loud.

## What it does

- Takes dictated or typed code words and keeps the results in a list, saved in your browser.
- Reads any entry back as code words, at a speed you choose.
- Copies a single code, or exports the whole list as a CSV file.
- Opens without a connection after the first visit.

| You say | You get |
|---|---|
| Alpha Echo three | `AE3` |
| Alpha dash Echo | `A-E` |
| Alpha underscore Echo | `A_E` |
| Alpha dot Echo | `A.E` |

## Design decisions

**Symbols are spoken words.** Speech recognition adds punctuation by itself: "three three" can come back as `3.3`. The app can't tell those marks from intended ones, so it ignores punctuation inside words and numbers. You say "dash", "underscore" or "dot" instead.

**Every word gives its first letter.** Speech recognition often swaps a code word for a similar one, usually with the same first letter: "Mike Alfa Delta Eko" is still `MADE`. Number words become digits.

**You can correct before saving.** Dictation fills an editable box and never adds to the list directly. Dictating again continues the same text, so a long code can be said in parts.

**Offline support is a small service worker.** The build lists its own files and versions them by content. The app opens from the saved copy and downloads updates in the background, so a new version appears the next time it is opened.

## Browser support

Dictation needs a browser with the Web Speech API, such as Chrome or Safari. Some browsers send audio to an online service to recognise it, so dictation may not work offline. Typing works everywhere.

## Development

Built with React, TypeScript and Vite. Needs Node 24 or newer.

```sh
npm install
npm run dev     # start locally
npm test        # conversion rules
npm run build   # type-check and build
```

The conversion rules are in [`src/nato.ts`](src/nato.ts). Pushing to `main` runs the tests and publishes to GitHub Pages.

## License

[MIT](LICENSE)
