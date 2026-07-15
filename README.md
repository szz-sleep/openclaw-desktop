# OpenClaw Desktop 🦞

A native desktop client for [OpenClaw](https://github.com/openclaw/openclaw), built with Electron.

![Platform](https://img.shields.io/badge/platform-macOS%20|%20Windows-blue)
![Version](https://img.shields.io/badge/version-1.0.0-red)

## ✨ Features

- **Native desktop experience** — Dedicated desktop app for OpenClaw, not a browser tab
- **Multiple sessions** — Manage multiple conversations in a sidebar, switch seamlessly
- **Fast new session** — Instant blank chat on new session, no waiting
- **Auto-resume** — Opens to your most recent conversation on launch
- **Local-first** — All data stays on your machine via the OpenClaw Gateway (127.0.0.1:18789)
- **Model switching** — Use any model configured in your OpenClaw setup
- **Dark mode** — Light and dark theme support
- **Single instance** — Prevents accidental multiple launches

## 📋 Prerequisites

- **OpenClaw** must be installed and the Gateway must be running (`openclaw gateway start`)
- The app reads from `~/.openclaw/openclaw.json` and `~/.openclaw/agents/main/sessions/`

## 📥 Download

### macOS
| Arch | Type | Download |
|------|------|----------|
| Intel (x64) | DMG | [OpenClaw-1.0.0.dmg](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0.dmg) |
| Intel (x64) | ZIP | [OpenClaw-1.0.0-mac.zip](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-mac.zip) |
| Apple Silicon (ARM64) | DMG | [OpenClaw-1.0.0-arm64.dmg](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-arm64.dmg) |
| Apple Silicon (ARM64) | ZIP | [OpenClaw-1.0.0-arm64-mac.zip](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-arm64-mac.zip) |

### Windows
| Arch | Type | Download |
|------|------|----------|
| x64 | Installer | [OpenClaw Setup 1.0.0.exe](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw%20Setup%201.0.0.exe) |
| x64 | ZIP | [OpenClaw-1.0.0-win.zip](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-win.zip) |

> **Note for macOS:** The app is not code-signed. You may need to right-click → Open on first launch, or run `xattr -cr /path/to/OpenClaw.app` to bypass Gatekeeper.

## 🛠 Development

```bash
git clone https://github.com/szz-sleep/openclaw-desktop.git
cd openclaw-desktop
npm install
npm start
```

### Build from source

```bash
# macOS (all architectures)
npm run build:mac

# Windows
npm run build:win

# All platforms
npm run build
```

## 📁 Project Structure

```
openclaw-desktop/
├── main.js          # Electron main process, IPC handlers, Gateway API client
├── preload.js       # Context bridge for secure renderer → main communication
├── index.html       # UI (sidebar, chat, theme, model selector)
├── package.json     # Dependencies and electron-builder config
└── resources/
    └── icons/       # App icons (SVG, PNG, ICNS, ICO)
```

## 🔒 Security

- `contextIsolation: true` — Renderer process is sandboxed
- `nodeIntegration: false` — No direct Node.js access from renderer
- All Gateway communication goes through the main process via IPC

## 📄 License

MIT
