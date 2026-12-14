# TillTotal build checklist

Follow the [implementation plan](plan.md) and [decisions Q1–Q8](plan.md#decisions). All paths are relative to the separate `TillTotalWeb` repository. See [release checks](release-checks.md) for verified results. Unchecked items include checks that still require hardware, native toolchains or a deployment.

Task 1 established the commands used below. **Test** means `npm test -- --watch=false`, **build** means `npm run build:pwa`, and **native build** means `npm run build:native`. Run each from the repository root. Each checkpoint includes a demo for review.

## 1. Count the first CHF denomination

Scaffold Angular in the existing TillTotalWeb Git root. Keep its license, existing Git history and prepared currency catalog. Render one CHF 5 row from imported JSON with quantity entry and a computed total.

**Dependencies** — None. **Scope** — Medium, plus generated scaffold. **Files** — `package.json`, `angular.json`, `src/app/app.ts`, `src/app/app.spec.ts`, `src/app/domain/currencies.json`.

- [x] Define the test and production build scripts. Keep the existing Swift project buildable independently.
- [x] Entering 15 shows CHF 75.00. Zero clears the count. Negative and fractional quantities cannot change it.
- [x] Verify with test and build, then repeat the example in a phone-sized browser.

## 2. Restore the last successful edit

Connect the row to a signal store and a single Preferences snapshot. Restore before the first write and serialize valid edits.

**Dependencies** — 1. **Scope** — Medium. **Files** — `src/app/state/{draft-storage,till-store}.ts`, their specs and `src/app/app.ts`. Add the matching Preferences dependency.

- [x] Refresh after entering 15 and after clearing it. Each time the last successful edit returns.
- [x] Simulate delayed writes, rejected reads, invalid JSON, unknown versions and failed saves. Preserve valid data and expose retry or explicit recovery.
- [x] Verify with test and build. Enter a rapid sequence of quantities, close the browser and reopen on the same origin.

## 3. Open the installed PWA offline

Add the Angular PWA manifest, local icons and a production-only service worker. Include all required app files in prefetched asset groups.

**Dependencies** — 2. **Scope** — Medium. **Files** — `angular.json`, `ngsw-config.json`, `public/manifest.webmanifest`, `public/icons/`, `src/app/app.config.ts`.

- [ ] Install over HTTPS, wait for the first cache fill, close all windows, enable airplane mode and launch from the icon.
- [x] Edit and reopen offline twice. Verify the latest quantity appears and that the native build omits service worker registration.
- [x] Verify with test, build and native build. Inspect the production asset manifest and test with a browser disconnected from the host.

### Checkpoint A — Offline proof

- [ ] Tests and both builds pass. Demonstrate the one-row offline relaunch on iOS and Android home screens. Record device, browser and result.

## 4. Confirm a currency switch before clearing the count

Validate the bundled CHF, EUR and USD catalog. Follow the [currency change dialog](plan.md#changing-currency) and keep one snapshot. Test both USD rolls worth $10 as independent rows.

**Dependencies** — 3. **Scope** — Medium. **Files** — `src/app/domain/{currencies.json,catalog.ts,catalog.spec.ts}`, `src/app/state/till-store.ts`, `src/app/features/currency-picker.ts`.

- [x] Validate the complete launch catalog against Q1–Q2. Reject duplicate codes, invalid precision, duplicate coins or notes, duplicate roll IDs and unsafe amounts.
- [ ] Offline, select EUR from CHF. Cancel, Back and same-currency selection preserve the count. OK clears all counted amounts and the expected total. Restart into EUR, switch to USD and back to CHF. No previous count returns. A failed switch write preserves the old count.
- [x] Verify with test and build. Add a fixture currency using only JSON, reorder its rows and confirm existing quantities stay attached to the correct values.

## 5. Count coins, notes and rolls by quantity or total

Use a shared row and money parser for every denomination. Handle focus, intermediate text, precision and the Q5 rounding policy.

**Dependencies** — 4. **Scope** — Medium. **Files** — `src/app/domain/{money,money.spec}.ts`, `src/app/features/{counting,denomination-row,denomination-row.spec}.ts`.

- [x] Total CHF 0.95 yields 19 five-rappen coins. Test impossible totals, zero, decimal commas and points, incomplete edits, excessive precision, overflow and 0/2/3 decimal fixtures.
- [x] Hide empty categories. Switch tabs while editing and verify the displayed count, computed total and restored draft agree.
- [ ] Verify with test and build. Exercise quantity and decimal keyboards on physical iOS and Android devices.

## 6. Reconcile a complete till

Add other payment rows, editable opening float, expected total and the live summary. Save only inputs and recompute on restore.

**Dependencies** — 5. **Scope** — Medium. **Files** — `src/app/domain/{reconcile,reconcile.spec}.ts`, `src/app/state/till-store.ts`, `src/app/features/{other-payments,summary}.ts`.

- [x] Add, edit and delete other amounts. Verify gross, net, actual and signed difference for positive, negative and zero discrepancies.
- [x] Reproduce the [screenshot example](plan.md#counting-and-reconciliation) including CHF +1.43 after a restart. Verify that changing the float updates all affected amounts.
- [x] Verify with test and build. Complete a second count entirely offline in another currency.

### Checkpoint B — Full cash count

- [x] Tests and both builds pass. Demonstrate a complete offline count and currency switch. Review Q1–Q5 against the working behavior.

## 7. Add counting shortcuts and deliberate reset

Implement row swipes, long-press shortcuts, equivalent buttons and deliberate reset with an accessible confirmation alternative.

**Dependencies** — 6. **Scope** — Medium. **Files** — `src/app/features/{denomination-row,slide-to-reset,other-payments}.ts`, `src/app/state/till-store.ts`, `src/app/state/till-store.spec.ts`.

- [ ] Test +1, −1, +10, row reset and deletion. Vertical scrolling and cancelled gestures leave values unchanged. Quantities cannot drop below zero.
- [x] Reset clears quantities, other payments and the expected total while preserving the edited float, active currency and settings. Confirm a restart immediately after the save cannot bring back the old count.
- [ ] Verify with test and build. Repeat actions with touch and keyboard alone.

## 8. Adapt the interface for phones and tablets

Apply the existing visual design, responsive summary and local labels. Add the keep-awake preference with a browser implementation and a fallback for unsupported devices.

**Dependencies** — 7. **Scope** — Medium. **Files** — `src/styles.scss`, `src/app/app.ts`, `src/app/features/settings.ts`, `src/app/device/wake-lock.ts`, `src/app/i18n/`.

- [ ] Confirm reachable controls and visible focused fields on small phones, a landscape tablet and desktop in both themes. Check contrast, labels, text scaling and Q6.
- [x] Keep-awake follows the saved preference when supported, handles denial and retries on foregrounding. Missing device APIs never block a count.
- [x] Verify with test and build. Compare the phone layout with the reference screenshots and the wide layout with the planned side-by-side summary.

## 9. Test a hosted upgrade without losing a draft

Use the [hosting configuration](plan.md#hosting) to build for GitHub Pages and self-hosting. Test the manifest, start URL, worker scope, icons and offline relaunch under both paths. Keep publication separate from preparing the build.

**Dependencies** — 8. **Scope** — Medium. **Files** — `playwright.config.ts`, `e2e/offline.spec.ts`, `src/app/state/update.service.ts`, `.github/workflows/web.yml`, host configuration.

- [x] Prefetch every screen, locale and currency. A never-visited category and currency open offline. No external font, script or data request is required.
- [x] With a count in progress, stage a new build on the same origin. Complete the save before switching versions. Verify the restored count and a subsequent offline launch.
- [ ] Verify with test, build and `npx playwright test` against the production build. Run the browser tests at both `/TillTotalWeb/` and `/`. Verify the Pages workflow deploys only the browser output when released.

### Checkpoint C — Web release candidate

- [ ] Tests, production builds and offline browser checks pass. Demonstrate install, offline use and upgrade on a stable origin. Check the German UI, the Pages path and the self-hosted root.

## 10. Run the bundled Android app

Configure Capacitor to copy the native Angular output, add Android and connect native storage, haptics and keep-awake behavior.

**Dependencies** — 8. **Scope** — Medium, plus generated project. **Files** — `capacitor.config.ts`, `package.json`, `android/`, `src/app/device/{haptics,wake-lock}.ts`.

- [ ] Install a release-like build, disable networking before first launch and complete a count. Confirm local assets load with no remote server configuration.
- [ ] Confirm Preferences, optional haptics, wake behavior, Android back handling and rapid edits followed by a cold restart.
- [ ] Verify with test, native build, `npx cap sync android` and an Android Studio build. Repeat on a physical device.

## 11. Run the bundled iOS app

Generate the iOS target with the existing bundle ID `com.samkry.TillTotal`. Check plugin privacy declarations and the update path separately from clean installation.

**Dependencies** — 10 for shared Capacitor setup. **Scope** — Medium, plus generated project. **Files** — `ios/App/`, `PrivacyInfo.xcprivacy` in the app target, `capacitor.config.ts`, `src/app/device/`.

- [ ] Confirm first use in airplane mode on iPhone and iPad, native Preferences restore, gestures, decimal keyboards and wake behavior.
- [ ] Test the [first iOS update](plan.md#first-ios-update) over a populated SwiftUI install. Expect an empty CHF count without reading or deleting Core Data. Save a new count and verify it survives a relaunch and a subsequent app update.
- [ ] Verify with test, native build, `npx cap sync ios` and an Xcode build. Check the [Preferences privacy manifest](https://capacitorjs.com/docs/apis/preferences) in the archive.

## 12. Verify the same use cases on all targets

Record release evidence for each installation type and document the local persistence limits.

**Dependencies** — 9, 10, 11. **Scope** — Small. **Files** — `README.md`, `tasks/release-checks.md`.

- [ ] Record pass/fail for installed iOS and Android PWAs, desktop browser, Android app and iOS app. Check cold offline startup, previously unused currencies, interrupted edits, reconciliation, reset, update and restart.
- [x] Inspect logs and outgoing requests for till values. Confirm the web app explains the initial online visit and one local draft per installation.
- [ ] Verify with test, both production builds, Playwright and release-like native builds. Record device versions and outstanding defects.

### Checkpoint D — Release review

- [ ] Review evidence for offline use and draft recovery on every target. Verify the release notes explain the fresh start for existing iOS users. Document the self-hosted build command.
