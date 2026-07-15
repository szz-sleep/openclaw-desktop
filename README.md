# OpenClaw Desktop 🦞

一个简洁、实用的 OpenClaw 桌面客户端，基于 Electron 构建。告别网页版，享受原生桌面体验。

[![Platform](https://img.shields.io/badge/平台-macOS%20|%20Windows-blue)](https://github.com/szz-sleep/openclaw-desktop)
[![Version](https://img.shields.io/badge/版本-1.0.0-red)](https://github.com/szz-sleep/openclaw-desktop/releases)

## 💡 为什么要用它？

OpenClaw 官方只有网页版界面，每次都要打开浏览器，不方便管理多个会话。这个桌面客户端提供了：

- 🖥 **原生桌面应用** — 不用再打开浏览器，像用微信一样用 OpenClaw
- ⚡ **秒开新会话** — 点击「+ 新会话」立即打开，不等服务器响应
- 📝 **会话重命名** — 给每个会话起个有意义的名字，方便整理和查找，告别看一串乱码
- 🔄 **自动恢复** — 每次打开软件自动加载最近的聊天记录，无缝接续
- 🌙 **暗色模式** — 晚上使用不刺眼
- 🔒 **本地运行** — 所有数据都在你自己电脑上，不经过任何第三方

## 📋 前提条件

- 电脑上已安装 **OpenClaw**，并且 Gateway 处于运行状态
- 软件会自动读取你电脑上的 `~/.openclaw/` 目录下的配置和会话数据

## 📥 下载安装

### macOS

| 芯片 | 格式 | 下载 |
|------|------|------|
| Intel 处理器 | DMG 安装包 | [OpenClaw-1.0.0.dmg](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0.dmg) |
| Intel 处理器 | ZIP 压缩包 | [OpenClaw-1.0.0-mac.zip](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-mac.zip) |
| Apple Silicon (M1/M2/M3) | DMG 安装包 | [OpenClaw-1.0.0-arm64.dmg](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-arm64.dmg) |
| Apple Silicon (M1/M2/M3) | ZIP 压缩包 | [OpenClaw-1.0.0-arm64-mac.zip](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-arm64-mac.zip) |

### Windows

| 系统 | 格式 | 下载 |
|------|------|------|
| 64位 | 安装程序 | [OpenClaw Setup 1.0.0.exe](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw%20Setup%201.0.0.exe) |
| 64位 | ZIP 压缩包 | [OpenClaw-1.0.0-win.zip](https://github.com/szz-sleep/openclaw-desktop/releases/latest/download/OpenClaw-1.0.0-win.zip) |

### ⚠️ macOS 用户注意

软件没有苹果官方签名，首次打开时会有安全提示。解决方法：
- 右键点击 App → 选择「打开」
- 或者在终端执行：`xattr -cr /Applications/OpenClaw.app`

## ✨ 功能说明

### 会话管理
- **新建会话** — 点击左侧「+ 新会话」按钮，瞬间打开空白对话窗口
- **重命名会话** — 点击会话右侧的 `···` 按钮，选择「重命名」，输入你想要的名称
- **删除会话** — 同样在 `···` 菜单中，可以清除自定义名称（不会删除聊天记录）
- **置顶会话** — 把常用的会话固定在列表顶部
- **搜索会话** — 侧边栏顶部的搜索框可以快速筛选会话

### 聊天
- 支持所有你在 OpenClaw 中配置的模型
- 发送消息：输入内容后按 Enter 发送，Shift+Enter 换行
- 流式输出：回复逐字显示，体验流畅

### 外观
- 点击左下角月亮/太阳图标切换暗色模式

## 🛠 开发

```bash
git clone https://github.com/szz-sleep/openclaw-desktop.git
cd openclaw-desktop
npm install
npm start
```

### 自己打包

```bash
# macOS
npm run build:mac

# Windows
npm run build:win
```

## 📁 项目结构

```
openclaw-desktop/
├── main.js          # Electron 主进程，负责 IPC 和 Gateway API 通信
├── preload.js       # 安全的 context bridge
├── index.html       # 界面 UI（侧边栏、聊天区、主题切换等）
├── package.json     # 项目配置和打包设置
└── resources/
    └── icons/       # 应用图标
```

## 🔒 安全性

- 沙箱隔离：`contextIsolation: true`
- 禁用 Node 直接访问：`nodeIntegration: false`
- 所有与 Gateway 的通信都通过主进程转发

## 📄 许可证

MIT
