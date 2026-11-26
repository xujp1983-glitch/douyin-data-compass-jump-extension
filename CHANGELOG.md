# Changelog

本文件记录公开版本的主要用户可见变化。

## [0.0.18] - 2026-11-26

- 新增已解析视频的本地持久化缓存（基于 `localStorage`，30 天过期、最多 2000 条、支持多标签页实时同步）：刷新页面或重新打开榜单后，已解析过的同一条视频可直接复用本地记录（支持 `video_ref`、主封面+标题指纹与悬浮窗 `play_url` 路径三类脱敏索引），避免重复消耗每日预览额度。

## [0.0.17] - 2026-11-26

- 适配抖音电商罗盘 `video_ref` 新数据结构，支持按需调用 `entity_by_ref` 解析视频 ID 并进行内存缓存，恢复竞品详情“视频分析”与内容榜单“视频销量榜”跳转。
- 优化“商品榜单 → 短视频榜”与“内容榜单 → 视频销量榜”交互顺序：点击视频缩略图优先在右下角悬浮窗播放，再点击悬浮窗标题栏即可精准跳转抖音原视频且不额外消耗预览次数。
- 修复商品榜单纯商品 ID 被误判为抖音链接导致错误跳转的问题，以及同达人/同商品共享头像和商品图造成的封面匹配歧义。

## [0.0.16] - 2026-08-17

- 支持商品竞品详情“视频分析”列表中的视频标题跳转。
- 加固安全 SDK 包装环境下的请求去重、响应快照和资源重放。

## [0.0.15] - 2026-08-12

- 支持百应达人图文榜单作品跳转。

## [0.0.14] - 2026-08-08

- 支持达人榜单短视频带货 TOP20 视频跳转。
- 增强页面执行环境注入、封面匹配和达人行唯一绑定。

## [0.0.13] - 2026-08-06

- 支持榜单关联商品图片跳转。

## [0.0.12] - 2026-08-06

- 恢复图文榜单基于当前点击复制标识的安全回退。

## [0.0.3] - 2026-08-03

- 首个归档发布版本。

[0.0.18]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.18
[0.0.17]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.17
[0.0.16]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.16
[0.0.15]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.15
[0.0.14]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.14
[0.0.13]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.13
[0.0.12]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.12
[0.0.3]: https://github.com/xujp1983-glitch/douyin-data-compass-jump-extension/releases/tag/v0.0.3

