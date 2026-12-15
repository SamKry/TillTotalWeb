# TillTotal

Count a till in CHF, EUR or USD, add other payments and compare the result with an expected total. The same German-language Angular app runs as an installable PWA and in local Capacitor builds on iOS and Android.

See the [deployment guide](DEPLOYMENT.md) for the current local setup, Xcode preview, browser checks, GitHub Pages, PWA installation, self-hosting and store releases.

## Run locally

Use Node 22.14 or newer in the 22.x series. The lockfile and project npm settings are checked in.

```sh
npm ci
npm start
```

The development server runs on localhost port 4200. Use a production build to test offline behavior.

```sh
npm test
npm run build:pwa
npx playwright install chromium
npm run e2e
npm run preview
```

Preview uses localhost port 4173. Stop it before running Playwright, which starts its own server. On a phone, open the hosted HTTPS site, install it on the Home Screen and wait for **Offline verfügbar** in settings before disconnecting. Web and native installations each keep their own count. The PWA needs an initial online visit. Native packages include the application files.

## Counting

Enter quantities or complete row totals. A total that cannot be made from that denomination offers the two adjacent amounts. Swipe the denomination left to add or right to subtract. Tap or hold the denomination for +1, −1, +10 and row reset. The counting screens use the original iOS colors. Enable increased contrast in the system accessibility settings for stronger text contrast. The summary calculates gross cash minus opening float plus other payments. A new CHF count initially shows a negative amount because the default opening float is CHF 2,000.

Reset by sliding the handle or pressing the button and confirming. Reset preserves the edited float. Switching currencies clears the count only after confirmation and applies the new currency’s default float. There is no conversion or per-currency history.

One Preferences record holds the latest valid inputs on this installation. A failed write shows a warning. Data stays on the device without an account or server. Clearing browser data, storage eviction and uninstalling may lose the count. Avoid concurrent edits in multiple browser tabs. The app provides no separate passcode or encrypted vault.

## Hosting

Open [TillTotal on GitHub Pages](https://samkry.github.io/TillTotalWeb/). For [Pages deployments](DEPLOYMENT.md#github-pages) select **Settings → Pages → GitHub Actions** in the repository. The [web workflow](.github/workflows/web.yml) tests both deployment paths. To publish, run **Test and release PWA** on main with **Publish the tested build to GitHub Pages** checked. Pushes alone do not publish. The intended path is `/TillTotalWeb/`.

```sh
npm run build:pwa -- --base-href /TillTotalWeb/
BASE_HREF=/TillTotalWeb/ npm run e2e
```

For a self-hosted HTTPS origin, run `npm run build:pwa -- --base-href /` and serve the contents of `dist/tilltotal/browser/`. For a subdirectory use its path with a trailing slash. Allow revalidation of index.html, the service worker and its manifest. No API server or route rewrites are required. A change of origin starts with empty browser storage.

## Local iOS preview with Xcode 15.3

For development on the existing Mac, the preview script uses CocoaPods to compile Capacitor from local sources. It creates a separate workspace in the ignored tmp directory with the bundle ID `com.samkry.TillTotal.preview`. The release project and signing settings remain independent. This is a local workaround outside the supported Capacitor 8 release toolchain.

After installing the npm dependencies, use Node 22 and CocoaPods. Run the script again after web changes, then build and run the App scheme from the preview workspace.

```sh
bash scripts/ios-preview.sh
open tmp/ios-preview/ios/App/App.xcworkspace
```

Choose the TillTotal Preview iOS 17.4 simulator. A physical phone needs a compatible iOS version and development signing.

## Native builds

Install the [Capacitor 8 toolchain](https://capacitorjs.com/docs/v8/getting-started/environment-setup) with Xcode 26 or newer for iOS and Android SDK 36 and JDK 21 for Android.

```sh
npm run sync
npx cap open ios
npx cap open android
```

Run sync after changing web code. It builds `dist/native/browser` without a service worker and copies it into the two native projects. The [native workflow](.github/workflows/native.yml) checks a debug APK and an unsigned simulator build. Signing and store submission are separate release steps.

Before an iOS update, [verify the bundle ID](DEPLOYMENT.md#ios-release-build) against App Store Connect. **Existing iOS users** start with an empty CHF count after the first update from SwiftUI. Finish any open count before updating. The new app leaves the old Core Data store untouched.

## Development references

- [Currency catalog](src/app/domain/currencies.json) stores values in minor units. Roll IDs distinguish equal totals.
- [Plan](tasks/plan.md), [checklist](tasks/todo.md) and [release evidence](tasks/release-checks.md)
- `npm run icons` regenerates platform icons and splash images from the original TillTotal icon in `resources/`.
