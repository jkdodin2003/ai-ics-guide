# AI 工控实战向导 (`ai-ics-guide`)

**简体中文** | [English](./README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Built With](https://img.shields.io/badge/Tauri%20v2-React%2019%20%2B%20TypeScript-0A66C2.svg)](#技术栈)
[![Platforms](https://img.shields.io/badge/Platform-Windows%20Portable%2FSetup%20%7C%20macOS%20Universal-success.svg)](https://github.com/jkdodin2003/ai-ics-guide/releases/latest)

> 从选 Agent 到项目验收全流程 · 作者开源主页：<https://github.com/jkdodin2003>

**[⬇ 前往 Releases 下载最新版本（Windows 绿色便携版 / 安装包 · macOS 通用版）](https://github.com/jkdodin2003/ai-ics-guide/releases/latest)**

面向 PLC / HMI / EPLAN 工程师的桌面小工具。它**不修改系统配置、不在后台跑任何脚本**，只做一件事：
带你走完「选工具 → 勾选开源仓库 → 自动拼装大白话提示词 → 一键复制给 Agent 回车 → 打卡推进」的完整闭环。

## 界面预览

| 总览（浅色） | 总览（深色） |
| :---: | :---: |
| ![总览-浅色](docs/screenshots/overview-light.png) | ![总览-深色](docs/screenshots/overview-dark.png) |

| S1 选装 AI Agent | S2 弹药库与一键部署提示词 |
| :---: | :---: |
| ![选装Agent](docs/screenshots/agents-light.png) | ![弹药库](docs/screenshots/library-light.png) |

| 快速通道 · 场景速配器 |
| :---: |
| ![场景速配器](docs/screenshots/scenarios-light.png) |

| 板块 | 作用 |
| --- | --- |
| S1 选装 AI Agent | 国内直连板块 3 款 + 国际主流板块 3 款，官网直达、安装命令一键复制、「我已装好」打卡 |
| S2 工控开源弹药库 | 通用必装 2 个 Skill + 作者开源 5 个 + 社区精选 10 个，按领域 / 来源筛选、品牌搜索；右侧实时拼装「一键部署提示词」 |
| S3 项目实战 SOP | 开工前对齐需求 → 执行中调用工具 → 完工后实证验收，项目信息填一次三段自动同步，逐段复制、逐段打卡 |
| 快速通道 · 场景速配器 | 7 大高频场景，一键出「推荐部署 + 重点核对 + 实战三连话术」作战包，可带入 S3 打卡 |

左侧导航按 PLC 顺序功能图（SFC）的样子画：步与步之间的转移线在完成后会像在线监控一样「通电变绿」；
底部的 6 个 I/O 指示灯对应闭环里程碑。进度、主题、填写内容都只保存在本机。

---

## 技术栈

- **Tauri v2**（Rust 原生壳，Windows 用系统自带的 WebView2，绿色版 exe 只有几 MB）
- React 19 + TypeScript + Vite + Tailwind CSS v4
- 字体内置（Inter / JetBrains Mono），离线可用，不依赖任何在线资源

## 开发

```bash
npm install
npm run tauri dev      # 桌面窗口开发调试
npm run dev            # 仅在浏览器里预览界面（http://localhost:1420）
npm test               # 前端单元测试（清单合并、提示词拼装、合规词扫描）
cargo test --manifest-path src-tauri/Cargo.toml   # 原生侧单元测试
```

## 构建

| 目标 | 方式 |
| --- | --- |
| **Windows（推荐）** | 推到 GitHub 后，在 Actions 里运行 **Build Windows**（`.github/workflows/release-windows.yml`）。产物：`AI-ICS-Guide_<版本>_portable_x64.exe`（绿色便携版）、`_x64-setup.exe`（NSIS 安装包）、`.msi`。推送 `v1.0.0` 这类标签会自动发布 Release。 |
| Windows 本机 | 在 Windows 10/11 上装好 Node.js 20+ 与 Rust（含 VS C++ 生成工具），运行 `build-win.ps1`，产物在 `release\`。 |
| macOS | `npm run tauri build -- --target universal-apple-darwin --bundles app`（Intel + Apple 芯片通用）。 |
| 在 Mac 上交叉编译 Windows | 可选：安装 `cargo-xwin` 与 LLVM（需要 `llvm-rc`、`lld-link`），执行 `npx tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc --no-bundle`。 |

> 绿色版 exe 依赖 Microsoft Edge WebView2 运行时：Windows 11 自带，绝大多数 Windows 10 已随系统更新装好。
> 若目标电脑缺少它，程序会弹窗说明并可一键打开微软官方下载页；NSIS 安装包则会自动引导安装。

## 用外置 `catalog.json` 追加 / 修改内容（无需重新打包）

软件启动时会依次读取并合并：

1. 内置清单 `src/data/catalog.default.json`
2. 用户数据目录下的 `catalog.json`（Windows：`%APPDATA%\io.github.jkdodin2003.aiicsguide\`）
3. **程序同目录**下的 `catalog.json`（优先级最高；macOS 为 `.app` 所在文件夹）

合并规则：**按 `id` 匹配**——已有 id 只覆盖你写出的字段，新 id 追加为新条目；写 `"hidden": true` 可隐藏某条。
JSON 写错（漏逗号、中文引号、编码不对等）时自动回退到内置清单，并在「配置与数据」里指出大概第几行出错，绝不白屏。
软件左下角 ⚙「配置与数据」可以：重新加载配置、导出当前完整清单为 `catalog.json`、打开程序所在文件夹。

示例见 [`docs/catalog.示例-追加新仓库.json`](docs/catalog.示例-追加新仓库.json)。常用字段：

| 段 | 必填 | 常用可选字段 |
| --- | --- | --- |
| `agents[]` | `id` `name` `region`(`cn`/`global`) | `badges[]` `envHint` `summary` `officialUrl` `repoUrl` `docsUrl` `links[]{label,url}` `companionTools[]{name,url}` `commands[]{label,command}` `tips[]` `monogram` `shortName` |
| `resources[]` | `id` `name` `githubUrl` | `categories[]`(`general`/`plc`/`hmi`/`eplan`/`efficiency`) `sourceType`(`author`/`community`) `brand` `kind` `summary` `description` `requiresOriginalSoftware` `originalSoftwareName` `compat[]` `tags[]` `links[]` `deployNote` `essential` |
| `scenarios[]` | `id` `title` | `subtitle` `icon`(`cpu`/`monitor`/`zap`/`cable`/`gauge`/`sparkles`/`factory`) `platform` `exampleProject` `recommendedResourceIds[]` `focusChecklist[]` `variants[]{id,label,platform,recommendedResourceIds}` |
| `sop.stages[]` | `id` `title` `template` | `phase` `order` `skillId` `why` `guide[]`；模板变量 `{{projectName}} {{platform}} {{requirements}} {{tools}} {{focusAlign}} {{focusExecute}} {{focusVerify}}` |
| `prompts.deploy` | — | 一键部署提示词模板，`{{items}}` 处插入勾选清单 |

兼容需求文档里的简写：`"badge": "高推荐"`、`"category": "plc"` 也能被识别。

## 目录结构

```
src/
  data/catalog.default.json   内置清单（Agent / 仓库 / 场景 / SOP 模板）
  lib/catalog.ts              外置清单校验与按 id 合并、导出
  lib/prompts.ts              部署提示词与 SOP 提示词拼装
  lib/platform.ts             与原生壳的桥接（浏览器预览时自动降级）
  pages/                      总览 / 选装 Agent / 弹药库 / 实战 SOP / 场景速配
src-tauri/
  src/lib.rs                  读取外置 catalog.json、系统浏览器打开链接、导出文件、窗口适配
.github/workflows/release-windows.yml   Windows 自动构建
build-win.ps1                 Windows 本地一键构建
```

## 设计约定

- 所有外部链接一律调用系统默认浏览器打开，只允许 `http(s)://`，应用窗口内不会跳转到外部网站。
- 文案对所有 AI 工具保持客观中立，只描述各自适用场景与环境要求。
- 只收录已公开的开源仓库；新增内容通过 `catalog.json` 扩展。

---

## 🌐 工业自动化 AI 开源生态全家桶（`jkdodin2003`）

| 开源项目 | 领域与核心能力 |
| :--- | :--- |
| **[`ai-ics-guide`](https://github.com/jkdodin2003/ai-ics-guide)**（本仓库） | AI 工控实战向导桌面软件：勾选工控 MCP/Skill 一键生成部署提示词与 SOP |
| **[`inovance-autoshop-mcp`](https://github.com/jkdodin2003/inovance-autoshop-mcp)** | 汇川 PLC（H5U/Easy/H3U）零界面无头 MCP + 原厂编译 + HMI 点表导出 |
| **[`xinje-automation-mcp`](https://github.com/jkdodin2003/xinje-automation-mcp)** | 信捷 PLC（XDPPro 梯形图/C/ST）与 TouchWin 触摸屏（`.txp`）无头双 MCP |
| **[`proface-gpproex-mcp`](https://github.com/jkdodin2003/proface-gpproex-mcp)** | 普洛菲斯 Pro-face GP-Pro EX（`.prx`/`.prxe`）231 机型无头 HMI MCP |
| **[`eplan-electrical-schematic-skill`](https://github.com/jkdodin2003/eplan-electrical-schematic-skill)** | EPLAN Electric P8（2.7–2.9 & 2022–2027）原生 API 电气图纸与老图改造技能 |
| **[`autocad-electrical-schematic-skill`](https://github.com/jkdodin2003/autocad-electrical-schematic-skill)** | AutoCAD / ACADE（2020–2027+）无头电气原理图、改图与柜体布局技能 |
