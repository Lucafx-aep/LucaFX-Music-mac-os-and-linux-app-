# LuciaFX Music — desktop app

A WebView wrapper around https://lucafxmusicplayer.vercel.app/.

The app loads the live website each time it starts. When you update the site,
the app shows the new version on the next start or on **View > Reload**.
You do not rebuild the app to ship a site change.

Files in this folder:

- `src/main.js` — the window. Change `SITE_URL` to use another site.
- `build/icon.png`, `build/icon.ico` — the app icon (your logo).
- `tools/` — Windows build helpers.
- `.github/workflows/build-installers.yml` — builds all three installers on GitHub.

## Installers

| System | Installer file | Made on |
| --- | --- | --- |
| Windows | `dist/LuciaFX-Music-Setup-1.0.0.exe` | Windows — **already built** |
| macOS | `dist/LuciaFX-Music-1.0.0-<arch>.dmg` | macOS only |
| Linux | `dist/LuciaFX-Music-1.0.0-<arch>.AppImage`, `.deb` | Linux only |

The Windows setup file is in `dist/`. Double-click it to install. It makes a
desktop shortcut and a Start menu entry, and you can pick the install folder.

macOS and Linux files cannot be made on Windows. Apple ships the macOS
packaging tools only on macOS, and the Linux AppImage tools run only on Linux.
Use one of the two ways below to get those two files.

### Way 1: GitHub (no Mac or Linux computer needed)

1. Put this folder in a GitHub repository (already done:
   https://github.com/Lucafx-aep/LucaFX-Music-mac-os-and-linux-app-).
2. Open the repository, then the **Actions** tab.
3. Choose **Build Installers** and press **Run workflow**.
4. When it is green, open the run and download the three files under
   **Artifacts**.

Each artifact holds the installer for that system.

### Way 2: On the real machine

On a Mac:

```bash
npm install
npm run build:mac
```

On Linux:

```bash
npm install
npm run build:linux
```

## Build on Windows

```bash
npm install
npm run build:win
```

This makes `dist/LuciaFX-Music-Setup-1.0.0.exe`.

The Windows build runs in three steps, because electron-builder cannot unpack
its own helper tools on a normal Windows account. `tools/prepare-win-codesign.mjs`
unpacks the icon tool one time. The first `electron-builder --dir` pass makes the
app folder. `tools/rcedit-app.mjs` puts your icon and the app name into the EXE.
The last pass packs the setup file.

## Where the Windows file is

The Windows setup file sits in this folder:

```
dist/LuciaFX-Music-Setup-1.0.0.exe
```

Full path on this computer:
`C:\Users\natna\Documents\LucaFX Music Freebuff\dist\LuciaFX-Music-Setup-1.0.0.exe`

## iOS app — the way

An iOS app is not a WebView wrapper you can build on Windows. Apple allows iOS
apps to be built only on macOS, with Xcode. So you need one of these:

1. **A Mac (or a cloud Mac).** Apple gives the app store tools only there.
   Services such as MacinCloud and GitHub's macOS runners rent you a Mac by the hour.
2. **On that Mac, install Xcode**, then make a small Swift app that shows your
   site with `WKWebView`. It is about 20 lines of code:

   ```swift
   import SwiftUI
   import WebKit

   struct WebView: UIViewRepresentable {
     func makeUIView(context: Context) -> WKWebView { WKWebView() }
     func updateUIView(_ view: WKWebView, context: Context) {
       view.load(URLRequest(url: URL(string: "https://lucafxmusicplayer.vercel.app/")!))
     }
   }

   struct ContentView: View {
     var body: some View { WebView().ignoresSafeArea() }
   }
   ```

3. **Pay Apple 99 USD a year** for the Apple Developer Program. It lets you put
   the app on the App Store. Without it you can only install it on your own
   iPhone for 7 days at a time.
4. **Alternative that needs no Mac:** make the site a **Progressive Web App**
   (add a manifest and a service worker). Then iPhone users press **Share >
   Add to Home Screen** and get an icon that opens the site full screen, like an
   app. This is the fastest way and it works today.

You cannot build an iOS app from this Windows machine. The two real options are
a Mac (or a rented Mac) or the PWA route.

## Run without building

```bash
npm install
npm start
```

## Notes

- The installers are not code-signed. macOS may block the app until you allow
  it in **System Settings > Privacy & Security**.
- The installers are not code-signed. Windows SmartScreen may show a warning
  on the first start. Press **More info > Run anyway**.
- On macOS, the app is unsigned too. The user must right-click the app and
  choose **Open** the first time.
- Links to other websites open in the normal browser. Links to your site stay
  in the app.
- If the site cannot load, the app shows a "Try again" page.
