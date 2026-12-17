(function () {
  var S = window.SEED, C = window.EV, $ = function (id) { return document.getElementById(id); };
  var yuan = function (x) { return (x < 0 ? "−" : "") + Math.abs(Math.round(x)).toLocaleString("zh-CN") + " 元"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var num = function (id) { var v = parseFloat($(id).value); return isNaN(v) ? 0 : v; };

  // 标签页（键盘左右切换）
  var tabs = [].slice.call(document.querySelectorAll('[role=tab]'));
  function openTab(b) {
    tabs.forEach(function (t) { var on = t === b; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; var p = $(t.dataset.pane); p.hidden = !on; p.classList.toggle("on", on); });
  }
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () { openTab(b); });
    b.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { var n = tabs[(i + d + tabs.length) % tabs.length]; openTab(n); n.focus(); } });
  });

  // No.1 单场账本
  var level = "mid";
  function applyPreset() {
    var sc = $("o-scale").value, p = C.preset(S, sc, level), pl = S.plans[$("o-plan").value];
    $("o-venue").value = p.venue; $("o-material").value = p.material; $("o-staff").value = p.staff; $("o-hours").value = p.hours;
    $("o-price").value = level === "low" ? pl.price[0] : level === "high" ? pl.price[1] : Math.round((pl.price[0] + pl.price[1]) / 2);
    $("o-heads").value = sc;
    one();
  }
  function one() {
    var sc = +$("o-scale").value, pl = S.plans[$("o-plan").value];
    var r = C.single({ scale: sc, price: num("o-price"), heads: num("o-heads"), venue: num("o-venue"), material: num("o-material"), staff: num("o-staff"), hours: num("o-hours"), hourRate: num("o-rate"), weekend: $("o-weekend").checked, weekendUp: num("o-up") });
    $("o-plannote").textContent = pl.name + "：对话定价 " + pl.price.join("–") + " 元/人；" + pl.best + "。" + S.cityNote;
    var cls = r.profit < 0 ? "neg" : "pos";
    var be = r.feasible ? r.breakEven + " 人" : r.breakEven + " 人（超过 " + r.cap + " 人名额，这个价做不到保本）";
    $("o-out").innerHTML = '<div class="serial">No. ' + String(sc).padStart(2, "0") + " 人场 · 成都/重庆同一组默认值</div>" +
      '<p class="big ' + cls + '">' + yuan(r.profit) + '</p><p class="cap">本场账面结余（' + r.heads + " 人 × " + num("o-price") + " 元 − 固定成本）</p>" +
      '<dl><dt>收入</dt><dd>' + yuan(r.revenue) + '</dd><dt>固定成本</dt><dd>' + yuan(r.fixed) + ($("o-weekend").checked ? "（场地已按周末上浮）" : "") + '</dd>' +
      '<dt>保本人数</dt><dd id="o-be">' + be + '</dd><dt>满员时结余</dt><dd>' + yuan(r.fullHouseProfit) + '</dd>' +
      '<dt>满员保本价</dt><dd>' + Math.ceil(r.priceToBreakEvenFull) + ' 元/人</dd><dt>每小时结余</dt><dd>' + yuan(r.perHour) + "</dd>" +
      (num("o-rate") > 0 ? '<dt>扣掉你的时间</dt><dd class="' + (r.profitAfterTime < 0 ? "neg" : "pos") + '">' + yuan(r.profitAfterTime) + "（保本 " + r.breakEvenWithTime + " 人）</dd>" : "") + "</dl>" +
      (function () { var v = num("o-rate") > 0 ? r.profitAfterTime : r.profit; var c2 = v < 0 ? "neg" : "pos"; return '<p class="stamp ' + c2 + '" title="' + (num("o-rate") > 0 ? "已扣时间成本" : "未计时间成本") + '">' + (v < 0 ? "亏" : v < r.fixed * 0.1 ? "薄" : "可") + "</p>"; })();
  }
  document.querySelectorAll("[data-lv]").forEach(function (b) { b.addEventListener("click", function () { level = b.dataset.lv; document.querySelectorAll("[data-lv]").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); applyPreset(); }); });
  ["o-scale", "o-plan"].forEach(function (id) { $(id).addEventListener("change", applyPreset); });
  ["o-price", "o-heads", "o-hours", "o-venue", "o-material", "o-staff", "o-weekend", "o-up", "o-rate"].forEach(function (id) { $(id).addEventListener("input", one); $(id).addEventListener("change", one); });

  // No.2 报名到场
  function fun() {
    var cancel = { early: num("f-early"), mid: num("f-mid"), late: num("f-late") };
    var sum = cancel.early + cancel.mid + cancel.late;
    var r = C.funnel({ exposure: num("f-exp"), signupRate: num("f-sig"), cap: +$("f-cap").value, attendRate: num("f-att"), price: num("f-price"), mode: $("f-mode").value, depositPct: num("f-dep"), partialPct: num("f-part"), cancel: cancel });
    $("f-dep").disabled = $("f-mode").value !== "deposit";
    var steps = [["曝光", num("f-exp")], ["报名", r.signups], ["占到名额", r.booked], ["到场", r.attended]];
    var max = Math.max(1, num("f-exp"));
    $("f-out").innerHTML = (sum !== 100 ? '<p class="warn">三种退出时点加起来是 ' + sum + "%，应为 100%</p>" : "") +
      '<div class="funnel">' + steps.map(function (s) { return '<div class="fr"><span>' + s[0] + '</span><i style="width:' + Math.max(2, s[1] / max * 100) + '%"></i><b>' + s[1] + "</b></div>"; }).join("") + "</div>" +
      "<dl><dt>候补</dt><dd>" + r.waitlist + " 人（≥7 天退出的空位补上 " + r.refill + " 人）</dd><dt>没到场</dt><dd>" + r.absent + " 人：早退 " + r.early + " / 3–7 天 " + r.mid + " / 临期 " + r.late + "</dd>" +
      "<dt>实收</dt><dd>" + yuan(r.revenue) + "</dd><dt>退出去</dt><dd>" + yuan(r.refunds) + "</dd><dt>满座率</dt><dd>" + r.fillRate + "%</dd></dl>" +
      (r.signups < +$("f-cap").value ? '<p class="warn">报名 ' + r.signups + " 人，填不满 " + $("f-cap").value + " 个名额：先加曝光或换标题，对话建议写清「带走什么」。</p>" : "");
    var rf = C.refund(num("r-fee"), $("f-mode").value, num("f-dep"), num("r-days"), num("f-part"));
    $("r-out").textContent = rf.rule + "：已付 " + rf.paid + " 元，退 " + rf.refund + " 元，留 " + rf.keep + " 元";
  }
  ["f-exp", "f-sig", "f-cap", "f-att", "f-price", "f-mode", "f-dep", "f-part", "f-early", "f-mid", "f-late", "r-fee", "r-days"].forEach(function (id) { $(id).addEventListener("input", fun); $(id).addEventListener("change", fun); });

  // No.3 复购模拟
  function rep() {
    var r = C.simulate({ events: Math.min(24, Math.max(1, num("s-n"))), cap: Math.max(1, num("s-cap")), newPerEvent: num("s-new"), repeatRate: num("s-rep"), price: num("s-price"), returnDiscount: num("s-disc"), fixed: num("s-fixed") });
    var maxA = Math.max(1, num("s-cap"));
    $("s-out").innerHTML = '<div class="strip">' + r.rows.map(function (x) {
      return '<div class="tk"><span class="k">第 ' + x.k + ' 场</span><div class="col"><i class="old" style="height:' + x.returning / maxA * 100 + '%"></i><i class="new" style="height:' + x.fresh / maxA * 100 + '%"></i></div><b class="' + (x.profit < 0 ? "neg" : "pos") + '">' + yuan(x.profit) + '</b><small>老 ' + x.returning + " / 新 " + x.fresh + "</small></div>";
    }).join("") + "</div>" +
      '<p class="sum">' + r.rows.length + " 场累计收入 " + yuan(r.cumRevenue) + "，累计结余 <b class=\"" + (r.cumProfit < 0 ? "neg" : "pos") + '" id="s-cum">' + yuan(r.cumProfit) + "</b>，接触 " + r.uniquePeople + " 位新客。" +
      (r.paybackAt ? "第 " + r.paybackAt + " 场累计回正。" : "这组参数下累计没有回正。") + "</p>" +
      '<p class="hint">老客按上一场到场人数 × 复购率估算，四舍五入；这是假设推演，不是预测。</p>';
  }
  ["s-n", "s-cap", "s-new", "s-rep", "s-price", "s-disc", "s-fixed"].forEach(function (id) { $(id).addEventListener("input", rep); });

  // No.4 实绩复盘
  var KEY = "c19-log-v1", rows = [];
  try { rows = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { rows = []; }
  var cols = ["date", "theme", "scale", "exposure", "signups", "attended", "returning", "income", "cost"];
  function save() { localStorage.setItem(KEY, JSON.stringify(rows)); }
  function log() {
    if (!rows.length) { $("l-out").innerHTML = '<p class="empty">还没有记录。</p>'; return; }
    var r = C.review(rows, S.targets);
    $("l-out").innerHTML = '<div class="tw"><table><thead><tr><th>日期</th><th>主题</th><th>人</th><th>报名→到场</th><th>到场率</th><th>老客占比</th><th>结余</th><th>提醒</th><th></th></tr></thead><tbody>' +
      r.rows.map(function (x, i) { return "<tr><td>" + esc(x.date) + "</td><td>" + esc(x.theme) + "</td><td>" + x.scale + "</td><td>" + x.signups + "→" + x.attended + "</td><td>" + (x.attendRate === null ? "—" : x.attendRate + "%") + "</td><td>" + (x.repeatRate === null ? "—" : x.repeatRate + "%") + '</td><td class="' + (x.profit < 0 ? "neg" : "") + '">' + yuan(x.profit) + "</td><td>" + (x.flags.join("；") || "—") + '</td><td><button class="x" data-del="' + i + '" aria-label="删除第 ' + (i + 1) + ' 行">×</button></td></tr>'; }).join("") +
      '</tbody></table></div><h4>按主题</h4><ul class="verdicts">' + r.themes.map(function (t) { return "<li><b>" + esc(t.theme) + "</b>（" + t.n + " 场，平均到场率 " + (t.avgAttend === null ? "—" : t.avgAttend + "%") + "，老客占比 " + (t.avgRepeat === null ? "—" : t.avgRepeat + "%") + "，合计 " + yuan(t.profit) + "）→ <em>" + t.verdict + "</em></li>"; }).join("") + "</ul>";
  }
  $("l-form").addEventListener("submit", function (e) {
    e.preventDefault(); var f = new FormData(e.target), o = {};
    cols.forEach(function (c) { var v = f.get(c); o[c] = ["date", "theme"].indexOf(c) >= 0 ? String(v).trim() : (v === "" || v === null ? 0 : +v); });
    if (o.attended > o.signups) { alert("到场人数不能多于报名人数"); return; }
    rows.push(o); save(); log(); e.target.reset();
  });
  $("l-out").addEventListener("click", function (e) { var i = e.target.dataset && e.target.dataset.del; if (i !== undefined) { rows.splice(+i, 1); save(); log(); } });
  $("l-clear").addEventListener("click", function () { if (rows.length && confirm("清空全部记录？")) { rows = []; save(); log(); } });
  $("l-csv").addEventListener("click", function () {
    var csv = "\ufeff" + cols.join(",") + "\n" + rows.map(function (r) { return cols.map(function (c) { return '"' + String(r[c]).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "活动实绩-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click();
  });
  $("l-imp").addEventListener("change", function (e) {
    var file = e.target.files[0]; if (!file) return;
    file.text().then(function (t) {
      var lines = t.replace(/^\ufeff/, "").trim().split(/\r?\n/), head = lines.shift().split(",");
      lines.forEach(function (l) { var v = (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(function (s) { return s.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'); }); var o = {}; head.forEach(function (h, i) { o[h] = ["date", "theme"].indexOf(h) >= 0 ? v[i] : +v[i] || 0; }); if (o.theme) rows.push(o); });
      save(); log();
    });
  });

  // No.5 会后小结
  function cap() {
    var r = C.recap({ title: $("c-title").value.trim(), talk: $("c-talk").value.trim(), take: $("c-take").value.trim(), next: $("c-next").value.trim(), link: $("c-link").value.trim() });
    $("c-out").value = r.text; $("c-meta").textContent = r.chars + " 字" + (r.missing.length ? "，还差 " + r.missing.length + " 句没写" : "，三句齐了") + "。对话建议活动结束 24 小时内发出（建议值）。";
  }
  ["c-title", "c-talk", "c-take", "c-next", "c-link"].forEach(function (id) { $(id).addEventListener("input", cap); });
  $("c-copy").addEventListener("click", function () { var t = $("c-out"); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { $("c-copy").textContent = "已复制"; }, function () { document.execCommand("copy"); $("c-copy").textContent = "已复制"; }); setTimeout(function () { $("c-copy").textContent = "复制"; }, 1500); });

  // No.6 对话自检
  $("a-out").innerHTML = C.audit(S).map(function (f) { return '<li class="' + (f.ok ? "ok" : "bad") + '" data-id="' + f.id + '"><span class="st">' + (f.ok ? "核对一致" : "有出入") + "</span>" + esc(f.text) + "</li>"; }).join("");
  $("a-claims").innerHTML = S.claims.map(function (c) { return "<li>" + esc(c.text) + " <em>（" + c.status + "）</em></li>"; }).join("");

  applyPreset(); fun(); rep(); log(); cap();
})();
