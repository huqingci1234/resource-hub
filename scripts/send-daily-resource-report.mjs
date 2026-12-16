import pg from "pg";
import nodemailer from "nodemailer";
import { writeFile } from "node:fs/promises";

const { Client } = pg;
const required = ["NEON_DATABASE_URL", "TELECOM189_SMTP_USER", "TELECOM189_SMTP_PASS", "DAILY_REPORT_TO"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required secret: ${key}`);
}
const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());

const client = new Client({
  connectionString: process.env.NEON_DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});
await client.connect();
let rows;
try {
  const result = await client.query(`
    SELECT r.id, r.title, r.category, r.summary, r.content, r.version,
           r.platforms, r.release_date, r.changelog, r.source_name,
           r.resource_url, r.status, r.created_at,
           COALESCE(s.source_url, '') AS source_url,
           COALESCE(s.download_url, '') AS download_url,
           COALESCE(s.notes, '') AS source_notes
    FROM public.resources r
    LEFT JOIN public.resource_private_sources s ON s.resource_id = r.id
    WHERE r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Shanghai')
      AND r.created_at < (($1::date + 1)::timestamp AT TIME ZONE 'Asia/Shanghai')
    ORDER BY COALESCE(r.release_date, (r.created_at AT TIME ZONE 'Asia/Shanghai')::date) DESC,
             r.created_at DESC, r.id DESC
  `, [date]);
  rows = result.rows;
} finally {
  await client.end();
}

const lines = [
  "尤湖沿和 ChatGPT 联合更新与维护｜每日资源日报",
  `采集日期：${date}（北京时间）`,
  `资源数量：${rows.length} 条`,
  "说明：本邮件供管理员审核；导入管理后台后仍为待审核，不会自动公开。",
  ""
];
for (let i = 0; i < rows.length; i++) {
  const r = rows[i];
  lines.push(
    `标题：${r.title || ""}`,
    `分类：${r.category || "未分类"}`,
    `日期：${r.release_date ? String(r.release_date).slice(0,10) : date}`,
    `版本：${r.version || ""}`,
    `说明：${[r.summary, r.changelog, r.content].filter(Boolean).join("；")}`,
    `采集状态：${r.status || ""}`,
    `来源：${r.source_name || ""}`,
    `来源链接：${r.source_url}`,
    `下载链接：${r.download_url || r.resource_url || ""}`,
    `备注：${r.source_notes}`,
    "----------------------------------------",
    ""
  );
}
const report = lines.join("\n");
const file = `youhuyan-resource-report-${date}.txt`;
await writeFile(file, "\uFEFF" + report, "utf8");

const transporter = nodemailer.createTransport({
  host: "smtp.189.cn",
  port: 465,
  secure: true,
  auth: {
    user: process.env.TELECOM189_SMTP_USER,
    pass: process.env.TELECOM189_SMTP_PASS
  }
});
await transporter.sendMail({
  from: process.env.TELECOM189_SMTP_USER,
  to: process.env.DAILY_REPORT_TO,
  subject: `尤湖沿每日资源日报 ${date}（${rows.length} 条）`,
  text: `今日共整理 ${rows.length} 条资源，TXT 附件可直接导入资源审核后台。\n\n后台地址：https://huqingci1234.github.io/resource-hub/interface-library/admin.html\n\n所有导入资源默认保持待审核状态。`,
  attachments: [{ filename: file, path: file, contentType: "text/plain; charset=utf-8" }]
});
console.log(`Sent ${rows.length} resources for ${date} to configured mailbox.`);
