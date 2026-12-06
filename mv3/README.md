Extension for playing awesome chiptune from keygenmusic.tk
------

Manifest v3 version.

No bundler: the extension is plain ES modules and runs straight from `src`.
[release-it](https://github.com/release-it/release-it) is used for GitHub releases.

## Development:

1. Check if your [Node.js](https://nodejs.org/) version is >= **20**.
2. Run `npm install` to install the dependencies.
3. Load your extension on Chrome following:
    1. Access `chrome://extensions/`
    2. Check `Developer mode`
    3. Click on `Load unpacked extension`
    4. Select the `src` folder.
4. After changing the code, click the reload button on the extension card.

Run tests with `npm test`.

## Production build:

1. Run `npm run build`
2. `src` is copied to the `dist` folder (load it as unpacked to check the build),
   and a `zip` file is created in the `releases` folder.
   This zip is ready for uploading to the Chrome Web Store.

## Release:

`npm run release`

[release-it](https://github.com/release-it/release-it) is used for GitHub release.

It will bump the version (`package.json` and `manifest.json`), make the `build`, and prepare a release draft with the extension `zip` on GitHub.
