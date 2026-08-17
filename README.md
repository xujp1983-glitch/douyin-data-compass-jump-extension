# Douyin Data Compass Jump Extension

一个面向抖音电商罗盘页面的开源浏览器扩展。在用户点击受支持的作品标题、封面或商品图片时，扩展会在新标签页打开匹配的抖音作品或商品页面。

> 非官方项目。本项目与抖音、字节跳动及其关联公司没有隶属、授权或背书关系。

## 功能

- 商家罗盘短视频榜单和图文榜单作品跳转。
- 内容榜单关联商品跳转。
- 达人榜单短视频带货 TOP20 视频跳转。
- 百应达人图文榜单作品跳转。
- 商品竞品详情“视频分析”列表跳转。
- 严格限定当前榜单上下文；无法唯一匹配时保留页面原行为，不进行猜测跳转。

## 安装

本项目不通过 Chrome Web Store 或 Microsoft Edge Add-ons 分发，需要使用浏览器开发者模式安装。

1. 打开 [Releases](https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/latest)。
2. 下载名称为 `innovation-jump-extension-vX.Y.Z.zip` 的发布包，不要下载 GitHub 自动生成的 Source code 压缩包。
3. 解压 ZIP，确认版本文件夹内可以直接看到 `manifest.json`。
4. Chrome 打开 `chrome://extensions/`；Edge 打开 `edge://extensions/`。
5. 开启“开发者模式”，点击“加载已解压的扩展程序”。
6. 选择包含 `manifest.json` 的版本文件夹。
7. 刷新已经打开的抖音电商罗盘页面。

完整步骤参见 [安装与使用说明](INSTALL.md)。

## 更新

GitHub 安装方式不会被浏览器自动更新。出现新版本时：

1. 从 Releases 下载并解压最新发布包。
2. 在扩展管理页删除旧版本。
3. 加载新版本的解压文件夹。
4. 核对扩展版本号并刷新罗盘页面。

可以订阅仓库的 `Releases only` 通知，以便收到新版本提醒。

## 使用前提

- 使用者需要自行拥有目标网站的合法账号和页面访问权限。
- 扩展只改善已获授权页面中的作品跳转，不提供、修改或绕过网站权限。
- 页面结构和接口可能随网站更新而变化。遇到问题请提交 [Issue](https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/issues)。

## 权限与隐私

扩展仅申请 `https://compass.jinritemai.com/*` 的站点权限。页面数据只在当前浏览器页面内存中处理，不上传到项目作者或第三方服务器。

详细说明参见 [隐私说明](PRIVACY.md)。

## 本地开发

项目不依赖 npm 包。安装 Node.js、Bash、`zip`、`unzip` 和 `rg` 后，可以直接运行测试：

```bash
node tests/core.test.js
node tests/xhr.test.js
node tests/loader.test.js
bash tests/package-release.test.sh
bash tests/artifact-audit.test.sh
```

生成发布包：

```bash
bash scripts/package-release.sh
```

发布包只包含运行文件、图标和安装说明。`scripts/artifact-audit.sh` 会检查文件白名单、路径安全、符号链接、版本号及源码字节一致性。

## 贡献

提交代码前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。匹配逻辑必须遵守一个基本原则：宁可不跳转，也不能跳到错误作品。

## 许可证

本项目采用 [MIT License](LICENSE)。
