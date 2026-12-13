import { writeFile, mkdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const ROOT = process.env.GITHUB_WORKSPACE || process.cwd();
const OUT = path.join(ROOT, "tvbox-agg");
const BASE = "https://raw.githubusercontent.com/thevip001/tvbox-agg/main/聚合接口/";
const categories = [
  ["点播-Py站.json", "py"],
  ["点播-JS站.json", "js"],
  ["点播-Jar爬虫站.json", "jar"],
  ["live.json", "live"],
  ["剔除报告.json", "removed"],
  ["运行时体检.json", "runtime-audit"]
];

function isPublicHttps(raw) {
  try {
    const u = new URL(raw);
    const h = u.hostname.toLowerCase();
    if (u.protocol !== "https:" || !h) return false;
    if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.)/.test(h)) return false;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return false;
    if (h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80:")) return false;
    return true;
  } catch {
    return false;
  }
}

async function fetchBuffer(raw, maxBytes = 3 * 1024 * 1024) {
  let current = raw;
  for (let hop = 0; hop <= 4; hop++) {
    if (!isPublicHttps(current)) throw new Error("仅允许公网 HTTPS 资源");
    const response = await fetch(current, {
      headers: { "user-agent": "Yuhuyan-TVBox-Resource-Sync/1.0", "accept": "*/*" },
      signal: AbortSignal.timeout(15000),
      redirect: "manual"
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || hop === 4) throw new Error("重定向次数过多");
      current = new URL(location, current).toString();
      continue;
    }
    if (!response.ok) throw new Error("HTTP " + response.status);
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > maxBytes) throw new Error("文件超过大小限制");
    const data = Buffer.from(await response.arrayBuffer());
    if (data.length > maxBytes) throw new Error("文件超过大小限制");
    return data;
  }
  throw new Error("下载失败");
}

function extensionOf(raw) {
  try {
    const p = decodeURIComponent(new URL(raw).pathname).toLowerCase();
    const m = p.match(/\.(py|js|mjs|json)$/);
    return m ? (m[1] === "mjs" ? "js" : m[1]) : "";
  } catch {
    return "";
  }
}

function safeBaseName(raw) {
  try {
    const p = decodeURIComponent(new URL(raw).pathname);
    return path.basename(p).replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 70) || "resource";
  } catch {
    return "resource";
  }
}

function assetFile(raw, ext) {
  const hash = createHash("sha256").update(raw).digest("hex").slice(0, 12);
  return safeBaseName(raw) + "-" + hash + "." + ext;
}

function values(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter(x => typeof x === "string");
  return [];
}

await rm(path.join(OUT, "py"), { recursive: true, force: true });
await rm(path.join(OUT, "js"), { recursive: true, force: true });
await rm(path.join(OUT, "ext-json"), { recursive: true, force: true });
await mkdir(path.join(OUT, "json"), { recursive: true });
await mkdir(path.join(OUT, "py"), { recursive: true });
await mkdir(path.join(OUT, "js"), { recursive: true });
await mkdir(path.join(OUT, "ext-json"), { recursive: true });

const docs = {};
const summary = {};
for (const [file, key] of categories) {
  const raw = await fetchBuffer(BASE + encodeURIComponent(file), 12 * 1024 * 1024);
  const parsed = JSON.parse(raw.toString("utf8"));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(file + " 不是有效配置对象");
  }
  docs[key] = parsed;
  await writeFile(path.join(OUT, "json", file), JSON.stringify(parsed, null, 2) + "\n", "utf8");
  summary[key] = { file: "json/" + file, sites: Array.isArray(parsed.sites) ? parsed.sites.length : null };
  console.log("已同步 " + file);
}


const nonCmsSites = [];
const nonCmsSeen = new Set();
for (const key of ["py", "js", "jar"]) {
  for (const site of (docs[key] && Array.isArray(docs[key].sites) ? docs[key].sites : [])) {
    const identity = JSON.stringify([site.key, site.api, site.ext, site.jar]);
    if (!nonCmsSeen.has(identity)) {
      nonCmsSeen.add(identity);
      nonCmsSites.push(site);
    }
  }
}
docs["non-cj"] = { ...docs.py, name: "点播非采集合集", sites: nonCmsSites };
await writeFile(path.join(OUT, "json", "点播-非采集合集.json"), JSON.stringify(docs["non-cj"], null, 2) + "\n", "utf8");
summary.non_cj = { file: "json/点播-非采集合集.json", sites: nonCmsSites.length };

