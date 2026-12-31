# Favor CLI v1.0 · Stage 1 archive

> This is an earlier UI experiment. For the working app, start with [the repository README](README.md) and the root [index.html](index.html).

The Stage 1 shell is separate from the earlier demo. Visit /favor/ on the existing loopback server, with this folder as its document root. Use HTTP for ES modules. This preview needs no installation, API credentials, service registration, or external assets. Its content policy blocks provider calls.

Select a command or a bottom navigation link to change the active window. Use arrow keys, Home, End, or 1–4 while focus is in either group. Routes support browser history and reload. Screen contents are intentionally deferred. This shell never reads the earlier demo's local storage or enables location sharing.

- favor/index.html, icon.svg and app.webmanifest define the Favor entry point and identity. The manifest is scoped to /favor/. Installation is unverified and no service worker is registered.
- src/index.css contains the palette, type stack, scrollbars and responsive layout. Fonts resolve locally to JetBrains Mono, Geist Mono or a monospace fallback.
- src/shell.js owns window selection, URL state and accessible keyboard navigation. Native links work with the existing React Bits interaction ports in bits.js. See BITS.md and REACT-BITS-LICENSE.md. No React packages are installed. A true React conversion would require React, React DOM, a JSX build pipeline and any per-component dependencies.
- Edit src/config/assets.ts and run node sync-favor.cjs with Node 24 to regenerate the browser module. This strips TypeScript syntax without loading any keys. The example VITE_ variables are placeholders. A static server does not evaluate .env files. Client-exposed variables are always public.

Run node favor-qa.cjs using the included Windows Chrome and Python test harness. It uses intercepted files, disposable profiles and synthetic in-memory storage, without a listening port.
