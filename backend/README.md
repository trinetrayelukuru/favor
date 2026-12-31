# Favor for groups

[Back to Favor](../README.md) · [Static demo guide](../docs/guide.md)

The ordinary static preview is a local demo. A static ZIP by itself cannot sign anyone in or share a favor between phones. This optional backend uses one Cloudflare Worker for both the app and its API, one D1 database and a Google web OAuth client. This repository does not include working credentials or a live database.

## What works in the isolated test

1. A visitor can choose **Sign in with Google** on a configured host or try the local demo. Favor accepts Google accounts with a verified email, without a college-domain filter. Arbitrary email/password accounts are outside this version.
2. Open **Tasks → Groups** and create a group. Choose **Invite a friend → Create invitation**. Send the invitation privately. Anyone who receives it can redeem it once within 24 hours. A new invitation replaces the previous one.
3. A second account can choose **Join with an invitation**. Members see previous posts, first names, favor pins and completion status. The creator can remove members. A member can leave once they finish or resolve outstanding favors. The creator cannot leave.
4. Post a favor for a group using a public pin. Choose a task type and a meeting instruction. Optionally require a receipt or form confirmation. Other members can open the pin through **Map** or **Tasks**.
5. A helper taps **Check distance & accept**. The browser requests one location reading, even if the map already has a position. The Worker checks for a reported accuracy of 500 m or better and a distance of at most 1.5 km. A conditional database update permits one helper. Browser-reported coordinates can be inaccurate or falsified.
6. The participants see meeting instructions. The helper checks any required boxes under **Vault** and completes the favor. Completion awards one help point. The poster can delete a favor. Deleting a completion keeps the score.
7. The foreground tab checks for changes every 15 seconds. Refresh is also available manually. Drafts and open dialogs are left intact. Sign out in **Profile**.

## Profiles and live sharing

