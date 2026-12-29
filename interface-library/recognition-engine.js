(function(w){
"use strict";
const promo=/(关注|订阅|加入).{0,8}(频道|群|群组|电报|telegram)|防失联|交流群|官方群|反馈群|商务合作|推广合作|广告位|点击关注|欢迎转发|点赞关注|更多资源|资源分享群|备用频道|私聊获取|加群获取|扫码进群|联系群主|进群交流|限时福利|抽奖/i;
const urlRe=/https?:\/\/[^\s<>"'，。；、]+/gi;
const labels={
 title:/^(?:软件名称|资源名称|应用名称|应用名|软件名|名称|标题|软件)\s*[:：]\s*(.+)$/i,
 version:/^(?:版本号|当前版本|软件版本|版本|version|ver)\s*[:：]\s*(.+)$/i,
 date:/^(?:资源日期|资源发布时间|软件发布日期|更新日期|版本日期|发布日期|发布时间|公告日期|更新时间|date)\s*[:：]\s*(.+)$/i,
 developer:/^(?:开发者|开发商|作者|维护者|出品方|developer|author)\s*[:：]\s*(.+)$/i,
 platform:/^(?:支持设备|适用设备|支持平台|适用平台|运行平台|设备支持|平台|系统要求)\s*[:：]\s*(.+)$/i,
 category:/^(?:分类|类型|资源类型|软件类型|category)\s*[:：]\s*(.+)$/i
};
const section=/^(?:更新内容|更新日志|更新说明|本次更新|更新记录|更新历史|changelog|what.?s new|新功能|功能介绍|软件介绍|简介|详细介绍|下载地址|下载链接|项目地址|相关链接)\s*[:：]?$/i;
const platforms=[
 ["Android TV",/(?:android\s*tv|安卓\s*(?:tv|电视)|安卓电视|电视盒子|tvbox)/i],
 ["Android",/(?:\bandroid\b|安卓系统|\bapk\b)/i],["iOS",/(?:\bios\b|iphone|苹果手机)/i],
 ["iPadOS",/(?:\bipados\b|ipad系统|\bipad\b)/i],["Windows",/(?:\bwindows\b|\bwin(?:10|11)?\b|pc版|pc端|电脑端)/i],
 ["macOS",/(?:\bmacos\b|mac\s*os|\bmac\b|苹果电脑)/i],["Linux",/\blinux\b/i],
 ["HarmonyOS",/(?:harmony\s*os|鸿蒙)/i],["Apple TV",/apple\s*tv/i],["Web",/(?:\bweb\b|web端|网页端|浏览器端)/i],
 ["NAS",/\bnas\b/i],["路由器",/(?:路由器|openwrt|软路由)/i],["Docker",/\bdocker\b/i],["Wear OS",/(?:wear\s*os|手表端|智能手表)/i]
];
const categories=[
 ["影视软件",/(影视|追剧|tvbox|tv\s*box|影仓|播放器|点播|直播|电影|剧场|动漫|视频播放)/i],
 ["音乐听书",/(音乐|听书|音频|歌曲|歌词|播客|有声书)/i],["下载工具",/(下载器|下载工具|网盘|磁力|bt下载|aria2|idm)/i],
 ["文件管理",/(文件管理|文件传输|文件同步|局域网传输)/i],["系统工具",/(系统工具|清理|优化工具|root|刷机|驱动)/i],
 ["社交通讯",/(聊天|通讯|社交|telegram|微信|qq客户端)/i],["开发工具",/(开发工具|ide|编辑器|编程|sdk|api工具)/i],
 ["阅读小说",/(阅读|小说|漫画|电子书)/i],["游戏",/(游戏|模拟器|game)/i],["开源项目",/(github|开源|源码|仓库|release|git项目)/i],
 ["教程配置",/(教程|配置|接口|订阅|书源|直播源|使用说明|安装方法)/i]
];
function clean(s){return String(s||"").replace(/[\u200B-\u200D\uFEFF\uFE0E\uFE0F]/g,"").replace(/<[^>]*>/g," ").replace(/^\s*(?:[-*•·▪▫►▶➤]|\d+[.、)）])\s*/,"").replace(/^#+\s*/,"").replace(/^【|】$/g,"").replace(/^\*\*|\*\*$/g,"").replace(/[ \t]+/g," ").trim()}
function urlsOf(s){return [...new Set(String(s||"").match(urlRe)||[])].map(x=>x.replace(/[),.，。；;]+$/g,""))}
function label(line,type){return line.match(labels[type])}
function dateValue(s){const m=String(s||"").match(/(20\d{2})[年./-](\d{1,2})[月./-](\d{1,2})日?/);if(!m)return "";const y=+m[1],mo=+m[2],d=+m[3],v=new Date(Date.UTC(y,mo-1,d));return v.getUTCFullYear()===y&&v.getUTCMonth()===mo-1&&v.getUTCDate()===d?y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0"):""}
function dateOf(lines){const explicit=[];for(const x of lines){const m=label(x,"date");if(m){const d=dateValue(m[1]);if(d)explicit.push(d)}}const all=explicit.length?explicit:lines.flatMap(x=>[...x.matchAll(/20\d{2}[年./-]\d{1,2}[月./-]\d{1,2}日?/g)].map(m=>dateValue(m[0])).filter(Boolean));const u=[...new Set(all)];if(u.length===1)return {value:u[0],warning:explicit.length?"":"日期未标明具体含义，请审核确认。"};return {value:"",warning:u.length>1?"出现多个日期，无法确定资源日期，已留空待确认。":""}}
function isSection(x){return section.test(x)}
function titleScore(x){let n=0;if(!x||x.length>72||promo.test(x)||isSection(x)||/^https?:/i.test(x))return -99;if(/^(软件名称|资源名称|应用名称|软件名|名称|标题|软件)\s*[:：]/i.test(x))return 100;if(/[\u4e00-\u9fffA-Za-z]/.test(x))n+=3;if(/\bv?\d+(?:\.\d+){1,4}\b/i.test(x))n+=8;if(/[。！？!?，,；;]/.test(x))n-=8;if(/关注|频道|群组|下载|点击|推荐|免费|防失联/i.test(x))n-=20;if(x.length<=30)n+=3;return n}
function isHeading(x){return /^(软件名称|资源名称|应用名称|软件名|名称|标题)\s*[:：]/i.test(x)||(/^【[^】]{2,40}】$/.test(x)&&!/(更新|介绍|简介|下载|链接|说明|平台|设备|日志)/i.test(x))||(x.length<=54&&!/[。！？!?，,；;]/.test(x)&&/(?:v?\d+(?:\.\d+){1,4}|正式版|测试版|beta)/i.test(x)&&!promo.test(x))}
function split(lines){const starts=[];for(let i=0;i<lines.length;i++)if(isHeading(lines[i])&&(starts.length===0||i-starts[starts.length-1]>=2))starts.push(i);if(starts.length<2)return [lines];const out=[];if(starts[0]>0)out.push(lines.slice(0,starts[0]));for(let i=0;i<starts.length;i++)out.push(lines.slice(starts[i],starts[i+1]??lines.length));const good=out.filter(s=>s.some(x=>!promo.test(x)));return good.length>1?good:[lines]}
function versionOf(lines,title){for(const x of lines){const m=label(x,"version");if(m){const v=m[1].match(/v?\d[\w.+-]*/i);return v?v[0]:clean(m[1])}}const candidates=[];for(const x of lines){const re=/(?:版本(?:号)?|version|ver)\s*[:：]?\s*[vV]?(\d+(?:\.\d+){1,5}(?:[-+][\w.-]+)?)/ig;let m;while((m=re.exec(x)))candidates.push({v:m[1],s:5+(x===title?8:0)});if(title&&x.includes(title)){const q=x.match(/\bv?(\d+(?:\.\d+){1,4})\b/i);if(q)candidates.push({v:q[1],s:15})}}candidates.sort((a,b)=>b.s-a.s);return candidates[0]?.v||""}
function categoryOf(lines,title){const m=lines.map(x=>label(x,"category")).find(Boolean);if(m)return {value:clean(m[1]),warning:""};const t=title+" "+lines.join(" ");const scored=categories.map(([name,re])=>({name,n:(t.match(new RegExp(re.source,"ig"))||[]).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);if(!scored.length)return {value:"其他资源",warning:""};if(scored[1]&&scored[0].n===scored[1].n)return {value:"待确认",warning:"同时匹配多个分类，建议人工选择。"};return {value:scored[0].name,warning:""}}
function changelogOf(lines){let active=false,out=[];for(const x of lines){if(isSection(x)&&/(更新|changelog|what.?s new)/i.test(x)){active=true;continue}if(active&&isSection(x)&&!/(更新|changelog|what.?s new)/i.test(x))break;if(!active||promo.test(x)||/^https?:/i.test(x))continue;const s=clean(x);if(s.length<2)continue;const m=s.match(/^(新增|增加|加入|支持|添加|修复|解决|纠正|优化|改进|提升|移除|删除|取消|适配|兼容)\s*[:：-]?\s*(.*)$/);out.push({type:m?m[1]:"",text:m&&m[2]?m[2]:s})}if(!out.length)for(const x of lines){const m=clean(x).match(/^(新增|增加|加入|支持|添加|修复|解决|纠正|优化|改进|提升|移除|删除|取消|适配|兼容)\s*[:：-]\s*(.+)$/);if(m&&!promo.test(x))out.push({type:m[1],text:m[2]})}return out}
function parseOne(lines,allUrls){const useful=lines.filter(x=>!promo.test(x)&&!/^https?:/i.test(x));const t=useful.map(x=>label(x,"title")).find(Boolean);const title=clean(t?t[1]:(useful.map(x=>({x,s:titleScore(x)})).sort((a,b)=>b.s-a.s)[0]?.s>0?useful.map(x=>({x,s:titleScore(x)})).sort((a,b)=>b.s-a.s)[0].x:"")).replace(/^\*\*|\*\*$/g,"").replace(/\s+v?\d+(?:\.\d+){1,4}(?:[-+][\w.-]+)?$/i,"").slice(0,120);const date=dateOf(useful),version=versionOf(useful,title),pl=useful.map(x=>label(x,"platform")).find(Boolean),platformText=pl?pl[1]:useful.join(" "),foundPlatforms=platforms.filter(([,re])=>re.test(platformText)).map(x=>x[0]),cat=categoryOf(useful,title),dev=useful.map(x=>label(x,"developer")).find(Boolean),changes=changelogOf(useful);const intro=useful.filter(x=>!Object.values(labels).some(re=>re.test(x))&&!isSection(x)&&x!==title&&!isHeading(x)&&!changes.some(c=>c.text===x)&&! /^(新增|增加|加入|支持|添加|修复|解决|纠正|优化|改进|提升|移除|删除|取消|适配|兼容)/.test(x)).slice(0,5).join("\n");const update=changes.map(c=>(c.type?"["+c.type+"] ":"")+c.text).join("\n");const parts=[];if(dev)parts.push("开发者："+clean(dev[1]));if(intro)parts.push("资源介绍\n"+intro);if(version)parts.push("版本："+version);if(foundPlatforms.length)parts.push("适用平台："+foundPlatforms.join("、"));if(update)parts.push("更新内容\n"+update);const warnings=[];if(!title)warnings.push("未能可靠识别名称");if(!version)warnings.push("未识别明确版本");if(date.warning)warnings.push(date.warning);if(cat.warning)warnings.push(cat.warning);if(!foundPlatforms.length)warnings.push("未识别明确适用平台");const score=(title?35:0)+(version?15:0)+(date.value?10:0)+(foundPlatforms.length?15:0)+(intro?15:0)+(changes.length?10:0);return {title,category:cat.value,version,resource_date:date.value,platforms:foundPlatforms,developer:dev?clean(dev[1]):"",summary:[intro.split("\n").slice(0,2).join(" "),foundPlatforms.length?"适用平台："+foundPlatforms.join("、"):""].filter(Boolean).join("\n").slice(0,500),content:parts.join("\n\n").slice(0,20000),links:allUrls.map(url=>({url,type:"待确认"})),warnings,confidence:score,date_warning:date.warning}}
function parse(raw){const lines=String(raw||"").replace(/\r/g,"").replace(/[\u200B-\u200D\uFEFF]/g,"").split("\n").map(clean).filter(Boolean),urls=urlsOf(raw);if(!lines.length)return {records:[],urls,source:"local-structured"};const records=split(lines).map(s=>parseOne(s,urls)).filter(x=>x.title||x.content);return {records,urls,source:"local-structured",message:records.length>1?"已拆分为多条资源，请逐条检查。":"识别完成，请检查不确定字段。"}}
w.ResourceRecognition={parse,extractUrls:urlsOf};
})(window);