/* 对话 19 的原始数字。来源：用户 Grok 对话，未独立核验。价格与阈值均为建议值。 */
(function (root) {
  var SEED = {
    source: "来源：用户 Grok 对话，未独立核验",
    cities: ["成都", "重庆"],
    cityNote: "对话说两地场地成本接近，重庆郊区包场有时更便宜；对话没有给两城分开的数字，所以本工具两城用同一组默认值。",
    scales: {
      "6":  { venue: [200, 600],  material: [100, 300],  hours: [4, 6],  staff: [0, 150],   fixed: [300, 1050] },
      "12": { venue: [400, 1200], material: [200, 600],  hours: [6, 8],  staff: [150, 300], fixed: [750, 2100] },
      "20": { venue: [800, 2500], material: [300, 1000], hours: [8, 12], staff: [200, 500], fixed: [1300, 4000] }
    },
    perHead: { craftMaterial: [20, 50], tea: [15, 40], helperDay: [150, 200] },
    plans: {
      craft:  { name: "手作体验工坊", price: [98, 168], best: "6 人最舒适，12 人分组，20 人需 2 名助教", flow: "签到破冰 10 分钟 → 示范实操 90–120 分钟 → 成品展示合影 20 分钟 → 下期预告", hook: "第 2 场 9 折或材料升级包；3 场套票", claim: "6 人场总成本可控在 800 元内，毛利空间大" },
      salon:  { name: "技能/主题沙龙", price: [68, 128], best: "6–12 人最易深度讨论，20 人需圆桌分组", flow: "主题分享 30–40 分钟 → 圆桌讨论 40 分钟 → 资源交换与下期报名 20 分钟", hook: "每月固定主题；会后 24 小时三句话小结；老客带新优惠", claim: "" },
      social: { name: "轻社交体验局", price: [58, 98], best: "6–12 人最佳，20 人可拆桌", flow: "破冰或品鉴 20 分钟 → 轻讨论或自由社交 60–80 分钟 → 合影加群", hook: "固定局友；主题轮换；老客优先报名", claim: "" }
    },
    weekendUp: [15, 30],
    weekdayBargain: [15, 25],
    selfBuyCheaper: [30, 50],
    refund: { fullDays: 7, partialDays: 3, partialPct: [50, 80], depositPct: [30, 50] },
    targets: { signup: [5, 15], attend: 70, attendGood: 85, repeat: [30, 50], reviewEvery: [3, 4] },
    claims: [
      { text: "报名后三档确认（微信确认 + 前 1 天 + 当天早上提醒），到场率可从 50% 拉到 75–87%", status: "对话未给出处，未核验" },
      { text: "活动结束 24 小时内发合影 + 三句话小结 + 下期链接，下次报名可从 20% 拉到 60%+", status: "对话未给出处，未核验" },
      { text: "重复举办后组织时间可压到一半", status: "对话未给出处，未核验" }
    ]
  };
  if (typeof module !== "undefined" && module.exports) module.exports = SEED; else root.SEED = SEED;
})(this);
