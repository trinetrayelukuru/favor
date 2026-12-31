# React Bits in Favor

This static app uses browser JavaScript ports of React Bits interactions by David Haz. Keep [the included license](../frontend/REACT-BITS-LICENSE.md) with the app. The [upstream MIT + Commons Clause terms](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md) restrict redistribution of the components and their ports separately from an application.

## Source map

- [Fold Send](https://reactbits.dev/micro/fold-send) by David Haz supplies the three [FoldSend SVG path sequences](https://github.com/DavidHDev/react-bits/blob/main/src/content/Micro/FoldSend/FoldSend.jsx) and the fold, wait, fly and retry interaction. [fold-send.js](../frontend/js/fold-send.js) adapts these to native Web Animations in this DOM app. The compose command previews the fold. Posting waits for a successful write before showing success and keeps the form available on failure. Browsers without path interpolation still see the plane movement. System or in-app reduced motion skips animation and retains submit status. No React or Motion installation is required.

- [ClickSpark](https://github.com/DavidHDev/react-bits/blob/main/src/content/Animations/ClickSpark/ClickSpark.jsx) provides the line burst geometry, easing and shrink behavior. In [bits.js](../frontend/js/bits.js) a delegated trusted click handler draws a brief burst on a small pointer-transparent canvas. Keyboard activation retains the native focus indicator without emitting a pointer effect.
- [SpotlightCard](https://github.com/DavidHDev/react-bits/blob/main/src/content/Components/SpotlightCard/SpotlightCard.jsx) provides the pointer follow equation. Only the current pointer target receives position updates. The CSS gradient reads `--spot-x`, `--spot-y` and `--spot-power`.
- [AnimatedList](https://github.com/DavidHDev/react-bits/blob/main/src/content/Components/AnimatedList/AnimatedList.jsx) provides the sampled spring and staggered reveal pattern. The app uses native HTML controls and the Web Animations API. The same spring drives the bottom sheet's release with `bitsSheet(element, offsetInPixels)`. Dragging itself tracks the finger.
- [DecryptedText](https://github.com/DavidHDev/react-bits/blob/main/src/content/TextAnimations/DecryptedText/DecryptedText.jsx) provides the deterministic initial glyph choice, sequential reveal and separate accessible text. The paper interface avoids scrambling headings and coordinates. This helper is retained for compatibility. The effect never generates a collection code or secures a value.

Call `wireBits()` after replacing the page or sheet content. The helper only wires new elements. Card selectors include `.card`, `.contact`, `.sharing`, `.bento article`, `[data-spotlight]`, `[data-bit-item]` and direct children of `[data-animated-list]`. The browser's reduced-motion preference skips transient effects and spring motion. Existing Glide Select, Stepper and other pattern credits are in [README.md](../README.md).

## Paper interface

- [Swipe Toast](https://reactbits.dev/micro/swipe-toast) and its [official CSS](https://github.com/DavidHDev/react-bits/blob/main/src/content/Micro/SwipeToast/SwipeToast.css) inform the toast travel, easing and swipe-to-dismiss gesture. Favor uses a single live region and a downward entrance. Existing message timers and inline errors are preserved.
- [Rubber Segment](https://github.com/DavidHDev/react-bits/blob/main/src/content/Micro/RubberSegment/RubberSegment.jsx) informs the expanding leading edge on the newly selected map or task filter. The moving ink is a button pseudo-element. Native buttons retain focus and the track scrolls normally. No drag-to-change behavior or Motion dependency is used.
- AnimatedList also handles page changes, profile options, groups, statistics, checkbox feedback and the bottom sheet. SpotlightCard adds a subtle highlight in the selected accent on devices with hover. RubberSegment uses a short, low-stretch slide between selected tabs.
- ClickSpark uses the current accent for primary actions only. Navigation, map controls and filters stay clear of bursts. The composer keeps its own Fold Send feedback. All of these effects follow the app and system motion preferences.

These are adaptations of official source to the existing DOM runtime. No JSX bundle or remotely hosted scripts load. The original drawings, wordmark and ASCII art are Favor assets. The [design reference](https://apps.apple.com/us/app/grug/id6751649802) supplied no bundled artwork, phrases, fonts or code.

## Launch and interaction refinements

The folded street map, location pin, heart and route in [index.html](../frontend/index.html) are original Favor SVG artwork. They render before the external app scripts. The artwork moves into the sign-in screen when required. A ready session can display its first screen immediately. The progress arc lasts at most 4.65 seconds. After five seconds the status text changes, and after twelve seconds a reload link appears if the app is still waiting. The launch UI makes no network requests of its own.

The following React Bits interactions informed the browser implementations. These adaptations use the existing Web Animations helpers. They do not import React components or a new runtime.

- [Animated Content](https://reactbits.dev/animations/animated-content) and [Fade Content](https://reactbits.dev/animations/fade-content) inform the short, staggered entrances. The map and compose screen use opacity to keep their control positions stable.
- [Status Mark](https://reactbits.dev/micro/status-mark) inspired the ring and moving arc while the duration is unknown. Favor leaves the launch view as soon as it has content, including connection errors. It never displays a percentage or treats a pending response as success.
- [Rubber Segment](https://reactbits.dev/micro/rubber-segment) supplies the stretching selection idea for the navigation and group tabs. Only a background moves between the controls. A tab's accessible label and focus target stay fixed.
- [Squish Switch](https://reactbits.dev/micro/squish-switch) inspired the short thumb compression on native settings switches. AnimatedList's spring also supplies feedback for a newly selected map point or a saved place. Changes to GPS distances alone do not replay the entire list.

System and in-app reduced motion skip these transitions. The tests in [launch-qa.cjs](../tests/browser/launch-qa.cjs) hold synthetic responses, simulate failure and check the sign-in handoff and reduced motion in isolated Chrome sessions. Run them with `node tests/browser/launch-qa.cjs` using the same environment as the other browser checks.

## Scope

Favor still runs without a package manager or build tool. Native buttons, semantic lists, dialogs, focus management, map markers and form controls remain part of the static frontend. The ports adapt visual behavior. This is not an all-React implementation. A JSX migration would need React, React DOM, a JSX-compatible build environment and the chosen components' dependencies, including Motion for the original DecryptedText and Hugeicons for the original AnimatedList. No such dependencies are installed by this work.
