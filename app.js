/* 个人工作台（行李业务版）· 纯本地静态应用：不发起任何网络请求，不引用外部 CDN，数据仅存本机浏览器。 */

/* ==================== 多主题系统（4 套主题，本机持久化） ==================== */
var THEMES = {
  classic: { name:"经典深蓝", desc:"明亮清爽 · 默认风格", swatches:["#17345c","#2563a8","#0e6e67","#b25209"],
    ico:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
  night:   { name:"暮夜暗色", desc:"夜间护眼 · 低眩光", swatches:["#080d16","#60a5fa","#34d399","#fbbf24"],
    ico:'<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11z"/>' },
  forest:  { name:"墨绿松石", desc:"沉静专注 · 清新绿调", swatches:["#103a35","#0f766e","#b25209","#7c4dbd"],
    ico:'<path d="M20 4c-9 0-15 4-15 11 0 2.5 1.5 4.5 4 4.5 7 0 11-6 11-15z"/><path d="M5 20c2-4 5-7 10-10"/>' },
  amber:   { name:"暖阳琥珀", desc:"温暖柔和 · 暖色办公", swatches:["#4a2d1b","#ab550b","#1d7a5f","#2563a8"],
    ico:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>' }
};
var THEME_ORDER = ["classic","night","forest","amber"];
var currentTheme = "classic";
function applyTheme(key, silent){
  if (!THEMES[key]) key = "classic";
  currentTheme = key;
  document.documentElement.setAttribute("data-theme", key);
  try { localStorage.setItem("workbench_prototype_theme", key); } catch(e) {}
  syncThemeUI();
  if (!silent) toast("已切换至「" + THEMES[key].name + "」主题（仅保存在本机）");
}
function syncThemeUI(){
  var t = THEMES[currentTheme];
  document.getElementById("themeLabel").textContent = t.name;
  document.getElementById("themeIco").innerHTML = t.ico;
  var menu = document.getElementById("themePopover");
  menu.innerHTML = '<div class="theme-pop-title">颜色主题 · 本地保存</div>' + THEME_ORDER.map(function(k){
    var o = THEMES[k];
    return '<button type="button" class="theme-opt' + (k === currentTheme ? " active" : "") + '" data-theme-opt="' + k + '" onclick="applyTheme(\'' + k + '\')" role="menuitem">' +
      '<span class="theme-swatches">' + o.swatches.map(function(c){ return '<i style="background:' + c + ';"></i>'; }).join("") + '</span>' +
      '<span class="theme-opt-body"><span class="theme-opt-name">' + o.name + '</span><span class="theme-opt-desc">' + o.desc + '</span></span>' +
      '<span class="theme-check"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></button>';
  }).join("");
  var grid = document.getElementById("themeSettingGrid");
  if (grid) grid.innerHTML = THEME_ORDER.map(function(k){
    var o = THEMES[k];
    return '<button type="button" class="theme-setting-card' + (k === currentTheme ? " active" : "") + '" onclick="applyTheme(\'' + k + '\')">' +
      '<span class="theme-setting-preview" style="background:' + o.swatches[1] + ';">' +
        '<span class="pv-nav" style="background:' + o.swatches[0] + ';"><i></i><i></i><i></i></span>' +
        '<span class="pv-main"><b style="background:' + o.swatches[2] + ';"></b><s style="background:' + o.swatches[1] + ';border:1px solid ' + o.swatches[2] + '44;"></s></span>' +
      '</span>' +
      '<div class="theme-setting-name">' + o.name + '</div><div class="theme-setting-desc">' + o.desc + '</div>' +
      '<div class="theme-setting-dots">' + o.swatches.slice(1).map(function(c){ return '<i style="background:' + c + '"></i>'; }).join('') + '</div></button>';
  }).join("");
}
function toggleThemeMenu(){
  var pop = document.getElementById("themePopover");
  var open = pop.classList.toggle("show");
  document.getElementById("themeTrigger").setAttribute("aria-expanded", open ? "true" : "false");
}
document.addEventListener("click", function(e){
  var pop = document.getElementById("themePopover");
  if (pop && !e.target.closest(".theme-wrap")){
    pop.classList.remove("show");
    document.getElementById("themeTrigger").setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", function(e){
  if (e.key === "Escape"){
    var pop = document.getElementById("themePopover");
    if (pop){ pop.classList.remove("show"); document.getElementById("themeTrigger").setAttribute("aria-expanded", "false"); }
  }
});
(function initTheme(){
  var saved = "classic";
  try { saved = localStorage.getItem("workbench_prototype_theme") || "classic"; } catch(e) {}
  var hash = (typeof location !== "undefined" && location.hash || "").replace("#", "");
  if (THEMES[hash]) saved = hash;
  applyTheme(saved, true);
})();
var PAGE_META = {
  home:       ["首页总览", "每天打开工作台，先看当月指标完成情况"],
  metrics:    ["经营数据", "读取每日文件，查看当月指标、昨日同环比与本地总结建议"],
  tasks:      ["任务管理", "待办事项的查看、勾选与新建"],
  plan:       ["工作计划", "今日日程安排与本周目标"],
  record:     ["日常记录", "工作备忘与日常记录"],
  docs:       ["文档资料", "本机文档资料索引"],
  tools:      ["效率工具", "价格查询、行李规则、行李重量三个本地助手"],
  complaints: ["投诉分析", "月度投诉明细与舆情监控，个人信息脱敏展示"],
  settings:   ["系统设置", "目录配置、口径说明、工具清单与本机安全边界"]
};

var COMPARE_METRICS = [
  "总体行李人均", "总体购买率", "线上购买率", "线下购买率",
  "升级手提购买率", "行李托运率", "优选飞占比"
];

var homeMode = "yoy";
var metricMode = "yoy";

function go(page){
  document.querySelectorAll(".nav-item").forEach(function(b){
    b.classList.toggle("active", b.dataset.page === page);
  });
  document.querySelectorAll(".section").forEach(function(s){
    s.classList.toggle("active", s.id === "section-" + page);
  });
  var meta = PAGE_META[page] || ["", ""];
  document.getElementById("pageTitle").textContent = meta[0];
  document.getElementById("pageHint").textContent = meta[1];
  window.scrollTo(0, 0);
  var activeSection = document.getElementById("section-" + page);
  if (page === "home") {
    playHomeEntrance();
  } else if (activeSection && !wbReduced()) {
    activeSection.classList.remove("wb-page-in");
    void activeSection.offsetWidth;
    activeSection.classList.add("wb-page-in");
  }
}

function playNavClick(btn, e){
  if (wbReduced()) return;
  btn.classList.remove("nav-click");
  void btn.offsetWidth;
  btn.classList.add("nav-click");
  var r = btn.getBoundingClientRect();
  var size = Math.max(r.width, r.height) * 1.6;
  var ripple = document.createElement("span");
  ripple.className = "nav-ripple";
  ripple.style.width = size + "px";
  ripple.style.height = size + "px";
  ripple.style.left = ((e.clientX || r.left + r.width / 2) - r.left) + "px";
  ripple.style.top = ((e.clientY || r.top + r.height / 2) - r.top) + "px";
  btn.appendChild(ripple);
  setTimeout(function(){ if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 560);
  setTimeout(function(){ btn.classList.remove("nav-click"); }, 560);
}

document.getElementById("nav").addEventListener("click", function(e){
  var btn = e.target.closest(".nav-item");
  if (btn) {
    playNavClick(btn, e);
    go(btn.dataset.page);
  }
});

document.getElementById("todayLabel").textContent = todayISO();

/* ============ 模拟演示数据（非真实经营/投诉数据，口径待业务确认） ============ */
var MOCK = {
  month: "2026-12",
  date: "2026-12-23",
  yoyBaseDate: "2025-12-23",
  momBaseDate: "2026-12-22",
  monthly: [
    { name:"总体行李人均", val:"38.6", unit:"元", target:"40.0", rate:96.5, yoy:36.3, color:"var(--cat-1)" },
    { name:"线上行李人均", val:"41.2", unit:"元", target:"42.0", rate:98.1, yoy:39.4, color:"var(--cat-2)" },
    { name:"线下行李人均", val:"29.4", unit:"元", target:"30.0", rate:98.0, yoy:28.1, color:"var(--cat-4)" },
    { name:"行李托运率", val:"34.8", unit:"%", target:"35.0", rate:99.4, yoy:33.1, color:"var(--cat-6)" },
    { name:"含优选飞人均", val:"12.7", unit:"元", target:"12.0", rate:105.8, yoy:11.9, color:"var(--cat-3)" }
  ],
  compare: [
    { name:"总体行李人均", short:"总体行李人均", unit:"元", cur:38.6, yoy:36.3, mom:37.9 },
    { name:"总体购买率", short:"总体购买率", unit:"%", cur:21.9, yoy:20.4, mom:22.3 },
    { name:"线上行李购买率", short:"线上购买率", unit:"%", cur:22.4, yoy:20.8, mom:22.1 },
    { name:"线下行李购买率", short:"线下购买率", unit:"%", cur:9.6, yoy:9.1, mom:9.8 },
    { name:"升级手提购买率", short:"升级手提购买率", unit:"%", cur:6.8, yoy:5.9, mom:6.5 },
    { name:"托运率", short:"托运率", unit:"%", cur:34.8, yoy:33.1, mom:35.2 },
    { name:"优选飞占比", short:"优选飞占比", unit:"%", cur:18.5, yoy:16.2, mom:18.0 }
  ],
  periods: ["12-17", "12-18", "12-19", "12-20", "12-21", "12-22", "12-23"],
  trends: [
    [11.5, 11.8, 12.0, 12.2, 12.1, 12.5, 12.7],
    [16.0, 16.4, 16.8, 17.2, 17.5, 18.0, 18.5],
    [20.5, 20.8, 21.1, 21.5, 21.3, 22.3, 21.9]
  ],
  sentiment: {
    period: "2026-11（模拟）",
    total: 128,
    momDelta: "-9.2%",
    yoyDelta: "+5.3%",
    handleRate: "86.7%",
    risk: "中",
    categories: [
      { name:"登机口行李卡控", val:46, color:"var(--cat-5)" },
      { name:"行李破损 / 延误", val:32, color:"var(--cat-3)" },
      { name:"收费标准咨询", val:29, color:"var(--cat-1)" },
      { name:"其他", val:21, color:"var(--cat-2)" }
    ],
    records: [
      { date:"11-26", cat:"登机口行李卡控", risk:"中", text:"旅客张*反映登机口托运流程与线上展示规则存在理解差异（模拟脱敏示例）", status:"已跟进" },
      { date:"11-19", cat:"行李破损 / 延误", risk:"低", text:"旅客李*反馈托运行李外包装磨损，已按流程受理（模拟脱敏示例）", status:"已结案" },
      { date:"11-08", cat:"收费标准咨询", risk:"低", text:"旅客王*咨询超额手提行李计费标准，已引导官方口径（模拟脱敏示例）", status:"已答复" }
    ]
  },
  batches: [
    { date:"2026-12-23 08:12", name:"经营数据_20261223.xlsx", type:"经营数据", status:"已就绪", color:"var(--ok)" },
    { date:"2026-12-22 08:09", name:"经营数据_20261222.xlsx", type:"经营数据", status:"已就绪", color:"var(--ok)" },
    { date:"2026-12-21 08:15", name:"经营数据_20261221.xlsx", type:"经营数据", status:"解析失败", color:"var(--danger)", err:"缺少字段：升级手提购买率" },
    { date:"2026-12-01 09:30", name:"投诉分析_202611.xlsx", type:"投诉分析", status:"已就绪", color:"var(--ok)" }
  ],
  goals: [
    { name:"每日经营数据核对", val:"5/5", pct:100, color:"var(--cat-1)" },
    { name:"月度舆情风险跟进", val:"3/4", pct:75, color:"var(--cat-4)" }
  ]
};

var DATA = MOCK;
var importedData = null;
var serviceData = null;
var serviceOnline = false;

/* 分类色板：7 张同环比卡一卡一色，随主题联动；涨跌仍由语义色独立表达 */
var COMPARE_STYLE = [
  { color:"var(--cat-1)", soft:"var(--cat-1-soft)", short:"总体行李人均", icon:'<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M9 11v5M15 11v5"/></svg>' },
  { color:"var(--cat-2)", soft:"var(--cat-2-soft)", short:"总体购买率", icon:'<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2l2.4-8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>' },
  { color:"var(--cat-3)", soft:"var(--cat-3-soft)", short:"线上购买率", icon:'<svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>' },
  { color:"var(--cat-4)", soft:"var(--cat-4-soft)", short:"线下购买率", icon:'<svg viewBox="0 0 24 24"><path d="M3 10h18l-1.5-5H4.5L3 10z"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/></svg>' },
  { color:"var(--cat-5)", soft:"var(--cat-5-soft)", short:"升级手提购买率", icon:'<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/><path d="M5 20h14"/></svg>' },
  { color:"var(--cat-6)", soft:"var(--cat-6-soft)", short:"行李托运率", icon:'<svg viewBox="0 0 24 24"><path d="M4 9h16v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/><path d="M12 13v4"/></svg>' },
  { color:"var(--cat-7)", soft:"var(--cat-7-soft)", short:"优选飞占比", icon:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.4 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.2l6-.8L12 3z"/></svg>' }
];

var TREND_SERIES = [
  { name:"人均利润趋势", color:"var(--cat-1)", values:DATA.trends[0] },
  { name:"优选飞占比趋势", color:"var(--cat-4)", values:DATA.trends[1] },
  { name:"总体购买率", color:"var(--cat-3)", values:DATA.trends[2] }
];

var dataMode = "mock";
var homeView = "chart";
var homeRange = "day";
var metricView = "chart";

function fmt(v, unit){ return v.toFixed(1) + (unit === "%" ? "%" : " " + unit); }
function deltaHtml(cur, base){
  var pct = (cur - base) / base * 100;
  var cls = pct > 0.05 ? "up" : (pct < -0.05 ? "down" : "flat");
  var sign = pct > 0.05 ? "▲ +" : (pct < -0.05 ? "▼ " : "— ");
  return '<span class="delta ' + cls + '">' + sign + pct.toFixed(1) + "%</span>";
}
function activeDate(){
  var el = document.getElementById("homeDate");
  return (el && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) ? el.value : DATA.date;
}
function shiftISODay(iso, days){
  var p = iso.split("-");
  var d = new Date(+p[0], +p[1] - 1, +p[2] + days);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function fmtOrMissing(v, unit){ return (v === null || v === undefined || isNaN(v)) ? "数据缺失" : fmt(v, unit); }
function deltaOrMissing(cur, base){ return (cur === null || cur === undefined || base === null || base === undefined || !base) ? '<span class="missing-cell">无对比数据</span>' : deltaHtml(cur, base); }
function baselineDate(mode){
  var cur = activeDate();
  if (mode === "yoy") return DATA.yoyBaseDate || cur.replace(/^\d{4}/, String(+cur.slice(0, 4) - 1));
  return DATA.momBaseDate || shiftISODay(cur, -1);
}
function compareModeTip(mode){
  return mode === "yoy"
    ? "同比（" + baselineDate("yoy") + (DATA.service ? " · 本机目录基准" : ((DATA.imported || DATA.service) ? " · 本机导入基准" : " · 模拟基准")) + "）"
    : "环比（" + baselineDate("mom") + (DATA.service ? " · 本机目录基准" : ((DATA.imported || DATA.service) ? " · 本机导入基准" : " · 模拟基准")) + "）";
}

function renderCompareChart(mode){
  var isMock = dataMode !== "empty";
  var icons = COMPARE_METRICS.map(function(name, i){
    var s = COMPARE_STYLE[i], d = DATA.compare[i];
    var base = mode === "yoy" ? d.yoy : d.mom;
    return '<div class="cmp-icon-card" style="--c:' + s.color + ';--c-soft:' + s.soft + '">' +
      '<div class="cmp-icon-top"><span class="cmp-icon">' + s.icon + '</span><span class="cmp-icon-name">' + name + '</span></div>' +
      (isMock && d.cur !== null && d.cur !== undefined && base !== null && base !== undefined
        ? '<div class="cmp-icon-val">' + fmt(d.cur, d.unit) + '</div>' +
          '<div class="cmp-icon-sub">对比 ' + fmt(base, d.unit) + ' · ' + deltaHtml(d.cur, base) + '</div>'
        : '<div class="cmp-icon-val" style="font-size:12px;font-weight:500;color:var(--warn-ink);">数据缺失</div><div class="cmp-icon-sub">无对比数据</div>') +
      '</div>';
  }).join("");

  var barLegend = '<span class="legend-item" style="--c:var(--accent);"><span class="legend-dot"></span>当期值</span>' +
    '<span class="legend-item" style="--c:var(--line-strong);"><span class="legend-dot"></span>' + (mode === "yoy" ? "同比基准" : "环比基准") + '</span>';
  var trendLegend = TREND_SERIES.map(function(s){
    return '<span class="legend-item" style="--c:' + s.color + ';"><span class="legend-dot"></span>' + s.name + '</span>';
  }).join("");
  var baseLabel = mode === "yoy" ? "同比基准" : "环比基准";

  var bars, trend, barTitle, trendTitle;
  if (isMock){
    bars = DATA.compare.map(function(d, i){
      var s = COMPARE_STYLE[i];
      var base = mode === "yoy" ? d.yoy : d.mom;
      if (d.cur === null || d.cur === undefined || base === null || base === undefined || !base){
        return '<div class="bar-group"><div class="bar-pair"><div class="bar-col"><div class="bar-stem">缺失</div></div></div>' +
          '<div class="bar-label2">' + s.short + '</div></div>';
      }
      var scale = Math.max(d.cur, base) * 1.25;
      var h1 = Math.max(6, Math.round(d.cur / scale * 138));
      var h2 = Math.max(6, Math.round(base / scale * 138));
      return '<div class="bar-group"><div class="bar-pair">' +
        '<div class="bar-real" style="height:' + h1 + 'px;--c:' + s.color + ';"><span class="bar-val">' + d.cur + '</span></div>' +
        '<div class="bar-real cmp" style="height:' + h2 + 'px;"><span class="bar-val">' + base + '</span></div>' +
        '</div><div class="bar-label2">' + s.short + '</div></div>';
    }).join("");
    barTitle = '<span>柱状对比 · 当期与' + baseLabel + '</span><span class="sub" style="font-weight:400;">实心=当期，斜纹=基准 · ' + ((DATA.imported || DATA.service) ? "本机导入" : "模拟") + '</span>';

    if ((DATA.imported || DATA.service) && !DATA.trends){
      var gridImp = [40, 80, 120, 160].map(function(y){
        return '<line x1="42" y1="' + y + '" x2="600" y2="' + y + '" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 4"/>';
      }).join("");
      trend = '<svg class="trend-svg" viewBox="0 0 620 196" role="img" aria-label="趋势需连续导入后生成">' +
        '<line x1="42" y1="168" x2="600" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' +
        '<line x1="42" y1="20" x2="42" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' + gridImp +
        '<rect x="150" y="70" width="320" height="56" rx="8" fill="var(--card)" stroke="var(--line)"/>' +
        '<text x="310" y="95" text-anchor="middle" font-size="13" font-weight="600" fill="var(--muted)">连续导入 7 日经营数据后生成趋势</text>' +
        '<text x="310" y="114" text-anchor="middle" font-size="11" fill="var(--faint)">不依据单日文件绘制虚构走势</text></svg>';
      trendTitle = '<span>近一周趋势 · 人均利润 / 优选飞占比 / 总体购买率</span><span class="sub" style="font-weight:400;">待连续导入</span>';
      return '<div class="cmp-icon-grid">' + icons + '</div>' +
        '<div class="chart-layout">' +
          '<div class="chart-box"><div class="chart-title">' + barTitle + '</div>' +
            '<div class="bar-chart-real">' + bars + '</div><div class="chart-legend">' + barLegend + '</div></div>' +
          '<div class="chart-box"><div class="chart-title">' + trendTitle + '</div>' +
            trend + '<div class="chart-legend">' + trendLegend + '</div></div>' +
        '</div>';
    }

    var grid = [40, 80, 120, 160].map(function(y){
      return '<line x1="42" y1="' + y + '" x2="600" y2="' + y + '" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 4"/>';
    }).join("");
    var lines = TREND_SERIES.map(function(s){
      var arr = s.values, c = s.color;
      var min = Math.min.apply(null, arr), max = Math.max.apply(null, arr);
      var span = max - min || 1;
      var pts = arr.map(function(v, j){
        var x = 52 + j * 88;
        var y = Math.round(160 - (v - min) / span * 124);
        return x + "," + y;
      });
      var dots = pts.map(function(p){
        return '<circle cx="' + p.split(",")[0] + '" cy="' + p.split(",")[1] + '" r="3.2" fill="' + c + '"/>';
      }).join("");
      return '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' + dots;
    }).join("");
    var xLabels = DATA.periods.map(function(p, j){
      return '<text x="' + (52 + j * 88) + '" y="184" text-anchor="middle" font-size="10" fill="var(--faint)">' + p + '</text>';
    }).join("");
    trend = '<svg class="trend-svg-real" viewBox="0 0 620 196" role="img" aria-label="近一周多指标模拟趋势图">' +
      '<line x1="42" y1="168" x2="600" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' +
      '<line x1="42" y1="20" x2="42" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' +
      grid + lines + xLabels +
      '<text x="8" y="26" font-size="10" fill="var(--faint)">归一化</text></svg>';
    trendTitle = '<span>近一周趋势 · 人均利润 / 优选飞占比 / 总体购买率</span><span class="sub" style="font-weight:400;">各指标按自身区间归一化 · 模拟</span>';
  } else {
    bars = COMPARE_STYLE.map(function(s){
      return '<div class="bar-col"><div class="bar-stem">待接入</div>' +
        '<div class="bar-label">' + s.short + '</div></div>';
    }).join("");
    barTitle = '<span>柱状对比 · 昨日值与对比值</span><span class="sub" style="font-weight:400;">彩色占位，非真实数值</span>';
    var grid2 = [40, 80, 120, 160].map(function(y){
      return '<line x1="42" y1="' + y + '" x2="600" y2="' + y + '" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 4"/>';
    }).join("");
    var axisDots = TREND_SERIES.map(function(s, i){
      var x = 140 + i * 170;
      return '<circle cx="' + x + '" cy="168" r="4" fill="' + s.color + '"/>' +
        '<text x="' + x + '" y="182" text-anchor="middle" font-size="10" fill="var(--faint)">' + s.name + '</text>';
    }).join("");
    trend = '<svg class="trend-svg" viewBox="0 0 620 196" role="img" aria-label="趋势图占位，数据待接入">' +
      '<line x1="42" y1="168" x2="600" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' +
      '<line x1="42" y1="20" x2="42" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' + grid2 + axisDots +
      '<rect x="150" y="70" width="320" height="56" rx="8" fill="var(--card)" stroke="var(--line)"/>' +
      '<text x="310" y="95" text-anchor="middle" font-size="13" font-weight="600" fill="var(--muted)">趋势数据待接入</text>' +
      '<text x="310" y="114" text-anchor="middle" font-size="11" fill="var(--faint)">口径与源文件确认后按日期绘制真实走势</text>' +
      '</svg>';
    trendTitle = '<span>近一周趋势 · 人均利润 / 优选飞占比 / 总体购买率</span><span class="sub" style="font-weight:400;">空态占位</span>';
  }

  return '<div class="cmp-icon-grid">' + icons + '</div>' +
    '<div class="chart-layout">' +
      '<div class="chart-box"><div class="chart-title">' + barTitle + '</div>' +
        '<div class="' + (isMock ? 'bar-chart-real' : 'bar-chart') + '">' + bars + '</div><div class="chart-legend">' + barLegend + '</div></div>' +
      '<div class="chart-box"><div class="chart-title">' + trendTitle + '</div>' +
        trend + '<div class="chart-legend">' + trendLegend + '</div></div>' +
    '</div>';
}

function renderCompareTable(mode){
  var isMock = dataMode !== "empty";
  return '<div style="overflow-x:auto;"><table><thead><tr>' +
    '<th>指标</th><th class="num">昨日值</th><th class="num">' + (mode === "yoy" ? "同比基准值" : "环比基准值") + '</th><th class="num">变化幅度</th><th>数据状态</th>' +
    '</tr></thead><tbody>' +
    COMPARE_METRICS.map(function(name, i){
      var d = DATA.compare[i];
      var base = mode === "yoy" ? d.yoy : d.mom;
      return "<tr><td>" + name + "</td>" +
        (isMock && d.cur !== null && d.cur !== undefined
          ? '<td class="num" style="font-weight:700;color:var(--text-strong);">' + fmt(d.cur, d.unit) + '</td>' +
            '<td class="num">' + fmtOrMissing(base, d.unit) + '</td>' +
            '<td class="num">' + deltaOrMissing(d.cur, base) + '</td>' +
            '<td><span class="pill gray">' + ((DATA.imported || DATA.service) ? "本机导入" : "模拟") + '</span></td>'
          : '<td class="num missing-cell">数据缺失</td><td class="num missing-cell">无对比数据</td>' +
            '<td class="num missing-cell">—</td><td><span class="pill warn">未接入</span></td>') +
        '</tr>';
    }).join("") + '</tbody></table></div>';
}

function renderComparePanel(panelId, mode, view){
  document.getElementById(panelId).innerHTML = view === "chart" ? renderCompareChart(mode) : renderCompareTable(mode);
}

function setHomeMode(mode){
  homeMode = mode;
  document.querySelectorAll("#homeSeg button").forEach(function(b){ b.classList.toggle("active", b.dataset.mode === mode); });
  if (homeRange === "day") document.getElementById("homeCompareTip").textContent = "基准：" + compareModeTip(mode);
  renderComparePanel("homeComparePanel", mode, homeView);
  scheduleHomeMotion();
}
function setMetricMode(mode){
  metricMode = mode;
  document.querySelectorAll("#metricSeg button").forEach(function(b){ b.classList.toggle("active", b.dataset.mode === mode); });
  document.getElementById("metricCompareTip").textContent = "当前对比：" + compareModeTip(mode);
  renderComparePanel("metricComparePanel", mode, metricView);
}
function setHomeView(view){
  homeView = view;
  document.querySelectorAll("#homeViewSeg button").forEach(function(b){ b.classList.toggle("active", b.dataset.view === view); });
  renderComparePanel("homeComparePanel", homeMode, homeView);
  scheduleHomeMotion();
}
function setMetricView(view){
  metricView = view;
  document.querySelectorAll("#metricViewSeg button").forEach(function(b){ b.classList.toggle("active", b.dataset.view === view); });
  renderComparePanel("metricComparePanel", metricMode, metricView);
}
/* 对比数据时段切换：昨日 / 本周 / 本月；周、月视图仅展示已有数据，不推算跨期对比 */
function setHomeRange(range){
  homeRange = range;
  document.querySelectorAll("#homeRangeSeg button").forEach(function(b){ b.classList.toggle("active", b.dataset.range === range); });
  var dayCtrls = document.getElementById("homeDayControls");
  if (dayCtrls) dayCtrls.style.display = range === "day" ? "contents" : "none";
  var dayPanel = document.getElementById("homeComparePanel");
  var rangePanel = document.getElementById("homeRangePanel");
  if (dayPanel) dayPanel.style.display = range === "day" ? "" : "none";
  if (rangePanel) rangePanel.style.display = range === "day" ? "none" : "";
  var tip = document.getElementById("homeCompareTip");
  if (tip){
    if (range === "day") tip.textContent = "基准：" + compareModeTip(homeMode);
    else if (range === "week") tip.textContent = "近 7 日走势 · 跨周对比口径待确认";
    else tip.textContent = "月度累计与目标完成率 · 跨月对比口径待确认";
  }
  if (range === "week") renderWeekCompare();
  else if (range === "month") renderMonthCompare();
  scheduleHomeMotion();
}
function renderWeekCompare(){
  var el = document.getElementById("homeRangePanel");
  if (!el) return;
  var hasTrend = dataMode !== "empty" && DATA.trends && DATA.trends.length && DATA.periods && DATA.periods.length;
  if (!hasTrend){
    el.innerHTML = '<div class="empty"><div class="e-title">暂无本周连续 7 日数据</div><div>跨周对比（本周与上周）的口径与对比基准尚未确认，系统不推算、不补零；连续导入 7 日经营数据后可展示周内走势。</div></div>';
    return;
  }
  var grid = [40, 80, 120, 160].map(function(y){
    return '<line x1="42" y1="' + y + '" x2="600" y2="' + y + '" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 4"/>';
  }).join("");
  var seriesMeta = [
    { name:"人均利润趋势", color:"var(--cat-1)" },
    { name:"优选飞占比趋势", color:"var(--cat-4)" },
    { name:"总体购买率", color:"var(--cat-3)" }
  ];
  var lines = seriesMeta.map(function(meta, i){
    var arr = DATA.trends[i] || [];
    if (arr.length < 2) return "";
    var min = Math.min.apply(null, arr), max = Math.max.apply(null, arr), span = max - min || 1;
    var pts = arr.map(function(v, j){
      var x = 52 + j * 88;
      var y = Math.round(160 - (v - min) / span * 124);
      return x + "," + y;
    });
    var dots = pts.map(function(pt){
      return '<circle cx="' + pt.split(",")[0] + '" cy="' + pt.split(",")[1] + '" r="3.2" fill="' + meta.color + '"/>';
    }).join("");
    return '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + meta.color + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' + dots;
  }).join("");
  var xLabels = DATA.periods.map(function(p, j){
    return '<text x="' + (52 + j * 88) + '" y="184" text-anchor="middle" font-size="10" fill="var(--faint)">' + p + '</text>';
  }).join("");
  var legend = seriesMeta.map(function(meta){
    return '<span class="legend-item" style="--c:' + meta.color + ';"><span class="legend-dot"></span>' + meta.name + '</span>';
  }).join("");
  el.innerHTML = '<div class="chart-layout" style="grid-template-columns:1fr;">' +
    '<div class="chart-box"><div class="chart-title"><span>本周内日度走势 · 人均利润 / 优选飞占比 / 总体购买率</span>' +
      '<span class="sub" style="font-weight:400;">' + ((DATA.imported || DATA.service) ? "本机数据" : "模拟") + ' · 各指标按自身区间归一化</span></div>' +
      '<svg class="trend-svg-real" viewBox="0 0 620 196" role="img" aria-label="本周内日度走势">' +
        '<line x1="42" y1="168" x2="600" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' +
        '<line x1="42" y1="20" x2="42" y2="168" stroke="var(--line-strong)" stroke-width="1.5"/>' +
        grid + lines + xLabels + '<text x="8" y="26" font-size="10" fill="var(--faint)">归一化</text></svg>' +
      '<div class="chart-legend">' + legend + '</div></div></div>' +
    '<div class="notice" style="margin-top:10px;margin-bottom:0;">本周与上周的周对比口径、周聚合规则及上周基准均待业务确认；本视图仅展示已入库的周内日度走势，不推算跨周增减幅。</div>';
}
function renderMonthCompare(){
  var el = document.getElementById("homeRangePanel");
  if (!el) return;
  var list = DATA.monthly || [];
  var hasVal = dataMode !== "empty" && list.some(function(m){ return m.val !== null && m.val !== undefined; });
  if (!hasVal){
    el.innerHTML = '<div class="empty"><div class="e-title">暂无本月已入库指标</div><div>月度累计与目标的对比口径待业务确认；当前不填 0、不推算，跨月对比基准缺失时显示「数据缺失」。</div></div>';
    return;
  }
  el.innerHTML = '<div style="overflow-x:auto;"><table><thead><tr>' +
    '<th>指标</th><th class="num">当月值</th><th class="num">目标值</th><th class="num">完成率</th><th class="num">同比基准</th><th>数据状态</th>' +
    '</tr></thead><tbody>' +
    list.map(function(m){
      var ok = m.val !== null && m.val !== undefined;
      var rate = (ok && m.rate !== null && m.rate !== undefined) ? m.rate.toFixed(1) + "%" : "数据缺失";
      return '<tr><td>' + escapeHtml(m.name) + '</td>' +
        '<td class="num" style="font-weight:700;color:var(--text-strong);">' + (ok ? m.val + " " + m.unit : '<span class="missing-cell">数据缺失</span>') + '</td>' +
        '<td class="num">' + (m.target !== null && m.target !== undefined ? m.target + " " + m.unit : '<span class="missing-cell">数据缺失</span>') + '</td>' +
        '<td class="num">' + rate + '</td>' +
        '<td class="num">' + (typeof m.yoy === "number" ? m.yoy.toFixed(1) + " " + m.unit : '<span class="missing-cell">数据缺失</span>') + '</td>' +
        '<td><span class="pill ' + (ok ? "gray" : "warn") + '">' + (ok ? ((DATA.imported || DATA.service) ? "本机数据" : "模拟") : "未接入") + '</span></td></tr>';
    }).join("") + '</tbody></table></div>' +
    '<div class="notice" style="margin-top:10px;margin-bottom:0;">本月视图展示当月累计值与当月目标、同比基准的对比；月度环比基准与跨月对比口径待业务确认，不推算、不补零。</div>';
}

function refreshCompare(){
  var d = document.getElementById("homeDate").value;
  var m = document.getElementById("mDate");
  if (m) m.value = d;
  setHomeMode(homeMode);
  setMetricMode(metricMode);
  logEvent("data_date_switch", "日期 " + d + " · " + homeMode);
  toast("日期已切换为 " + d + "，基准：" + baselineDate(homeMode) + (DATA.service ? "（本机目录）" : ((DATA.imported || DATA.service) ? "（本机导入）" : "（演示数据）")));
}

/* ============ 各板块模拟数据渲染 ============ */
var homeMonthValue = DATA.month;
function monthFactor(month, i){
  var y = parseInt(month.slice(0, 4), 10), mo = parseInt(month.slice(5, 7), 10);
  var seed = ((y * 12 + mo + i * 7) % 9) - 4;
  return 1 + seed * 0.012;
}
function lastYearMonth(month){
  return (parseInt(month.slice(0, 4), 10) - 1) + month.slice(4);
}
function getMonthlyData(){
  // 真实数据（本机导入 / 本机目录）禁止按演示因子推算其他月份，缺失显式标注
  if (homeMonthValue === DATA.month || (DATA.imported || DATA.service)) return DATA.monthly.map(function(m){ return Object.assign({}, m); });
  return DATA.monthly.map(function(m, i){
    var f = monthFactor(homeMonthValue, i), fy = monthFactor(lastYearMonth(homeMonthValue), i);
    var val = +(parseFloat(m.val) * f).toFixed(1);
    var target = +(parseFloat(m.target) * f).toFixed(1);
    var yoy = +(m.yoy * fy).toFixed(1);
    return { name:m.name, val:String(val), unit:m.unit, target:String(target),
             rate:+(val / target * 100).toFixed(1), yoy:yoy, color:m.color };
  });
}
function setHomeMonth(value){
  if (!/^\d{4}-\d{2}$/.test(value)) return;
  homeMonthValue = value;
  ["homeMonth", "pageMonth"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.value = value;
  });
  document.querySelectorAll(".month-period-label").forEach(function(el){
    el.textContent = value === DATA.month ? "当月" : value;
  });
  renderMonthlyMetrics();
  scheduleHomeMotion();
  logEvent("data_month_switch", "统计月份 " + value);
  toast("统计月份已切换为 " + value + (DATA.service ? "（本机目录）" : ((DATA.imported || DATA.service) ? "（本机导入）" : "（演示数据，口径待接入）")));
}
function shiftHomeMonth(delta){
  var y = parseInt(homeMonthValue.slice(0, 4), 10), mo = parseInt(homeMonthValue.slice(5, 7), 10) - 1 + delta;
  var d = new Date(y, mo, 1);
  var next = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  setHomeMonth(next);
}
function renderMonthlyMetrics(){
  var list = getMonthlyData();
  var html = list.map(function(m, i){
    var hasVal = dataMode !== "empty" && m.val !== null && m.val !== undefined;
    var hasRate = m.rate !== null && m.rate !== undefined;
    var yoyText = (hasVal && typeof m.yoy === "number")
      ? (function(){ var diff = +(m.val - m.yoy).toFixed(1); return "同比 " + m.yoy.toFixed(1) + " · 差 " + (diff >= 0 ? "+" : "") + diff.toFixed(1); })()
      : "同比基准缺失";
    return '<div class="metric' + (i === 0 ? ' primary' : '') + '">' +
      '<div class="metric-name">' + escapeHtml(m.name) + '</div>' +
      (hasVal && m.target !== null && m.target !== undefined && hasRate
        ? '<div class="metric-val">' + m.val + '<span style="font-size:11px;font-weight:400;color:var(--muted);"> ' + m.unit + '</span>' +
            '<span class="metric-yoy" title="同比基准与差值，口径待确认">' + yoyText + '</span></div>' +
          '<div class="metric-target">当月目标 <strong>' + m.target + ' ' + m.unit + '</strong></div>' +
          '<div class="metric-rate"><span>完成率</span><span class="metric-bar"><span style="width:' + Math.min(m.rate, 100) + '%;background:' + m.color + ';"></span></span><span class="r-num">' + m.rate.toFixed(1) + '%</span></div>'
        : '<div class="metric-val missing">数据缺失</div>' +
          '<div class="metric-target">当月目标 <strong>数据缺失</strong></div>' +
          '<div class="metric-rate"><span>完成率</span><span class="metric-bar"><span style="width:0%;"></span></span><span class="missing-cell">数据缺失</span></div>') +
      '</div>';
  }).join("");
  document.getElementById("homeMonthlyMetrics").innerHTML = html;
  document.getElementById("pageMonthlyMetrics").innerHTML = html;
  var rates = dataMode === "empty" ? [] : list.map(function(m){ return m.rate; }).filter(function(x){ return typeof x === "number"; });
  var avg = rates.length ? rates.reduce(function(a, x){ return a + x; }, 0) / rates.length : null;
  document.querySelectorAll(".overall-rate-badge").forEach(function(b){
    b.textContent = avg !== null ? "整体完成率 " + avg.toFixed(1) + "%" : "完成率：数据缺失";
    b.className = "pill " + (avg !== null ? "gray" : "warn") + " overall-rate-badge";
  });
}
/* 本地规则引擎：仅基于当前生效数据生成结构化总结，附依据与缺失声明 */
function buildSummary(){
  if (dataMode === "empty"){
    return { empty:true, title:"当前无可引用的已入库指标数据", items:[
      "<strong>当月达成概况：</strong><span class=\"missing-cell\">数据缺失</span>",
      "<strong>昨日波动点：</strong><span class=\"missing-cell\">数据缺失</span>",
      "<strong>可考虑的调整方向：</strong><span class=\"missing-cell\">数据缺失</span>"
    ], evidence:"依据说明：本区块仅基于已入库的真实快照或演示数据生成，缺失指标显式标注且不补零；涉及经营调整的定性结论须人工确认（Ask first）。" };
  }
  var mValid = DATA.monthly.filter(function(m){ return m.val !== null && m.val !== undefined && m.target !== null && m.target !== undefined; });
  var mMissing = DATA.monthly.filter(function(m){ return m.val === null || m.val === undefined; }).map(function(m){ return m.name; });
  var cValid = DATA.compare.filter(function(d){ return d.cur !== null && d.cur !== undefined && typeof d.yoy === "number"; });
  var cMissing = DATA.compare.filter(function(d){ return d.cur === null || d.cur === undefined; }).map(function(d){ return d.short; });
  var items = [];
  if (mValid.length){
    var lead = mValid[0];
    var rate = lead.val !== null && lead.target ? "，完成率 " + (lead.val / lead.target * 100).toFixed(1) + "%" : "";
    items.push("<strong>当月达成概况：</strong>" + homeMonthValue + " 共纳入 " + mValid.length + " 项有值指标；" + lead.name + " " + lead.val + " " + lead.unit + rate + "。");
  } else {
    items.push("<strong>当月达成概况：</strong><span class=\"missing-cell\">数据缺失</span>");
  }
  if (cValid.length){
    var top = cValid.slice().sort(function(a, b){
      return Math.abs((b.cur - b.yoy) / (b.yoy || 1)) - Math.abs((a.cur - a.yoy) / (a.yoy || 1));
    })[0];
    var pct = (top.cur - top.yoy) / (top.yoy || 1) * 100;
    items.push("<strong>昨日波动点：</strong>" + activeDate() + "，" + top.short + " " + fmt(top.cur, top.unit) + "，同比基准 " + fmt(top.yoy, top.unit) + "（" + (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%），为当前同比幅度最大项。");
  } else {
    items.push("<strong>昨日波动点：</strong><span class=\"missing-cell\">数据缺失</span>");
  }
  var online = DATA.compare[2], offline = DATA.compare[3];
  var gap = "";
  if (online && offline && online.cur !== null && offline.cur !== null) gap = "线上购买率 " + online.cur + "% 与线下 " + offline.cur + "% 存在 " + Math.abs(online.cur - offline.cur).toFixed(1) + " 个百分点差异，可核对线下入口展示；";
  var topCat = DATA.sentiment && DATA.sentiment.categories && DATA.sentiment.categories[0];
  var riskHint = topCat ? "本期投诉量较高的分类为「" + topCat.name + "」（" + topCat.val + " 条），建议复核规则展示一致性。" : "";
  items.push("<strong>可考虑的调整方向：</strong>" + (gap || riskHint || "当前缺少可支撑建议的指标依据，请人工核对。") + riskHint);
  var miss = mMissing.concat(cMissing);
  var sourceName = DATA.service ? "本机目录自动读取" : ((DATA.imported || DATA.service) ? "本机导入数据" : "模拟批次 MOCK-" + DATA.date.replace(/-/g, ""));
  var evidence = "依据（" + sourceName + "）：统计月份 " + homeMonthValue +
    "，数据日期 " + activeDate() + "，同比基准 " + baselineDate("yoy") + "，环比基准 " + baselineDate("mom") +
    "；" + (miss.length ? "缺失指标未纳入分析：" + miss.join("、") + "；" : "") +
    "口径待确认，定性结论须人工确认（Ask first）。";
  return { empty:false, title:(DATA.service ? "本机目录数据总结与建议草稿" : ((DATA.imported || DATA.service) ? "本机导入数据总结与建议草稿" : "模拟数据总结与建议草稿")), items:items, evidence:evidence };
}
function renderSummary(){
  var el = document.getElementById("homeSummary");
  var r = buildSummary();
  var fb = storeGet("summary_feedback", []);
  el.innerHTML = '<h4>' + r.title + ' <span class="sub">参考草稿 · 需人工确认</span></h4><ul>' +
    r.items.map(function(x){ return '<li>' + x + '</li>'; }).join("") +
    '</ul><div class="evidence">' + escapeHtml(r.evidence) + '</div>' +
    '<div class="summary-feedback">' +
      '<button class="btn sm" onclick="submitSummaryFeedback(\'adopted\')">采纳草稿</button>' +
      '<button class="btn sm" onclick="submitSummaryFeedback(\'revised\')">需修改后使用</button>' +
      '<span class="sub">' + (fb.length ? "本机已记录 " + fb.length + " 条反馈" : "反馈仅记录在本机，用于质量基线") + '</span>' +
    '</div>';
}
function regenerateSummary(){
  renderSummary();
  logEvent("ai_summary_generate", (dataMode === "empty" ? "空态" : ((DATA.imported || DATA.service) ? "本机导入" : "模拟")) + " · 月份 " + homeMonthValue + " · 日期 " + activeDate());
  toast("已按当前数据重新生成总结草稿（本机规则引擎）");
}
function submitSummaryFeedback(status){
  var fb = storeGet("summary_feedback", []);
  fb.unshift({ time:new Date().toISOString(), status:status, month:homeMonthValue, date:activeDate(), mode:dataMode });
  storeSet("summary_feedback", fb);
  logEvent("ai_feedback", status + " · " + homeMonthValue + " / " + activeDate());
  renderSummary();
  toast(status === "adopted" ? "已记录「采纳草稿」反馈（仅本机）" : "已记录「需修改后使用」反馈（仅本机）");
}

function renderSentiment(){
  var el = document.getElementById("homeSentiment");
  var overview = document.getElementById("sentimentOverview");
  var detail = document.getElementById("complaintDetail");
  document.getElementById("compPeriod").textContent = dataMode === "empty" ? "数据期次：待接入" : "数据期次：" + DATA.sentiment.period;
  var sp = document.getElementById("sentimentPeriod");
  if (sp) sp.textContent = dataMode === "empty" ? "数据期次：待接入" : "数据期次：" + DATA.sentiment.period;
  if (dataMode === "empty"){
    el.innerHTML = '<div class="empty"><div class="e-title">暂无已入库的投诉分析文件</div>' +
      '<div>PRD 约定投诉分析文件每月读取一次；舆情监控字段与口径待确认。</div>' +
      '<div style="margin-top:10px;"><button class="btn sm" onclick="go(\'complaints\')">前往投诉分析模块</button></div></div>' +
      '<div style="margin-top:12px;font-size:12px;color:var(--muted);line-height:1.7;">' +
      '<div>字段范围待确认：舆情量 / 分类 / 趋势 / 风险等级</div>' +
      '<div>合规要求：旅客个人信息先脱敏后展示，原始字段不进入本地 AI。</div></div>';
    overview.innerHTML = '<div class="empty"><div class="e-title">暂无已入库的月度投诉分析文件</div><div>舆情量、分类、趋势、风险等级等字段范围待确认。</div></div>';
    detail.innerHTML = '<div class="empty"><div class="e-title">暂无明细记录</div><div>入库前经过脱敏管线，原始 PII 字段不进入展示库与 AI 上下文（EX-09）。</div></div>';
    return;
  }
  var s = DATA.sentiment;
  if (!s.categories || !s.categories.length){
    var noData = '<div class="empty"><div class="e-title">暂无已入库的投诉分析文件</div><div>当前目录尚无已就绪批次；舆情量、分类、趋势与风险等级显示「数据缺失」，不填 0、不推算。</div></div>';
    el.innerHTML = noData; overview.innerHTML = noData;
    detail.innerHTML = '<div class="empty"><div class="e-title">暂无明细记录</div><div>入库前经过脱敏管线，原始 PII 字段不进入展示库与 AI 上下文（EX-09）。</div></div>';
    return;
  }
  var maxCat = Math.max.apply(null, s.categories.map(function(c){ return c.val; }));
  var catBars = s.categories.map(function(c, i){
    return '<div class="sent-bar-row"><span class="s-name">' + c.name + '</span>' +
      '<span class="sent-bar-track"><span class="sent-bar-fill" style="width:' + Math.round(c.val / maxCat * 100) + '%;display:block;background:' + c.color + ';"></span></span>' +
      '<span class="s-val">' + c.val + '</span></div>';
  }).join("");
  var block = '<div class="sentiment-kpis">' +
      '<div class="sent-kpi"><div class="k-label">本月舆情量</div><div class="k-val">' + (s.total === null || s.total === undefined ? '数据缺失' : s.total) + '</div><div class="k-sub">环比 ' + s.momDelta + '</div></div>' +
      '<div class="sent-kpi"><div class="k-label">处置率</div><div class="k-val">' + s.handleRate + '</div><div class="k-sub">模拟口径</div></div>' +
      '<div class="sent-kpi semantic" style="--c:var(--warn);"><div class="k-label">风险等级</div><div class="k-val">' + s.risk + '</div><div class="k-sub">待口径确认</div></div>' +
    '</div>' +
    '<div style="font-size:12px;font-weight:600;color:var(--text-body);margin-bottom:8px;">舆情分类分布（条）</div>' + catBars +
    '<div style="margin-top:12px;font-size:11px;color:var(--muted);">合规要求：旅客个人信息先脱敏后展示，原始字段不进入本地 AI。</div>';
  el.innerHTML = block;
  overview.innerHTML = block;

  detail.innerHTML = '<div class="table-note" style="margin-bottom:8px;">' + (DATA.service ? '本机目录已脱敏明细 · 仅展示脱敏后字段' : '模拟脱敏示例 · 仅展示脱敏后字段') + '</div>' +
    '<div style="overflow-x:auto;"><table><thead><tr><th>日期</th><th>分类</th><th>风险</th><th>脱敏摘要</th><th>状态</th></tr></thead><tbody>' +
    s.records.map(function(r){
      return '<tr><td>' + r.date + '</td><td>' + r.cat + '</td><td>' + r.risk + '</td><td>' + r.text + '</td>' +
        '<td><span class="pill ' + (r.status === "已跟进" ? "warn" : "ok") + '">' + r.status + '</span></td></tr>';
    }).join("") + '</tbody></table></div>' +
    '<div class="table-note">入库前经过脱敏管线，原始 PII 字段不进入展示库与 AI 上下文（EX-09）。</div>';
}

/* 投诉数据分析（首页舆情监控左侧，参考截图） */
function renderComplaintAnalysis(){
  var el = document.getElementById("homeComplaintAnalysis");
  var period = document.getElementById("caPeriod");
  if (dataMode === "empty"){
    period.textContent = "数据周期：待接入";
    el.innerHTML = '<div class="empty"><div class="e-title">暂无已入库的投诉分析文件</div>' +
      '<div>PRD 约定投诉分析文件每月读取一次；投诉量、处理率与分类口径待确认。</div></div>' +
      '<div class="ca-note">合规要求：旅客个人信息先脱敏后展示，原始字段不进入本地 AI。</div>';
    return;
  }
  var s = DATA.sentiment;
  period.textContent = "数据周期：" + s.period;
  if (!s.categories || !s.categories.length){
    el.innerHTML = '<div class="empty"><div class="e-title">暂无已入库的投诉分析文件</div><div>投诉量、处理率与分类口径待源文件确认，显示「数据缺失」，不填 0、不推算。</div></div>' +
      '<div class="ca-note">合规要求：旅客个人信息先脱敏后展示，原始字段不进入本地 AI。</div>';
    return;
  }
  var max = Math.max.apply(null, s.categories.map(function(c){ return c.val; }));
  var bars = s.categories.map(function(c, i){
    return '<div class="ca-bar-row"><span class="s-name">' + c.name + '</span>' +
      '<span class="ca-bar-track"><span class="ca-bar-fill" style="width:' + Math.round(c.val / max * 100) + '%;display:block;background:' + c.color + ';"></span></span>' +
      '<span class="s-val">' + c.val + '</span></div>';
  }).join("");
  el.innerHTML = '<div class="ca-kpis">' +
      '<div class="ca-kpi"><div class="k-label">本月投诉量</div><div class="k-val">' + (s.total === null || s.total === undefined ? '数据缺失' : s.total) + '</div><div class="k-sub">同比 ' + s.yoyDelta + ' · 环比 ' + s.momDelta + '</div></div>' +
      '<div class="ca-kpi"><div class="k-label">处理率</div><div class="k-val">' + s.handleRate + '</div><div class="k-sub">模拟口径</div></div>' +
      '<div class="ca-kpi semantic" style="--c:var(--warn);"><div class="k-label">风险等级</div><div class="k-val">' + s.risk + '</div><div class="k-sub">需持续关注</div></div>' +
    '</div>' +
    '<div class="ca-subtitle">投诉分类分布（条）</div>' + bars +
    '<div class="ca-note">含重复投诉；同比/环比为模拟基准，分类与口径待实际源文件确认，非真实经营数据。</div>';
}
function renderGoals(){
  var goals = loadGoals();
  var html = goals.length ? goals.map(function(g){
    var pct = Math.max(0, Math.min(100, Number(g.pct) || 0));
    return '<div class="progress-row"><div class="progress-top"><span>' + escapeHtml(g.name) +
      '<button type="button" class="memo-del" data-del-goal="' + g.id + '" aria-label="删除目标">×</button></span>' +
      '<span style="color:var(--text-body);font-weight:600;">' + escapeHtml(g.val || (pct + "%")) + ' · ' + pct + '%</span></div>' +
      '<div class="bar"><span style="width:' + pct + '%;background:' + (g.color || 'var(--cat-4)') + ';"></span></div></div>';
  }).join("") + '<div class="table-note">与工作计划页共用同一数据源，仅保存在本机；进度计算规则待确认。</div>'
    : '<div class="empty"><div class="e-title">暂无本周目标</div><div>点击「+ 新建目标」添加。</div></div>';
  ["homeGoals", "planGoals"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
}

function renderBatches(listOverride){
  var el = document.getElementById("fileBatches");
  var list = listOverride || loadBatches();
  if (!list.length){
    el.innerHTML = '<div class="empty"><div class="e-title">暂无文件读取批次</div><div>导入本机文件后将在此展示：文件名、读取时间、解析状态与失败原因（PRD 9.3）。</div></div>';
    return;
  }
  el.innerHTML = '<div style="overflow-x:auto;"><table><thead><tr><th>读取时间</th><th>文件名</th><th>类型</th><th>状态</th></tr></thead><tbody>' +
    list.map(function(b){
      return '<tr><td style="font-size:12px;">' + escapeHtml(b.date) + '</td><td>' + escapeHtml(b.name) + '</td><td>' + escapeHtml(b.type) + '</td>' +
        '<td><span class="pill ' + (b.status === "已就绪" ? "ok" : (b.status === "已存在，已跳过" ? "gray" : "danger")) + '">' + escapeHtml(b.status) + '</span>' +
        (b.err ? '<div style="font-size:11px;color:var(--danger);margin-top:3px;">' + escapeHtml(b.err) + '</div>' : '') + '</td></tr>';
    }).join("") + '</tbody></table></div>';
}

function renderAll(){
  renderMonthlyMetrics();
  renderSummary();
  renderSentiment();
  renderComplaintAnalysis();
  renderGoals();
  renderMemos();
  renderDocs();
  renderBatches(serviceOnline ? (serviceData ? serviceData.batches : []) : null);
  renderAuditLog();
  setHomeMode(homeMode);
  setMetricMode(metricMode);
  setHomeRange(homeRange);
  scheduleHomeMotion();
}

function setDataMode(mode){
  dataMode = mode;
  DATA = (mode === "service" && serviceData) ? serviceData : ((mode === "imported" && importedData) ? importedData : MOCK);
  document.querySelectorAll("#dataModeSeg button").forEach(function(b){ b.classList.toggle("active", b.dataset.mode === mode); });
  var badge = document.getElementById("mockBadge");
  badge.textContent = mode === "mock" ? "模拟数据" : (mode === "service" ? "本机目录数据" : (mode === "imported" ? "本机导入数据" : "空态 · 口径待确认"));
  badge.className = mode === "empty" ? "pill warn" : "pill gray";
  document.getElementById("homeNotice").textContent = mode === "mock"
    ? "正式版演示数据 · 当前为模拟数据，指标口径与源文件待业务确认（PRD 14.2）；右上角可切换「空态（待接入）」，亦可在经营数据页导入本机文件。"
    : (mode === "service"
      ? "本机目录数据 · 由 127.0.0.1 本机服务自动读取指定文件夹并入库；缺失指标标注「数据缺失」，不补零、不推算。"
      : (mode === "imported"
        ? "本机导入数据 · 已按所选文件在本机解析并展示；缺失指标标注「数据缺失」，不补零、不推算，口径以源文件及业务确认为准。"
        : "空态 · 指标口径与源文件尚未确认，所有经营与舆情数值显示「数据缺失」，不填 0、不推算（PRD 7.3 / C-05）。"));
  var impBtn = document.getElementById("importedModeBtn");
  if (impBtn) impBtn.style.display = importedData ? "" : "none";
  renderAll();
}

/* 头像与工作台名字：全部保存在本机浏览器 localStorage */
var DEFAULT_AVATAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
function loadAppearance(){
  try { return JSON.parse(localStorage.getItem("workbench_prototype_appearance") || "{}"); }
  catch(e) { return {}; }
}
function saveAppearanceData(data){
  try { localStorage.setItem("workbench_prototype_appearance", JSON.stringify(data)); }
  catch(e) { toast("本机存储空间不足，请更换更小的头像图片"); }
}
function renderAppearance(){
  var conf = loadAppearance();
  var name = conf.name || "个人工作台";
  var sub = conf.sub || "行李业务版 · 本地桌面端";
  document.getElementById("sidebarTitle").textContent = name;
  document.getElementById("sidebarSub").textContent = sub;
  document.title = name + " · 本地版";
  ["sidebarAvatar", "settingAvatar"].forEach(function(id){
    var el = document.getElementById(id);
    el.style.background = conf.avatarColor || "linear-gradient(135deg,#3b82f6,#8b5cf6)";
    el.innerHTML = conf.avatarData ? '<img src="' + conf.avatarData + '" alt="工作台头像">' : DEFAULT_AVATAR_SVG;
  });
  document.getElementById("setWorkbenchName").value = name;
  document.getElementById("setWorkbenchSub").value = sub;
  document.querySelectorAll(".swatch").forEach(function(b){
    b.classList.toggle("active", (conf.avatarColor || "#3b82f6") === b.dataset.color);
  });
}
function setAvatarColor(color){
  var conf = loadAppearance();
  conf.avatarColor = color;
  saveAppearanceData(conf);
  renderAppearance();
}
function removeAvatar(){
  var conf = loadAppearance();
  delete conf.avatarData;
  saveAppearanceData(conf);
  renderAppearance();
  toast("已恢复默认头像");
}
function handleAvatarUpload(event){
  var file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!/^image\//.test(file.type)) { toast("请选择 JPG / PNG / WebP 图片文件"); return; }
  if (file.size > 5 * 1024 * 1024) { toast("图片超过 5MB，请选择更小的文件"); return; }
  var reader = new FileReader();
  reader.onload = function(ev){
    var img = new Image();
    img.onload = function(){
      var canvas = document.createElement("canvas");
      canvas.width = 256; canvas.height = 256;
      var ctx = canvas.getContext("2d");
      var side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      var conf = loadAppearance();
      conf.avatarData = canvas.toDataURL("image/jpeg", 0.85);
      saveAppearanceData(conf);
      renderAppearance();
      toast("头像已上传并保存在本机浏览器");
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  event.target.value = "";
}
function saveAppearance(){
  var name = document.getElementById("setWorkbenchName").value.trim();
  var sub = document.getElementById("setWorkbenchSub").value.trim();
  if (!name) { toast("工作台名字不能为空"); return; }
  var conf = loadAppearance();
  conf.name = name;
  conf.sub = sub;
  saveAppearanceData(conf);
  renderAppearance();
  toast("外观设置已保存到本机");
}
renderAppearance();

/* 待办数据：示例占位，勾选状态仅保存在本机浏览器 */
function todayISO(){
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function shiftDate(days){
  var d = new Date(); d.setDate(d.getDate() + days);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function shortDate(s){ return s ? s.slice(5) : ""; }
var PRIORITIES = {
  high: { label:"高", color:"var(--danger-strong)", soft:"var(--danger-soft)", icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L2.5 20h19L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none"/></svg>' },
  mid:  { label:"中", color:"var(--warn)", soft:"var(--warn-soft)", icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' },
  low:  { label:"低", color:"var(--ok)", soft:"var(--ok-soft)", icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>' }
};
var PRIO_ORDER = ["high", "mid", "low"];
var TAG_PALETTE = {
  "工作":     { c:"var(--cat-1)", soft:"var(--cat-1-soft)" },
  "沟通":     { c:"var(--cat-2)", soft:"var(--cat-2-soft)" },
  "计划":     { c:"var(--cat-3)", soft:"var(--cat-3-soft)" },
  "会议":     { c:"var(--cat-4)", soft:"var(--cat-4-soft)" },
  "资料":     { c:"var(--cat-6)", soft:"var(--cat-6-soft)" },
  "复盘":     { c:"var(--cat-7)", soft:"var(--cat-7-soft)" },
  "经营数据": { c:"var(--cat-1)", soft:"var(--cat-1-soft)" },
  "舆情":     { c:"var(--cat-5)", soft:"var(--cat-5-soft)" }
};
var TODO_ICONS = {
  "工作":     '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>',
  "沟通":     '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  "计划":     '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h3M8 17h6"/></svg>',
  "会议":     '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 3V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/></svg>',
  "资料":     '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>',
  "复盘":     '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  "经营数据": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  "舆情":     '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
};
var DEFAULT_TODO_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M3 6l1.5 1.5L7 5"/><path d="M3 12l1.5 1.5L7 11"/><path d="M3 18l1.5 1.5L7 17"/></svg>';
var DEFAULT_TODOS = [
  { id: 1, text: "整理项目周报并提交（示例）", tag: "工作", time: "10:00", date: todayISO(), priority: "high", done: true, doneColor: "navy" },
  { id: 2, text: "回复重要邮件（示例）", tag: "沟通", time: "11:00", date: todayISO(), priority: "mid", done: true, doneColor: "green" },
  { id: 3, text: "完善下周工作计划（示例）", tag: "计划", time: "14:00", date: todayISO(), priority: "mid", done: false },
  { id: 4, text: "准备会议材料（示例）", tag: "会议", time: "15:30", date: todayISO(), priority: "high", done: false },
  { id: 5, text: "整理文档并归档（示例）", tag: "资料", time: "16:30", date: todayISO(), priority: "low", done: false },
  { id: 6, text: "复盘今日工作并记录（示例）", tag: "复盘", time: "20:00", date: todayISO(), priority: "low", done: false }
];
var DEFAULT_SCHEDULE = [
  { time: "09:00 - 10:00", text: "团队晨会（线上）", dot: "var(--cat-3)", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 19v-1a5 5 0 0 1 10 0v1"/><path d="M17 11a3 3 0 1 0 0-6"/><path d="M16 14.5a4.5 4.5 0 0 1 5 4.5v0"/></svg>' },
  { time: "10:00 - 11:00", text: "项目进度汇报", dot: "var(--cat-2)", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>' },
  { time: "14:00 - 15:30", text: "需求讨论会议", dot: "var(--cat-4)", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 3V6a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/></svg>' },
  { time: "16:00 - 17:00", text: "文档整理与归档", dot: "var(--cat-6)", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>' },
  { time: "19:30 - 20:30", text: "学习提升（AI工具）", dot: "var(--cat-7)", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2V5z"/><path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7V5z"/></svg>' }
];
var todoFilter = "";
var selectedPrio = "mid";
function loadTodos(){
  try {
    var raw = localStorage.getItem("workbench_prototype_todos");
    var list = raw ? JSON.parse(raw) : DEFAULT_TODOS.map(function(t){ return Object.assign({}, t); });
    list.forEach(function(t){
      if (!t.date) t.date = todayISO();
      if (!PRIORITIES[t.priority]) t.priority = "mid";
    });
    return list;
  } catch(e) { return DEFAULT_TODOS.map(function(t){ return Object.assign({}, t); }); }
}
function saveTodos(list){
  try { localStorage.setItem("workbench_prototype_todos", JSON.stringify(list)); } catch(e) {}
  renderTodos();
}
function setTodoFilter(date){
  todoFilter = date || "";
  ["homeTodoDate", "taskTodoDate"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.value = todoFilter;
  });
  renderTodos();
}
function clearTodoFilter(){ setTodoFilter(""); }
function renderTodos(){
  var all = loadTodos();
  var list = todoFilter ? all.filter(function(t){ return t.date === todoFilter; }) : all;
  document.getElementById("todoCount").textContent = "(" + list.length + ")";
  var tip = todoFilter ? "当前筛选：" + todoFilter : "显示全部日期（示例条目）";
  document.getElementById("todoFilterTip").textContent = tip;
  document.getElementById("taskFilterTip").textContent = tip;
  function item(t){
    var ico = TODO_ICONS[t.tag] || DEFAULT_TODO_ICON;
    var pal = TAG_PALETTE[t.tag] || { c:"var(--muted)", soft:"var(--bar-track)" };
    var tint = ' style="--c:' + pal.c + ';--c-soft:' + pal.soft + '"';
    var colorCls = t.done && t.doneColor === "green" ? " green" : "";
    return '<li class="todo-row">' +
      '<button type="button" class="td-check' + (t.done ? " checked" + colorCls : "") + '" data-id="' + t.id + '" aria-label="标记完成" aria-pressed="' + (t.done ? "true" : "false") + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' +
      '</button>' +
      '<span class="td-ico" aria-hidden="true"' + tint + '>' + ico + '</span>' +
      '<span class="td-text ' + (t.done ? "done" : "") + '">' + escapeHtml(t.text) + '</span>' +
      (t.tag ? '<span class="td-tag"' + tint + '>' + escapeHtml(t.tag) + '</span>' : "") +
      '<span class="td-time">' + escapeHtml(t.time || "") + '</span></li>';
  }
  document.getElementById("homeTodoList").innerHTML = list.length ? list.map(item).join("") : emptyTodoHtml();
  document.getElementById("taskList").innerHTML = list.length ? list.map(item).join("") : "";
  document.getElementById("taskEmpty").style.display = list.length ? "none" : "block";
}
function emptyTodoHtml(){
  return '<li class="todo-row" style="border-bottom:0;"><div class="empty" style="width:100%;padding:14px;"><div class="e-title">' +
    (todoFilter ? "该日期暂无待办事项" : "暂无待办事项") + '</div><div>' +
    (todoFilter ? "可切换日期或点击「全部」查看所有待办。" : "点击「新建」添加。") + '</div></div></li>';
}
function renderSchedule(){
  var list = loadSchedules();
  var html = list.length ? list.map(function(s){
    return '<li class="sch-row"><span class="sch-dot" style="--c:' + (s.dot || 'var(--cat-3)') + '"></span>' +
      '<span class="sch-time">' + escapeHtml(s.time || "") + '</span>' +
      '<span class="sch-ico" aria-hidden="true">' + (s.icon || DEFAULT_SCHEDULE[0].icon) + '</span>' +
      '<span class="sch-text">' + escapeHtml(s.text) +
      '<button type="button" class="memo-del" data-del-schedule="' + s.id + '" aria-label="删除日程">×</button></span></li>';
  }).join("") : '<li class="sch-row" style="border-bottom:0;"><div class="empty" style="width:100%;padding:14px;"><div class="e-title">今日暂无日程</div><div>点击「+ 新建日程」添加。</div></div></li>';
  ["homeScheduleList", "planScheduleList"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
document.addEventListener("click", function(e){
  if (e.target.closest && e.target.closest('.td-check[data-id]')){
    var el = e.target.closest('.td-check[data-id]');
    var list = loadTodos();
    var id = Number(el.dataset.id);
    list.forEach(function(t){
      if (t.id === id){
        t.done = !t.done;
        t.doneColor = t.done ? "navy" : "";
      }
    });
    saveTodos(list);
  }
});
function selectPrio(p){
  selectedPrio = PRIORITIES[p] ? p : "mid";
  document.querySelectorAll("#prioPicker .prio-opt").forEach(function(b){
    b.classList.toggle("active", b.dataset.prio === selectedPrio);
  });
}
function openAddTodo(){
  document.getElementById("todoInput").value = "";
  document.getElementById("todoDate").value = todoFilter || todayISO();
  document.getElementById("todoTime").value = "";
  document.getElementById("todoTag").value = "工作";
  selectPrio("mid");
  openModal("todoModal");
}
function saveTodo(){
  var text = document.getElementById("todoInput").value.trim();
  if (!text){ toast("请输入事项内容"); return; }
  var date = document.getElementById("todoDate").value || todayISO();
  var list = loadTodos();
  list.push({ id: Date.now(), text: text, tag: document.getElementById("todoTag").value, time: document.getElementById("todoTime").value, date: date, priority: selectedPrio, done: false, doneColor: "" });
  saveTodos(list);
  setTodoFilter(date);
  closeModal("todoModal");
  toast("已新增待办并筛选至 " + date + "（仅保存在本机浏览器）");
}
renderTodos();
renderSchedule();

/* 本周复盘（本机浏览器暂存） */
var REVIEW_FIELDS = ["reviewGoal", "reviewWin", "reviewIssue", "reviewNext"];
function loadReview(){
  try { return JSON.parse(localStorage.getItem("workbench_prototype_review") || "{}") || {}; }
  catch(e) { return {}; }
}
function renderReviewNote(){
  var note = document.getElementById("reviewNote");
  var btn = document.querySelector(".btn-review");
  var data = loadReview();
  var saved = REVIEW_FIELDS.some(function(id){ return data[id]; });
  if (note) note.textContent = saved ? "本周复盘已保存（示例 · 仅保存在本机浏览器）" : "示例板块 · 复盘内容仅保存在本机浏览器";
  if (btn) btn.firstChild.textContent = saved ? "继续复盘 " : "开始复盘 ";
}
function openReview(){
  var data = loadReview();
  REVIEW_FIELDS.forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.value = data[id] || "";
  });
  openModal("reviewModal");
}
function saveReview(){
  var data = {};
  REVIEW_FIELDS.forEach(function(id){ data[id] = (document.getElementById(id).value || "").trim(); });
  try { localStorage.setItem("workbench_prototype_review", JSON.stringify(data)); } catch(e) {}
  renderReviewNote();
  closeModal("reviewModal");
  toast("已保存本周复盘（仅保存在本机浏览器）");
}
renderReviewNote();

/* 弹窗与提示 */
function openModal(id){ document.getElementById(id).classList.add("show"); }
function closeModal(id){ document.getElementById(id).classList.remove("show"); }
document.querySelectorAll(".modal-mask").forEach(function(m){
  m.addEventListener("click", function(e){ if (e.target === m) m.classList.remove("show"); });
});
document.addEventListener("keydown", function(e){ if (e.key === "Escape") document.querySelectorAll(".modal-mask.show").forEach(function(m){ m.classList.remove("show"); }); });
var toastTimer;
function toast(msg){
  var el = document.getElementById("toast");
  el.textContent = msg; el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.classList.remove("show"); }, 3200);
}

/* 效率工具入口与降级演示 */
var TOOL_NAMES = { price:"价格查询助手", rule:"行李规则 AI 助手", weight:"行李重量 AI 助手" };
var currentTool = "rule";
function openTool(code){
  currentTool = code;
  document.getElementById("toolTitle").textContent = TOOL_NAMES[code];
  var box = document.getElementById("chatBox");
  box.innerHTML = '<div class="chat-msg sys">当前为「' + TOOL_NAMES[code] + '」，在本机确定性运行。知识来源、回答边界与生效版本尚未确认；依据 PRD 10.5 与 EX-07，无可靠来源时不生成价格或规则结论，请人工核对并以官方公布规则为准。</div>';
  go("tools");
  document.getElementById("chatInput").focus();
}
function localToolAnswer(code, q){
  if (code === "weight" && /\d+(\.\d+)?\s*(kg|千克|公斤)/i.test(q)){
    var nums = (q.match(/\d+(\.\d+)?\s*(?:kg|千克|公斤)/gi) || []).map(function(x){ return parseFloat(x); });
    if (nums.length > 1){
      var total = nums.reduce(function(a, b){ return a + b; }, 0).toFixed(2);
      return { status:"local_arithmetic", text:"【本地数值加总】" + nums.join(" + ") + " = " + total + " kg。本结果仅做算术合计；因免费额度、超重费与行李规则来源尚未确认，不判定是否超限或计费，请以官方公布规则为准。" };
    }
  }
  return { status:"degraded", text:"【本地降级提示】本工作台的" + TOOL_NAMES[code] + "知识来源与生效版本尚未确认，无法核验「" + q + "」的依据。依据 PRD 9.4（Never do），不编造价格、规则或结论；请补充本地规则表后人工核对，并以官方公布规则为准。" };
}
function sendChat(){
  var input = document.getElementById("chatInput");
  var q = input.value.trim();
  if (!q) return;
  var box = document.getElementById("chatBox");
  var u = document.createElement("div"); u.className = "chat-msg user"; u.textContent = q;
  var s = document.createElement("div"); s.className = "chat-msg sys";
  var a = localToolAnswer(currentTool, q);
  s.textContent = a.text;
  box.appendChild(u); box.appendChild(s);
  input.value = "";
  box.scrollTop = box.scrollHeight;
  logEvent("ai_tool_invoke", currentTool + " · 输入 " + q.length + " 字 · " + a.status);
}

/* ============ 首页入场动效引擎：数字滚动 + 图表生长 + 折线描边 ============ */
var wbAnimToken = 0, wbMotionRaf = 0, wbFinishTimer = 0, wbLiveNodes = [];
function wbReduced(){ return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches); }
function wbClearAnim(keepEnter){
  wbAnimToken++;
  wbLiveNodes.forEach(function(item){
    try { item.node.nodeValue = item.orig; } catch(e){}
  });
  wbLiveNodes = [];
  var sel = "#section-home .wb-fill,#section-home .wb-col,#section-home .wb-fade," +
            "#section-home .wb-dot,#section-home .wb-icon,#section-home .wb-glow,#section-home .wb-sheen";
  if (!keepEnter) sel += ",#section-home .wb-enter";
  document.querySelectorAll(sel).forEach(function(el){
    if (!keepEnter) el.classList.remove("wb-enter");
    el.classList.remove("wb-fill","wb-col","wb-fade","wb-dot","wb-icon","wb-glow","wb-sheen");
    if (!el.classList.contains("wb-enter")) el.style.animationDelay = "";
  });
  document.querySelectorAll("#section-home .wb-draw").forEach(function(el){
    el.classList.remove("wb-draw");
    el.style.strokeDasharray = ""; el.style.strokeDashoffset = ""; el.style.transitionDelay = "";
  });
}
function wbPaintNum(node, orig, e){
  var dec = 0;
  (orig.match(/-?\d+(?:\.\d+)?/g) || []).forEach(function(v){
    var p = v.indexOf(".");
    if (p >= 0) dec = Math.max(dec, v.length - p - 1);
  });
  node.nodeValue = orig.replace(/-?\d+(?:\.\d+)?/g, function(v){
    var s = (parseFloat(v) * e).toFixed(dec);
    while (s.length < v.length) s = "0" + s;
    return s;
  });
}
function wbCountNode(node, dur, delay, token){
  if (!node) return;
  var orig = node.nodeValue || "";
  if (!/\d/.test(orig) || /缺失|待接入|待确认/.test(orig)) return;
  if (node.parentElement) node.parentElement.classList.add("num-anim");
  wbLiveNodes.push({ node:node, orig:orig });
  function run(){
    if (token !== wbAnimToken) return;
    wbPaintNum(node, orig, 0);
    var start = performance.now();
    function frame(now){
      if (token !== wbAnimToken) return;
      var t = Math.min(1, Math.max(0, (now - start) / dur));
      var e = 1 - Math.pow(1 - t, 4);
      wbPaintNum(node, orig, e);
      if (t < 1) requestAnimationFrame(frame);
      else node.nodeValue = orig;
    }
    requestAnimationFrame(frame);
  }
  if (delay > 0) setTimeout(run, delay);
  else run();
}
function playHomeDataMotion(opts){
  if (wbReduced()) return;
  opts = opts || {};
  wbClearAnim(!!opts.keepEnter);
  var token = wbAnimToken;
  var root = document.getElementById("section-home");
  if (!root || !root.classList.contains("active")) return;
  var base = opts.entrance ? 180 : 0;

  /* 1. 月度指标：主数字 / 完成率 / 同比小字 / 进度条 */
  root.querySelectorAll("#homeMonthlyMetrics .metric").forEach(function(card, i){
    var d = base + 180 + i * 70;
    var val = card.querySelector(".metric-val");
    if (val) wbCountNode(val.firstChild, 950, d, token);
    wbCountNode(card.querySelector(".r-num"), 950, d + 60, token);
    var yoy = card.querySelector(".metric-yoy");
    if (yoy){ yoy.classList.add("wb-fade"); yoy.style.animationDelay = (d + 260) + "ms"; }
    var fill = card.querySelector(".metric-bar span");
    if (fill){ fill.classList.add("wb-fill"); fill.style.animationDelay = (d + 80) + "ms"; }
    if (i === 0){
      card.classList.add("wb-glow");
      if (opts.entrance) card.classList.add("wb-sheen");
    }
  });
  root.querySelectorAll(".overall-rate-badge").forEach(function(b){
    wbCountNode(b.firstChild, 900, base + 260, token);
  });

  /* 2. 昨日同环比 7 卡：当期值 / 基准对比 / 图标弹入 */
  root.querySelectorAll("#homeComparePanel .cmp-icon-card").forEach(function(card, i){
    var d = base + 300 + i * 65;
    wbCountNode(card.querySelector(".cmp-icon-val"), 850, d, token);
    var sub = card.querySelector(".cmp-icon-sub");
    if (sub) wbCountNode(sub.firstChild, 850, d + 50, token);
    var ico = card.querySelector(".cmp-icon");
    if (ico){ ico.classList.add("wb-icon"); ico.style.animationDelay = d + "ms"; }
    if (opts.entrance){ card.classList.add("wb-fade"); card.style.animationDelay = (d - 80) + "ms"; }
  });

  /* 3. 柱状对比：自底生长 + 柱顶数字滚动 */
  root.querySelectorAll("#homeComparePanel .bar-group").forEach(function(g, i){
    var d = base + 380 + i * 65;
    g.querySelectorAll(".bar-real").forEach(function(bar, j){
      bar.classList.add("wb-col");
      bar.style.animationDelay = (d + j * 80) + "ms";
      wbCountNode(bar.querySelector(".bar-val"), 650, d + 150 + j * 80, token);
    });
    var lbl = g.querySelector(".bar-label2");
    if (lbl && opts.entrance){ lbl.classList.add("wb-fade"); lbl.style.animationDelay = (d + 120) + "ms"; }
  });

  /* 4. 趋势折线：依次描边 + 数据点弹出 */
  root.querySelectorAll("#homeComparePanel .trend-svg-real polyline").forEach(function(pl, i){
    var len = pl.getTotalLength();
    pl.classList.add("wb-draw");
    pl.style.strokeDasharray = len;
    pl.style.strokeDashoffset = len;
    pl.style.transitionDelay = (base + 420 + i * 140) + "ms";
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      if (token === wbAnimToken) pl.style.strokeDashoffset = "0";
    });});
  });
  root.querySelectorAll("#homeComparePanel .trend-svg-real circle").forEach(function(c, i){
    c.classList.add("wb-dot");
    c.style.animationDelay = (base + 520 + i * 38) + "ms";
  });

  /* 5. 投诉/舆情 KPI 与分类条 */
  root.querySelectorAll("#homeSentiment .k-val,#homeComplaintAnalysis .k-val," +
                         "#homeComplaintAnalysis .s-val,#homeSentiment .s-val").forEach(function(el, i){
    wbCountNode(el.firstChild, 850, base + 460 + i * 55, token);
  });
  root.querySelectorAll("#homeSentiment .sent-bar-fill,#homeComplaintAnalysis .ca-bar-fill,#homeGoals .bar span").forEach(function(el, i){
    el.classList.add("wb-fill");
    el.style.animationDelay = (base + 500 + i * 65) + "ms";
  });
  clearTimeout(wbFinishTimer);
  wbFinishTimer = setTimeout(function(){ wbClearAnim(false); }, 2200);
}
function playHomeEntrance(){
  if (wbReduced()) return;
  cancelAnimationFrame(wbMotionRaf);
  wbClearAnim(false);
  var root = document.getElementById("section-home");
  if (!root) return;
  root.querySelectorAll(".notice,.card").forEach(function(c, i){
    c.classList.add("wb-enter");
    c.style.animationDelay = (i * 45) + "ms";
  });
  playHomeDataMotion({ entrance:true, keepEnter:true });
  cancelAnimationFrame(wbMotionRaf);
}
function scheduleHomeMotion(){
  if (wbReduced()) return;
  cancelAnimationFrame(wbMotionRaf);
  wbMotionRaf = requestAnimationFrame(function(){ playHomeDataMotion({ entrance:false, keepEnter:true }); });
}
playHomeEntrance();

/* ==================== 正式版：本机持久化、个人管理、文件导入与安全边界 ==================== */
var NS = "workbench_app_v1_";
function storeGet(key, fallback){
  try {
    var raw = localStorage.getItem(NS + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch(e){ return fallback; }
}
function storeSet(key, val){
  try { localStorage.setItem(NS + key, JSON.stringify(val)); return true; }
  catch(e){ toast("本机存储空间不足，本次操作未保存"); return false; }
}
function logEvent(name, detail){
  var logs = storeGet("audit_log", []);
  var d = new Date();
  var ts = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") +
    " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
  logs.unshift({ time:ts, name:name, detail:String(detail || "") });
  if (logs.length > 200) logs = logs.slice(0, 200);
  storeSet("audit_log", logs);
  renderAuditLog();
}
function renderAuditLog(){
  var el = document.getElementById("auditLogList");
  if (!el) return;
  var logs = storeGet("audit_log", []);
  if (!logs.length){
    el.innerHTML = '<div class="empty"><div class="e-title">暂无本机事件记录</div><div>日期切换、文件导入、总结生成与工具调用将在此留痕。</div></div>';
    return;
  }
  el.innerHTML = '<div class="audit-list">' + logs.map(function(l){
    return '<div class="audit-row"><span class="audit-time">' + escapeHtml(l.time) + '</span>' +
      '<span class="audit-name">' + escapeHtml(l.name) + '</span>' +
      '<span class="audit-detail">' + escapeHtml(l.detail) + '</span></div>';
  }).join("") + '</div>';
}
function clearAuditLog(){
  storeSet("audit_log", []);
  renderAuditLog();
  toast("本机审计日志已清空");
}

/* ---------- 个人管理：日程 / 目标 / 备忘 / 文档，首页与菜单页共用 ---------- */
var DEFAULT_GOALS = MOCK.goals.map(function(g, i){ return Object.assign({ id:100 + i }, g); });
var DEFAULT_MEMOS = [
  { id:1, text:"确认经营数据指定文件夹路径与文件格式（待确认）", meta:"示例条目" },
  { id:2, text:"冻结七类指标的计算口径与小数位规则（待确认）", meta:"示例条目" }
];
function loadSchedules(){ return storeGet("schedules", DEFAULT_SCHEDULE.map(function(s, i){ return Object.assign({ id:200 + i }, s); })); }
function saveSchedules(list){ storeSet("schedules", list); renderSchedule(); }
function loadGoals(){ return storeGet("goals", DEFAULT_GOALS.map(function(g){ return Object.assign({}, g); })); }
function saveGoals(list){ storeSet("goals", list); renderGoals(); }
function loadMemos(){ return storeGet("memos", DEFAULT_MEMOS.map(function(m){ return Object.assign({}, m); })); }
function saveMemos(list){ storeSet("memos", list); renderMemos(); }
function loadDocs(){ return storeGet("docs", []); }
function saveDocs(list){ storeSet("docs", list); renderDocs(); }
function loadBatches(){ return storeGet("batches", MOCK.batches.map(function(b, i){ return Object.assign({ id:300 + i }, b); })); }
function saveBatches(list){ storeSet("batches", list); renderBatches(); }

function openAddSchedule(){
  document.getElementById("schInput").value = "";
  document.getElementById("schTime").value = "09:30 - 10:00";
  document.getElementById("schCat").value = "var(--cat-1)";
  openModal("scheduleModal");
}
function saveSchedule(){
  var text = document.getElementById("schInput").value.trim();
  if (!text){ toast("请输入日程内容"); return; }
  var list = loadSchedules();
  list.push({ id:Date.now(), text:text, time:document.getElementById("schTime").value.trim(),
    dot:document.getElementById("schCat").value, icon:TODO_ICONS["工作"] });
  saveSchedules(list);
  closeModal("scheduleModal");
  logEvent("schedule_create", text);
  toast("已新增日程（仅保存在本机）");
}
function openAddGoal(){
  document.getElementById("goalInput").value = "";
  document.getElementById("goalVal").value = "0/5";
  document.getElementById("goalPct").value = "0";
  openModal("goalModal");
}
function saveGoal(){
  var name = document.getElementById("goalInput").value.trim();
  if (!name){ toast("请输入目标名称"); return; }
  var pct = Math.max(0, Math.min(100, Number(document.getElementById("goalPct").value) || 0));
  var list = loadGoals();
  list.push({ id:Date.now(), name:name, val:document.getElementById("goalVal").value.trim() || (pct + "%"), pct:pct,
    color:"var(--cat-" + (1 + list.length % 7) + ")" });
  saveGoals(list);
  closeModal("goalModal");
  logEvent("goal_create", name + " · " + pct + "%");
  toast("已新增本周目标（仅保存在本机）");
}
function openAddMemo(){
  document.getElementById("memoInput").value = "";
  openModal("memoModal");
}
function saveMemo(){
  var text = document.getElementById("memoInput").value.trim();
  if (!text){ toast("请输入备忘内容"); return; }
  var list = loadMemos();
  list.unshift({ id:Date.now(), text:text, meta:todayISO() + " · 本机保存" });
  saveMemos(list);
  closeModal("memoModal");
  logEvent("memo_create", text.slice(0, 60));
  toast("已新增工作备忘（仅保存在本机）");
}
function openAddDoc(){
  document.getElementById("docInput").value = "";
  document.getElementById("docPath").value = "";
  openModal("docModal");
}
function saveDoc(){
  var title = document.getElementById("docInput").value.trim();
  var pathv = document.getElementById("docPath").value.trim();
  if (!title){ toast("请输入资料名称"); return; }
  if (pathv && /\.\./.test(pathv)){ toast("路径含越界片段「..」，禁止保存（EX-01）"); return; }
  var list = loadDocs();
  list.unshift({ id:Date.now(), name:title, path:pathv || "仅登记名称，未填写本机路径" });
  saveDocs(list);
  closeModal("docModal");
  logEvent("doc_create", title);
  toast("已添加资料索引（仅本机元数据）");
}
function renderMemos(){
  var list = loadMemos();
  var html = list.length ? list.map(function(m){
    return '<div class="memo">' + escapeHtml(m.text) +
      '<button type="button" class="memo-del" data-del-memo="' + m.id + '" aria-label="删除备忘">×</button>' +
      '<div class="memo-meta">' + escapeHtml(m.meta || "本机保存") + '</div></div>';
  }).join("") : '<div class="empty"><div class="e-title">暂无工作备忘</div><div>点击「+ 新建备忘」添加。</div></div>';
  ["homeMemoList", "recordMemoList"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
}
function renderDocs(){
  var el = document.getElementById("docList");
  if (!el) return;
  var list = loadDocs();
  el.innerHTML = list.length ? list.map(function(d){
    return '<div class="doc-row"><div><div class="doc-row-title">' + escapeHtml(d.name) + '</div>' +
      '<div class="doc-row-path">' + escapeHtml(d.path) + '</div></div>' +
      '<button type="button" class="memo-del" data-del-doc="' + d.id + '" aria-label="删除索引">×</button></div>';
  }).join("") : '<div class="empty"><div class="e-title">暂无文档资料索引</div><div>本模块仅维护元数据索引，文件本体留在本机指定目录。</div></div>';
}
document.addEventListener("click", function(e){
  var t = e.target;
  if (!t || !t.closest) return;
  var g = t.closest("[data-del-goal]");
  if (g){ saveGoals(loadGoals().filter(function(x){ return String(x.id) !== g.dataset.delGoal; })); toast("已删除目标（仅本机）"); return; }
  var sc = t.closest("[data-del-schedule]");
  if (sc){ saveSchedules(loadSchedules().filter(function(x){ return String(x.id) !== sc.dataset.delSchedule; })); toast("已删除日程（仅本机）"); return; }
  var m = t.closest("[data-del-memo]");
  if (m){ saveMemos(loadMemos().filter(function(x){ return String(x.id) !== m.dataset.delMemo; })); toast("已删除备忘（仅本机）"); return; }
  var d = t.closest("[data-del-doc]");
  if (d){ saveDocs(loadDocs().filter(function(x){ return String(x.id) !== d.dataset.delDoc; })); toast("已删除资料索引（仅本机）"); return; }
});

/* ---------- 本机文件导入：CSV/JSON 解析 + 幂等去重 + PII 脱敏 ---------- */
function hashString(str){
  var h = 2166136261;
  for (var i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
function splitDelimited(line, sep){
  var cells = [], cur = "", quoted = false;
  for (var i = 0; i < line.length; i++){
    var ch = line.charAt(i);
    if (ch === '"'){
      if (quoted && line.charAt(i + 1) === '"'){ cur += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === sep && !quoted){ cells.push(cur); cur = ""; }
    else cur += ch;
  }
  cells.push(cur);
  return cells.map(function(c){ return c.trim(); });
}
function parseTable(text){
  var lines = text.replace(/\r\n/g, "\n").split("\n").filter(function(l){ return l.trim() !== ""; });
  if (lines.length < 2) throw new Error("文件内容为空或缺少数据行");
  var sep = lines[0].indexOf("\t") >= 0 ? "\t" : (lines[0].indexOf(",") >= 0 ? "," : null);
  if (!sep) throw new Error("无法识别列分隔符，请使用逗号或制表符分隔的 CSV");
  var headers = splitDelimited(lines[0], sep);
  return lines.slice(1).map(function(line){
    var cells = splitDelimited(line, sep), row = {};
    headers.forEach(function(h, i){ row[h] = cells[i] || ""; });
    return row;
  });
}
function parseAnyFile(text){
  var t = text.replace(/^\uFEFF/, "").trim();
  if (!t) throw new Error("文件内容为空");
  if (t.charAt(0) === "{" || t.charAt(0) === "["){
    try { return JSON.parse(t); } catch(e){ throw new Error("JSON 格式无效：" + e.message); }
  }
  return parseTable(t);
}
function pick(row, keys){
  for (var i = 0; i < keys.length; i++) if (row[keys[i]] !== undefined && row[keys[i]] !== "") return row[keys[i]];
  return null;
}
function numOrNull(v){ return (v === null || v === undefined || v === "") ? null : Number(v); }
function desensitize(text){
  return String(text || "")
    .replace(/1[3-9]\d{9}/g, "1**********")
    .replace(/\d{17}[\dXx]/g, "******************")
    .replace(/\d{10,}/g, "**********")
    .replace(/(旅客|乘客|联系人)\s*[\u4e00-\u9fa5]{1,3}/g, function(m, p){ return p + "**"; })
    .replace(/[\u4e00-\u9fa5]{1,2}(?=先生|女士|反映|反馈|咨询|投诉)/g, function(m){ return m.charAt(0) + "*"; });
}
function addBatch(name, type, status, err){
  var d = new Date();
  var ts = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") +
    " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  var list = loadBatches();
  list.unshift({ id:Date.now(), date:ts, name:name, type:type, status:status, err:err || "" });
  if (list.length > 100) list = list.slice(0, 100);
  saveBatches(list);
}
function bizKey(sourceType, hash, dateStr){ return sourceType + ":" + hash + ":" + dateStr; }
function loadImportKeys(){ return storeGet("import_keys", {}); }
function saveImportKeys(k){ storeSet("import_keys", k); }

function readLocalFile(file, cb){
  var reader = new FileReader();
  reader.onload = function(ev){ cb(String(ev.target.result || "")); };
  reader.onerror = function(){ toast("读取本机文件失败：" + file.name); };
  reader.readAsText(file, "utf-8");
}
function handleBizFile(event){
  var file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  readLocalFile(file, function(text){
    try {
      var obj = parseAnyFile(text);
      var rows = Array.isArray(obj) ? obj : (obj.rows || (obj.compare ? obj.compare : [obj]));
      if (!rows || !rows.length) throw new Error("未找到指标数据行");
      var dateStr = (obj && obj.businessDate) || pick(rows[0], ["日期", "业务日期", "date", "businessDate"]) || todayISO();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error("业务日期格式应为 YYYY-MM-DD");
      var finger = hashString(text);
      var keys = loadImportKeys();
      var ik = bizKey("business_daily", finger, dateStr);
      if (keys[ik]){ addBatch(file.name, "经营数据", "已存在，已跳过", ""); logEvent("data_file_read", "幂等跳过 " + file.name); toast("已存在，已跳过（EX-04）"); return; }
      var monthly = MOCK.monthly.map(function(m){
        var r = rows.find(function(x){ return pick(x, ["指标名称", "metric_name", "name"]) === m.name; });
        var val = r ? numOrNull(pick(r, ["当期值", "实际值", "val", "value"])) : null;
        var target = r ? numOrNull(pick(r, ["目标值", "target"])) : null;
        var yoy = r ? numOrNull(pick(r, ["同比基准", "yoy"])) : null;
        return { name:m.name, val:val, unit:(r && pick(r, ["单位", "unit"])) || m.unit, target:target,
          rate:(val !== null && target) ? +(val / target * 100).toFixed(1) : null,
          yoy:yoy !== null ? yoy : m.yoy, color:m.color };
      });
      var compare = MOCK.compare.map(function(c, i){
        var r = rows.find(function(x){ return pick(x, ["指标名称", "metric_name", "name"]) === (c.name || c.short); });
        return { name:c.name, short:c.short, unit:c.unit,
          cur:r ? numOrNull(pick(r, ["当期值", "实际值", "val", "value"])) : null,
          yoy:r ? numOrNull(pick(r, ["同比基准", "yoy"])) : null,
          mom:r ? numOrNull(pick(r, ["环比基准", "mom"])) : null };
      });
      if (monthly.every(function(m){ return m.val === null; }) && compare.every(function(c){ return c.cur === null; })){
        throw new Error("未匹配到标准指标名称，请检查「指标名称」列");
      }
      var prevSentiment = (importedData && importedData.sentiment) ? importedData.sentiment : MOCK.sentiment;
      importedData = {
        imported:true, month:dateStr.slice(0, 7), date:dateStr,
        yoyBaseDate:dateStr.replace(/^\d{4}/, String(+dateStr.slice(0, 4) - 1)),
        momBaseDate:shiftISODay(dateStr, -1),
        monthly:monthly, compare:compare, periods:[], trends:null,
        sentiment:prevSentiment, goals:loadGoals(), batches:loadBatches()
      };
      keys[ik] = true; saveImportKeys(keys);
      storeSet("imported_data", importedData);
      addBatch(file.name, "经营数据", "已就绪", "");
      homeMonthValue = importedData.month;
      ["homeMonth", "pageMonth"].forEach(function(id){ var el = document.getElementById(id); if (el) el.value = importedData.month; });
      ["homeDate", "mDate"].forEach(function(id){ var el = document.getElementById(id); if (el) el.value = dateStr; });
      setDataMode("imported");
      logEvent("data_file_read", "解析成功 " + file.name + " · 业务日期 " + dateStr);
      toast("已导入 " + file.name + "（本机解析，未上传）");
    } catch(e){
      addBatch(file.name, "经营数据", "解析失败", e.message);
      logEvent("data_file_read", "解析失败 " + file.name + " · " + e.message);
      toast("解析失败，已保留上次有效数据：" + e.message);
    }
  });
}
function handleCompFile(event){
  var file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  readLocalFile(file, function(text){
    try {
      var obj = parseAnyFile(text);
      var rows = Array.isArray(obj) ? obj : (obj.records || (obj.categories ? obj.categories : null));
      if (!rows || !rows.length) throw new Error("未找到投诉数据行");
      var finger = hashString(text);
      var period = (obj && obj.period) || (rows[0] && pick(rows[0], ["期次", "月份", "period"])) || todayISO().slice(0, 7);
      var keys = loadImportKeys();
      var ik = bizKey("complaint_monthly", finger, period);
      if (keys[ik]){ addBatch(file.name, "投诉分析", "已存在，已跳过", ""); logEvent("data_file_read", "幂等跳过 " + file.name); toast("已存在，已跳过（EX-04）"); return; }
      var cats = {}, recs = [];
      rows.forEach(function(r){
        var cat = String(pick(r, ["分类", "类别", "category", "cat"]) || "未分类");
        cats[cat] = (cats[cat] || 0) + 1;
        var rawText = String(pick(r, ["脱敏摘要", "摘要", "内容", "text", "summary"]) || "");
        recs.push({ date:String(pick(r, ["日期", "date"]) || "").slice(5) || "—", cat:cat,
          risk:String(pick(r, ["风险", "risk"]) || "待确认"),
          text:desensitize(rawText),
          status:String(pick(r, ["状态", "status"]) || "待处理") });
      });
      var palette = ["var(--cat-5)", "var(--cat-3)", "var(--cat-1)", "var(--cat-2)", "var(--cat-4)", "var(--cat-6)", "var(--cat-7)"];
      var categories = Object.keys(cats).map(function(k, i){ return { name:k, val:cats[k], color:palette[i % palette.length] }; })
        .sort(function(a, b){ return b.val - a.val; }).slice(0, 7);
      var total = (obj && obj.total) || rows.length;
      var sentiment = {
        period:period + "（本机导入）", total:total,
        momDelta:(obj && obj.momDelta) || "待口径确认", yoyDelta:(obj && obj.yoyDelta) || "待口径确认",
        handleRate:(obj && obj.handleRate) || "待口径确认", risk:(obj && obj.risk) || "待口径确认",
        categories:categories, records:recs.slice(0, 100)
      };
      if (importedData){ importedData.sentiment = sentiment; storeSet("imported_data", importedData); }
      else {
        importedData = Object.assign({}, MOCK, { imported:true, sentiment:sentiment, monthly:MOCK.monthly.map(function(m){ return Object.assign({}, m, { val:null, target:null, rate:null }); }), compare:MOCK.compare.map(function(c){ return Object.assign({}, c, { cur:null, yoy:null, mom:null }); }), periods:[], trends:null });
        storeSet("imported_data", importedData);
      }
      keys[ik] = true; saveImportKeys(keys);
      addBatch(file.name, "投诉分析", "已就绪", "");
      setDataMode("imported");
      logEvent("complaint_file_read", "解析成功 " + file.name + " · " + rows.length + " 条 · PII 已脱敏");
      toast("已导入 " + file.name + "，明细已脱敏（仅本机）");
    } catch(e){
      addBatch(file.name, "投诉分析", "解析失败", e.message);
      logEvent("complaint_file_read", "解析失败 " + file.name + " · " + e.message);
      toast("解析失败，已保留上次有效数据：" + e.message);
    }
  });
}

/* ---------- 系统设置：目录校验、本机备份与恢复 ---------- */
function validLocalPath(p){
  if (!p) return true;
  return (/^[A-Za-z]:[\\/]|^\\\\/.test(p)) && !/\.\./.test(p);
}
function loadSettings(){
  var cfg = storeGet("settings", { bizDir:"", compDir:"", trigger:"manual" });
  var b = document.getElementById("setBizDir"), c = document.getElementById("setCompDir"), t = document.getElementById("setTrigger");
  if (b) b.value = cfg.bizDir || "";
  if (c) c.value = cfg.compDir || "";
  if (t) t.value = cfg.trigger || "manual";
}
function saveSettings(){
  var biz = document.getElementById("setBizDir").value.trim();
  var comp = document.getElementById("setCompDir").value.trim();
  var trig = document.getElementById("setTrigger").value;
  if (!validLocalPath(biz) || !validLocalPath(comp)){
    toast("路径无效：须为本机绝对路径且不含「..」越界片段，未保存（EX-01）");
    logEvent("settings_validate", "拒绝无效路径（EX-01）");
    return;
  }
  var pollEl = document.getElementById("setPollSeconds");
  var pollSec = Math.max(5, Math.min(3600, Number(pollEl && pollEl.value) || 30));
  storeSet("settings", { bizDir:biz, compDir:comp, trigger:trig, pollSeconds:pollSec });
  logEvent("settings_save", "目录配置已保存到本机 · " + trig);
  if (serviceOnline){
    apiCall("/api/settings", "PUT", { bizDir:biz, compDir:comp, trigger:trig, pollSeconds:pollSec }).then(function(res){
      if (res && res.ok){
        toast("目录配置已保存到本机服务；" + (trig === "poll" ? "已启用定时轮询自动读目录" : "可点击「扫描指定文件夹」立即读取"));
      } else if (res && res.message){
        toast("服务端拒绝配置：" + res.message);
      }
    });
  } else {
    toast("目录配置已保存到本机浏览器；启动 start.bat 并访问 http://127.0.0.1:8765 可启用自动读目录");
  }
}
function exportBackup(){
  var keys = ["appearance","theme","todos","review","schedules","goals","memos","docs","batches","settings","audit_log","imported_data","import_keys","summary_feedback"];
  var payload = { version:1, exportedAt:new Date().toISOString(), data:{}, legacy:{} };
  keys.forEach(function(k){ var v = localStorage.getItem(NS + k); if (v !== null) payload.data[k] = v; });
  ["theme","appearance","todos","review"].forEach(function(k){ var v = localStorage.getItem("workbench_prototype_" + k); if (v !== null) payload.legacy[k] = v; });
  var blob = new Blob([JSON.stringify(payload, null, 2)], { type:"application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "个人工作台_本机备份_" + todayISO() + ".json";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
  logEvent("backup", "已生成本机 JSON 备份文件");
  toast("已导出本机备份 JSON 文件（无外发）");
}
function handleRestoreFile(event){
  var file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  readLocalFile(file, function(text){
    try {
      var obj = JSON.parse(text);
      if (!obj || obj.version !== 1 || !obj.data || typeof obj.data !== "object") throw new Error("非本工作台备份文件或版本不匹配");
      Object.keys(obj.data).forEach(function(k){ localStorage.setItem(NS + k, obj.data[k]); });
      Object.keys(obj.legacy || {}).forEach(function(k){ localStorage.setItem("workbench_prototype_" + k, obj.legacy[k]); });
      renderAppearance();
      renderTodos();
      renderReviewNote();
      renderAll();
      loadSettings();
      if (importedData) setDataMode("imported");
      toast("已恢复本机备份（仅本机浏览器）");
    } catch(e){ toast("恢复失败：" + e.message); }
  });
}

/* ---------- 初始化 ---------- */
(function bindFormalControls(){
  var mDate = document.getElementById("mDate");
  if (mDate) mDate.addEventListener("change", function(){
    var h = document.getElementById("homeDate");
    if (h) h.value = mDate.value;
    refreshCompare();
  });
  var mMonth = document.getElementById("mMonth");
  if (mMonth) mMonth.addEventListener("change", function(){
    var v = mMonth.value ? mMonth.value.slice(0, 7) : "";
    if (v) setHomeMonth(v);
  });
  try {
    var savedImport = JSON.parse(localStorage.getItem(NS + "imported_data") || "null");
    if (savedImport && savedImport.imported){
      importedData = savedImport;
      document.getElementById("importedModeBtn").style.display = "";
    }
  } catch(e){}
  loadSettings();
  renderPersonal();
})();
function renderPersonal(){
  renderSchedule();
  renderGoals();
  renderMemos();
  renderDocs();
  renderAuditLog();
}
setDataMode("mock");

/* ==================== 本机 FastAPI 服务适配（仅回环地址，file:// 下零请求） ==================== */
var LOCAL_API = "http://127.0.0.1:8765";
var servicePollTimer = null;
var lastServiceBatchId = -1;

function usingService(){
  return typeof location !== "undefined" && location.protocol.indexOf("http") === 0 &&
    (location.hostname === "127.0.0.1" || location.hostname === "localhost");
}
function apiCall(path, method, body){
  if (!usingService() || !serviceOnline) return Promise.resolve(null);
  var opt = { method:method || "GET", headers:{} };
  if (body !== undefined){ opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  return fetch(LOCAL_API + path, opt).then(function(r){ return r.json(); }).catch(function(){ return null; });
}
function setServiceStatus(online, detail){
  serviceOnline = !!online;
  ["serviceStatusText", "serviceStatusPill", "bizServicePill"].forEach(function(id){
    var el = document.getElementById(id);
    if (!el) return;
    if (id === "serviceStatusText"){
      el.textContent = online ? "本机服务已连接 · 自动读目录可用" : "纯静态模式 · 数据不出本机";
    } else {
      el.textContent = online ? (detail || "本机服务已连接 · 127.0.0.1:8765") : "本机服务未连接";
      el.className = "pill " + (online ? "ok" : "gray");
    }
  });
}
function mapServiceData(ov){
  var m = ov.metrics || {};
  var monthly = (m.monthly || []).map(function(x){
    return { name:x.name, val:x.val, unit:x.unit, target:x.target, rate:x.rate, yoy:x.yoy,
      color:(MOCK.monthly.find(function(k){ return k.name === x.name; }) || {}).color || "var(--cat-1)" };
  });
  var compare = (m.compare || []).map(function(x, i){
    return { name:x.name, short:x.short, unit:x.unit, cur:x.cur, yoy:x.yoy, mom:x.mom };
  });
  var s = ov.sentiment || {};
  return {
    imported:true, service:true, ready:!!m.ready,
    month:m.month || todayISO().slice(0, 7), date:m.date || todayISO(),
    yoyBaseDate:m.yoyBaseDate, momBaseDate:m.momBaseDate,
    monthly:monthly, compare:compare, periods:[], trends:null,
    sentiment:{
      period:s.period || "数据缺失", total:s.total, momDelta:s.momDelta || "待口径确认",
      yoyDelta:s.yoyDelta || "待口径确认", handleRate:s.handleRate || "待口径确认",
      risk:s.risk || "待口径确认", categories:s.categories || [], records:s.records || []
    },
    goals:(ov.personal && ov.personal.goals && ov.personal.goals.length) ? ov.personal.goals : MOCK.goals,
    batches:ov.batches || []
  };
}
function syncFromService(){
  return apiCall("/api/home/overview").then(function(ov){
    if (!ov) return;
    serviceData = mapServiceData(ov);
    if (ov.settings){
      var b = document.getElementById("setBizDir"), c = document.getElementById("setCompDir"),
          t = document.getElementById("setTrigger"), ps = document.getElementById("setPollSeconds");
      if (b) b.value = ov.settings.bizDir || "";
      if (c) c.value = ov.settings.compDir || "";
      if (t) t.value = ov.settings.trigger || "manual";
      if (ps) ps.value = ov.settings.pollSeconds || 30;
    }
    var batches = ov.batches || [];
    renderBatches(batches);
    lastServiceBatchId = batches.length ? batches[0].id : -1;
    if (serviceData.ready || (ov.sentiment && ov.sentiment.ready)){
      homeMonthValue = serviceData.month;
      ["homeMonth", "pageMonth"].forEach(function(id){ var el = document.getElementById(id); if (el) el.value = serviceData.month; });
      ["homeDate", "mDate"].forEach(function(id){ var el = document.getElementById(id); if (el) el.value = serviceData.date; });
      setDataMode("service");
    }
    var tip = document.getElementById("serviceStatusPill");
    if (tip) tip.textContent = "本机服务已连接 · 轮询 " + ((ov.settings && ov.settings.trigger) === "poll" ? "开启" : "手动");
  });
}
function scanServiceDirs(){
  if (!usingService() || !serviceOnline){
    toast("本机服务未连接：请先运行 start.bat，再访问 http://127.0.0.1:8765");
    return;
  }
  apiCall("/api/files/scan", "POST", {}).then(function(res){
    if (!res) { toast("本机服务无响应"); return; }
    if (!res.ok){
      toast("扫描失败：" + (res.message || "目录不可访问"));
      logEvent("files_scan", "失败 · " + (res.message || ""));
      return;
    }
    var txt = (res.results || []).map(function(r){ return r.file + "：" + r.status; }).join("；") || "目录中暂无匹配文件";
    logEvent("files_scan", "扫描 " + res.scanned + " 份 · " + txt.slice(0, 120));
    syncFromService().then(function(){ toast("目录扫描完成：" + txt.slice(0, 140)); });
  });
}
function probeLocalService(){
  if (!usingService()){
    setServiceStatus(false);
    return;
  }
  fetch(LOCAL_API + "/api/health").then(function(r){ return r.ok ? r.json() : null; }).then(function(h){
    if (!h || !h.ok){ setServiceStatus(false); return; }
    setServiceStatus(true);
    syncFromService();
    if (!servicePollTimer){
      servicePollTimer = setInterval(function(){
        apiCall("/api/files/batches").then(function(r){
          if (!r || !r.items) return;
          if (r.items.length && r.items[0].id !== lastServiceBatchId) syncFromService();
          else renderBatches(r.items);
        });
      }, 15000);
    }
  }).catch(function(){ setServiceStatus(false); });
}
probeLocalService();
