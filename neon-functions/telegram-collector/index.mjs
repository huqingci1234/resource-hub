import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const CHANNELS = ["aya_app_tool", "PPANZU", "yydsys"];
const EXT = /\.(?:apk|exe|msi|zip|7z|rar|ipa|dmg|json|txt|py|js|jar|pdf)$/i;

function beijingDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(value);
  const part = (type) => parts.find((x) => x.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function telegramReleaseDate(value) {
  if (!value) return null;
  const instant = new Date(value);
  return Number.isNaN(instant.getTime()) ? null : beijingDate(instant);
}


async function verifyAdmin(request) {
  const token = request.headers.get("x-github-token") || "";
  if (!token || token.length < 20) return { ok: false, status: 401 };
  try {
    const r = await fetch("https://api.github.com/user", {
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Youhuyan-Resource-Admin" },
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) return { ok: false, status: 401 };
    const user = await r.json();
    if (String(user.login || "").toLowerCase() !== "huqingci1234") return { ok: false, status: 403 };
    return { ok: true, login: user.login };
  } catch { return { ok: false, status: 502 }; }
}
function adminCors() {
  return { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, X-GitHub-Token", "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS", "Cache-Control": "no-store" };
}
function adminJson(data, status=200) {
  return new Response(JSON.stringify(data), { status, headers: { ...adminCors(), "Content-Type": "application/json; charset=utf-8" } });
}
async function adminRoute(request, url) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: adminCors() });
  const auth = await verifyAdmin(request);
  if (!auth.ok) return adminJson({ error: auth.status === 403 ? "此 GitHub 账号无权管理资源" : "GitHub 令牌验证失败或已过期" }, auth.status);
  try {
    if (request.method === "GET" && url.pathname === "/admin/resources") {
      const rows = await sql.query("SELECT id,slug,title,summary,content,category,resource_url,cover_url,is_pinned,sort_order,created_at,updated_at,version,platforms,release_date,changelog,source_name,status FROM public.resources ORDER BY release_date DESC NULLS LAST,(SELECT NULLIF(regexp_replace(source_url, '^.*/', ''), '')::bigint FROM public.resource_private_sources WHERE resource_id=resources.id AND source_type='telegram' LIMIT 1) DESC NULLS LAST,updated_at DESC LIMIT 500", []);
      return adminJson(rows);
    }
    if (request.method === "GET" && url.pathname === "/admin/private-sources") {
      const rows = await sql.query("SELECT id,resource_id,source_type,source_url,download_url,notes FROM public.resource_private_sources ORDER BY id DESC LIMIT 500", []);
      return adminJson(rows);
    }
    if (url.pathname === "/admin/resources" && request.method === "POST") {
      const x = await request.json();
      const title = String(x.title || "").trim();
      if (!title) return adminJson({ error: "资源名称不能为空" }, 400);
      const slug = String(x.slug || (title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,45) || "resource") + "-" + Date.now().toString(36));
      const rows = await sql.query("INSERT INTO public.resources (slug,title,summary,content,category,resource_url,status,version,release_date,source_name,platforms,is_pinned,changelog) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id,slug,title,status", [slug,title,String(x.summary||""),String(x.content||""),String(x.category||"其他资源"),String(x.resource_url||""),String(x.status||"pending"),String(x.version||""),x.release_date||beijingDate(),String(x.source_name||"尤湖沿科技"),Array.isArray(x.platforms)?x.platforms:[],!!x.is_pinned,String(x.changelog||"")]);
      const row=rows[0];
      if (row && (x.source_url || x.source_notes)) await sql.query("INSERT INTO public.resource_private_sources (resource_id,source_type,source_url,download_url,notes) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING", [row.id,/t\\.me\\//i.test(String(x.source_url||""))?"telegram":"other",String(x.source_url||""),String(x.resource_url||""),String(x.source_notes||"")]);
      return adminJson(row, 201);
    }
    if (url.pathname === "/admin/resources" && request.method === "PATCH") {
      const id = url.searchParams.get("id");
      if (!id) return adminJson({ error: "缺少资源编号" }, 400);
      const x = await request.json();
      const allowed = ["title","summary","content","category","resource_url","status","version","release_date","source_name","platforms","is_pinned","changelog"];
      const cols = allowed.filter(k => Object.prototype.hasOwnProperty.call(x,k));
      if (!cols.length) return adminJson({ error: "没有可更新字段" }, 400);
      const vals = cols.map(k => x[k]); const sets = cols.map((k,i) => k + "=$" + (i+1));
      vals.push(id);
      const rows = await sql.query("UPDATE public.resources SET " + sets.join(",") + ",updated_at=now() WHERE id=$" + vals.length + " RETURNING id,title,status", vals);
      if (x.source_url !== undefined || x.source_notes !== undefined) {
        const src = await sql.query("SELECT id FROM public.resource_private_sources WHERE resource_id=$1 LIMIT 1",[id]);
        const vals2=[id,/t\\.me\\//i.test(String(x.source_url||""))?"telegram":"other",String(x.source_url||""),String(x.resource_url||""),String(x.source_notes||"")];
        if(src[0]) await sql.query("UPDATE public.resource_private_sources SET source_type=$2,source_url=$3,download_url=$4,notes=$5,updated_at=now() WHERE id=$1", [src[0].id,...vals2.slice(1)]);
        else if(x.source_url || x.source_notes) await sql.query("INSERT INTO public.resource_private_sources (resource_id,source_type,source_url,download_url,notes) VALUES ($1,$2,$3,$4,$5)", vals2);
      }
      return adminJson(rows[0] || { error: "资源不存在" }, rows.length?200:404);
    }
    if (url.pathname === "/admin/resources" && request.method === "DELETE") {
      const id=url.searchParams.get("id"); if(!id)return adminJson({error:"缺少资源编号"},400);
      await sql.query("DELETE FROM public.resource_private_sources WHERE resource_id=$1",[id]);
      const rows=await sql.query("DELETE FROM public.resources WHERE id=$1 RETURNING id",[id]);
      return adminJson({ deleted: !!rows.length }, rows.length?200:404);
    }
    return adminJson({ error: "Not found" }, 404);
  } catch (e) {
    console.error("Admin API error", e);
    return adminJson({ error: "管理请求失败，请稍后重试" }, 500);
  }
}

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
async function collectChannel(CHANNEL) {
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
    const releaseDate = telegramReleaseDate(published);
    const title = makeTitle(publicBody, files, postId);
    const sourceUrl = "https://t.me/" + CHANNEL + "/" + postId;
    const downloadUrl = links[0] || "";
    const summary = (publicBody || files.join("\n")).slice(0, 500);
    const version = title.match(/\bv?\d+(?:\.\d+){1,4}(?:[-+][\w.]+)?/i)?.[0] || "";
    const notes = files.length ? "Attachments: " + files.join(" | ") : "";
    const query = [
      "WITH existing AS MATERIALIZED (",
      " SELECT resource_id FROM public.resource_private_sources WHERE source_url=$10 AND source_type='telegram' LIMIT 1",
      "), fixed AS (",
      " UPDATE public.resources r SET release_date=$8::date FROM existing e",
      " WHERE r.id=e.resource_id AND r.release_date IS DISTINCT FROM COALESCE(NULLIF($8::text, ''), CURRENT_DATE::text)::date RETURNING r.id",
      "), fresh AS (",
      " INSERT INTO public.resources (slug,title,summary,content,category,resource_url,status,version,release_date,source_name)",
      " SELECT $1::text,$2::text,$3::text,$4::text,$5::text,$6::text,'pending',$7::text,COALESCE(NULLIF($8::text, ''), CURRENT_DATE::text)::date,$9::text WHERE NOT EXISTS (SELECT 1 FROM existing)",
      " ON CONFLICT (slug) DO NOTHING RETURNING id",
      "), target AS (",
      " SELECT id FROM fresh UNION ALL SELECT resource_id AS id FROM existing",
      " UNION ALL SELECT id FROM public.resources WHERE slug=$1 AND NOT EXISTS (SELECT 1 FROM fresh) AND NOT EXISTS (SELECT 1 FROM existing)",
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

async function collect() {
  const results = [];
  for (const channel of CHANNELS) {
    try { const result = await collectChannel(channel); results.push({ ...result, ok: true }); }
    catch (error) { console.error("Telegram channel collection failed", "@" + channel, error); results.push({ channel: "@" + channel, ok: false, error: String(error?.message || error), parsed: 0, added: 0, autoPublished: 0 }); }
  }
  return { channels: results, parsed: results.reduce((n, x) => n + x.parsed, 0), added: results.reduce((n, x) => n + x.added, 0), failedChannels: results.filter(x => !x.ok).length, autoPublished: 0 };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/admin/") || request.method === "OPTIONS") return adminRoute(request, url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true, service: "youhuyan-resource-feed" });
    }
    if (request.method === "GET" && url.pathname === "/resources") {
      try {
        const rows = await sql.query(
          "SELECT id,slug,title,summary,content,category,CASE WHEN EXISTS (SELECT 1 FROM public.resource_private_sources ps WHERE ps.resource_id=resources.id AND ps.source_type='telegram') THEN '' ELSE resource_url END AS resource_url,cover_url,is_pinned,sort_order,created_at,updated_at,version,platforms,release_date,changelog,source_name FROM public.resources WHERE status='published' ORDER BY release_date DESC NULLS LAST,(SELECT NULLIF(regexp_replace(source_url, '^.*/', ''), '')::bigint FROM public.resource_private_sources WHERE resource_id=resources.id AND source_type='telegram' LIMIT 1) DESC NULLS LAST,updated_at DESC,sort_order DESC LIMIT 300",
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

// Public feed never exposes Telegram source URLs; see resource_url sanitization above.
