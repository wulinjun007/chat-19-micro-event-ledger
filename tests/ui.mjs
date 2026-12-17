// UI 测试：node tests/ui.mjs <url> <outdir>
import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire("/workspace/sidebiz-sites/30-xhs-bento-card-kit/trials/package.json");
const { chromium } = require("playwright-core"); const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"),"utf8");
const url = process.argv[2] || "http://127.0.0.1:8791/", out = process.argv[3] || "screenshots"; fs.mkdirSync(out,{recursive:true});
const exe = fs.readdirSync(process.env.HOME+"/.cache/ms-playwright").filter(d=>d.startsWith("chromium-")).map(d=>process.env.HOME+"/.cache/ms-playwright/"+d+"/chrome-linux/chrome").find(f=>fs.existsSync(f));
const b = await chromium.launch({ executablePath: exe, args:["--no-sandbox"] });
const res=[]; const t=(n,ok,info="")=>res.push({name:n,ok:!!ok,info});
const p = await b.newPage({ viewport:{ width:1360, height:900 }, acceptDownloads:true }); const errs=[]; p.on("pageerror",e=>errs.push(String(e))); p.on("console",m=>{ if(m.type()==="error") errs.push(m.text()); }); p.on("dialog",d=>d.accept());
await p.goto(url,{waitUntil:"networkidle"}); await p.evaluate(()=>localStorage.clear()); await p.reload({waitUntil:"networkidle"});
await p.locator("img[data-img=desk]").scrollIntoViewIfNeeded(); await p.waitForTimeout(400); t("两张 AI 图已加载", await p.evaluate(()=>[...document.querySelectorAll("img[data-img]")].every(i=>i.complete&&i.naturalWidth>0))); await p.evaluate(()=>scrollTo(0,0));
t("10 个章节都在，最后一节 id=verify", await p.evaluate(()=>document.querySelectorAll("section.sec").length===10 && document.querySelector("section.sec:last-of-type").id==="verify"));
await p.screenshot({path:out+"/01-hero.png"});
// No.1
await p.click("[data-lv=low]"); await p.selectOption("#o-plan","craft");
t("低档 6 人手作 98 元：结余 288 元（588−300），盖「可」章", /288 元/.test(await p.textContent("#o-out .big")) && (await p.textContent("#o-out .stamp"))==="可", (await p.textContent("#o-out")).slice(0,60));
await p.fill("#o-price","168"); t("改价 168 元：结余 708 元", /708 元/.test(await p.textContent("#o-out .big")));
await p.selectOption("#o-scale","20"); await p.click("[data-lv=high]"); t("20 人高档：场地 2500、保本人数超名额提示", (await p.inputValue("#o-venue"))==="2500" && /超过 20 人名额/.test(await p.textContent("#o-be")), await p.textContent("#o-be"));
await p.selectOption("#o-scale","6"); await p.click("[data-lv=mid]"); await p.check("#o-weekend"); t("周末场：固定成本行标注场地上浮", /周末上浮/.test(await p.textContent("#o-out")));
await p.fill("#o-rate","60"); t("填时薪后出现「扣掉你的时间」，章随之变「亏」", /扣掉你的时间/.test(await p.textContent("#o-out")) && (await p.textContent("#o-out .stamp"))==="亏");
await p.locator("#tool").scrollIntoViewIfNeeded(); await p.screenshot({path:out+"/02-tool.png"});
// No.2
await p.click("#t-fun"); const fo=await p.textContent("#f-out"); t("漏斗默认：报名 16、实收有数", /16/.test(fo) && /实收/.test(fo), fo.slice(0,80));
await p.fill("#f-late","10"); t("退出时点合计≠100 时提醒", /应为 100%/.test(await p.textContent("#f-out"))); await p.fill("#f-late","40");
await p.fill("#r-days","10"); t("单人退款：≥7 天全额退（定金 40% → 51.2）", /退 51.2 元/.test(await p.textContent("#r-out")), await p.textContent("#r-out"));
await p.selectOption("#f-mode","full"); await p.fill("#r-days","1"); t("全款 + 1 天：不退", /不退：已付 128 元，退 0 元/.test(await p.textContent("#r-out")));
t("全款模式下定金输入禁用", await p.isDisabled("#f-dep"));
// No.3
await p.click("#t-rep"); t("复购 6 张票根", (await p.$$("#s-out .tk")).length===6);
await p.fill("#s-rep","50"); await p.fill("#s-price","128"); t("提价 + 提复购后累计回正", /累计回正/.test(await p.textContent("#s-out")), await p.textContent("#s-out .sum"));
// No.4
await p.click("#t-log"); t("实绩空表无示例数据", /还没有记录/.test(await p.textContent("#l-out")));
for (const [d,a,r] of [["2026-12-01","4","0"],["2026-12-08","5","1"],["2026-12-15","4","1"]]) {
  await p.fill("#l-form [name=date]",d); await p.fill("#l-form [name=theme]","漆扇入门"); await p.fill("#l-form [name=signups]","6"); await p.fill("#l-form [name=attended]",a); await p.fill("#l-form [name=returning]",r); await p.fill("#l-form [name=income]","500"); await p.fill("#l-form [name=cost]","600"); await p.click("#l-form button[type=submit]");
}
t("记 3 场后给出「建议淘汰或改版」", /建议淘汰或改版/.test(await p.textContent("#l-out")));
await p.reload({waitUntil:"networkidle"}); await p.click("#t-log"); t("刷新后记录仍在（localStorage）", (await p.$$("#l-out tbody tr")).length===3);
const [dl]=await Promise.all([p.waitForEvent("download"),p.click("#l-csv")]); t("CSV 可下载", /\.csv$/.test(dl.suggestedFilename()), dl.suggestedFilename());
await p.click("[data-del='0']"); t("删除一行", (await p.$$("#l-out tbody tr")).length===2);
// No.5
await p.click("#t-cap"); await p.fill("#c-talk","车机语音打断"); await p.fill("#c-take","一份打断场景清单"); t("小结缺一句时提示", /还差 1 句/.test(await p.textContent("#c-meta")));
await p.fill("#c-next","1 月 10 日 14:00"); t("三句齐了", /三句齐了/.test(await p.textContent("#c-meta")) && /下次时间：1 月 10 日/.test(await p.inputValue("#c-out")));
// No.6
await p.click("#t-aud"); t("自检：3 条一致 + 方案1 有出入", (await p.$$("#a-out li.ok")).length===3 && /亏 212 元/.test(await p.textContent("#a-out li[data-id=CRAFT6]")));
// 键盘
await p.focus("#t-aud"); await p.keyboard.press("ArrowRight"); t("键盘右键从最后一个标签回到第一个", await p.evaluate(()=>document.activeElement.id==="t-one" && !document.getElementById("p-one").hidden));
await p.evaluate(axeSrc); const ax=await p.evaluate(async()=>(await axe.run(document,{runOnly:["wcag2a","wcag2aa"]})).violations.map(v=>v.id+":"+v.nodes.length+":"+v.nodes.slice(0,2).map(n=>n.target.join(" ")).join("|"))); t("axe WCAG A/AA 无违规", ax.length===0, ax.join(" "));
const m=await b.newPage({viewport:{width:390,height:844}}); await m.goto(url,{waitUntil:"networkidle"}); const ov=await m.evaluate(()=>document.documentElement.scrollWidth-innerWidth); t("390px 宽无横向溢出", ov<=1, "溢出 "+ov+"px"); await m.screenshot({path:out+"/03-mobile.png"});
await m.locator("#tool").scrollIntoViewIfNeeded(); await m.screenshot({path:out+"/04-mobile-tool.png"});
t("无脚本报错", errs.length===0, errs.join(" | ").slice(0,200));
await b.close(); const pass=res.filter(r=>r.ok).length; fs.writeFileSync(out+"/ui_result.json",JSON.stringify({url,pass,total:res.length,res},null,1));
res.forEach(r=>console.log((r.ok?"PASS ":"FAIL ")+r.name+(r.info!==""?"  · "+r.info:""))); console.log(pass+"/"+res.length);
