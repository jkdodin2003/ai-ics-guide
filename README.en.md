<div align="center">

# 🧭 AI ICS Guide — Industrial Automation AI Desktop Playbook (`ai-ics-guide`)

[简体中文](./README.md) | **English**

> **Lightweight desktop launcher & field playbook for PLC / HMI / EPLAN / AutoCAD engineers (Tauri v2).**
> Modifies zero system files and runs zero background scripts — guides you through **selecting an AI Agent → picking open-source industrial MCP/Skills → generating one-click deployment prompts → executing 3-stage engineering SOPs with milestone tracking.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Built With](https://img.shields.io/badge/Tauri%20v2-React%2019%20%2B%20TypeScript-0A66C2.svg)](#tech-stack--development)
[![Platforms](https://img.shields.io/badge/Platform-Windows%20Portable%2FSetup%20%7C%20macOS%20Universal-success.svg)](https://github.com/jkdodin2003/ai-ics-guide/releases/latest)
[![Download](https://img.shields.io/badge/Download-Latest%20Release-orange.svg)](https://github.com/jkdodin2003/ai-ics-guide/releases/latest)

**[⬇ Download Latest Release (Windows Portable / Installer · macOS Universal)](https://github.com/jkdodin2003/ai-ics-guide/releases/latest)**

</div>

---

## 📸 Interface Preview

| Overview (Light) | Overview (Dark) |
| :---: | :---: |
| ![Overview Light](docs/screenshots/overview-light.png) | ![Overview Dark](docs/screenshots/overview-dark.png) |

| S1: Select & Install AI Agent | S2: Open-Source Industrial MCP / Skill Arsenal |
| :---: | :---: |
| ![Agents](docs/screenshots/agents-light.png) | ![Arsenal](docs/screenshots/library-light.png) |

| Fast Track · Scenario Matcher |
| :---: |
| ![Scenarios](docs/screenshots/scenarios-light.png) |

---

## ✨ Core Modules

| Module | What It Does |
| :--- | :--- |
| **S1 · AI Agent Selector** | Covers 3 China-direct & 3 international mainstream AI coding agents (Claude Code, Codex, Antigravity, Cursor, DeepSeek Harness, etc.) with official links, one-click install commands, and progress checkmarks |
| **S2 · Industrial MCP & Skill Arsenal** | Curated open-source PLC / HMI / EPLAN / AutoCAD MCP servers & skills; filter by domain/brand and auto-assemble a ready-to-paste one-click deployment prompt on the right pane |
| **S3 · 3-Stage Engineering SOP** | Pre-work requirement alignment → execution tool invocation → evidence-based post-delivery verification; fill project info once to sync all 3 stages |
| **Fast Track · 7 Industrial Scenarios** | One-click battle packs (recommended MCPs + verification checklist + 3-step prompts) for 7 high-frequency automation tasks |

The left sidebar is styled after a **PLC Sequential Function Chart (SFC)** — completed transition lines light up green like online PLC monitoring, with 6 bottom I/O LEDs tracking full-loop milestones. All data stays 100% local.

---

## 🛠️ Tech Stack & Development

- **Tauri v2** (Rust native shell, WebView2 on Windows, tiny multi-MB portable executable) + **React 19 + TypeScript + Vite + Tailwind CSS v4**
- Bundled offline fonts (`Inter` / `JetBrains Mono`) — works completely offline.
- Extensible via external `catalog.json` (merge by `id`, zero rebuild required; see [`docs/catalog.示例-追加新仓库.json`](./docs/catalog.示例-追加新仓库.json) and [`README.md`](./README.md)).

```bash
npm install
npm run tauri dev      # Desktop app dev mode
npm run dev            # Browser preview (http://localhost:1420)
npm test               # Frontend unit tests
cargo test --manifest-path src-tauri/Cargo.toml
```

---

## 🌐 Industrial Automation AI Ecosystem (`jkdodin2003`)

| Repository | Domain & Capabilities |
| :--- | :--- |
| **[`ai-ics-guide`](https://github.com/jkdodin2003/ai-ics-guide)** *(This Repo)* | Desktop AI ICS Playbook & Launcher for PLC / HMI / EPLAN / AutoCAD Engineers |
| **[`inovance-autoshop-mcp`](https://github.com/jkdodin2003/inovance-autoshop-mcp)** | Zero-GUI Headless MCP & Skill for Inovance AutoShop PLCs (`H5U`/`Easy`/`H3U`, 50+ models) |
| **[`xinje-automation-mcp`](https://github.com/jkdodin2003/xinje-automation-mcp)** | Zero-GUI Headless MCP & Skill for Xinje PLC (`XDPPro` LD/C/ST) & TouchWin HMI (`.txp`) |
| **[`proface-gpproex-mcp`](https://github.com/jkdodin2003/proface-gpproex-mcp)** | Zero-GUI Headless MCP & Skill for Pro-face GP-Pro EX (`.prx`/`.prxe`, 231 HMIs, 132 PLC drivers) |
| **[`eplan-electrical-schematic-skill`](https://github.com/jkdodin2003/eplan-electrical-schematic-skill)** | EPLAN Electric P8 (2.7–2.9 & 2022–2027) Native API Electrical Schematic Skill |
| **[`autocad-electrical-schematic-skill`](https://github.com/jkdodin2003/autocad-electrical-schematic-skill)** | Headless AutoCAD / ACADE (2020–2027+) TrustedDWG Electrical Schematic & Cabinet Layout Skill |

## 📄 License

[MIT License](./LICENSE).
