# AI 工控实战向导 · Windows 本地一键构建脚本
# 用法：在项目根目录右键「使用 PowerShell 运行」，或在 PowerShell 中执行：
#   powershell -ExecutionPolicy Bypass -File .\build-win.ps1
# 产物输出到 release\ 文件夹：绿色便携版 exe + NSIS 安装包。

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Require($cmd, $hint) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Host "缺少 $cmd ：$hint" -ForegroundColor Yellow
        exit 1
    }
}

Require "node"  "请先安装 Node.js 20 或更新版本"
Require "cargo" "请先安装 Rust（rustup），安装时按提示装好 Visual Studio C++ 生成工具"

Write-Host "==> 安装前端依赖" -ForegroundColor Cyan
npm ci

Write-Host "==> 运行单元测试" -ForegroundColor Cyan
npm test
cargo test --manifest-path src-tauri/Cargo.toml

Write-Host "==> 构建绿色版 exe 与 NSIS 安装包" -ForegroundColor Cyan
npx tauri build --bundles nsis

$v = (Get-Content package.json -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Force release | Out-Null
Copy-Item "src-tauri\target\release\ai-ics-guide.exe" "release\AI工控实战向导_V${v}_绿色便携版.exe" -Force
Get-ChildItem "src-tauri\target\release\bundle\nsis\*.exe" | ForEach-Object {
    Copy-Item $_.FullName "release\AI工控实战向导_V${v}_安装包.exe" -Force
}

Write-Host "==> 完成，产物在 release 文件夹" -ForegroundColor Green
Get-ChildItem release | Format-Table Name, Length
explorer.exe release
