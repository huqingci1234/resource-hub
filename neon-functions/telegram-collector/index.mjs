import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const CHANNEL = "aya_app_tool";
const EXT = /\.(?:apk|exe|msi|zip|7z|rar|ipa|dmg|json|txt|py|js|jar|pdf)$/i;

function clean(value) {
  return String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
function decodeHtml(value) {
  return clean(String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">"));
}
function classify(text, files) {
  const sample = (text + " " + files.join(" ")).toLowerCase();
  const android = /android|安卓|\.apk|arm64|v8a|tv版/.test(sample);
  const windows = /windows|\.exe|\.msi/.test(sample);
  const media = /影视|影視|tvbox|猫源|m3u|iptv|播放源|影视接口/.test(sample);
  const music = /音乐|音频|music|音乐壳/.test(sample);
  if (android && windows) return "多平台";
  if (android && media) return "安卓 / 影视";
  if (android && music) return "安卓 / 音乐";
  if (android) return "安卓 / 安卓 TV";
  if (windows && media) return "Windows / 影视工具";
  if (windows) return "Windows / 工具";
  if (media) return "影视 / 播放接口";
  if (music) return "音乐 / 音频";
  if (/github\.com|开源/.test(sample)) return "GitHub / 开源项目";
  return "待分类";
}
function makeTitle(text, files, postId) {
  let title = "";
  for (const line of String(text || "").split(/\r?\n/)) {
    const candidate = line.replace(/^[^\p{L}\p{N}]+/u, "").trim().replace(/[：:，,。]+$/g, "");
    if (candidate && !/\bviews?\b/i.test(candidate)) { title = candidate; break; }
  }
  if (!title && files.length) title = files[0];
  if (EXT.test(title)) title = title.replace(/[-_ ](?:v?\d.*)$/i, "").replace(/\.[^.]+$/, "").trim();
  return (title || "Telegram 资源 " + postId).slice(0, 120);
}
async function collect() {
  const response = await fetch("https://t.me/s/" + CHANNEL, {
    headers: {
      "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
    },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error("Telegram HTTP " + response.status);
  const html = await response.text();
  const starts = [...html.matchAll(/<div\b[^>]*class="[^"]*tgme_widget_message_wrap[^"]*"[^>]*>/g)];
  if (!starts.length) throw new Error("Telegram message containers not found");
  let parsed = 0, added = 0;
  for (let i = 0; i < starts.length; i++) {
    const tag = starts[i][0];
    const block = html.slice(starts[i].index, starts[i + 1]?.index ?? html.length);
    const key = block.match(/data-post="([^"]+)"/)?.[1] || "";
    if (!key.startsWith(CHANNEL + "/")) continue;
    const postId = key.split("/").pop();
    if (!/^\d+$/.test(postId)) continue;
    const messageHtml = block.match(/<div\b[^>]*class="[^"]*tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] || "";
    const body = decodeHtml(messageHtml);
    const publicBody = body.replace(/https?:\/\/t\.me\/[^\s<>()]+/gi, "[Telegram链接已隐藏]");
    const fullText = decodeHtml(block);
    const files = [...new Set(fullText.split(/\r?\n/).map(x => x.trim()).filter(x => EXT.test(x) && !/^https?:\/\//i.test(x)))].slice(0, 12);
    if (!body && !files.length) continue;
    parsed++;
    const links = [...new Set([...messageHtml.matchAll(/<a\b[^>]*href="([^"]+)"/gi)]
      .map(m => m[1]).filter(x => /^https?:\/\//i.test(x) && !/t\.me\//i.test(x)))];
    const published = block.match(/<time\b[^>]*datetime="([^"]+)"/i)?.[1] || "";
    const releaseDate = published ? published.slice(0, 10) : null;
    const title = makeTitle(publicBody, files, postId);
    const sourceUrl = "https://t.me/" + CHANNEL + "/" + postId;
    const downloadUrl = links[0] || sourceUrl;
    const summary = (publicBody || files.join("\n")).slice(0, 500);
    const version = title.match(/\bv?\d+(?:\.\d+){1,4}(?:[-+][\w.]+)?/i)?.[0] || "";
    const notes = files.length ? "Attachments: " + files.join(" | ") : "";
    const query = [
      "WITH fresh AS (",
      " INSERT INTO public.resources (slug,title,summary,content,category,resource_url,status,version,release_date,source_name)",
      " SELECT $1,$2,$3,$4,$5,$6,'pending',$7,$8,$9",
      " WHERE NOT EXISTS (SELECT 1 FROM public.resource_private_sources WHERE source_url=$10)",
      " ON CONFLICT (slug) DO NOTHING RETURNING id",
      "), target AS (",
      " SELECT id FROM fresh",
      " UNION ALL",
      " SELECT id FROM public.resources WHERE slug=$1 AND NOT EXISTS (SELECT 1 FROM fresh)",
      ")",
      "INSERT INTO public.resource_private_sources (resource_id,source_type,source_url,download_url,notes)",
      "SELECT id,'telegram',$10,$6,$11 FROM target",
      "ON CONFLICT (source_url) WHERE source_url <> '' DO NOTHING RETURNING resource_id"
    ].join("\n");
    const rows = await sql.query(query, [
      "telegram-" + postId, title, summary, publicBody || files.join("\n"),
      classify(publicBody, files), downloadUrl, version, releaseDate, "尤湖沿和ChatGPT联合更新与维护",
      sourceUrl, notes
    ]);
    if (rows.length) added++;
  }
  return { parsed, added, channel: "@" + CHANNEL, autoPublished: 0 };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true, service: "youhuyan-resource-feed" });
    }
    if (request.method === "GET" && url.pathname === "/resources") {
      try {
        const rows = await sql.query(
          "SELECT id,slug,title,summary,content,category,resource_url,cover_url,is_pinned,sort_order,created_at,updated_at,version,platforms,release_date,changelog,source_name FROM public.resources WHERE status='published' ORDER BY release_date DESC NULLS LAST,updated_at DESC,sort_order DESC LIMIT 300",
          []
        );
        return new Response(JSON.stringify(rows), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=30",
            "Access-Control-Allow-Origin": "*"
          }
        });
      } catch (error) {
        console.error("Public resource query failed", error);
        return Response.json({ error: "Resource feed unavailable" }, {
          status: 500, headers: { "Access-Control-Allow-Origin": "*" }
        });
      }
    }
    if (url.pathname !== "/cron/telegram" || request.method !== "POST") {
      return new Response("Not found", { status: 404 });
    }
    const invocationId = request.headers.get("x-neon-trigger-invocation-id");
    if (!invocationId) return new Response("Not a Neon trigger call", { status: 403 });
    let triggerBody;
    try { triggerBody = await request.json(); }
    catch { return new Response("Invalid trigger body", { status: 400 }); }
    if (triggerBody.invocation_id !== invocationId ||
        triggerBody.trigger?.type !== "schedule" ||
        triggerBody.trigger?.name !== "telegram-collector") {
      return new Response("Unexpected trigger", { status: 403 });
    }
    try {
      const result = await collect();
      console.log("Telegram collection complete", JSON.stringify(result));
      return Response.json({ ok: true, ...result });
    } catch (error) {
      console.error("Telegram collection failed", error);
      return Response.json({ ok: false, error: "Telegram collection failed" }, { status: 502 });
    }
  }
};
