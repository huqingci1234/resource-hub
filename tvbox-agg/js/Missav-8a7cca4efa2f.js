var rule = {
    title: "Missav",
    host: "https://missav.ai",
    searchUrl: "/cn/search/**",
    url: "/cn/fyclass?page=fypage",
    headers: { "User-Agent": "MOBILE_UA" },
    timeout: 5000,
    class_name: "最近更新&新作上市&无码流出&SIRO&LUXU&GANA&PRESTIGE&S-CUTE&ARA&FC2&麻豆传媒&本月热门",
    class_url: "new&release&uncensored-leak&siro&luxu&gana&maan&scute&ara&fc2&madou&monthly-hot",
    limit: 5,
    play_parse: true,
    lazy: "",
    "一级": ".grid.grid-cols-2 div&&a;.lozad.w-full&&alt;.lozad.w-full&&data-src;.absolute.bottom-1&&Text;a&&href",
    "二级": "*",
    "搜索": ".grid.grid-cols-2 div&&a;.lozad.w-full&&alt;.lozad.w-full&&data-src;.absolute.bottom-1&&Text;a&&href",
    searchable: 1,
    quickSearch: 1,
    filterable: 0
};
