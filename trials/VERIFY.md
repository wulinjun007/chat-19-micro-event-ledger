# 验证

验证时间：2026-12-17 16:03（上海时间）

## 自动化测试

| 测试 | 结果 |
|---|---|
| 核心计算 `node tests/core.test.js` | 17/17 通过 |
| 界面 `node tests/ui.mjs`（本地 127.0.0.1） | 26/26 通过 |
| 界面 `node tests/ui.mjs`（线上 GitHub Pages） | 26/26 通过 |

界面测试覆盖：两张 AI 图加载、10 个章节、单场账本（低/中/高档、改价、周末、时薪、红章）、报名到场（漏斗、退出时点校验、单人退款三档、全款禁用定金）、复购模拟、实绩复盘（记 3 场出结论、刷新保留、CSV 下载、删除）、会后小结、对话自检、标签键盘切换、axe WCAG A/AA 0 违规、390px 无横向溢出、无脚本报错。

## Top 3 试跑

| 仓库 | 结果 | 证据 |
|---|---|---|
| pretix/pretix | 实测通过 | trials/t1_result.json：128 元订单留存 0/20/50/100% → 退 128/102.40/64/0 元；migrate 与 check 日志在 trials/out/ |
| HiEventsDev/Hi.Events | 实测受限 | 本机无 Docker |
| formbricks/formbricks | 实测受限 | 本机无 Docker |

## 线上 HEAD 检查

| 路径 | 状态 |
|---|---|
| / | 200 |
| report.md | 200 |
| app.js | 200 |
| lib/core.js | 200 |
| data/seed.js | 200 |
| assets/img-data.js | 200 |
| media/branches.svg | 200 |
| media/repos/01.svg | 200 |
| .nojekyll | 200 |

## 部署说明

- GitHub Pages 只从 gh-pages 分支托管，没有使用 Actions；根目录有 .nojekyll。
- 首次部署提交：1d81163（main 与 gh-pages 同一提交）。本页是第二次推送，加入了本验证结果。
- 对话里的数字没有独立核验；价格、比例、阈值均为建议值。
