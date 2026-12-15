# Running and deploying TillTotal

Use the **browser preview** for the quickest look at the current app. Use the **CocoaPods workspace** to run it in Xcode 15.3 on this Mac. For distribution, publish the web build once over HTTPS and let people install it as a PWA. Native iOS and Android releases can ship independently from the same source.

[Setup](#project-setup) · [Local browser](#local-browser) · [Xcode](#xcode-on-this-mac) · [GitHub Pages](#github-pages) · [Install PWA](#install-and-update-the-pwa) · [Self-hosting](#self-hosting) · [Google Play](#android-and-google-play) · [iOS release](#ios-release-build)

## Deployment status on 15 December 2026

| Destination | What was verified | Next step |
| --- | --- | --- |
| [Local browser](#local-browser) | [Open the preview](http://127.0.0.1:4180/). At the time of the check, it served the current PWA at `/` with its service worker manifest. Ports 4200 and 4173 were idle. | Restart the preview after a reboot or if the link stops working. |
| [Xcode on this Mac](#xcode-on-this-mac) | macOS 14.8.7, Xcode 15.3. The **TillTotal Preview** iOS 17.4 simulator was booted. Its installed app's `index.html` matched the latest native build byte for byte. | Refresh the separate preview workspace after edits. Physical device signing is unverified. |
| [GitHub Pages](#github-pages) | The public repository has Pages disabled. The [14 December run](https://github.com/SamKry/TillTotalWeb/actions/runs/49280396090) passed seven unit tests, failed installing Chromium and skipped deployment. | Resolve the runner issue below and enable Pages. |
| [Installed PWA](#install-and-update-the-pwa) | Local offline reload and update checks passed previously. Hosted installation on real devices is pending. | Publish to Pages or a [self-hosted site](#self-hosting), then install on a phone. |
| [Android and Google Play](#android-and-google-play) | Capacitor copied the web files. JDK 21 is installed. Gradle could not find the Android SDK. No signed bundle was verified. | Install Android Studio and SDK 36, build a debug APK, then prepare a signed bundle. |
| [iOS distribution](#ios-release-build) | The main Swift Package Manager project fails on this Mac. The preview is a development workaround. | Use a compatible build Mac and verify the bundle ID before signing. |

**Which revision is live?** Local and remote `main` pointed to `880d926`. The sticky header and removal of the Abrechnung banner were local edits when checked. A fresh clone or GitHub Actions run only includes committed and pushed changes. See [release checks](tasks/release-checks.md) for earlier test results and remaining device checks.

## Project setup

Run commands from the **TillTotalWeb** checkout. On this Mac the default shell picked Node 18, which the Angular CLI rejected. Select Node 22 in each new terminal.

```sh
cd "$HOME/Documents/Github/TillTotalWeb"
source "$HOME/.nvm/nvm.sh"
nvm use 22
node --version
```

Node 22.14.0 worked locally. Run `npm ci` on first setup and after the lockfile changes. It replaces `node_modules`. The project includes its own [.npmrc](.npmrc).

For the first installation on another machine with Git and nvm, run the following from the parent directory.

```sh
git clone https://github.com/SamKry/TillTotalWeb.git
cd TillTotalWeb
nvm install 22
npm ci
```

| Build | Output | How it goes offline |
| --- | --- | --- |
| `npm start` | Development server | Service worker disabled. Use during editing. |
| `npm run build:pwa` | `dist/tilltotal/browser/` | The service worker caches the app during the first online load. |
| `npm run build:native` | `dist/native/browser/` | Capacitor copies these files inside each app. First launch can be offline. |

The app needs no API or database server. Each installation stores one draft locally, including the selected currency. Closing and reopening should restore it. There is no account, cross-device sync or transfer between the PWA and native apps. Clearing site data, browser storage eviction or uninstalling can remove it. A different origin, including a different port, gets separate web storage. Finish any real count before testing resets or switching currency.

## Local browser

**Edit with live reload.** Run `npm start` and open [localhost:4200](http://localhost:4200/). Stop with Control-C.

**Preview the production PWA.** Run the following to recreate the [port 4180 preview](http://127.0.0.1:4180/) when it is stopped.

```sh
npm run build:pwa -- --base-href /
PREVIEW_PORT=4180 npm run preview
```

The [preview server](scripts/serve.mjs) binds to this Mac's loopback address. Plain `npm run preview` uses [127.0.0.1:4173](http://127.0.0.1:4173/). Rebuild after editing, then reopen the page and use **Aktualisieren** if offered. For a phone, use a hosted HTTPS URL. The phone's localhost points to the phone.

**Run automated checks.** Stop any preview on 4173 first. Playwright starts its own server. Use a separate browser profile for manual checks so existing drafts are safe.

```sh
npm test
npx playwright install chromium
npm run build:pwa -- --base-href /
npm run e2e
npm run build:pwa -- --base-href /TillTotalWeb/
BASE_HREF=/TillTotalWeb/ npm run e2e
npm run build:pwa -- --base-href /
```

The final build restores the root path because both builds overwrite the same directory. For a manual Pages rehearsal, after the subdirectory build run `npm run preview -- dist/tilltotal/browser /TillTotalWeb/` and open [the local project path](http://127.0.0.1:4173/TillTotalWeb/). Stop it before restoring the root build. If Playwright cannot find its browser on this Mac, [the test config](playwright.config.ts) accepts `BROWSER_PATH` pointing to an installed Chromium executable.

## Xcode on this Mac

Use the existing Xcode 15.3, command line tools, CocoaPods (`pod --version`), Node 22 and an installed iOS 17.4 simulator. This path has run successfully without upgrading macOS.

```sh
bash scripts/ios-preview.sh
open tmp/ios-preview/ios/App/App.xcworkspace
```

1. In Xcode select the **App** scheme and **TillTotal Preview** simulator. Use another installed iOS simulator if needed.
2. Press **⌘R**. A simulator run needs no physical device provisioning profile.
3. After changing Angular code, rerun [ios-preview.sh](scripts/ios-preview.sh) from the repository root, then press **⌘R** again. It builds the native assets and syncs the separate CocoaPods workspace under `tmp/`.

**Old UI after rebuilding?** `npm run sync` updates the main projects under `ios/` and `android/`. The simulator workspace has its own copy. Compare it with the native build after the preview script finishes.

```sh
cmp dist/native/browser/index.html tmp/ios-preview/ios/App/App/public/index.html
```

No output and exit status 0 mean the entry files match. If Xcode reports `CAPPluginCall` errors in AppPlugin or PreferencesPlugin, check which window is open. Close the main project and open the **.xcworkspace** above. The preview ID is `com.samkry.TillTotal.preview`. It has its own saved count. To try a physical iPhone, use a device supported by this Xcode, select a development team and enable automatic signing for the preview target. A pending Apple agreement needs the account holder's attention.

## GitHub Pages

**Expected URL after publication** — [samkry.github.io/TillTotalWeb/](https://samkry.github.io/TillTotalWeb/). Confirm the actual URL in the deployment result. The public site will serve static app files. Till counts stay on each device.

**Resolve the failed run first.** In [web.yml](.github/workflows/web.yml), `jobs.test.runs-on` uses `ubuntu-latest`. The [failed run](https://github.com/SamKry/TillTotalWeb/actions/runs/49280396090) selected Ubuntu 26.04 and Playwright 1.55.0 reported `Playwright does not support chromium on ubuntu26.04-x64`. The browser tests never started. The smallest proposed change is to set **only the test job** to `runs-on: ubuntu-24.04`. The installed Playwright version lists Chromium for that [GitHub runner](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). This change still needs a successful hosted run. Another option is upgrading Playwright and its lockfile to a release supporting the runner.

1. With repository administration access, open [Settings → Pages](https://github.com/SamKry/TillTotalWeb/settings/pages). Under **Build and deployment**, set **Source** to **GitHub Actions**. Ensure Actions is enabled. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
2. Commit and push the intended app revision and runner fix to a branch, then merge to `main`. Check [Test and release PWA](https://github.com/SamKry/TillTotalWeb/actions/workflows/web.yml). Pull requests and pushes to `main` run checks only. Confirm both browser paths pass.
3. In that workflow choose **Run workflow**, select **main**, check **Publish the tested build to GitHub Pages**, then run. Approve the `github-pages` environment if required.
4. The workflow retests, uploads `dist/tilltotal/browser/` built for `/TillTotalWeb/`, and deploys it. Open the URL from the deploy job in a fresh browser profile. Confirm the app loads and follow the offline check below.

For updates, repeat the manual publish step on the tested revision. To roll back, revert the problematic change on `main` through the usual review process and publish again. A push alone leaves the existing site in place.

## Install and update the PWA

A PWA is the web build installed from either GitHub Pages or a self-hosted HTTPS address. It uses the same deployment as the website. No store account is required.

- **iPhone or iPad** — Open the URL in Safari. Choose **Share → Add to Home Screen**, enable **Open as Web App** if offered and tap **Add**. See [Apple's Safari instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27).
- **Android** — Open the URL in Chrome. Choose **⋮ → Add to home screen → Install** or **Install app**. See [Chrome's web app instructions](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en).
- **Desktop** — In a browser that offers installation, use the install icon in the address bar or the browser's app menu.

**Offline acceptance check.** Launch from the new icon while online. Open the gear menu and wait for **Offline verfügbar**. If it is missing, reopen online once so the worker can control the page. In an empty CHF draft, enter 2 in the 5-franc row and confirm 10.00. Close the app, turn off Wi-Fi and mobile data, and reopen from the icon. Confirm the row is restored and open another tab such as **Noten**. Reconnect and repeat after the next deployment using **Aktualisieren**. Verify the draft survives.

If offline readiness never appears, check the HTTPS certificate, base path and the browser's service worker panel. The app's URL, `ngsw-worker.js`, `ngsw.json` and `manifest.webmanifest` must resolve under the same deployment path. Inspect the returned content as well as the HTTP status. Clearing site data removes the draft.

## Self-hosting

Use any static HTTPS host with a certificate trusted by the devices. Node is needed on the build machine only. Choose **one** path and keep its trailing slash.

| Public URL example | Command | Upload destination |
| --- | --- | --- |
| `https://till.example.org/` | `npm run build:pwa -- --base-href /` | Site document root |
| `https://example.org/till/` | `npm run build:pwa -- --base-href /till/` | The site's `till/` directory |

1. Build for the destination. Upload **all contents** of `dist/tilltotal/browser/`, including icons and worker files. The destination directory should contain `index.html` directly.
2. Serve JavaScript, CSS, JSON and the web manifest with correct MIME types. Redirect a bare subdirectory such as `/till` to `/till/`. Tabs use in-memory navigation. Return 404 for missing assets so HTML cannot masquerade as a missing script.
3. Allow revalidation of `index.html`, `ngsw.json`, `ngsw-worker.js`, the web manifest and other files with stable names, for example with `Cache-Control: no-cache`. Long immutable caching is appropriate for files whose names contain a content hash. Avoid CDN rewriting of built assets. See [Angular service worker deployment](https://angular.dev/ecosystem/service-workers/devops).
4. For each release, upload to a fresh directory and switch the server to it in one operation. Keep the previous directory for rollback. If switching directories is unavailable, upload hashed assets first and `ngsw.json` last. Verify a fresh load and the installed PWA update.

Moving from Pages to a different origin requires a fresh install or visit. The old draft stays with the old origin. Paths on one origin can share browser storage, so use a dedicated hostname if other sites on that server should be isolated.

## Android and Google Play

### Build and run locally

Install [Android Studio 2025.2.1 or newer for Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup). In SDK Manager install Android SDK Platform 36, platform tools and build tools. Create an emulator with API 24 or later, or connect a phone with USB debugging enabled. The [project](android/variables.gradle) uses minimum API 24 and compile/target API 36. Select JDK 21 for Gradle to match CI.

```sh
export JAVA_HOME="$(/usr/libexec/java_home -v 21 -a arm64)"
npm run build:native
npx cap sync android
npx cap open android
```

The Java command selects the installed Apple silicon JDK on this Mac. In Android Studio let Gradle sync, select **app** and the device, then press **Run**. If Gradle reports a missing SDK, set `sdk.dir` in the untracked `android/local.properties` to the absolute SDK path shown in SDK Manager. For a debug APK from the project root, run `(cd android && ./gradlew assembleDebug)`. The result is `android/app/build/outputs/apk/debug/app-debug.apk`.

### Publish a signed app bundle

1. Use a verified Play Console developer account. Create or select the app. Confirm the permanent [Android application ID](https://developer.android.com/build/configure-app-module) before the first upload. [app/build.gradle](android/app/build.gradle) uses `com.samkry.TillTotal`, `versionName 2.0.0` and `versionCode 1`. Increase the code for every new upload. Check the [current target API rules](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en).
2. Rebuild and sync Android as above. In Android Studio choose **Build → Generate Signed Bundle / APK → Android App Bundle**, module **app**, then select or create an upload keystore and choose **release**. Save the signed `.aab` from the selected output location. Back up the keystore and credentials securely outside Git. The project has no release signing configuration for unattended uploads. See [Android signing](https://developer.android.com/studio/publish/app-signing).
3. In Play Console configure Play App Signing and upload the signed bundle to **Internal testing**. Add release notes and testers, roll out to that track and install from the tester link. Verify offline first launch, relaunch, updates, keyboard behavior and Android Back.
4. Complete the store listing, icon, screenshots, privacy policy, content rating, audience, ads, app access, [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), pricing and countries. Review actual plugin behavior when making declarations.
5. Follow the account's production access requirements. [New personal accounts created after 13 November 2023](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) require at least 12 testers continuously opted into a **closed test** for 14 days before applying for production access. Internal testing alone does not qualify. Once eligible, [prepare the production release](https://support.google.com/googleplay/android-developer/answer/9859348?hl=en), submit for review and monitor rollout.

## iOS release build

Use a separate Mac with [Xcode 26 or newer for Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup). Check [Apple's submission requirements](https://developer.apple.com/support/upcoming-requirements/) for the SDK needed on the upload date. The main app targets iOS 15.0. TestFlight and App Store distribution require Apple Developer Program membership, signing access and App Store Connect access.

```sh
npm run build:native
npx cap sync ios
npx cap open ios
```

1. **Verify the app identity before signing.** The [Xcode target](ios/App/App.xcodeproj/project.pbxproj) uses `ch.samkry.TillTotal`. [Capacitor](capacitor.config.ts) and the original SwiftUI project use `com.samkry.TillTotal`. For an update, use the [bundle ID registered in App Store Connect](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/) and the correct team. The preview ID is only for development.
2. In target **App → Signing & Capabilities** select the team, resolve any agreement or profile issues and verify the version and build number (currently 2.0.0, build 1). Choose a new build number for each upload. Run on a signed device and follow the [device checks](tasks/release-checks.md#device-checks-before-release).
3. Select a generic iOS device destination and choose **Product → Archive**. In Organizer validate the archive and use **Distribute App → App Store Connect** to upload. Test through TestFlight, complete privacy and listing details, select the build and submit for review. See [Apple's distribution guide](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases).

If updating the existing SwiftUI app, tell users to finish their current count first. The Angular version starts with a fresh CHF count and does not import the old Core Data draft.

### What the native workflow does

[Native build checks](.github/workflows/native.yml) can run manually or on matching pull requests. It builds a debug APK and an unsigned iOS simulator app. It has no artifact upload, release signing or store publication step. For local development, `npm run sync` builds and copies the Angular assets into both main native projects. Each store update needs a new native build even when the same change has already been published to the web.
