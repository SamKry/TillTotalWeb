import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
const icon = () => sharp('resources/icon.png').removeAlpha();
const inset = async (size, inner, file) => {
  const margin = (size - inner) / 2;
  await icon()
    .resize(inner)
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: '#12c7d9' })
    .toFile(file);
};
for (const size of [180, 192, 512])
  await icon()
    .resize(size)
    .toFile('public/icons/' + size + '.png');
await inset(512, 400, 'public/icons/maskable.png');
const ios = 'ios/App/App/Assets.xcassets/';
await icon().toFile(ios + 'AppIcon.appiconset/AppIcon-512@2x.png');
for (const name of await readdir(ios + 'Splash.imageset'))
  if (name.endsWith('.png')) await inset(2732, 400, ios + 'Splash.imageset/' + name);
const res = 'android/app/src/main/res/';
for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const path = res + 'mipmap-' + density + '/';
  for (const name of ['ic_launcher', 'ic_launcher_round'])
    await icon()
      .resize(48 * scale)
      .toFile(path + name + '.png');
  await inset(108 * scale, 64 * scale, path + 'ic_launcher_foreground.png');
}
for (const name of await readdir(res))
  if (name.startsWith('drawable') && (await readdir(res + name)).includes('splash.png'))
    await inset(1024, 200, res + name + '/splash.png');
