# Third-party components

## CodeMirror

Bundled CodeMirror 5.58.3 editor, Python mode, and listed editing/search addons. MIT license; copyright Marijn Haverbeke and other CodeMirror contributors. Full license: `vendor/codemirror/LICENSE.txt`. This is a pinned local editor bundle.

Official repository: https://github.com/codemirror/codemirror5

## Pyodide / CPython

The browser loader pins **Pyodide 0.28.3**, a WebAssembly distribution of CPython. Its runtime binaries are bundled under `vendor/pyodide/`; no first-use runtime download is required when loaded over HTTP/HTTPS or through the local launcher. Direct `file://` opening uses the online package distribution because browsers restrict local worker imports. Pyodide is distributed under MPL-2.0, with component-specific licenses including Python's license. Consult the bundled license/metadata and official release for complete notices.

Official documentation: https://pyodide.org/en/0.28.3/
Official source/release: https://github.com/pyodide/pyodide/releases/tag/0.28.3
Official core archive: https://github.com/pyodide/pyodide/releases/download/0.28.3/pyodide-core-0.28.3.tar.bz2
SHA-256: `46fd28bfacd5b78333d73f171412cc992a2cab2332b067e4d2181fd255cca730`

## Existing game assets and assessment

Game art and systems are retained from the instructor-supplied project archive. The new Topic 5 quiz PDF was supplied by the user and is included under `source/`; it contains a teacher answer key. No new ownership claims are made for retained assets.

## User-supplied soundtrack
The original `christmas-bgm.mp3` and the two newly supplied recordings `last-christmas.mp3` and `isnt-she-lovely.mp3` are retained. `christmas-playlist.mp3` is a local crossfaded edit of these three recordings. No rights or licenses to distribute the recordings are asserted; obtain appropriate permissions before public distribution.
