# TillTotal for web, iOS and Android

**Status** — Plan for the standalone TillTotalWeb repository. See the [decisions](#decisions) and [build checklist](todo.md). Angular and both Capacitor projects are implemented. See [release checks](release-checks.md) for verification and device work.

## What the first release should do

Someone can open TillTotal, choose a currency, count cash, enter other payments, check the difference against the expected total, close the app and resume offline. The last successfully saved inputs must survive an ordinary relaunch on that installation. Reset starts a fresh count.

- Build Angular at the root of the separate `TillTotalWeb` repository. Preserve its Git history. The existing SwiftUI repository remains the reference for behavior and visual assets.
- Ship a hosted, installable PWA and locally bundled Capacitor builds for Android and iOS. All three use the same currencies, screens and calculation rules.
- Keep data local. Skip accounts, servers for till data, synchronization, backups, history, exports and reinstall recovery. A browser installation and a store installation each own their own count.
- Count in one currency at a time. Switching currencies requires confirmation and starts an empty count. There is no exchange-rate lookup, conversion or combined balance.

## Architecture

| Part | Responsibility |
| --- | --- |
| Angular standalone components and SCSS | Render the tabs, shared counting rows, money inputs, summary and settings. Keep text being edited in the input component. |
| `TillStore` | Hold the selected currency, draft inputs and settings in signals. Expose read-only [computed signals](https://angular.dev/guide/signals) for totals. Coordinate edits, reset, restore and saving. |
| Plain TypeScript functions | Validate currency definitions, parse amounts, convert a row total to a quantity, and reconcile the till. Unit test these without a browser or device. |
| `DraftStorage` | Read and write one small JSON string through [Capacitor Preferences](https://capacitorjs.com/docs/apis/preferences). Keep plugin calls out of components. |
| Device services | Provide haptics and the keep-awake setting where supported. Counting always works if either capability is unavailable. |

Use a single Angular workspace with two production configurations, `pwa` and `native`. Put domain functions and currency JSON under `src/app/domain/`, the store and storage service under `src/app/state/`, components under `src/app/features/`, and Capacitor projects under `android/` and `ios/`. Keep the existing Xcode project and workflows separate.

## Currencies as bundled JSON

Start in CHF on a new installation. Include CHF, EUR and USD in the offline currency picker. Import [currencies.json](../src/app/domain/currencies.json) at build time. All targets ship the same catalog and use the same calculation functions. Add further currencies through JSON and tests.

- All money fields use integer minor units. With `minorDigits` set to 2, `500` means 5.00. Each currency defines `defaultFloat`, coins, notes and rolls.
- Use stable keys such as `coin:500`, `note:1000` and `roll:quarter`. A roll's `value` is the total for one full roll. If `coin` is present, show the coin count and denomination alongside the total. USD rolls of 40 quarters and 20 half-dollars both total $10 and need separate rows.
- Validate unique uppercase currency codes, a known default currency, precision from 0 to 3, a nonnegative default float, positive safe integer values, unique denominations per coin or note category and unique roll IDs per currency. If specified, the coin must exist and divide the roll total exactly. Hide empty categories. Test zero and three decimal places with fixtures.
- Keep the currency code visible. Use the user's locale for formatting and the selected currency for precision. Parse typed digits directly into integers, accept a decimal comma or point, reject ambiguous grouping, excess precision and unsafe results. A CHF 0.05 coin step must still allow CHF 0.01 precision for other payments.

| Catalog | Basis for the initial values |
| --- | --- |
| CHF | Keep the [existing eight roll totals](https://github.com/SamKry/TillTotal/blob/005c37489cdcddfddd2b2c5c2ec7248e4cda94f2/TillTotal/Model/CoreData/CoinDataLoader.swift#L70), including CHF 20. Use the [SNB banknotes](https://www.snb.ch/en/services-events/digital-services/faq-overview/qas_noten) with CHF 1,000 in place of the legacy CHF 500 row. |
| EUR | Include [ECB notes](https://www.ecb.europa.eu/euro/banknotes/current/html/index.en.html) including €500 and [coins](https://www.ecb.europa.eu/euro/coins/html/index.en.html). Use [Bundesbank roll sizes](https://www.bundesbank.de/resource/blob/600084/b6a45c949231def73af142945234bd9b/mL/richtlinie-fuer-die-fertigung-von-muenzrollen-in-folienpackungen-data.pdf#page=2). |
| USD | Include [U.S. notes](https://www.uscurrency.gov/denominations), [coins](https://www.usmint.gov/learn/coins-and-medals/circulating-coins) and [common full rolls](https://www.jinglepig.com/reference/coin-rolls/). |

## Changing currency

Keep exactly one current count. Selecting the current currency does nothing. For any different currency, open a local confirmation dialog before changing the selection or deleting data. Example for CHF to EUR in the German interface

> **Zu EUR wechseln?**
>
> Beim Wechsel von CHF zu EUR werden alle aktuellen Zählwerte, sonstigen Beträge und der Sollbetrag gelöscht. Dies kann nicht rückgängig gemacht werden.
>
> **Abbrechen** · **OK**

- **Cancel** (`Abbrechen`), Back, Escape or dismiss leaves the current selection, unsaved input, stored count and settings intact. Give Cancel initial focus.
- **OK** clears quantities, other payments and the expected amount. Start with the destination currency's default float. Keep device settings. Serialize the replacement behind any pending saves and write it as one snapshot. Only commit the visible switch on success. If the write fails, keep the old count visible with a retry option.
- Returning to CHF after a confirmed switch starts fresh. An ordinary reset within the same currency keeps the edited opening float. Never copy a monetary amount across currencies.

## Counting and reconciliation

Use the [iPhone and iPad screenshots](https://github.com/SamKry/TillTotal/tree/005c37489cdcddfddd2b2c5c2ec7248e4cda94f2/Resources/AppStore/designs/v1.0.2/) and [SwiftUI views](https://github.com/SamKry/TillTotal/tree/005c37489cdcddfddd2b2c5c2ec7248e4cda94f2/TillTotal/Views/) as the interaction reference.

1. Show coins, notes and rolls using one reusable row. Enter either quantity or total. A valid total determines a whole quantity. Keep unfinished input such as `12,` editable. On an impossible total, show the nearest valid amounts and keep the last valid count until corrected. This avoids the [current automatic rounding](https://github.com/SamKry/TillTotal/blob/005c37489cdcddfddd2b2c5c2ec7248e4cda94f2/TillTotal/ViewModels/CoinViewModel.swift#L77).
2. Preserve swipe to add or subtract, long-press actions for +10 and reset, and add/delete for other payments. Provide accessible button alternatives. Check keyboard focus and tab changes with an unfinished field.
3. Use the [existing reconciliation rules](https://github.com/SamKry/TillTotal/blob/005c37489cdcddfddd2b2c5c2ec7248e4cda94f2/TillTotal/ViewModels/TillViewModel.swift#L83). Gross cash is the sum of all denomination values times quantities. Net cash is gross minus opening float. Add other payments to get actual total. Subtract expected total from actual to get the signed difference. Negative differences are valid.
4. Keep the summary tab on phones. On wide screens, show the live summary beside the counting rows. Retain light and dark themes, large touch targets and the deliberate slide-to-reset control.

**Regression example from the screenshots** — CHF 134.75 in coins, 2,800.00 in notes and 92.50 in rolls yield 3,027.25 gross. With a 2,000.00 float and 6,837.68 in other payments, actual is 7,864.93. Against 7,863.50 expected, display **+1.43**. Repeat after an offline relaunch.

## What survives a relaunch

Save one versioned snapshot under `tilltotal.draft`. Preferences uses UserDefaults on iOS, SharedPreferences on Android and localStorage in a PWA. A single small record is enough for this workflow. There is no database setup. Store one active count for the entire installation. This partial count illustrates the saved format.

```json
{
  "version": 1,
  "activeCurrency": "CHF",
  "keepAwake": true,
  "quantities": { "coin:500": 15, "note:20000": 10 },
  "otherPayments": [683768],
  "float": 200000,
  "expected": 786350
}
```

- **Start** by reading and validating the snapshot before allowing writes. A missing key means a new count. A failed read, corrupt snapshot, unknown version or missing denomination with a nonzero count needs a visible recovery choice. Never silently overwrite the previous data or reinterpret a count.
- **Save** on each valid edit, including quantity changes, settings, currency switches and reset. Serialize writes so an older snapshot cannot finish after a newer one. Drain pending writes on backgrounding where possible. Avoid depending on a shutdown event or a long debounce timer.
- **Recover** by restoring the latest successful snapshot and recomputing totals. If saving fails, keep the in-memory changes, show an unsaved warning and offer retry. A forced termination during an unfinished write can lose that edit.
- **Reset** after confirmation. Preserve the configured float, selected currency and device settings. Clear quantities, other payment amounts and expected total.
- **Privacy and limits** — Serve over HTTPS, bundle dependencies locally, keep financial values out of logs and URLs, and avoid third-party scripts. This is ordinary local app storage without app-level encryption. Anyone able to open the app can see the draft. Browser data clearing, private sessions and [storage eviction](https://webkit.org/blog/14403/updates-to-storage-policy/) can remove PWA data. No recovery is promised for those cases.

## Offline delivery

| Target | First use | Later launches and updates |
| --- | --- | --- |
| PWA | Serve the production build over HTTPS with a manifest and icons. The first visit needs connectivity. [Prefetch](https://angular.dev/ecosystem/service-workers/config) all app chunks, styles, local fonts, icons and translations. Include currencies in the bundle. | Verify the service worker controls the app and required assets are cached before indicating offline readiness. Test cold starts from the installed icon, including tabs and currencies never opened online. Offer updates between counts or after saving. |
| Android and iOS | [Copy the native build into each Capacitor project](https://capacitorjs.com/docs/basics/workflow). Disable web service worker registration in this build. Bundle assets locally and omit any remote server URL. | First launch after installation must work in airplane mode. Store releases replace the bundle. Test offline restarts after edits, currency switches and reset. |

Keep the app shell cache separate from the draft. A cache refresh must never clear Preferences. Network status, plugin availability and update checks must never block loading a local count.

### Hosting

Use [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) for the first PWA release. The public `SamKry/TillTotalWeb` repository has Actions enabled. Pages was disabled at planning time. The expected URL is `https://samkry.github.io/TillTotalWeb/`.

- At deployment, select GitHub Actions as the Pages source. Use a [Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) to test and build the app from `main`, upload only the compiled browser output and deploy through the `github-pages` environment. Restrict Pages write and identity-token permissions to the deploy job.
- Use one PWA build script accepting Angular's [base path option](https://angular.dev/cli/build). Supply the project path from deployment configuration, keeping host names and repository names out of application code. For Pages, test `npm run build:pwa -- --base-href /TillTotalWeb/`. For a self-hosted HTTPS server, use `npm run build:pwa -- --base-href /` or pass the desired subdirectory with a trailing slash.
- Use relative manifest start URL, scope and icons. Keep the service worker within the selected base path. Navigate tabs in memory or with hash URLs so refreshes need no server rewrite. Test first load, install, offline relaunch and upgrade at both paths. Native builds use their own bundled root.
- Self-hosting needs only the compiled browser files on a static HTTPS server. Revalidate the manifest, worker and version metadata. Moving to another origin requires a fresh online visit and starts with an empty count. Pages projects on the same domain share origin storage, so keep the app-specific key and host only trusted code on that domain.

### First iOS update

Keep the existing bundle ID. Start with an empty CHF count and the default float when there is no new-format snapshot. Leave legacy Core Data untouched and skip migration. Explain the fresh start in the update notes. On later launches and updates, restore the saved Preferences snapshot normally.

## Delivery order

| Tasks in the [checklist](todo.md) | Working result |
| --- | --- |
| 1–3 | Count a CHF row, close the installed PWA and restore it offline. |
| 4–6 | Switch currencies, count each category and reconcile the screenshot example. |
| 7–9 | Complete touch, tablet and accessibility behavior. Check offline updates on a staging host. |
| 10–12 | Verify packaged Android and iOS apps and run the same release checks on all targets. |

The first checkpoint tests the biggest technical risk early. After the catalog and snapshot contracts settle, device testing and interface refinements can proceed independently. Release the PWA first, then the store builds after the platform checks pass.

## Decisions

| ID | Decision |
| --- | --- |
| Q1 | CHF is the initial currency. Restore the saved active currency on subsequent launches. |
| Q2 | Bundle CHF, EUR and USD definitions, including coins, notes and rolls. |
| Q3 | Warn before any change to another currency. OK clears the current count. Cancel keeps it. |
| Q4 | Default to CHF 2,000 and zero for EUR and USD. An ordinary reset keeps the edited float. |
| Q5 | For CHF 11 entered against CHF 5 coins, offer CHF 10 and CHF 15, with no automatic rounding. |
| Q6 | Launch in German with local translation files. Format numbers according to the device locale. |
| Q7 | Develop in the separate `SamKry/TillTotalWeb` repository. Existing SwiftUI users start fresh without Core Data migration. |
| Q8 | Use GitHub Pages initially. Keep the build path configurable for self-hosting. |
