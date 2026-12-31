# Favor · Demo and developer guide

[← Back to the project](../README.md)

This guide describes the static browser demo. The [optional connected mode](../backend/README.md) uses a separate Worker and database. The basemap and named places come from OpenStreetMap. The VIT directory is approximate. Friends, simulated stops, tasks, pickup tags and payments are demo data. Use only synthetic data. Device location and browser notifications are optional. The demo runs without login, shared storage or background push.

## Run

From the repository root, run `python -I scripts/package-preview.py --serve`. Open [the local app](http://127.0.0.1:8000/) in a browser. Stop the server with Ctrl+C. The server assembles only the allowlisted browser assets in `dist/public/` and opens the demo directly. Stop and restart after editing source files.

On the [hosted app](https://small-mouse-b9e3.yelkurutrinetra.workers.dev/), choose **Explore demo** to follow this guide. **Continue with Google** opens the separate connected mode. A local record stays in its browser and origin. Changing the host or port gives you a different record. Avoid editing the same demo in several tabs.

## Android and appearance

Under **Profile**, switch between Obsidian, Ember and Paper. Obsidian is the default. The theme belongs to this browser and applies across all four demo profiles. Map layers can be selected separately.

In Android Chrome, open the hosted HTTPS address and select **Profile → Add to home screen**. Chrome may offer installation or a shortcut. The loopback address always points to the device you are using. The manifest includes 192 px and 512 px icons. The notification worker handles taps. Favor does not cache a complete offline map.

The **Walk there with Google Maps** link on a selected pin, single-stop trip or handover opens an external destination. Favor includes only the end coordinates and the walking preference. Google Maps handles the starting location and routing under its own permissions. The built-in trip preview stays local.

## Try the demo

1. Select a demo profile in the header. Use the simulated stop dropdown to move it. Selecting a place on the main map previews it, without moving the stop.
2. Drag, use the arrow keys, zoom with a wheel, pinch or use +/−, then press Enter to select the map center. Hover a label for its name. Hover or tap a blank point for its coordinates and, if close enough, a nearby mapped place. The selected point keeps its exact coordinates. Tap a task icon or its label to see the task, or use the list. Leader lines retain the actual anchors when markers would overlap.
3. Search for a city, business, task, person, campus block or coordinates. Try Kyoto, choose Search worldwide and select a result. Arrow keys and Enter work too. Zoom in and tap Shops. The place count opens a list including businesses without a visible marker. The upper filters affect tasks. The lower place categories are also available from Layers on short screens. The list icon also opens the current places. The map chooses separated icons for readability. The list shows up to 200 matches nearest the view center. Type part of the name for matches across all loaded points in view. Swipe or scroll horizontally for more filters. Drag the mobile sheet handle or activate it with the keyboard to expand.
4. Choose **Pin favor** or use the paper plane in the bottom bar. Choose paperwork, urgency and visibility. The optional public shop name creates an unverified local pin. No private notes or real credentials. Posts to mutual friends appear in Tasks. A mutual demo friend must be within 1.5 km to accept a friends post. Verify this by posting as Mira and switching to Arjun near TT Annexe.
5. Try Leela's urgent parcel as Mira. Accept, open the guided handover, view the demo tag, confirm the sample receipt and form, and complete the review. The help score increases by one. The Vault's three-minute sample tag is a visual placeholder. Its session timer can restart on reload. It is never an authentication factor or secure storage.
6. In Profile, check help history and the balance with each friend. Streaks use dated completions. Older fixture totals can include favors without dates. Use Friends to follow or unfollow. Proximity clears location shares. Live can share demo stops with approved friends or a location with selected groups. Ghost stops the device watch, revokes sharing and pauses nearby alerts. It does not hide posted favors or stop online map requests. Privacy → Reset demo clears all local demo profiles and tasks after confirmation.
7. Save and reopen places with the bookmark icon. Share opens a local copy preview containing a place, coordinates and an optional task title. It sends no message. Add stops in order, then preview the trip. Directions shows straight segments. Walking estimates use 4.5 km/h for short trips. No turn-by-turn navigation, road routing, satellite or terrain service is connected.

## Tasks and groups

1. As Mira, go to **Tasks → Groups → New group**. Name it, select Arjun and create the group. Leave Leela out for a visibility check.
2. Open **Post a favor**, pick VIT Central Library and post. Posting inside a group keeps that audience fixed. From the map or the general **+** button, **Post to** defaults to mutual friends and lists your groups.
3. Use the profile switcher. Leela should see neither this group nor its favor. Arjun can open the group, see the post and accept it within 1.5 km of the pin. Choose the library as his simulated stop if needed. Finish the handover in Vault.
4. As Mira, use **Manage members** to add or remove people. Other members can use **View members → Leave group** and confirm. Creators stay in their groups. Finish a person's outstanding posts and accepted favors before removing them or leaving.

A profile can belong to any number of groups within browser storage limits. The creator adds people directly from the four demo profiles. Members can see previous group posts and status, including completions. The nearby-only option limits visibility to 1.5 km except for the poster and assigned helper. Only those two can open an accepted handover. Members do not need to follow each other. Group membership does not change who can see a simulated stop.

To delete a favor you posted, select it in **Tasks → Favors** or open your pin on the map. Choose **Delete favor** and confirm. Deleting an accepted favor closes its handover and creates a generic cancellation notice for the helper. Deleting a completion removes the post and its log entry while retaining help scores and streak credit. Deletion cannot be undone. It does not erase separately saved locations.

Groups and favors live in this browser's existing demo record. There are no real accounts, server permissions, invitations, messages to other devices or cross-browser sync. Membership checks control what the UI shows. Anyone with browser access can switch profiles or inspect the record. Leaving removes group access, but scores, previously copied information, saved places, trip stops and a chosen simulated stop can remain. Use synthetic data only.

## Location and alerts

- **Map → GPS → Use my location** asks for browser permission after a tap. A successful reading replaces the demo origin for the map, nearby eligibility, distances and trip previews. The phone's position can be approximate. The device location does not automatically become a posted favor pin. Tap the map to choose a pin. **Stop GPS** returns to the saved demo stop. If permission is denied or unavailable, use the simulated stops.
- **Tasks → Groups → choose group → My location → Always visible here** controls your location separately for each group. Everyone starts hidden. Enabling it shares your demo stop or the exact device reading when available with all current members, including new ones. The switch stays on across visits. Proximity and Ghost turn off all shares. Leaving or removal clears that group's switch. Friend sharing still uses only simulated stops. A group posting a favor does not grant location access.
- The location watch pauses while the page is hidden and ends on profile changes, Ghost, manual stop, errors or reload. No background tracking. GPS readings stay in memory. A shared reading can be viewed in the same tab for up to five minutes after capture by switching demo profiles. The member map displays a timestamp and estimated accuracy. Without a fresh reading the shared demo stop is shown. A deliberate post, trip stop or saved map point can separately store a place.
- The **bell** opens recent activity. It shows the latest relevant update per favor and the most recent cancellation. Proximity entries are limited to the 1.5 km radius, with repeat entries suppressed for ten minutes. Members see only activity for accessible favors. Use **Enable device alerts** for optional browser notifications, including a confirmation alert. OS text omits names, places and task details. Updates for inactive demo profiles are checked on switching profiles. Turning off the app preference does not revoke the browser's site permission.
- Phone permissions require a secure browser context and platform support. Loopback works on the computer serving the app. A phone's loopback URL points to the phone itself. Plain HTTP on a Wi-Fi IP generally cannot use geolocation, service workers or notifications. A physical phone test needs an approved HTTPS origin or a local secure test setup. Some browsers, including iOS, have additional home-screen and push restrictions. In-app activity works without notification permission. No server or push subscription delivers updates to a different device or while Favor is closed.

## Maps and privacy

The main page uses the [OpenFreeMap public instance](https://openfreemap.org/) for vector tiles. Attribution is [OpenFreeMap](https://openfreemap.org/) [© OpenMapTiles](https://www.openmaptiles.org/) Data from [OpenStreetMap](https://www.openstreetmap.org/copyright). The local renderer reads the [OpenMapTiles schema](https://openmaptiles.org/docs/schema/) directly. No SDK, account, payment or key is needed.

- The map starts on the selected simulated stop. The original VIT examples and saved pin indices remain intact. Pan anywhere in Web Mercator (roughly 85.05° south to 85.05° north). A tab remembers the last view while navigating with the same demo profile and stop. The crosshair returns to your stop. Selecting a result changes the view. Move demo stop changes the simulated position.
- Displayed tiles reveal the viewed area to the tile provider. Hover, local matches, category filters and coordinates do not make separate geocoding requests. Moving the camera can request new tiles. Using GPS or viewing a shared position can load tiles for that area. Browser geolocation starts only after user opt-in.
- Search worldwide submits the typed query to [Photon](https://github.com/komoot/photon#demo-server). Use public place names only. The public demo is for very occasional searches. Production or heavier use needs a separately hosted search service. No search-as-you-type traffic or automatic fallback to a credentialed service. A small in-memory cache avoids repeating recent queries. Search results may differ from the tile dataset.
- At zoom 14 and higher, named POIs come from visible tiles. Data can be incomplete, stale or misclassified. Zoom closer for more detail. Mapped pins can indicate a building center rather than the entrance. Dashed markers, where present, are local or approximate. Custom names remain unverified. The VIT landmarks are approximate demo data.
- When tiles are unavailable the view shows a coordinate grid and a retry control. Any available campus samples or saved custom pins are labeled separately. Partial coverage, zoomed-out maps and no mapped matches have distinct messages. No real-time inventory, opening hours, directions or guarantee of availability.
- The old local Geoapify adapter is not loaded. Its saved settings have not been migrated or removed. Do not activate the legacy test pages. The new map only uses anonymous requests and never needs a provider key.

## Development

The application starts in [frontend/index.html](../frontend/index.html). Run the preview command above from the repository root. [scripts/public-files.json](../scripts/public-files.json) maps the folders to their public URLs, including the original manifest, notification worker and JavaScript paths. The browser tests read the same manifest.

- **Data.** [model.js](../frontend/js/model.js) contains demo rules. Keep the existing storage key and saved place indices stable. The connected API and database migrations live under [backend](../backend/README.md).
- **Maps.** [locations.js](../frontend/js/locations.js) links search, gestures and pins. [world.js](../frontend/js/world.js) reads public vector tiles. [explore.js](../frontend/js/explore.js) handles the drawer, filters, bookmarks and trips. Keep [assets.ts](../frontend/config/assets.ts) valid as browser JavaScript. The packager publishes it as `config/assets.js`. Only public settings belong here.
- **Design.** [surfaces.css](../frontend/css/surfaces.css) defines the final layout and visual hierarchy. [mobile-shell.css](../frontend/css/mobile-shell.css) handles touch controls and the keyboard. [React Bits documentation](react-bits.md) describes the browser ports and license. Other pattern references include [Glide Select](https://reactbits.dev/micro/glide-select), [CountUp](https://reactbits.dev/text-animations/count-up) and [Stepper](https://reactbits.dev/components/stepper).
- **Packaging.** `python -I scripts/package-source.py` creates the source and preview archives under `dist/`. `python -I scripts/package-preview.py --worker-assets` assembles the public file list in `dist/public/`. The static asset binding points to `dist/public/`. Use `python -I scripts/package-worker.py` for a standalone Worker bundle. These commands stay local.

## Isolated verification

Run the first three checks from the repository root using Node.js. The remaining browser suites use Windows, Node.js, Python 3 on PATH as `python`, and Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`. The Windows-only pipe helper does not open a debugging port.

```powershell
node tests/unit/model-test.cjs
node tests/unit/groups-test.cjs
node tests/unit/mobile-test.cjs
node tests/browser/ember-qa.cjs
node tests/browser/mobile-qa.cjs
node tests/browser/groups-qa.cjs
node tests/browser/brand-qa.cjs
node tests/browser/launch-qa.cjs
node tests/browser/keyboard-qa.cjs
node tests/browser/surfaces-qa.cjs
node tests/backend/connected-qa.cjs
node tests/backend/live-qa.cjs
node tests/browser/vault-qa.cjs
node tests/browser/gesture-qa.cjs
node tests/browser/paper-qa.cjs
```

The Ember checks use synthetic vector tiles and stand-in browser installation events. To regenerate the maskable icons from the original envelope, run `node scripts/make-icons.cjs` with the browser test prerequisites. The mobile checks substitute GPS readings, permission responses, notification delivery and service worker clients. They never request real permissions. These offline browser suites share browser-qa.cjs and browser-pipe.py. They use inherited pipes, temporary Chrome test profiles, in-memory state, blocked HTTPS, and intercepted project files. They do not need a running server.

For an occasional live public data check, run `node tests/browser/world-qa.cjs`. The same isolated browser harness allows only public map tiles and specific public test queries. Its outage cases temporarily reject requests in the test page and verify recovery. To exercise rotation on public map data, run `node tests/browser/rotate-qa.cjs`. Reports and screenshots go to the ignored `test-results/` folder. The paper test checks rendered text and solid background colors for active views, sizes of form controls and buttons, keyboard input, motion and touch emulation. It does not measure glyph antialiasing, the canvas, every hover state or complex color compositing. Map labels and markers also have list equivalents.

Run the browser suites sequentially. Multiple Chrome instances on a busy computer can cause timeout failures. Browser emulation does not verify a physical phone, a real screen reader, clipboard integration, GPS accuracy, native notifications or installed-PWA behavior. Remote push and private document storage are outside this build.
