REAL PYTHON RUNTIME - OPTIONAL OFFLINE COPY

This ZIP does not include the WebAssembly binary or Python standard-library ZIP.
The browser loads pinned Pyodide 0.28.3 from its CDN on first use.

To prepare an offline copy, run START_GAME.bat or:
  py SETUP_OFFLINE.py
  py launch_game.py

The setup utility downloads the official core release, checks its SHA-256,
and copies only the runtime files into this directory. Later local-server
sessions can use that copy without internet.

Use the local server for an offline copy, not a direct file:// URL.
For a hosted class website, you can prepare these files on your computer and
upload this populated directory with the game. The server is static; it never
executes student Python. Pyodide executes it inside each student's browser.
