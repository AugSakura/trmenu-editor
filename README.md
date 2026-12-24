# TrMenu Editor

![Minecraft](https://img.shields.io/badge/Minecraft-Bukkit-green?style=flat-square&logo=minecraft)
![TrMenu](https://img.shields.io/badge/TrMenu-Config_Editor-red?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-16.1-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5.x-brown?style=flat-square)
![dnd-kit](https://img.shields.io/badge/dnd--kit-6.x-blue?style=flat-square)
![License](https://img.shields.io/badge/License-GPLv3-red?style=flat-square)

---

<div align="center">
  <img src="public/image.png" alt="TrMenu Editor" width="120" />
  <p>面向 Minecraft 服主和菜单制作者的 TrMenu 可视化编辑器</p>
</div>

---

## 项目简介

TrMenu Editor 用于创建和编辑 Minecraft [TrMenu](https://github.com/TrMenu/TrMenu) 菜单。你可以拖拽材质和物品资产来排版，编辑物品名称、Lore 和点击动作，实时预览菜单效果，并导入或导出 TrMenu YAML 配置。菜单数据保存在浏览器本地，无需部署后端

## 核心特性

- **可视化编辑** - 拖拽式界面，实时预览菜单布局
- **本地存储** - 数据保存在浏览器，完全离线可用
- **配置导入导出** - 支持导入现有 TrMenu YAML 配置，导出为标准格式
- **菜单组织** - 通过分组管理多个菜单配置
- **暗色模式** - 支持亮色/暗色/跟随系统

## 快速开始

### 环境要求

- Node.js >= 20.x
- pnpm >= 9.x

### 安装和运行

```bash
# 安装依赖
pnpm install

# 初始化 Git Hooks（首次安装后执行）
pnpm run prepare

# 开发模式
pnpm run dev

# 构建生产版本
pnpm run build

# 预览生产构建
pnpm run start
```

### Windows 便携版

在 Windows 上安装 Rust（`x86_64-pc-windows-msvc` 目标）、Visual Studio C++ 生成工具和 Windows SDK。安装前端依赖后运行：

```bash
pnpm build:portable
```

生成的文件位于 `build/portable/TrMenu Editor.exe`。运行时需要 Microsoft Edge WebView2 Runtime。将 EXE 放在可写目录后双击启动。菜单、素材和设置保存在 EXE 同目录的 `TrMenu Editor Data` 中，迁移时先退出应用，再一起复制。

可视化编辑、原版材质和 YAML 编辑器可离线使用。在线头颅搜索需要联网。

### 提交规范

详细的开发指南请查看 [CONTRIBUTING.md](CONTRIBUTING.md)

## 许可证

详见 [LICENSE](LICENSE) 文件

## 相关项目

- [TrMenu](https://github.com/CoderKuo/TrMenu) - Minecraft 服务器菜单插件
