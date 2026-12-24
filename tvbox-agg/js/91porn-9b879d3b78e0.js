var rule = {
    title: "91porn",
    host: "https://91porn.com",
    url: "/v.php?fyclass&page=fypagefyfilter",
    headers: { "User-Agent": "PC_UA" },
    timeout: 15000,
    class_name: "最近更新&当前最热&本月最热&高清&长视频&超长&原创",
    class_url: "next=watch&category=top&category=hot&category=hd&category=long&category=longer&category=ori",
    limit: 24,
    play_parse: true,
    searchable: 1,
    quickSearch: 1,
    filterable: 1,
    filter_url: "&sort={{fl.sort or \"\"}}",
    filter: {
        "next=watch": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ],
        "category=top": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ],
        "category=hot": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ],
        "category=hd": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ],
        "category=long": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ],
        "category=longer": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ],
        "category=ori": [
            {
                key: "sort",
                name: "排序",
                value: [{ n: "默认", v: "" }, { n: "评论最多", v: "comment" }, { n: "时长最长", v: "duration" }, { n: "收藏最多", v: "favorite" }, { n: "播放最多", v: "viewnum" }]
            }
        ]
    },
    "一级": "article.vitem;bdi&&Text;.thumb-overlay img&&src;.duration&&Text;a&&href",
    "搜索": "div.well.well-sm;.video-title&&Text;.thumb-overlay img&&src;.duration&&Text;a&&href",
    searchUrl: "/search_result.php?search_id=**&search_type=search_videos&page=fypage&viewtype=basic",
    "二级": "js:\n        let html = request(input);\n        let name = pdfh(html, 'h4.login_register_header&&Text') || '';\n        let pic = (html.match(/poster=\"([^\"]+)\"/) || [])[1] || '';\n        let src = '';\n        let m = html.match(/strencode2\\(\"([^\"]+)\"\\)/);\n        if (m) {\n            try {\n                let s = m[1].replace(/\\%([0-9A-Fa-f]{2})/g, function (a, b) { return String.fromCharCode(parseInt(b, 16)); });\n                let u = s.match(/src='([^']+)'/);\n                if (u) src = u[1];\n            } catch (e) {\n            }\n        }\n        if (!src) {\n            let u = html.match(/<source[^>]+src=\"([^\"]+)\"/);\n            if (u) src = u[1];\n        }\n        VOD = {\n            vod_name: name,\n            vod_pic: pic,\n            vod_content: '',\n            vod_play_from: '91porn',\n            vod_play_url: '正片$' + src\n        };\n    "
};
