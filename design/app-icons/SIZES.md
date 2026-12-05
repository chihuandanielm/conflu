# App icon sizes (checked 2026-12-05)

Conflu is a web app, so the icons that matter first are the web ones: the favicon, the `apple-touch-icon` and the
manifest icons Android and desktop browsers use when someone installs the site. The native sizes are listed too, for a
store app or a desktop wrapper later. Every candidate in `svg/` is one 1024 x 1024 master, and `export.mjs` renders it to
all of the sizes below.

## The one rule that covers every platform

Draw on a full-bleed 1024 square and keep everything that matters inside the **centre 640 px** (about 62%).

- iOS shows the whole square and rounds the corners itself. Don't round them in the artwork.
- Android adaptive icons are 108 dp layers; the launcher shows the centre 72 dp and promises never to clip the centre
  **66 dp** (61%). Web "maskable" icons promise a centred circle of 80%. The 66 dp square is the stricter of the two.
- Windows and Linux show the square as drawn, so the background colour shows to the edge.

## iOS and iPadOS

| Use | Size |
|---|---|
| App Store and the Icon Composer master (iOS 26) | 1024 x 1024 |
| `apple-touch-icon` for the web (home screen) | 180 x 180 |
| iPhone home screen @3x / @2x | 180, 120 |
| iPad Pro / iPad home screen | 167, 152 |
| Spotlight @3x / @2x | 120, 80 |
| Settings @3x / @2x | 87, 58 |
| Notifications @3x / @2x | 60, 40 |

iOS 26 builds the small sizes from the 1024 master and can show it as default, dark, clear or tinted. Those
appearances need layered artwork made in Icon Composer; web clips (`apple-touch-icon`) do not get them yet, so for
the site a flat 180 PNG with an opaque background is what to ship. Transparency on iOS turns black.

## Android

| Use | Size |
|---|---|
| Google Play listing | 512 x 512 |
| Adaptive icon layer (108 dp at xxxhdpi) | 432 x 432, safe zone 264 |
| Launcher, mdpi to xxxhdpi | 48, 72, 96, 144, 192 |
| Web manifest (`purpose: "any"` and `"maskable"`) | 192, 512 |
| Themed icon (Android 13+) | a one-colour monochrome layer, same 108 dp grid |

Android 16 QPR2 themes an app's icon automatically when it gives no monochrome layer. The line-drawn candidates
(02, 06, 10, 12, 13, 16, 17) survive that best; the umber ones (04, 11, 15, 18) lose most of what makes them.

## Windows

| Use | Size |
|---|---|
| `.ico` (taskbar, desktop, Explorer, browser tab) | 16, 24, 32, 48, 64, 256 in one file |
| Display scaling extras (optional) | 20, 40, 60, 72 |
| Installed PWA / Store tiles | 44, 71, 150, 310 |

The 256 entry is stored as PNG inside the `.ico` (Vista and later). Below 32 px only big shapes survive: check the
16 px column on the contact sheet before picking.

## Linux (freedesktop hicolor theme)

| Use | Size |
|---|---|
| `hicolor/<size>x<size>/apps/` | 16, 22, 24, 32, 48, 64, 128, 256, 512 |
| `hicolor/scalable/apps/` | the SVG itself |

GNOME and KDE prefer the scalable SVG and fall back to the nearest PNG. 22 px is the panel and tray size.

## Wiring it into the site (once one is picked)

`index.html` today links only `public/favicon.svg` (the old blue icon). For the chosen icon:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
```

and a `manifest.webmanifest` with the icons from `export/<name>/web/manifest-icons.json`, `background_color`
`#E8E3D7` and `theme_color` `#34302C`. All of it is same-origin, so the CSP needs no change.

## Sources

- Apple, [App icons (Human Interface Guidelines)](https://developer.apple.com/design/human-interface-guidelines/app-icons)
- Apple, [Creating your app icon using Icon Composer](https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer)
- Apple Developer Forums, [PWA icons and iOS 26 appearances](https://developer.apple.com/forums/thread/787919)
- Android Developers, [Adaptive icons](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive)
- web.dev, [Maskable icons](https://web.dev/maskable-icon)
- MDN, [Define your app icons](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons)
- Microsoft, [App icon construction](https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icon-construction)
- freedesktop.org, [Icon Theme Specification](https://specifications.freedesktop.org/icon-theme-spec/latest/)
