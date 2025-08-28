# 作者订阅内容下载器

## 🚀 项目简介

这是一个用于从特定网站抓取和下载指定作者的订阅内容的自动化工具。它能够处理分页、筛选仅订阅内容，并调用外部下载器完成视频下载。

## ✨ 主要功能

-   📄 **自动抓取**：自动获取指定作者发布的所有帖子的链接。
-   ✅ **内容筛选**：仅筛选出需要订阅才能查看的内容，并生成下载列表。
-   ⬇️ **视频下载**：调用 `N_m3u8DL-RE.exe` 工具来高效下载 m3u8 格式的视频。
-   🖥️ **后台浏览器管理**：通过独立的服务器进程管理一个后台 Chrome 实例，用于处理需要登录和复杂交互的抓取任务。

## 🔧 环境准备

1.  **Node.js**: 确保你的系统已经安装了 [Node.js](https://nodejs.org/) (推荐 LTS 版本)。
2.  **安装依赖**: 在项目根目录下运行以下命令来安装所需依赖：
    ```bash
    npm install
    ```
3.  **浏览器**: 需要一个本地安装的 Chrome 或 Chromium 浏览器。
4.  **下载工具**: 从 [N_m3u8DL-RE 发布页面](https://github.com/nilaoda/N_m3u8DL-RE/releases) 下载 `N_m3u8DL-RE.exe`，并将其放置在项目根目录下。

## ⚙️ 配置文件说明

项目依赖两个核心的 JSON 配置文件：

### `config.json`

这是项目的主配置文件，用于设置基本参数。

```json
{
  "baseUrl": "https://www.example.com",
  "executablePath": "C:/Program Files/Google/Chrome/Application/chrome.exe"
}
```

-   `baseUrl`: 目标网站的根 URL。
-   `executablePath`: 本地 Chrome 或 Chromium 浏览器的可执行文件路径。请根据你的实际安装位置修改。

### `authors.json`

这个文件用于管理你想要抓取的目标作者列表。

```json
[
  {
    "id": "author123",
    "name": "作者A"
  }
]
```

-   `id`: 作者的唯一标识符，通常是其个人主页 URL 中的一部分。
-   `name`: 作者的名字，用于创建对应的下载文件夹。

## 📖 使用方法

整个流程分为四个主要步骤，需要按顺序执行：

### 第一步：启动浏览器服务

为了让 Puppeteer 能够复用同一个浏览器实例（特别是为了保持登录状态），需要先启动一个独立的浏览器服务。

```bash
# 推荐使用 npm script
npm run server

# 或者直接运行
node main.js server
```

这个命令会启动一个后台 Chrome 实例，并监听一个 WebSocket 地址。后续的抓取任务将连接到这个实例上。

### 第二步：抓取链接

接下来，针对指定作者抓取所有帖子的链接。

```bash
# 抓取 ID 为 "author123" 的作者
npm run getlinks -- author123

# 或者直接运行
node main.js get-links author123
```

-   请将 `author123` 替换为 `authors.json` 中配置的作者 `id`。
-   抓取完成后，所有帖子的链接和标题会保存在 `output/data.json` 文件中。

### 第三步：准备下载列表

此步骤会处理上一步生成的 `data.json` 文件，访问每个帖子页面，筛选出其中仅限订阅者观看的内容（通常是视频），并生成最终的下载清单。

```bash
# 推荐使用 npm script
npm run download

# 或者直接运行
node main.js download
```

-   运行后，程序会生成 `output/download.json` 文件，其中包含了所有待下载视频的 m3u8 链接和保存路径。

### 第四步：执行下载

准备好下载列表后，**再次运行相同的命令**来启动下载过程。

```bash
# 再次运行
npm run download

# 或者直接运行
node main.js download
```

-   程序会读取 `output/download.json`，并调用 `N_m3u8DL-RE.exe` 逐个下载视频。
-   下载的内容会保存在 `Downloads/<作者名>/<帖子标题>/` 目录下。

## 📁 文件结构

```
.
├── Downloads/              # 最终下载文件存放目录
├── output/                 # 过程文件输出目录
│   ├── data.json           # 抓取到的原始帖子链接
│   └── download.json       # 处理后待下载的 m3u8 链接列表
├── src/                    # 源代码目录
│   ├── downloadFiles.js    # 执行文件下载的模块
│   ├── getLinks.js         # 抓取作者所有帖子链接的模块
│   ├── getPageCount.js     # 获取作者帖子总页数的模块
│   ├── getPostsFromPage.js # 从单个页面提取帖子链接的模块
│   ├── processDownloads.js # 处理帖子链接，生成下载列表的模块
│   ├── server-worker.js    # 浏览器服务工作线程（实际的 Puppeteer 操作）
│   ├── server.js           # 启动和管理浏览器服务的模块
│   └── utils.js            # 通用工具函数
├── authors.json            # 目标作者列表
├── config.json             # 项目主配置文件
├── main.js                 # 程序主入口，命令行路由
├── N_m3u8DL-RE.exe         # 视频下载工具
├── package.json            # 项目依赖和脚本配置
└── README.md               # 项目说明文件