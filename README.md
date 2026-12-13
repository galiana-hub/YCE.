<div align="center">

# YCE

**You Can End It.**

A calm, offline-first organizer that tells you what to do *now* — and turns your notes into study material.

![PWA](https://img.shields.io/badge/PWA-installable-8b5cf6)
![Offline first](https://img.shields.io/badge/offline-first-34d399)
![No account](https://img.shields.io/badge/no%20account-needed-60a5fa)
![Vanilla JS](https://img.shields.io/badge/vanilla-JS-f7df1e)
![Android APK](https://img.shields.io/badge/Android-APK-3ddc84)

*The app interface is in Spanish. This README is in English.*

</div>

---

## Why YCE?

Most to-do apps answer with a bigger list. YCE answers with **one thing at a time**.

- It knows your fixed blocks (classes, sleep, training) and your tasks.
- It fills the free gaps of your day automatically, most urgent first.
- It never makes you feel bad for skipping something: "not now" just moves it.
- Everything lives on your phone. No account, no server, no tracking.

It is also a small study tool: paste the notes of a subject and YCE builds a visual summary, a concept map, flashcards and a quiz.

---

## The idea

```mermaid
flowchart LR
    A["Tasks + fixed blocks"] --> B["Planner"]
    B --> C["Now: one thing"]
    B --> D["Today / Week"]
    B --> E["Notifications at your hours"]

    F["Your notes"] --> G["Study engine"]
    G --> H["Visual summary"]
    G --> I["Concept map"]
    G --> J["Flashcards"]
    G --> K["Quiz + study plan"]
```

---

## Features

| Area | What it does |
|---|---|
| **Now** | Shows the single thing to do. *Done*, *Not now*, *Focus* or *I'm overwhelmed* (gives you a 5-minute start). |
| **Today / Week** | Places tasks in the free gaps of your schedule and shows the free hours left. |
| **Schedule** | Fixed blocks such as classes, sleep or training. Blocks can cross midnight. |
| **Tasks** | Urgency, duration, subject, deadline, repeating tasks and splitting a task into small steps. |
| **Quick entry** | Type everything in one line: `read chapter 3 biology 45 min tomorrow urgent`. |
| **Exams** | Add the date and YCE creates review sessions on the previous days. |
| **Focus** | Pomodoro with configurable focus/break times, long break every 4 cycles and screen wake lock. |
| **Notes** | Paste text or upload `.txt`/`.md` and get a summary, map, flashcards, quiz, mnemonic and study plan. |
| **Progress** | Streak, tasks per day, time per subject and week-over-week comparison. |
| **Free time** | Suggests things to do based on your interests, available time and whether you want company. |
| **Brain dump** | Write anything down now, turn it into a task later. |
| **Notifications** | Alerts before fixed blocks, when a planned task starts, and at the summary hours you choose. |
| **Settings** | Five purple palettes, soft mode, day start/end, focus lengths, backup and restore. |

---

## Notifications

Go to **Settings → Notifications**:

- **Task alerts** — when a planned task is about to start.
- **Block alerts** — before every fixed block, with configurable lead time.
- **Summary hours** — add times like `08:00` or `20:00`; YCE then tells you what is pending, what is next and whether an exam is close.
- **Morning summary** and a **test notification** button.

> **Honest limitation:** this is a web app. Browsers only deliver these alerts while YCE is open or was recently used. They are not system alarms. For something critical, use your phone's alarm too.
>
> In the Android APK the web notification API is not available as a native notification; the in-app alerts still work. Native Android notifications can be added with a Capacitor plugin (see Roadmap).

---

## Study notes

**Notes → "Note"** (or the `+` button):

1. Paste your notes, or upload a `.txt` / `.md` file.
2. YCE analyzes the text **on your phone** (no internet, no account).
3. You get:
   - **Summary** with key ideas, top concepts, definitions and a mnemonic.
   - **Map** of related concepts.
   - **Flashcards** to memorize.
   - **Quiz** with correction.
   - **Study plan** with short sessions.
   - **Download as Markdown**.

The summary is generated with classical text analysis (term frequency, sentence scoring, concept grouping), not a large language model. That is why it is fast, private and free.

**Not supported yet:** PDF and Word files (they need an extra parser), and AI-written summaries (they need an API key or a server).

---

## Run it locally

```powershell
node servidor.js
```

Then open the address it prints:

- On the computer: `http://localhost:5173`
- On your phone (same Wi-Fi): `http://192.168.x.x:5173`

If Windows asks about the firewall the first time, allow Node.

> On a plain LAN IP the app works, but browsers require **HTTPS** for service workers and notifications. Deploy it to Netlify (or any HTTPS host) to test those.

---

## Install as a PWA

1. Open the HTTPS address in Chrome on Android.
2. Menu ⋮ → **Install app** (or **Add to Home screen**).
3. Done. It opens like a normal app and works offline.

On iPhone: Safari → Share → **Add to Home Screen**.

---

## Build the Android APK

The app is wrapped with [Capacitor](https://capacitorjs.com/), so the APK contains the whole web app and works offline.

### Prerequisites

- Node.js 18+
- JDK 21+ (Capacitor 9 compiles with Java 21)
- Android SDK with a platform (35 or 36), build-tools and platform-tools

### Build

> A ready-to-install debug APK is already included at **`apk/YCE-3.0.0-debug.apk`**.

```powershell
npm install

# 1. Copy the web app into www/
npm run web

# 2. Sync it into the Android project
npx cap sync android
```

Create `android/local.properties` with your SDK path (Windows example):

```properties
sdk.dir=C:/Users/YOUR_USER/AppData/Local/Android/Sdk
```

> Note: `android/variables.gradle` pins AndroidX to versions compatible with Android SDK 36. If you install SDK 37, you can restore Capacitor's default versions.

Then:

```powershell
cd android
.\gradlew.bat assembleDebug
```

The APK is generated at:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

If you change the app icon, regenerate the Android icons and splash screens with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/iconos-android.ps1
```

Install it on the phone with `adb install app-debug.apk` or by copying the file and opening it (allow "install unknown apps").

A `debug` APK is signed with a debug key: perfect for testing, not for the Play Store. For a release build you need your own keystore (see the [Android docs](https://developer.android.com/studio/publish/app-signing)).

**Shortcut:** `npm run android:apk` copies the web app, syncs Capacitor, builds the APK and leaves it in `apk/` (Windows). It uses a portable JDK from `.jdk/` if one is present.

---

## Publish to GitHub

### Repository description (copy this into GitHub)

> YCE (You Can End It) — calm, offline-first organizer and study companion. Vanilla JS PWA + Android APK. Spanish UI.

Suggested topics: `pwa` · `productivity` · `students` · `vanilla-javascript` · `offline-first` · `android` · `capacitor` · `study`

### What gets uploaded

**79 files, ~4.9 MB.** `.gitignore` keeps the repository clean:

| Goes to GitHub | Stays out |
|---|---|
| `index.html`, `css/`, `js/`, `icons/`, `manifest.webmanifest`, `sw.js`, `servidor.js` | `node_modules/` |
| `android/` native project (code, resources, Gradle wrapper) | `www/` (generated) |
| `package.json`, `package-lock.json`, `capacitor.config.json`, `scripts/` | `.gradle/`, `.android/`, `.jdk/`, `.npm-cache/` |
| `.github/workflows/android-apk.yml` | `android/local.properties` |
| `apk/YCE-3.0.0-debug.apk` | `android/app/build/` |
| `README.md`, `.gitignore` | generated web assets in `android/app/src/main/assets/` |

### Commands (Git Bash / WSL / macOS / Linux)

> If you don't have Git yet, install [Git for Windows](https://git-scm.com/download/win) (Git Bash comes with it).

Create an **empty** repository on GitHub called `YCE` (no README, no `.gitignore`), then:

```bash
cd "C:/Personal Projects/Just organize it"

git init
git add .
git commit -m "YCE 3.0"
git branch -M main
git remote add origin https://github.com/YOUR_USER/YCE.git
git push -u origin main
```

If the remote repository already has commits:

```bash
git pull --rebase origin main
git push -u origin main
```

The included GitHub Actions workflow builds a fresh APK on every push to `main` and uploads it as a workflow artifact (**Actions → Build Android APK**).

---

## Project structure

| Path | What it is |
|---|---|
| `index.html` | Every screen of the app. |
| `css/styles.css` | All colors, spacing and the visual design. |
| `js/app.js` | Core: data, planner, Now screen, sections, forms, notifications, routing. |
| `js/extras.js` | Focus timer, exams, progress, settings, quick entry, repeats. |
| `js/apuntes.js` | Study engine: summary, map, flashcards, quiz. |
| `js/libre.js` | Free time catalog and ideas. |
| `manifest.webmanifest` | Makes the web app installable. |
| `sw.js` | Service worker: offline cache. |
| `servidor.js` | Tiny local server for testing on the phone. |
| `capacitor.config.json` | Android wrapper configuration. |
| `scripts/copiar-web.js` | Copies the web app into `www/` before building. |
| `scripts/compilar-apk.ps1` | One-command APK build (Windows). |
| `scripts/iconos-android.ps1` | Generates Android icons and splash screens from `icons/`. |
| `android/` | Native Android project generated by Capacitor. |
| `apk/` | Ready-to-install debug APK. |
| `.github/workflows/` | GitHub Actions: builds the APK on every push to `main`. |
| `icons/` | App icons. |

---

## Data & privacy

- All data is stored in **`localStorage`** on your device.
- No account, no analytics, no server, no tracking.
- Backups: **Settings → Save backup** exports a JSON file. Import it on another device or browser.
- Data is tied to the address you use. Moving from a LAN IP to Netlify (or another port) means a different storage: export and import your backup.

---

## Limitations

- Web notifications only work while the app is open or was recently used.
- No sync between devices (by design, for now).
- Notes support text/`.txt`/`.md`, not PDF or Word.
- Summaries are heuristic, not AI-written.
- The UI is in Spanish.
- No undo yet after deleting an item.

---

## Roadmap

- Native local notifications in the APK (Capacitor plugin).
- PDF / DOCX import for notes.
- Optional AI summary (bring your own key or self-hosted server).
- Search across tasks and notes.
- Undo after delete.
- Widgets and lock-screen actions.
- Optional encrypted sync.

---

<div align="center">

Made with 💜 for students who are tired of endless lists.

</div>