Use **Profile → Settings** when signed in. Pick a unique username or keep your generated member label. Photo selection crops a 144-pixel square JPEG before upload. Only the account and current co-members can request that thumbnail. Appearance choices are saved in this browser. Account preferences and group audiences are stored in D1. **Settings → Map & controls** saves local switches for place markers, pin labels, Fold Send and signed-in OS alerts. This last switch silences device notifications without changing browser permissions or disabling the inbox. In the demo, open **Profile → Map & controls**. The keyboard uses the [visual viewport](https://developer.chrome.com/blog/viewport-resize-behavior/) and scrolls the active form pane. Maps retain the [required linked data credits](https://openfreemap.org/).

**Map → Hidden** and **Settings → Location & Privacy** open the same controls. Existing memberships start hidden. Set an audience per group or a default for future groups. Everyone includes future members. Custom starts empty. A member can see your position through any other group that grants them access. Saving audience changes stops the current broadcast. Start live sharing explicitly after confirming your choices.

A live session shares one current position with Favor. Updates replace the previous fix. Access expires after 60 seconds without an update. The next live query removes expired entries. The browser attempts to stop sharing when hidden. Restart on return. The server checks current memberships and grants on each read. A previously delivered fix may stay visible until the next poll or expiry. No system can retract a copy someone already saved. This expiry governs app access, not database backups.

In **Notifications**, proximity checks use local GPS and visible favors and friends. They do not start a broadcast. A 40 m exit buffer reduces repeated alerts at the boundary. Group requests and updates have a separate switch. Alerts appear in the current session's inbox. Optional OS notices use a generic message without location coordinates. There is no remote push delivery or closed-app tracking. GPS precision and notification support vary by device. The separate demo mode uses synthetic profiles.

## Local verification without credentials

From the project root, using the existing Node.js 24 and Python 3 tools on Windows, run

```powershell
node tests/backend/backend-test.mjs
node tests/backend/connected-qa.cjs
node tests/backend/social-test.mjs
node tests/backend/live-qa.cjs
node tests/browser/keyboard-qa.cjs
python -I scripts/package-preview.py --worker-assets
```

The first test calls the actual Worker request handler with an in-memory SQLite adapter. It simulates the Google token and user-info endpoints. The second uses the existing Chrome debugging pipe harness, synthetic account sessions, simulated GPS and a memory-only browser store. It intercepts the API locally and blocks provider connections. No test login or API shortcut is shipped in the Worker. The social tests cover permitted audiences, revocation, expiry, profile changes, proximity events and alert delivery to a stub. The keyboard suite resizes the browser viewport. The final command assembles the public allowlist under `dist/public`. It does not publish anything. Run it again after UI changes.

These tests do not exercise a deployed Worker, real D1, the OAuth consent page, browser cookie handling across the Google redirect, live map tiles, real GPS or a physical device.

## Set up a connected instance

Use your own Worker and D1 database for a separate instance. To update an existing instance, keep its origin and record the current deployment version for rollback. A static uploader cannot deploy the API. The instructions below assume the [Cloudflare Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) is already available. The isolated checks above work without it.

1. Confirm the existing Worker name and HTTPS origin in the dashboard. Use the same origin for the static site and API. Copy [wrangler.example.toml](../wrangler.example.toml) to the ignored `wrangler.toml` in the project root. Set the Worker name and `APP_ORIGIN` with no trailing slash. Restrict the public assets directory to `dist/public`. The [asset configuration](https://developers.cloudflare.com/workers/static-assets/binding/) routes `/api/*` through the Worker first. Never publish the repository root, test scripts, configuration files or migrations as static assets.
2. Create a dedicated [D1 database](https://developers.cloudflare.com/d1/get-started/), fill in the database name and ID, and keep its binding named `DB`. Review [the schema](migrations/0001_groups.sql) and [the additive social migration](migrations/0002_social.sql) and use [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/) on the new test database. With an authorized Wrangler installation the remote command is `wrangler d1 migrations apply DB --remote`. Verify the target before applying it. Do not run the same migration manually a second time.
3. Set up a [Google web OAuth client](https://developers.google.com/identity/protocols/oauth2/web-server) and the consent screen for the intended test audience, including any required test users. Register the exact redirect URI `https://YOUR-TEST-HOST/api/auth/callback`. The application requests `openid email profile`. Set `GOOGLE_CLIENT_ID` in the ignored Worker configuration. Keep the client secret out of the browser, repository, chat and screenshots. Check the [current Google button branding](https://developers.google.com/identity/branding-guidelines) before public release. This test UI uses a text button.
4. Prepare the allowlisted public files using the command above. When ready to deploy, publish the Worker entry `backend/worker.mjs` and assets together with the reviewed configuration. With Wrangler the command is `wrangler deploy --keep-vars`. An account owner can set `GOOGLE_CLIENT_SECRET` privately as a [Worker secret](https://developers.cloudflare.com/workers/configuration/secrets/) through the Cloudflare dashboard. Avoid logging authentication URLs, request bodies, cookies or invitation values. Check platform log settings before using real accounts.
5. Verify that `/api/session` on the intended host returns `configured: true` and `me: null` in a signed-out browser. Missing bindings give the demo fallback. A configured session response alone does not validate the database schema or sign-in. Confirm a successful round trip with two independent approved Google accounts, one on Android Chrome. Check refusal and retry of GPS, invite reuse, member removal, simultaneous claims, score updates, sign-out, and demo isolation. Check the installed web app separately.

## Data boundaries and remaining work

- The [OAuth flow](auth.mjs) uses authorization code exchange, state and PKCE. The Worker retrieves the profile from Google's [UserInfo endpoint](https://developers.google.com/identity/openid-connect/openid-connect). It retains the stable subject and first name. It does not save Google tokens or email addresses. Browser sessions use an HTTP-only, secure, same-site cookie with a seven-day lifetime. Only session and invitation digests are stored in the database.
- The [API](worker.mjs) checks session identity and group membership on the server. The extra user header guards against an account change between tabs. Group IDs, names, memberships, posted coordinates, task details and scores are stored in D1. There is no import of browser demo data. A previously viewed screen may stay visible until refreshed. Removing someone cannot retract a copy already made.
- Acceptance coordinates are processed for the distance check and are never written to application tables. Centering the map uses a separate in-memory position. Tiles reveal the area viewed to the tile provider, searches send queries to Photon and tapping the Google Maps link passes the destination to Google. Trips and bookmarks in connected mode last until reload.
- Checklists confirm actions only. No receipt files, form contents, OTPs, PINs or passwords are accepted as handover fields. Keep names and map labels free of personal information. The existing local demo still uses synthetic handover examples.
- Remote push, direct friend requests and automatic account deletion are outside this connected version. Before general use, review retention and deletion, abuse controls and rate limits, OAuth branding and privacy disclosures, large-group pagination, database limits and real-device accessibility.
