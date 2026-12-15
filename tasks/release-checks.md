# TillTotal 2.0 release checks

## Local verification

Build environment was macOS 14.8.7 on Apple silicon with Node 22.14.0. A clean `npm ci` completed in TillTotalWeb.

| Check | Evidence |
| --- | --- |
| TypeScript and domain tests | Passed type checking and all seven Vitest tests, including delayed writes, corrupt data, write failures, retry and the CHF +1.43 reference count. |
| Chromium PWA at `/` | Seven Playwright tests passed with the local Chromium headless shell, build 1193. |
| Chromium PWA at `/TillTotalWeb/` | Same seven tests passed with the project base path. These runs used a local HTTP loopback server. |
| Service worker | Reopened a closed page offline, counted previously unopened categories and switched currencies without a network connection. A simulated manifest update retained the count through a reload and another offline launch. |
| Layout and accessibility | Inspected phone, tablet and desktop sizes in Chromium. No horizontal page overflow at 320, 390, 768, 900, 1024 and 1440 CSS pixels. The original cyan on light gray and inactive mobile tabs have low contrast. Automated axe checks allow those palette-specific contrast issues on a light phone and require clean scans on a light phone with increased contrast and a dark desktop. |
| WebKit | WebKit build 2203 at 390 × 844 restored the CHF 75.00 subtotal on reload and displayed the mobile summary. This was a browser emulation check. |
| Native assets | Angular native production build and Capacitor sync passed for both projects. App, Haptics, Keep Awake and Preferences registered. Native bundles contain local assets without an Angular service worker. The iOS project and privacy manifest passed plist validation. |
| Android package | Blocked. Gradle reported no Android SDK. Use SDK 36 and JDK 21 or run the native workflow. |
| iOS preview | The separate CocoaPods workspace compiled for an iOS simulator and an unsigned generic iPhone on Xcode 15.3. The German CHF screen opened in an iPhone 15 Pro simulator running iOS 17.4. Physical-device signing and testing remain pending. |
| iOS release project | Blocked on this Mac. The local Xcode 15.3 simulator build failed compiling Capacitor plugins. [Capacitor 8 requires Xcode 26 or newer](https://capacitorjs.com/docs/v8/getting-started/environment-setup). |
| Deployment | On 15 December 2026, the Pages source changed from the repository root to GitHub Actions. The earlier [web workflow run](https://github.com/SamKry/TillTotalWeb/actions/runs/49280396090) passed seven unit tests, then failed installing Chromium on Ubuntu 26.04. The test job now uses Ubuntu 24.04. See the [deployment guide](../DEPLOYMENT.md#github-pages). The native workflow remains unverified. |

## Device checks before release

Record OS version, device, browser or build number, and result for each check.

- [ ] Install the hosted HTTPS PWA on iPhone, iPad and Android. Wait for offline readiness, close it, disable networking and reopen from the Home Screen.
- [ ] Install each native build, enable airplane mode before first launch, and count each currency. Confirm wake behavior, optional haptics, numeric keyboards and Android Back.
- [ ] Repeat the [reference reconciliation](plan.md#counting-and-reconciliation), then background and force close after saving. Reopen and confirm +1.43. Test a cancelled currency change, a confirmed change, reset and another cold start.
- [ ] Check larger text, VoiceOver or TalkBack, gesture cancellation, tablet rotation and keyboard-only alternatives.
- [ ] Update over a populated legacy SwiftUI install and confirm a fresh CHF count. Then update from a populated Angular build and verify the saved count returns.
- [ ] Inspect signed builds and the privacy manifest before store submission. Confirm the actual Pages URL, HTTPS, install scope and a hosted version update.

## iOS release note

Beim ersten Update von der bisherigen iOS-Version startet TillTotal mit einer leeren CHF-Zählung. Bitte schliesse deine aktuelle Zählung vor dem Update ab. Neue Zählungen bleiben beim erneuten Öffnen auf diesem Gerät erhalten.
