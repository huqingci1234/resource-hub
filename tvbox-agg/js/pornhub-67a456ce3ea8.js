var rule = {
    title: "Pornhub",
    host: "https://www.pornhub.com",
    url: "fyclass&page=fypagefyfilter",
    headers: { "User-Agent": "PC_UA" },
    timeout: 20000,
    class_name: "最新&最热&评分最高&本月最热",
    class_url: "video?o=cm&video?o=mv&video?o=tr&video?o=hm",
    limit: 24,
    play_parse: true,
    searchable: 1,
    quickSearch: 1,
    filterable: 1,
    filter_url: "&{{fl.hd or \"\"}}",
    filter: {
        "video?o=cm": [
            {
                key: "hd",
                name: "清晰度",
                value: [{ n: "全部", v: "" }, { n: "HD", v: "hd=1" }]
            }
        ],
        "video?o=mv": [
            {
                key: "hd",
                name: "清晰度",
                value: [{ n: "全部", v: "" }, { n: "HD", v: "hd=1" }]
            }
        ],
        "video?o=tr": [
            {
                key: "hd",
                name: "清晰度",
                value: [{ n: "全部", v: "" }, { n: "HD", v: "hd=1" }]
            }
        ],
        "video?o=hm": [
            {
                key: "hd",
                name: "清晰度",
                value: [{ n: "全部", v: "" }, { n: "HD", v: "hd=1" }]
            }
        ]
    },
    "一级": "li.pcVideoListItem;a.linkVideoThumb&&title;img&&src;.duration&&Text;a.linkVideoThumb&&href",
    "搜索": "li.pcVideoListItem;a.linkVideoThumb&&title;img&&src;.duration&&Text;a.linkVideoThumb&&href",
    searchUrl: "video/search?search=**&page=fypage",
    lazy: "js:\n        let html = request(input);\n        let src = '';\n        let og = html.match(/property=\"og:video(?::secure_url)?\"\\s+content=\"([^\"]+)\"/);\n        if (og) src = og[1].replace(/&amp;/g, '&');\n        if (!src) {\n            let m = html.match(/var flashvars_\\d+ = (\\{[\\s\\S]*?\\});/);\n            if (m) {\n                try {\n                    let d = JSON.parse(m[1]);\n                    let defs = d.mediaDefinitions || [];\n                    let hls = {};\n                    for (let i = 0; i < defs.length; i++) {\n                        let it = defs[i] || {};\n                        if (it.videoUrl && it.format == 'hls' && it.quality) hls[String(it.quality)] = it.videoUrl;\n                    }\n                    src = hls['720'] || hls['1080'] || hls['480'] || '';\n                } catch (e) {\n                }\n            }\n        }\n        input = {\n            url: src,\n            header: {\n                'Referer': 'https://www.pornhub.com/',\n                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0 Safari/537.36'\n            }\n        };\n    ",
    "二级": "js:\n        let html = request(input);\n        let name = pdfh(html, 'h1.title&&Text') || '';\n        let pic = (html.match(/property=\"og:image\"\\s+content=\"([^\"]+)\"/) || [])[1] || '';\n        VOD = {\n            vod_name: name,\n            vod_pic: pic,\n            vod_content: '',\n            vod_play_from: 'Pornhub',\n            vod_play_url: '正片$' + input\n        };\n    "
};
