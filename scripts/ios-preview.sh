#!/bin/bash
# Local simulator only. Keep the release Swift Package Manager project unchanged.
set -euo pipefail
cd "$(dirname "$0")/.."
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 COCOAPODS_DISABLE_STATS=true
command -v pod >/dev/null || { echo 'Install CocoaPods to use this preview.' >&2; exit 1; }
npm run build:native
mkdir -p tmp/ios-preview
cp package.json tmp/ios-preview/
cd tmp/ios-preview
if [[ ! -e node_modules ]]; then ln -s ../../node_modules node_modules; fi
if [[ ! -e dist ]]; then ln -s ../../dist dist; fi
cat > capacitor.config.json <<'CONFIG'
{
  "appId": "com.samkry.TillTotal.preview",
  "appName": "TillTotal Preview",
  "webDir": "dist/native/browser"
}
CONFIG
if [[ -d ios ]]; then
  node_modules/.bin/cap sync ios
else
  node_modules/.bin/cap add ios --packagemanager CocoaPods
fi
cp -R ../../ios/App/App/Assets.xcassets/ ios/App/App/Assets.xcassets/
echo "Simulator workspace: $PWD/ios/App/App.xcworkspace"
