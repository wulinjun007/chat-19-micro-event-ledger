/* 小型活动经营账本 · 计算核心（浏览器与 Node 共用） */
(function (root) {
  function r2(x) { return Math.round(x * 100) / 100; }
  function mid(a) { return (a[0] + a[1]) / 2; }
  function pick(a, level) { return level === "low" ? a[0] : level === "high" ? a[1] : mid(a); }

  // 按规模和档位取默认成本（对话区间的低/中/高）
  function preset(S, scale, level) {
    var s = S.scales[String(scale)];
    return { venue: pick(s.venue, level), material: pick(s.material, level), staff: pick(s.staff, level), hours: pick(s.hours, level) };
  }

  // 单场账本：p = {scale, price, heads, venue, material, staff, hours, hourRate, weekend, weekendUp}
  function single(p) {
    var cap = Number(p.scale), heads = Math.min(Number(p.heads), cap);
    var venue = p.weekend ? p.venue * (1 + (p.weekendUp || 0) / 100) : p.venue;
    var fixed = venue + p.material + p.staff;
    var revenue = heads * p.price;
    var timeCost = (p.hourRate || 0) * p.hours;
    var profit = revenue - fixed, profitT = profit - timeCost;
    var be = p.price > 0 ? Math.ceil(fixed / p.price - 1e-9) : Infinity;
    var beT = p.price > 0 ? Math.ceil((fixed + timeCost) / p.price - 1e-9) : Infinity;
    return { cap: cap, heads: heads, venue: r2(venue), fixed: r2(fixed), revenue: r2(revenue), profit: r2(profit),
      timeCost: r2(timeCost), profitAfterTime: r2(profitT), breakEven: be, breakEvenWithTime: beT,
      fullHouseProfit: r2(cap * p.price - fixed), perHour: p.hours > 0 ? r2(profit / p.hours) : 0,
      priceToBreakEvenFull: r2(fixed / cap), feasible: be <= cap };
  }

  // 退款：按对话的梯度。mode = "full"（全款）或 "deposit"（定金）
  function refund(fee, mode, depositPct, days, partialPct) {
    var paid = mode === "deposit" ? fee * depositPct / 100 : fee, back, rule;
    if (days >= 7) { back = paid; rule = "活动前 ≥7 天：全额退"; }
    else if (days >= 3) { back = paid * partialPct / 100; rule = "活动前 3–7 天：退 " + partialPct + "%"; }
    else { back = 0; rule = "活动前 <3 天或当天：不退"; }
    return { paid: r2(paid), refund: r2(back), keep: r2(paid - back), rule: rule };
  }

  // 报名到场漏斗。cancel = {early, mid, late} 是「没到场的人」里三种时点的占比（%）
  function funnel(p) {
    var signups = Math.round(p.exposure * p.signupRate / 100);
    var booked = Math.min(signups, p.cap), waitlist = Math.max(0, signups - p.cap);
    var absent = Math.round(booked * (100 - p.attendRate) / 100);
    var early = Math.round(absent * p.cancel.early / 100), late = Math.round(absent * p.cancel.late / 100);
    var midN = Math.max(0, absent - early - late);
    var refill = Math.min(waitlist, early);            // ≥7 天退出的空位，用候补补上
    var attended = booked - absent + refill;
    var paidEach = p.mode === "deposit" ? p.price * p.depositPct / 100 : p.price;
    var keepMid = paidEach * (100 - p.partialPct) / 100;
    var revenue = attended * p.price + midN * keepMid + late * paidEach;
    var refunds = early * paidEach + midN * (paidEach - keepMid);
    return { signups: signups, booked: booked, waitlist: waitlist, absent: absent, early: early, mid: midN, late: late,
      refill: refill, attended: attended, revenue: r2(revenue), refunds: r2(refunds),
      attendRateReal: booked ? r2(attended / booked * 100) : 0, fillRate: r2(attended / p.cap * 100) };
  }

  // 复购模拟：每场老客 = 上一场到场 × 复购率；老客按系列折扣付费
  function simulate(p) {
    var rows = [], prev = 0, cumRev = 0, cumProfit = 0, newTotal = 0;
    for (var k = 1; k <= p.events; k++) {
      var ret = k === 1 ? 0 : Math.round(prev * p.repeatRate / 100);
      ret = Math.min(ret, p.cap);
      var fresh = Math.min(p.newPerEvent, p.cap - ret);
      var att = ret + fresh;
      var rev = fresh * p.price + ret * p.price * p.returnDiscount / 100;
      var prof = rev - p.fixed;
      cumRev += rev; cumProfit += prof; newTotal += fresh;
      rows.push({ k: k, returning: ret, fresh: fresh, attended: att, revenue: r2(rev), profit: r2(prof), cumProfit: r2(cumProfit), share: att ? r2(ret / att * 100) : 0 });
      prev = att;
    }
    var firstPositive = rows.find(function (r) { return r.cumProfit >= 0; });
    return { rows: rows, cumRevenue: r2(cumRev), cumProfit: r2(cumProfit), uniquePeople: newTotal, paybackAt: firstPositive ? firstPositive.k : null };
  }

  // 实绩复盘：rows = [{date, theme, scale, exposure, signups, attended, returning, income, cost}]
  function review(rows, T) {
    var out = rows.map(function (r) {
      var att = r.signups ? r.attended / r.signups * 100 : null;
      var rep = r.attended ? r.returning / r.attended * 100 : null;
      var sig = r.exposure ? r.signups / r.exposure * 100 : null;
      var flags = [];
      if (att !== null && att < T.attend) flags.push("到场率低于 " + T.attend + "%");
      if (sig !== null && sig < T.signup[0]) flags.push("报名转化低于 " + T.signup[0] + "%");
      if (r.income - r.cost < 0) flags.push("亏损");
      return Object.assign({}, r, { attendRate: att === null ? null : r2(att), repeatRate: rep === null ? null : r2(rep), signupRate: sig === null ? null : r2(sig), profit: r2(r.income - r.cost), flags: flags });
    });
    var themes = {};
    out.forEach(function (r) { (themes[r.theme] = themes[r.theme] || []).push(r); });
    var verdicts = Object.keys(themes).map(function (t) {
      var L = themes[t], n = L.length;
      var avg = function (f) { var v = L.map(function (x) { return x[f]; }).filter(function (x) { return x !== null; }); return v.length ? r2(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null; };
      var a = avg("attendRate"), rp = avg("repeatRate"), pf = r2(L.reduce(function (s, x) { return s + x.profit; }, 0));
      var v;
      if (n < T.reviewEvery[0]) v = "样本不足（" + n + " 场，满 " + T.reviewEvery[0] + " 场再判断）";
      else if ((a !== null && a < T.attend) || pf < 0) v = "建议淘汰或改版";
      else if (rp !== null && rp >= T.repeat[0]) v = "保留，扩到下一档人数";
      else v = "保留观察，先提升复购";
      return { theme: t, n: n, avgAttend: a, avgRepeat: rp, profit: pf, verdict: v };
    });
    return { rows: out, themes: verdicts };
  }

  // 会后 24 小时三句话小结
  function recap(o) {
    var lines = ["【" + (o.title || "本场活动") + "·三句话小结】", "1. 聊了什么：" + (o.talk || "（待填）"), "2. 带走什么：" + (o.take || "（待填）"), "3. 下次时间：" + (o.next || "（待填）")];
    if (o.link) lines.push("报名：" + o.link);
    var text = lines.join("\n");
    return { text: text, chars: text.length, missing: ["talk", "take", "next"].filter(function (k) { return !o[k]; }) };
  }

  // 对话数字自检：用对话自己的数字互相核对
  function audit(S) {
    var f = [];
    Object.keys(S.scales).forEach(function (k) {
      var s = S.scales[k], lo = s.venue[0] + s.material[0] + s.staff[0], hi = s.venue[1] + s.material[1] + s.staff[1];
      f.push({ id: "SUM" + k, ok: lo === s.fixed[0] && hi === s.fixed[1], text: k + " 人场：场地 + 材料 + 人员 = " + lo + "–" + hi + " 元，对话写的合计 " + s.fixed[0] + "–" + s.fixed[1] + " 元" });
    });
    var c = S.plans.craft, cap = 6, lim = 800;
    var lowRev = c.price[0] * cap, hiRev = c.price[1] * cap;
    f.push({ id: "CRAFT6", ok: lowRev >= lim, text: "方案1「6 人场成本 ≤800 元，毛利空间大」：按最低价 " + c.price[0] + " 元 × 6 人 = " + lowRev + " 元，低于 800 元会亏 " + (lim - lowRev) + " 元；要在 800 元成本下保本，人均至少 " + Math.ceil(lim / cap) + " 元；按最高价 168 元满员收入 " + hiRev + " 元" });
    var so = S.plans.social, s6 = S.scales["6"];
    f.push({ id: "SOCIAL6", ok: so.price[0] * 6 >= s6.fixed[1], text: "方案3 人均 " + so.price.join("–") + " 元：6 人满员收入 " + so.price[0] * 6 + "–" + so.price[1] * 6 + " 元，对照 6 人固定成本 " + s6.fixed.join("–") + " 元，只有成本在低端时才不亏" });
    var m20 = S.perHead.craftMaterial[0] * 20;
    f.push({ id: "MAT20", ok: m20 <= S.scales["20"].material[0], text: "手作材料 20–50 元/人 × 20 人 = " + m20 + "–" + S.perHead.craftMaterial[1] * 20 + " 元，对话表里 20 人场材料下限写的是 " + S.scales["20"].material[0] + " 元（纯分享类材料几乎为 0，所以下限偏低不一定错，做手作要按人头算）" });
    f.push({ id: "TIME", ok: false, text: "固定成本合计不含组织时间（4–12 小时）和推广费；对话自己也写了「不含推广与意外」。主理人时间不计价，账面利润会偏高" });
    return f;
  }

  var API = { preset: preset, single: single, refund: refund, funnel: funnel, simulate: simulate, review: review, recap: recap, audit: audit, r2: r2 };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.EV = API;
})(this);
