import fs from "node:fs/promises";

const OUTPUT = "marco-movie.json";
const SOURCES = [
  ["JS", "https://raw.githubusercontent.com/thevip001/tvbox-agg/main/聚合接口/点播-JS站.json"],
  ["PY", "https://raw.githubusercontent.com/thevip001/tvbox-agg/main/聚合接口/点播-Py站.json"],
  ["JAR", "https://raw.githubusercontent.com/thevip001/tvbox-agg/main/聚合接口/点播-Jar爬虫站.json"]
];

const readJson = async (url) => {
  const response = await fetch(url, { headers: { "user-agent": "marco-movie-daily-sync" } });
  if (!response.ok) throw new Error(`Fetch failed: ${response.status} ${url}`);
  return response.json();
};

const existing = JSON.parse(await fs.readFile(OUTPUT, "utf8"));
const retained = (existing.sites || []).filter(site =>
  ["橘汁", "咕噜"].includes(site.key) ||
  /橘汁|咕噜/.test(site.name || "")
);

const merged = [];
const seen = new Set();
const stats = {};

for (const [kind, url] of SOURCES) {
  const data = await readJson(url);
  const sites = Array.isArray(data.sites) ? data.sites : [];
  let accepted = 0;
  for (const site of sites) {
    // Only independent JS/Python/Jar spider sources; exclude CMS collection sites.
    if (Number(site.type) !== 3) continue;
    const signature = [
      site.type, site.api || "", site.ext || "", site.jar || ""
    ].join("|").toLowerCase();
    if (seen.has(signature)) continue;
    seen.add(signature);
    merged.push(site);
    accepted++;
  }
  stats[kind] = { upstream: sites.length, accepted };
}

const all = [...retained, ...merged];
const unique = [];
const finalSeen = new Set();
for (const site of all) {
  const signature = [site.type, site.api || "", site.ext || "", site.jar || ""].join("|").toLowerCase();
  if (finalSeen.has(signature)) continue;
  finalSeen.add(signature);
  unique.push(site);
}

existing.sites = unique;
existing.lives = existing.lives || [];
existing.parses = existing.parses || [];
existing.warningText = "尤湖沿 Marco Movie 每日同步配置：来源为 tvbox-agg 每日聚合的 JS、Py、Jar 独立爬虫站；已排除 type 0/1 CMS 采集站，并保留橘汁、咕噜特色源。源站播放广告无法仅靠配置保证过滤。";
existing.updateInfo = {
  source: "https://github.com/thevip001/tvbox-agg",
  updatedAt: new Date().toISOString(),
  policy: "type 3 only; CMS type 0/1 excluded; deduplicated",
  counts: stats,
  total: unique.length
};

await fs.writeFile(OUTPUT, JSON.stringify(existing, null, 2) + "\n");
console.log(JSON.stringify({ total: unique.length, retained: retained.length, stats }, null, 2));
