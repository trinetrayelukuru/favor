<p align="center">
  <img src="docs/images/cover.svg" width="100%" alt="Favor — One trip. Two errands. Share a pickup with friends already nearby.">
</p>

<p align="center">
  <strong><a href="https://small-mouse-b9e3.yelkurutrinetra.workers.dev/">Open Favor</a></strong> &nbsp; · &nbsp;
  <a href="#download-and-install">Download</a> &nbsp; · &nbsp;
  <a href="#try-it-solo">Try the demo</a> &nbsp; · &nbsp;
  <a href="#use-it-with-friends">Use it with friends</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp;
  <a href="backend/README.md">Backend setup</a>
</p>

# Favor

A project by [@trinetrayelukuru](https://github.com/trinetrayelukuru)

I started Favor for my campus, VIT Vellore. **If a friend is already heading to the library, why should we both make the trip?**

With Favor, I can pin a book pickup at the library and share it with my group. A friend nearby can accept it, check the handover details and earn a help point when we meet. The same idea works for parcels, groceries and documents anywhere in the world.

**Sharing a pin is separate from sharing your live location.** Your group can see where to pick up the book without seeing where you are.

<p align="center">
  <a href="docs/images/welcome.png"><img src="docs/images/welcome.png" alt="Favor sign-in and Explore demo choices" width="30%"></a> &nbsp;
  <a href="docs/images/map.png"><img src="docs/images/map.png" alt="Nearby book, parcel and document pins on the map" width="30%"></a> &nbsp;
  <a href="docs/images/tasks.png"><img src="docs/images/tasks.png" alt="Tasks with an urgent pickup and an open request" width="30%"></a>
</p>
<p align="center"><em>Choose a mode · Find a nearby pin · See who needs help</em></p>

## Download and install

**Android** · [Open Favor in Chrome](https://small-mouse-b9e3.yelkurutrinetra.workers.dev/) → **⋮** → **Add to Home screen** → **Install**. If Chrome offers **Create shortcut**, choose that instead. Favor runs as a web app, so you don’t need an APK.

**Source code** · Open [GitHub Releases](https://github.com/trinetrayelukuru/favor/releases), expand **Assets** and choose **Source code (zip)**. Extract the ZIP and follow [Run locally](#run-locally).

## Try it solo

Open [Favor](https://small-mouse-b9e3.yelkurutrinetra.workers.dev/) and tap **Explore demo**. Four fictional profiles share a single browser record. You can finish this walkthrough without signing in or granting GPS access.

1. Choose **Mira** from the profile switcher. Open **Tasks → Groups → New group**. Name it *Library club*, add **Arjun** and create the group.
2. Tap **Post a favor**. Select **Collect a book** at **VIT Central Library**, require a sample receipt and post.
3. Switch to **Leela**. She’s outside the group, so the request stays out of her feed.
4. Switch to **Arjun**. Set the **Demo stop** to the library. Open the request under **Tasks → Groups → Library club** and accept it.
5. In **Vault**, open the pickup, confirm the sample receipt and finish the review. Check the new help point and favor balance under **Profile**.

Demo data stays in this browser. Anyone using the demo can switch profiles. Use fictional details only. Signing in keeps this data separate from your account.

## Use it with friends

| Step | What to do |
| --- | --- |
| **1 · Sign in** | Open the [hosted app](https://small-mouse-b9e3.yelkurutrinetra.workers.dev/) and select **Continue with Google**. The same button handles new and returning accounts. A verified Google email from any domain works. |
| **2 · Invite** | In **Tasks → Groups**, create a group, then select **Invite a friend → Create invitation**. Send it privately. Your friend chooses **Join with an invitation**. Each invitation works once for 24 hours. Creating a new one replaces the unused one. |
| **3 · Pin** | In the group, select **Post a favor**. Search for a public meeting place or tap the map. Choose a job, meeting instructions, urgency and any receipt or form confirmations. Check the group before posting. |
| **4 · Accept** | A member opens the pin and taps **Check distance & accept**. Favor checks one GPS reading. The helper must be within **1.5 km** with reported accuracy of **500 m or better**. Only one person can claim the request. |
| **5 · Hand over** | The helper opens the accepted request in **Vault**, follows the meeting instructions, confirms any required items and taps **Complete favor**. Completion earns **one help point**. |

<p align="center">
  <a href="docs/images/group.png"><img src="docs/images/group.png" alt="Library club with a book pickup, member controls and hidden location" width="30%"></a> &nbsp;
  <a href="docs/images/privacy.png"><img src="docs/images/privacy.png" alt="A custom audience with one of two group members selected" width="30%"></a> &nbsp;
  <a href="docs/images/handover.png"><img src="docs/images/handover.png" alt="Ember theme showing the simulated three-step pickup in the demo Vault" width="30%"></a>
</p>
<p align="center"><em>Post to a group · Pick who can see you · Follow the handover</em></p>

All six screenshots show the app in Chrome with synthetic profiles and test data. The streets above are test tiles. The Ember handover shows a demo-only countdown. Tap any screenshot to enlarge it.

## Explore the app

| Area | What you can do |
| --- | --- |
| **Map** | Pan and zoom worldwide. Search by place, task or coordinates. Explore food, shops and transit. Tap a point or a labeled pin, or open the list of nearby places. Filter favors by distance, errand, pickup, urgency or ownership. |
| **Trips** | Bookmark places, preview details to copy, and add multiple stops in order. The trip preview uses straight lines and walking estimates. **Walk there with Google Maps** opens external directions. In connected mode, bookmarks and trips last until reload. |
| **Tasks** | Switch between **Favors** and **Groups**. Track open, accepted and finished work. The author can delete a favor for everyone. Earned points remain. Group creators manage members, and members can leave after resolving active favors. |
| **Vault** | See pickup instructions after acceptance. The connected checklist records receipt and form confirmations. It accepts no document uploads or authentication codes. The demo uses sample paperwork and a simulated pickup tag. |
| **Profile** | Edit your photo and unique @username, check your help score and review group sharing. The local demo also includes following, mutual favor balances, streaks and completion history. |
| **Appearance** | Choose Obsidian, Ember or Paper. Signed-in settings also offer accent colors, compact layout and reduced motion. Map controls let you hide place markers or labels and turn off Fold Send. |
| **Access** | Use a phone or tablet in either orientation. Tab through controls, press the arrow keys to pan a focused map, Enter to select its center and Escape to leave details. Motion follows the system and app preferences. |

### Location and notifications

Open the sharing button on **Map** or **Profile → Settings → Location & Privacy**. Set a default for new groups and review each existing group.

- **Ghost / Hidden** keeps your position out of that group. Existing memberships start hidden.
- **Everyone in Group** includes members who join later.
- **Custom** shares with only the members you select in that group.

A person who shares several groups with you can see you through **any** group you grant access to. Saving an audience pauses the broadcast. Tap **Start live sharing** when ready. Open a visible friend’s marker for their distance and nearby favors. Live positions expire after 60 seconds without an update. Hiding your position leaves your posted pins visible.

In **Settings → Notifications**, choose favor requests and proximity alerts separately. Set a radius from **100 m to 2 km**. Proximity checks can run without sharing your position. Use the bell for recent activity. Device alerts need browser permission. **Keep Favor open** for updates. There is no closed-app push or continuous background tracking.

### Map privacy

The map provider receives the area you view. **Search worldwide** sends your query to Photon. Opening walking directions sends the destination to Google Maps. Place coverage varies by area. If tiles are unavailable, Favor shows a labeled coordinate grid. [More about map data and privacy](docs/guide.md#maps-and-privacy)

## Run locally

The static demo needs Python 3 and a browser. A single command assembles the browser files and runs the demo. No package installation or API key is required.

```sh
git clone https://github.com/trinetrayelukuru/favor.git
cd favor
python -I scripts/package-preview.py --serve
```

Open [127.0.0.1:8000](http://127.0.0.1:8000/). The server opens the demo directly and serves only `dist/public/`. Restart it after editing frontend files. Stop it with **Ctrl+C**. On systems where Python 3 is named `python3`, use that command instead.

**Running your own connected instance** requires a Cloudflare Worker, D1 and a Google web OAuth client. Follow the [backend guide](backend/README.md) for the database migrations, callback, bindings and checks. Keep secrets out of client files and Git. Serve only the packaged public assets on a public host.

## Inside the repository

| Folder | What’s inside |
| --- | --- |
| [frontend/](frontend/) | The [entry page](frontend/index.html), [JavaScript](frontend/js/), [styles](frontend/css/), [images](frontend/images/) and [public configuration](frontend/config/assets.ts) |
| [backend/](backend/) | Cloudflare Worker, Google sign-in, group and location APIs, D1 migrations and [setup instructions](backend/README.md) |
| [tests/](tests/) | [Unit tests](tests/unit/), [browser workflows](tests/browser/) and [backend fixtures and integration tests](tests/backend/) |
| [scripts/](scripts/) | Preview server, public asset list, icon generator and package builders |
| [docs/](docs/) | [Developer guide](docs/guide.md) and [screenshots](docs/images/) |

The [asset manifest](scripts/public-files.json) maps organized source folders to the app’s existing URLs. Keep credentials, local Wrangler state, generated archives and test captures out of commits.

### Verify a checkout

Run these checks with Node.js 24. The backend tests use an in-memory database and synthetic identities.

```sh
node tests/unit/model-test.cjs
node tests/unit/groups-test.cjs
node tests/unit/mobile-test.cjs
node tests/backend/backend-test.mjs
node tests/backend/social-test.mjs
```

The [browser test guide](docs/guide.md#isolated-verification) covers simulated phones, touch, rotation, keyboard use, reduced motion and the connected workflows. Physical Android, screen reader and real GPS testing remain separate checks.
