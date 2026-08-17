# Contributing

感谢参与改进 Douyin Data Compass Jump Extension。

## 开始之前

1. 先搜索现有 Issue，确认问题没有重复记录。
2. Bug 报告需要包含扩展版本、浏览器版本、目标榜单、操作步骤和实际结果。
3. 不要提交账号凭据、Cookie、令牌、完整业务响应或其他私密数据。

## 正确性原则

- 宁可不跳转，也不能跳到错误作品。
- 每次匹配必须属于当前页面、筛选条件、榜单和点击对象。
- 网络响应完成顺序不能决定匹配结果。
- 标题、封面或 DOM 回退出现多个候选时必须拒绝跳转。
- 只接受规范化的抖音 `/video/<id>` 和 `/note/<id>` 作品地址。
- 不新增权限绕过、隐藏数据展示、账号凭据处理或与作品跳转无关的功能。

## 提交代码

从 `main` 创建功能分支，并为行为变化增加回归测试。提交前运行：

```bash
node tests/core.test.js
node tests/xhr.test.js
node tests/loader.test.js
bash tests/package-release.test.sh
bash tests/artifact-audit.test.sh
```

Pull Request 应说明问题、设计决策、风险、验证结果以及是否影响浏览器权限。

## 发布

发布版本使用递增的 `manifest.json` 版本号和对应的 annotated tag，例如 `v0.0.17`。发布包必须通过 `scripts/artifact-audit.sh`，不得包含测试、内部计划、临时文件或开发工具。

