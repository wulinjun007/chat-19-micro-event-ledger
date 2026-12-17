# 对话 19｜小型活动经营账本

线上：https://wulinjun007.github.io/chat-19-micro-event-ledger/

把一段 Grok 对话（成都/重庆 6/12/20 人活动的成本、退款、三个方案、转化复购指标）做成可直接计算的账本。对话里的数字都标了「来源：用户 Grok 对话，未独立核验」，价格和阈值都是建议值。

- 工具：单场账本 / 报名到场（含单人退款）/ 复购模拟 / 实绩复盘（localStorage + CSV）/ 会后小结 / 对话自检
- 测试：`node tests/core.test.js`；`node tests/ui.mjs <url> <outdir>`（Playwright + axe）
- 试跑：`trials/t1_pretix_cancel.py`（pretix 取消费用），结果 `trials/t1_result.json`
- 报告：`report.md`；去 AI 味记录：`iterations/ROUND_LOG.md`
- 部署：gh-pages 分支直接托管（无 Actions），根目录有 .nojekyll

视觉风格：「剪票口·门票存根」。配图两张为 AI 生成，已在页面标注。

许可：代码 MIT（见 LICENSE）。
