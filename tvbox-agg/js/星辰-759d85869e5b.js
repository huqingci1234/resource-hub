var rule = {
    title: "星辰",
    host: "http://www.40yb.com",
    url: "/fyfilter/indexfypage.html[/fyfilter/index.html]",
    searchUrl: "/search.php#searchword=**;post",
    searchable: 2,
    quickSearch: 0,
    filterable: 1,
    headers: { "User-Agent": "UC_UA" },
    class_parse: ".stui-header__menu li:gt(0):lt(7);a&&Text;a&&href;.*/(.*?)/.*html",
    play_parse: true,
    lazy: "",
    limit: 6,
    "推荐": "ul.stui-vodlist.clearfix;li;a&&title;.lazyload&&data-original;.pic-text&&Text;a&&href",
    double: true,
    "一级": ".stui-vodlist li;a&&title;a&&data-original;.pic-text&&Text;a&&href",
    "二级": { title: "h1--span&&Text;.data--span:eq(0)&&Text", img: ".stui-content__thumb .lazyload&&data-original", desc: ".data:eq(0)&&Text;;;.data--span:eq(2)&&Text;.data--span:eq(1)&&Text", content: ".desc&&Text", tabs: ".stui-pannel__head h3", lists: ".stui-content__playlist:eq(#id) li" },
    "搜索": "ul.stui-vodlist__media:eq(0) li,ul.stui-vodlist:eq(0) li,#searchList li;a&&title;.lazyload&&data-original;.text-muted&&Text;a&&href;.text-muted:eq(-1)&&Text",
    filter_url: "{{fl.cateId}}",
    filter: {
        dianying: [
            {
                key: "cateId",
                name: "分类",
                value: [{ n: "全部", v: "dianying" }, { n: "动作片", v: "dongzuopian" }, { n: "爱情片", v: "aiqingpian" }, { n: "科幻片", v: "kehuanpian" }, { n: "恐怖片", v: "kongbupian" }, { n: "喜剧片", v: "xijupian" }, { n: "剧情片", v: "juqingpian" }]
            }
        ],
        dianshiju: [
            {
                key: "cateId",
                name: "分类",
                value: [{ n: "全部", v: "dianshiju" }, { n: "国产剧", v: "guochanju" }, { n: "港台剧", v: "tangtaiju" }, { n: "欧美剧", v: "oumeiju" }, { n: "日韩剧", v: "rihanju" }]
            }
        ]
    },
    filter_def: {
        dianying: { cateId: "dianying" },
        dianshiju: { cateId: "dianshiju" },
        zongyi: { cateId: "zongyi" },
        dongman: { cateId: "dongman" }
    }
};
