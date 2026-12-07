# Conflu app icon: final files

The chosen icon is **g1, "the splash"**: on umber, three streams rise into a pool of ripples and a violet fish leaps
out of it toward an ochre sun. Every file here is rendered from `conflu-icon.svg` by `../export-final.mjs`:

```
node design/app-icons/export-final.mjs
```

Change the SVG, run that, and copy `web/` into `public/` again. The site uses the files in **web/** (see the end).

## Sources

| File | What it is |
|---|---|
| `conflu-icon.svg` | The master, 1024 x 1024, full-bleed umber background. |
| `conflu-icon-one-colour.svg` | The one-colour version, used to make Android's monochrome (themed) layer. |

## ios/ (iPhone and iPad)

Opaque PNGs with square corners: iOS rounds them itself.

| File | Size | Where it shows |
|---|---|---|
| `AppIcon-1024.png` | 1024 | App Store; the master for Xcode's single-size icon or Icon Composer |
| `iphone-home-180@3x.png` | 180 | iPhone home screen (60 pt @3x) |
| `iphone-home-120@2x.png` | 120 | iPhone home screen (60 pt @2x) |
| `ipad-pro-home-167@2x.png` | 167 | iPad Pro home screen (83.5 pt @2x) |
| `ipad-home-152@2x.png` | 152 | iPad home screen (76 pt @2x) |
| `ipad-home-76@1x.png` | 76 | iPad home screen (76 pt @1x, older iPads) |
| `spotlight-120@3x.png`, `spotlight-80@2x.png`, `spotlight-40@1x.png` | 120, 80, 40 | Spotlight search (40 pt) |
| `settings-87@3x.png`, `settings-58@2x.png`, `settings-29@1x.png` | 87, 58, 29 | Settings (29 pt) |
| `notification-60@3x.png`, `notification-40@2x.png`, `notification-20@1x.png` | 60, 40, 20 | Notifications (20 pt) |

## android/

| File | Size | What it is |
|---|---|---|
| `play-store-512.png` | 512 | Google Play listing |
| `mipmap-<density>/ic_launcher.png` | 48, 72, 96, 144, 192 | Legacy square launcher icon (mdpi to xxxhdpi) |
| `mipmap-<density>/ic_launcher_foreground.png` | 108, 162, 216, 324, 432 | Adaptive icon foreground layer: the art on transparency (108 dp) |
| `mipmap-<density>/ic_launcher_background.png` | same | Adaptive icon background layer: solid umber #2B2420 |
| `mipmap-<density>/ic_launcher_monochrome.png` | same | Themed icon layer (Android 13+): white on transparency |

Densities: mdpi 1x, hdpi 1.5x, xhdpi 2x, xxhdpi 3x, xxxhdpi 4x.

## windows/

| File | Size | What it is |
|---|---|---|
| `app.ico` | 16, 24, 32, 48, 64, 256 | Desktop, taskbar, Explorer (PNG-compressed entries) |
| `Square44x44Logo.png` | 44 | App list and taskbar (Store/MSIX packages) |
| `Square71x71Logo.png` | 71 | Small Start tile |
| `Square150x150Logo.png` | 150 | Medium Start tile |
| `Square310x310Logo.png` | 310 | Large Start tile |
| `StoreLogo-50.png` | 50 | Microsoft Store logo |

## linux/

A freedesktop `hicolor` theme tree, ready to copy into `/usr/share/icons/` or `~/.local/share/icons/`:
`hicolor/<N>x<N>/apps/conflu.png` for 16, 22, 24, 32, 48, 64, 128, 256 and 512, and `hicolor/scalable/apps/conflu.svg`.

## web/ (copied into public/, used by the site)

| File | Size | What it is |
|---|---|---|
| `favicon.ico` | 16, 32, 48 | Browser tab icon for browsers that ask for /favicon.ico |
| `favicon.svg` | scalable | Browser tab icon (Chrome, Firefox, Edge prefer it) |
| `favicon-16.png`, `favicon-32.png` | 16, 32 | PNG tab icons, kept for anything that wants a PNG (not linked) |
| `apple-touch-icon.png` | 180 | iPhone and iPad "Add to Home Screen" |
| `icon-192.png`, `icon-512.png` | 192, 512 | Web manifest icons (Android home screen, Chrome install) |
| `icon-maskable-192.png`, `icon-maskable-512.png` | 192, 512 | Manifest icons Android may crop to a circle or squircle; the art sits inside the safe zone |

`public/manifest.webmanifest` lists the manifest icons; `index.html` links the favicon pair, the touch icon and the manifest.