const assetTasks = [];
const jarRefs = new Map();
for (const [key, doc] of Object.entries(docs)) {
  if (!Array.isArray(doc.sites)) continue;
  for (const site of doc.sites) {
    for (const jar of values(site.jar)) {
      if (/^https:\/\//i.test(jar)) jarRefs.set(jar, { name: site.name || site.key || "", category: key, url: jar });
    }
    const candidates = [];
    if (key === "py") {
      for (const url of values(site.api)) if (extensionOf(url) === "py") candidates.push({ url, kind: "py" });
    }
    if (key === "js") {
      for (const url of values(site.ext)) {
        const ext = extensionOf(url);
        if (ext === "js") candidates.push({ url, kind: "js" });
        if (ext === "json") candidates.push({ url, kind: "ext-json" });
      }
    }
    if (key === "jar") {
      for (const url of values(site.ext)) if (extensionOf(url) === "json") candidates.push({ url, kind: "ext-json" });
    }
    for (const item of candidates) {
      if (!isPublicHttps(item.url)) continue;
      assetTasks.push({ ...item, name: site.name || site.key || safeBaseName(item.url), key: site.key || "", category: key });
    }
  }
}

const cache = new Map();
const assets = [];
let cursor = 0;
async function worker() {
  while (cursor < assetTasks.length) {
    const task = assetTasks[cursor++];
    try {
      let result = cache.get(task.url);
      if (!result) {
        const ext = task.kind === "ext-json" ? "json" : task.kind;
        const data = await fetchBuffer(task.url, 3 * 1024 * 1024);
        if (ext === "json") {
          const parsed = JSON.parse(data.toString("utf8"));
          result = { file: "ext-json/" + assetFile(task.url, "json"), data: Buffer.from(JSON.stringify(parsed, null, 2) + "\n") };
        } else {
          result = { file: ext + "/" + assetFile(task.url, ext), data };
        }
        cache.set(task.url, result);
        await writeFile(path.join(OUT, result.file), result.data);
      }
      assets.push({ name: task.name, key: task.key, category: task.category, type: task.kind, url: task.url, file: result.file, status: "downloaded" });
    } catch (error) {
      assets.push({ name: task.name, key: task.key, category: task.category, type: task.kind, url: task.url, status: "failed", error: error.message });
      console.warn("资源下载失败 " + task.url + ": " + error.message);
    }
  }
}
await Promise.all(Array.from({ length: 8 }, () => worker()));

const jarIndex = [...jarRefs.values()];
await writeFile(path.join(OUT, "jar-index.json"), JSON.stringify({
  updated_at: new Date().toISOString(),
  note: "Jar 文件保留上游地址索引，不复制第三方二进制文件。",
  count: jarIndex.length,
  items: jarIndex
}, null, 2) + "\n", "utf8");

const index = {
  name: "尤湖沿科技 · TVBox 聚合资源库",
  upstream: "https://github.com/thevip001/tvbox-agg",
  upstream_raw: "https://raw.githubusercontent.com/thevip001/tvbox-agg/main/聚合接口/",
  updated_at: new Date().toISOString(),
  schedule: "每天北京时间 05:15 自动同步；也可在 GitHub Actions 手动运行。",
  note: "本目录独立归档，不自动合并进 yuhuyan.json。第三方资源仅保存公开配置及脚本副本，使用前请自行核验兼容性与授权。",
  categories: summary,
  downloads: {
    py: assets.filter(x => x.type === "py" && x.status === "downloaded").length,
    js: assets.filter(x => x.type === "js" && x.status === "downloaded").length,
    ext_json: assets.filter(x => x.type === "ext-json" && x.status === "downloaded").length,
    failed: assets.filter(x => x.status === "failed").length,
    jar_references: jarIndex.length
  },
  assets
};
await writeFile(path.join(OUT, "index.json"), JSON.stringify(index, null, 2) + "\n", "utf8");

const readme = [
  "# TVBox 聚合资源库",
  "",
  "上游：" + index.upstream,
  "",
  "最近同步：" + index.updated_at,
  "",
  "## 分类",
  "",
  ...Object.entries(summary).map(([k, v]) => "- " + k + "：" + v.sites + " 条，文件 " + v.file),
  "- PY 脚本：" + index.downloads.py + " 个，目录 py/",
  "- JS 脚本：" + index.downloads.js + " 个，目录 js/",
  "- 扩展 JSON：" + index.downloads.ext_json + " 个，目录 ext-json/",
  "- Jar 引用：" + jarIndex.length + " 个，见 jar-index.json（只保存地址，不复制二进制）",
  "",
  "## 说明",
  "",
  "- 每天北京时间 05:15 自动同步上游每日聚合结果。",
  "- 本资源库与主配置 yuhuyan.json 分开，不会自动混入主配置。",
  "- index.json 记录分类数量、脚本下载地址及失败项。",
  "- 资源来自公开上游，兼容性、版权和可用性需自行核验；如有侵权请联系删除。",
  ""
].join("\n");
await writeFile(path.join(OUT, "README.md"), readme, "utf8");
console.log(JSON.stringify(index.downloads));
