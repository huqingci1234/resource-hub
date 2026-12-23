(() => {
  "use strict";
  const META_URL = "https://raw.githubusercontent.com/huqingci1234/youhuyan-data-center/main/fongmi-latest.json";
  const RELEASES_URL = "https://github.com/huqingci1234/youhuyan-data-center/releases";
  const MODULE_ID = "fongmi-update-module";

  function addStyle() {
    if (document.getElementById("fongmi-update-module-style")) return;
    const style = document.createElement("style");
    style.id = "fongmi-update-module-style";
    style.textContent = [
      "@property --fm-edge-angle{syntax:\"<angle>\";initial-value:0deg;inherits:false}",
      "#fongmi-update-module{position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;margin:24px 0 28px;padding:4px;border:3px solid transparent;border-radius:20px;background:linear-gradient(145deg,#f7fcff,#f5fbf8) padding-box,conic-gradient(from var(--fm-edge-angle),#06b6d4 0deg,#22c55e 85deg,#a3e635 150deg,#facc15 220deg,#14b8a6 290deg,#06b6d4 360deg) border-box;animation:fm-edge-flow 3.2s linear infinite;box-shadow:0 14px 34px rgba(8,145,178,.16),0 5px 15px rgba(34,197,94,.09);font-family:inherit}",
      "@keyframes fm-edge-flow{to{--fm-edge-angle:360deg}}",
      "#fongmi-update-module:before{content:none}",
      "#fongmi-update-module .fm-inner{position:relative;overflow:hidden;border-radius:14px;padding:clamp(20px,4vw,30px);background:radial-gradient(circle at 5% 0%,rgba(103,232,249,.24),transparent 36%),radial-gradient(circle at 100% 100%,rgba(134,239,172,.2),transparent 38%),linear-gradient(140deg,#f4fbff 0%,#fff 52%,#f4fff8 100%)}",
      "#fongmi-update-module .fm-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}",
      "#fongmi-update-module .fm-kicker{display:inline-flex;padding:6px 12px;border-radius:999px;background:linear-gradient(100deg,#dbeafe,#ede9fe);color:#31558a;font-size:12px;font-weight:850;letter-spacing:.4px}",
      "#fongmi-update-module .fm-status{color:#087f5b;background:#d9fbe9;border:1px solid #a7f3d0;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:800}",
      "#fongmi-update-module h2{margin:12px 0 5px;color:#173b68;font-size:clamp(22px,4.5vw,30px);line-height:1.35;font-weight:900}",
      "#fongmi-update-module .fm-desc{margin:0;color:#58708d;font-size:13px;line-height:1.8}",
      "#fongmi-update-module .fm-version{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:18px 0 20px;padding:13px 15px;border:1px solid #cce9e5;border-radius:14px;background:linear-gradient(110deg,rgba(236,254,255,.92),rgba(240,253,244,.9));box-shadow:inset 0 1px 0 #fff}",
      "#fongmi-update-module .fm-version strong{color:#1d4ed8;font-size:18px}",
      "#fongmi-update-module .fm-time{color:#718096;font-size:12px}",
      "#fongmi-update-module .fm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}",
      "#fongmi-update-module .fm-group{padding:16px;border:1px solid #d4e8e7;border-radius:15px;background:rgba(255,255,255,.94);box-shadow:0 5px 16px rgba(15,118,110,.055);transition:transform .2s ease,box-shadow .2s ease}",
      "#fongmi-update-module .fm-group:hover{transform:translateY(-2px);box-shadow:0 9px 22px rgba(15,118,110,.10)}",
      "#fongmi-update-module .fm-group h3{margin:0 0 9px;color:#294b72;font-size:14px;font-weight:850}",
      "#fongmi-update-module .fm-download{display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:9px;padding:10px 12px;border:1px solid rgba(255,255,255,.36);border-radius:11px;background:linear-gradient(105deg,#0891b2,#0f9f86 58%,#16a34a);color:#fff!important;text-decoration:none!important;text-align:center;font-size:13px;font-weight:900;line-height:1.45;box-shadow:0 5px 14px rgba(8,145,178,.18);transition:filter .18s ease,transform .18s ease}",
      "#fongmi-update-module .fm-download:hover{filter:brightness(1.06);transform:translateY(-1px)}",
      "#fongmi-update-module .fm-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #dce8f5;color:#718096;font-size:12px}",
      "#fongmi-update-module .fm-foot a{color:#2563eb;text-decoration:underline;font-weight:750}",
      "#fongmi-update-module .fm-error{margin-top:12px;color:#9a3412;font-size:12px}",
      "@media(max-width:560px){#fongmi-update-module{margin:22px 0 25px;padding:3px;border-radius:17px}#fongmi-update-module .fm-grid{grid-template-columns:1fr;gap:11px}#fongmi-update-module .fm-inner{padding:20px 15px;border-radius:13px}#fongmi-update-module .fm-group{padding:14px}#fongmi-update-module .fm-download{min-height:46px}}",
      "@media(prefers-reduced-motion:reduce){#fongmi-update-module{animation:none!important}}",
      "@media(prefers-reduced-motion:reduce){#fongmi-update-module *{scroll-behavior:auto!important}}"
    ].join("");
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(value) {
    if (!value) return "以镜像数据为准";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "以镜像数据为准";
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false
    }).format(date);
  }

  function insertModule() {
    const pin = document.getElementById("yhy-update-pin");
    if (!pin || document.getElementById(MODULE_ID)) return null;
    const section = el("section");
    section.id = MODULE_ID;
    section.setAttribute("aria-label", "FongMi 最新版本下载");
    section.addEventListener("click", event => event.stopPropagation());
    const inner = el("div", "fm-inner");
    section.appendChild(inner);
    // Keep the standalone UC update entry between the announcement and FongMi.
    const ucEntry = document.getElementById("yhy-uc-entry");
    if (ucEntry) ucEntry.insertAdjacentElement("afterend", section);
    else pin.insertAdjacentElement("afterend", section);
    return inner;
  }

  function assetLabel(name) {
    if (name.startsWith("mobile-") && name.includes("arm64")) return ["手机端", "ARM64"];
    if (name.startsWith("mobile-") && name.includes("armeabi")) return ["手机端", "ARMv7a"];
    if (name.startsWith("leanback-") && name.includes("arm64")) return ["电视端", "ARM64"];
    if (name.startsWith("leanback-") && name.includes("armeabi")) return ["电视端", "ARMv7a"];
    return null;
  }

  async function render() {
    const inner = insertModule();
    if (!inner) return;
    addStyle();
    const top = el("div", "fm-top");
    top.append(el("span", "fm-kicker", "FONGMI · 官方版本镜像"));
    top.append(el("span", "fm-status", "自动同步更新"));
    inner.append(top);
    inner.append(el("h2", "", "FongMi 影视播放器"));
    inner.append(el("p", "fm-desc", "手机与电视版本分开下载，版本信息由尤湖沿南京数据中心自动同步。"));

    try {
      const response = await fetch(META_URL + "?t=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("版本数据暂不可用");
      const data = await response.json();
      if (!data || !data.version || !Array.isArray(data.assets)) throw new Error("版本数据格式不完整");

      const version = el("div", "fm-version");
      version.append(el("span", "", "最新版本"));
      version.append(el("strong", "", data.version));
      version.append(el("span", "fm-time", "更新时间：" + formatDate(data.published_at)));
      inner.append(version);

      const grid = el("div", "fm-grid");
      [
        { key: "mobile", title: "手机端 APK" },
        { key: "tv", title: "电视端 APK" }
      ].forEach(group => {
        const card = el("div", "fm-group");
        card.append(el("h3", "", group.title));
        const wanted = data.assets.filter(asset => {
          const label = assetLabel(asset.name);
          return label && (group.key === "mobile" ? label[0] === "手机端" : label[0] === "电视端");
        });
        wanted.sort((a,b) => a.name.includes("arm64") ? -1 : b.name.includes("arm64") ? 1 : 0);
        wanted.forEach(asset => {
          const label = assetLabel(asset.name);
          const link = el("a", "fm-download", label[1] + " · 立即下载");
          link.href = asset.download_url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          card.append(link);
        });
        if (!wanted.length) card.append(el("p", "fm-desc", "该平台安装包暂未提供"));
        grid.append(card);
      });
      inner.append(grid);

      const foot = el("div", "fm-foot");
      foot.append(el("span", "", "非官方镜像 · 保留上游项目与许可证信息"));
      const release = el("a", "", "查看版本说明");
      release.href = data.mirror_release || RELEASES_URL;
      release.target = "_blank";
      release.rel = "noopener noreferrer";
      foot.append(release);
      inner.append(foot);
    } catch (error) {
      inner.append(el("p", "fm-error", "最新版本数据暂时读取失败，请稍后刷新，或查看镜像发布页。"));
      const link = el("a", "fm-download", "打开 FongMi 镜像发布页");
      link.href = RELEASES_URL;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      inner.append(link);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  } else {
    render();
  }
})();
