(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  // 《蔚蓝灯塔与海边书店》 coastal-bookstore-23 — Kamakura x Mediterranean seaside town
  var ZONES = [
    { id: 'zone_village', name: '白石阶梯村落', icon: '🏡', desc: '白墙蓝门的阶梯民居、小钟楼、风车与柠檬树小广场', awakeDesc: '风车慢慢转起来，阳台三角梅在海风里轻轻摇晃！', threshold: 0.75 },
    { id: 'zone_bookstore', name: '海风书屋广场', icon: '📚', desc: '玻璃阳光书店、旧书摊、钢琴露台与贝壳明信片小铺', awakeDesc: '书店玻璃屋顶闪着阳光，钢琴露台飘出轻快的旋律！', threshold: 0.75 },
    { id: 'zone_cafe', name: '蓝鲸咖啡花园', icon: '☕', desc: '蓝白圆顶咖啡屋、海滨花房玻璃屋与柠檬橄榄小院', awakeDesc: '咖啡香随海风飘远，花房里的绣球全都开好了！', threshold: 0.75 },
    { id: 'zone_boardwalk', name: '海滨栈道骑行线', icon: '🚲', desc: '木质栈道、沿海骑行道、复古公交站与冰淇淋车', awakeDesc: '彩旗猎猎作响，冰淇淋车叮叮当当开张啦！', threshold: 0.75 },
    { id: 'zone_lighthouse', name: '礁石灯塔岬角', icon: '🗼', desc: '红白条纹灯塔、守塔人小屋、观景台与海岸黑松', awakeDesc: '灯塔亮起金色光束，缓缓扫过整片海湾！', threshold: 0.75 },
    { id: 'zone_harbor', name: '栈桥码头沙滩湾', icon: '⛵', desc: '木栈桥码头、停泊帆船、冲浪小屋与沙滩躺椅', awakeDesc: '帆船随浪轻摇，海鸥绕着栈桥盘旋鸣叫！', threshold: 0.75 }
  ];

  var SHEETS = [
    { id: 'sheet_1', index: 0, num: '01', shortName: '地标建筑', title: '第 1 张 PET · 海边书店、灯塔与地标建筑', wasteTint: 'rgba(160, 210, 240, 0.34)', sheetW: 660, sheetH: 1080 },
    { id: 'sheet_2', index: 1, num: '02', shortName: '招牌露台', title: '第 2 张 PET · 招牌、彩旗与露台生活', wasteTint: 'rgba(255, 226, 150, 0.33)', sheetW: 660, sheetH: 1020 },
    { id: 'sheet_3', index: 2, num: '03', shortName: '海滨设施', title: '第 3 张 PET · 码头、沙滩与海滨设施', wasteTint: 'rgba(150, 222, 210, 0.33)', sheetW: 660, sheetH: 1020 },
    { id: 'sheet_4', index: 3, num: '04', shortName: '花木绿植', title: '第 4 张 PET · 棕榈、柠檬树与绣球花丛', wasteTint: 'rgba(176, 222, 170, 0.32)', sheetW: 660, sheetH: 1020 },
    { id: 'sheet_5', index: 4, num: '05', shortName: '居民海猫', title: '第 5 张 PET · 海边居民与 8 只海风猫', wasteTint: 'rgba(196, 200, 245, 0.32)', sheetW: 660, sheetH: 960 }
  ];

  // zBase: 10 = ground decks/reefs, 20 = buildings, 30 = roof decks, 40 = signs/balconies,
  //        50 = boats/vehicles/props, 60 = trees/small props, 70 = residents & cats
  var STICKERS = [
    // ==================== SHEET 1 (20): LANDMARKS (wall-to-wall coastal terrace interlock!) ====================
    { id: 'bldg_bookstore', name: '玻璃阳光海边书店「海风书屋」', sheet: 0, zoneId: 'zone_bookstore', w: 260, h: 280, worldScale: 1.22, targetX: 576, targetY: 300, zBase: 20, tolRadius: 88, isLarge: true, renderKey: 'bldg_bookstore', animType: 'glass_sparkle', nightGlow: { r: 130, oy: 30, col: 'rgba(255, 222, 150, 0.42)' } },
    { id: 'bldg_lighthouse', name: '红白条纹礁石灯塔', sheet: 0, zoneId: 'zone_lighthouse', w: 150, h: 340, worldScale: 1.16, targetX: 1010, targetY: 868, zBase: 22, tolRadius: 82, isLarge: true, renderKey: 'bldg_lighthouse', animType: 'lighthouse_beam', toySound: 'chime', nightGlow: { r: 90, oy: -128, col: 'rgba(255, 230, 140, 0.5)' } },
    { id: 'bldg_cafe_dome', name: '蓝白圆顶海景咖啡屋「蓝鲸咖啡」', sheet: 0, zoneId: 'zone_cafe', w: 240, h: 260, worldScale: 1.22, targetX: 912, targetY: 232, zBase: 20, tolRadius: 86, isLarge: true, renderKey: 'bldg_cafe_dome', animType: 'steam', nightGlow: { r: 115, oy: 30 } },
    { id: 'bldg_house_blue_1', name: '阶梯白墙蓝门民居（上）', sheet: 0, zoneId: 'zone_village', w: 190, h: 210, worldScale: 1.22, targetX: 156, targetY: 168, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_house_blue_1', nightGlow: { r: 90, oy: 20 } },
    { id: 'bldg_house_blue_2', name: '阶梯白墙蓝门民居（中）', sheet: 0, zoneId: 'zone_village', w: 180, h: 200, worldScale: 1.22, targetX: 292, targetY: 376, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_house_blue_2', nightGlow: { r: 88, oy: 20 } },
    { id: 'bldg_house_arch', name: '白墙拱门蓝窗民居（下）', sheet: 0, zoneId: 'zone_village', w: 186, h: 196, worldScale: 1.22, targetX: 152, targetY: 564, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_house_arch', nightGlow: { r: 88, oy: 20 } },
    { id: 'bldg_greenhouse', name: '海滨花房玻璃屋', sheet: 0, zoneId: 'zone_cafe', w: 200, h: 190, worldScale: 1.18, targetX: 1046, targetY: 446, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_greenhouse', animType: 'glass_sparkle', nightGlow: { r: 95, oy: 16, col: 'rgba(200, 255, 210, 0.36)' } },
    { id: 'bldg_shell_shop', name: '贝壳与明信片小铺', sheet: 0, zoneId: 'zone_bookstore', w: 170, h: 180, worldScale: 1.22, targetX: 732, targetY: 552, zBase: 20, tolRadius: 74, isLarge: true, renderKey: 'bldg_shell_shop', nightGlow: { r: 85, oy: 18 } },
    { id: 'bldg_surf_hut', name: '冲浪板租赁木屋', sheet: 0, zoneId: 'zone_harbor', w: 180, h: 180, worldScale: 1.20, targetX: 262, targetY: 1168, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_surf_hut', nightGlow: { r: 85, oy: 18 } },
    { id: 'bldg_bus_stop', name: '复古沿海公交站亭', sheet: 0, zoneId: 'zone_boardwalk', w: 160, h: 150, worldScale: 1.16, targetX: 440, targetY: 858, zBase: 24, tolRadius: 70, isLarge: true, renderKey: 'bldg_bus_stop', nightGlow: { r: 70, oy: 0 } },
    { id: 'pier_main', name: '木质栈桥码头', sheet: 0, zoneId: 'zone_harbor', w: 280, h: 170, worldScale: 1.20, targetX: 690, targetY: 1120, zBase: 10, tolRadius: 88, isLarge: true, renderKey: 'pier_main' },
    { id: 'rock_reef', name: '礁石岬角群', sheet: 0, zoneId: 'zone_lighthouse', w: 260, h: 150, worldScale: 1.18, targetX: 1020, targetY: 1090, zBase: 10, tolRadius: 86, isLarge: true, renderKey: 'rock_reef', animType: 'wave_splash' },
    { id: 'deck_viewpoint', name: '岬角木质观景台', sheet: 0, zoneId: 'zone_lighthouse', w: 200, h: 120, worldScale: 1.18, targetX: 928, targetY: 1108, zBase: 12, tolRadius: 74, isLarge: true, renderKey: 'deck_viewpoint' },
    { id: 'kiosk_dessert', name: '海盐甜品亭', sheet: 0, zoneId: 'zone_boardwalk', w: 140, h: 150, worldScale: 1.18, targetX: 630, targetY: 770, zBase: 24, tolRadius: 70, isLarge: true, renderKey: 'kiosk_dessert', nightGlow: { r: 72, oy: 10, col: 'rgba(255, 205, 220, 0.4)' } },
    { id: 'van_icecream', name: '手工冰淇淋车', sheet: 0, zoneId: 'zone_boardwalk', w: 170, h: 130, worldScale: 1.16, targetX: 800, targetY: 730, zBase: 52, tolRadius: 70, isLarge: true, renderKey: 'van_icecream', toySound: 'chime', nightGlow: { r: 70, oy: 0, col: 'rgba(255, 236, 170, 0.4)' } },
    { id: 'plaza_steps', name: '白石台阶广场地台', sheet: 0, zoneId: 'zone_village', w: 230, h: 130, worldScale: 1.22, targetX: 300, targetY: 716, zBase: 10, tolRadius: 82, isLarge: true, renderKey: 'plaza_steps' },
    { id: 'bldg_windmill', name: '海风旋转白风车', sheet: 0, zoneId: 'zone_village', w: 130, h: 200, worldScale: 1.18, targetX: 110, targetY: 798, zBase: 22, tolRadius: 70, isLarge: true, renderKey: 'bldg_windmill', animType: 'windmill' },
    { id: 'bldg_boathouse', name: '蓝顶渔人船屋', sheet: 0, zoneId: 'zone_harbor', w: 170, h: 160, worldScale: 1.20, targetX: 452, targetY: 1062, zBase: 20, tolRadius: 74, isLarge: true, renderKey: 'bldg_boathouse', nightGlow: { r: 80, oy: 14 } },
    { id: 'bldg_bell_tower', name: '白石小钟楼', sheet: 0, zoneId: 'zone_village', w: 120, h: 230, worldScale: 1.18, targetX: 338, targetY: 164, zBase: 20, tolRadius: 70, isLarge: true, renderKey: 'bldg_bell_tower', toySound: 'chime', nightGlow: { r: 70, oy: -50 } },
    { id: 'boardwalk_arch', name: '「海风栈道」木拱门', sheet: 0, zoneId: 'zone_boardwalk', w: 160, h: 150, worldScale: 1.16, targetX: 136, targetY: 1060, zBase: 46, tolRadius: 70, isLarge: true, renderKey: 'boardwalk_arch' },

    // ==================== SHEET 2 (20): SIGNS, PENNANTS & TERRACES ====================
    { id: 'sign_bookstore', name: '「海风书屋」木刻招牌', sheet: 1, zoneId: 'zone_bookstore', w: 140, h: 70, targetX: 540, targetY: 330, zBase: 42, tolRadius: 62, renderKey: 'sign_bookstore', nightGlow: { r: 60, col: 'rgba(255, 220, 150, 0.4)' } },
    { id: 'sign_cafe', name: '「蓝鲸咖啡」鲸鱼招牌', sheet: 1, zoneId: 'zone_cafe', w: 130, h: 80, targetX: 900, targetY: 300, zBase: 42, tolRadius: 62, renderKey: 'sign_cafe', nightGlow: { r: 60, col: 'rgba(170, 220, 255, 0.42)' } },
    { id: 'loft_reading', name: '书店屋顶阅读露台', sheet: 1, zoneId: 'zone_bookstore', w: 130, h: 90, targetX: 600, targetY: 180, zBase: 32, tolRadius: 62, renderKey: 'loft_reading' },
    { id: 'terrace_piano', name: '海景钢琴露台', sheet: 1, zoneId: 'zone_bookstore', w: 130, h: 110, targetX: 450, targetY: 520, zBase: 50, tolRadius: 64, renderKey: 'terrace_piano', animType: 'music_notes', toySound: 'chime' },
    { id: 'cafe_tables', name: '蓝白遮阳伞咖啡桌', sheet: 1, zoneId: 'zone_cafe', w: 140, h: 110, targetX: 850, targetY: 440, zBase: 52, tolRadius: 64, renderKey: 'cafe_tables', animType: 'steam' },
    { id: 'awning_shell', name: '贝壳铺蓝白条纹雨棚', sheet: 1, zoneId: 'zone_bookstore', w: 120, h: 64, targetX: 720, targetY: 590, zBase: 42, tolRadius: 60, renderKey: 'awning_shell' },
    { id: 'balcony_bougainvillea', name: '民居阳台三角梅花架', sheet: 1, zoneId: 'zone_village', w: 110, h: 80, targetX: 170, targetY: 150, zBase: 40, tolRadius: 60, renderKey: 'balcony_bougainvillea', liveSway: 0.02 },
    { id: 'balcony_laundry', name: '白墙阳台蓝白条纹晾布', sheet: 1, zoneId: 'zone_village', w: 110, h: 80, targetX: 300, targetY: 340, zBase: 40, tolRadius: 60, renderKey: 'balcony_laundry', liveSway: 0.035 },
    { id: 'sign_surf', name: '「SURF」冲浪板招牌', sheet: 1, zoneId: 'zone_harbor', w: 120, h: 64, targetX: 260, targetY: 1100, zBase: 42, tolRadius: 60, renderKey: 'sign_surf' },
    { id: 'sign_bus', name: '「海岸线 23路」公交站牌', sheet: 1, zoneId: 'zone_boardwalk', w: 56, h: 110, targetX: 520, targetY: 840, zBase: 56, tolRadius: 58, renderKey: 'sign_bus' },
    { id: 'pennants_boardwalk', name: '栈道彩色三角庆典彩旗', sheet: 1, zoneId: 'zone_boardwalk', w: 200, h: 80, targetX: 690, targetY: 690, zBase: 48, tolRadius: 70, renderKey: 'pennants_boardwalk', animType: 'pennant', liveSway: 0.02 },
    { id: 'pennants_pier', name: '码头三角彩旗串', sheet: 1, zoneId: 'zone_harbor', w: 180, h: 70, targetX: 700, targetY: 1050, zBase: 48, tolRadius: 68, renderKey: 'pennants_pier', animType: 'pennant', liveSway: 0.02 },
    { id: 'sign_icecream', name: '巨型甜筒立牌', sheet: 1, zoneId: 'zone_boardwalk', w: 60, h: 90, targetX: 700, targetY: 790, zBase: 56, tolRadius: 58, renderKey: 'sign_icecream' },
    { id: 'menu_board', name: '咖啡黑板手写菜单', sheet: 1, zoneId: 'zone_cafe', w: 60, h: 80, targetX: 780, targetY: 400, zBase: 56, tolRadius: 58, renderKey: 'menu_board' },
    { id: 'flowerbox_window', name: '蓝窗台红天竺葵花箱', sheet: 1, zoneId: 'zone_village', w: 90, h: 60, targetX: 120, targetY: 545, zBase: 40, tolRadius: 58, renderKey: 'flowerbox_window' },
    { id: 'lighthouse_keeper_hut', name: '灯塔守望人小屋', sheet: 1, zoneId: 'zone_lighthouse', w: 120, h: 110, targetX: 1100, targetY: 840, zBase: 20, tolRadius: 62, renderKey: 'lighthouse_keeper_hut', nightGlow: { r: 62, oy: 10 } },
    { id: 'sign_postcard', name: '明信片旋转架', sheet: 1, zoneId: 'zone_bookstore', w: 70, h: 100, targetX: 640, targetY: 640, zBase: 56, tolRadius: 58, renderKey: 'sign_postcard' },
    { id: 'roof_weathervane', name: '圆顶海鸥风向标', sheet: 1, zoneId: 'zone_cafe', w: 60, h: 90, targetX: 950, targetY: 95, zBase: 44, tolRadius: 58, renderKey: 'roof_weathervane', liveSway: 0.03 },
    { id: 'sign_harbor', name: '「NO.23 栈桥」码头木牌', sheet: 1, zoneId: 'zone_harbor', w: 70, h: 90, targetX: 580, targetY: 1050, zBase: 56, tolRadius: 58, renderKey: 'sign_harbor' },
    { id: 'stair_rail_flowers', name: '阶梯扶手蓝色花盆', sheet: 1, zoneId: 'zone_village', w: 120, h: 80, targetX: 330, targetY: 680, zBase: 40, tolRadius: 60, renderKey: 'stair_rail_flowers' },

    // ==================== SHEET 3 (20): SEASIDE FACILITIES ====================
    { id: 'prop_anchor', name: '船锚与救生圈', sheet: 2, zoneId: 'zone_harbor', w: 90, h: 90, targetX: 600, targetY: 1180, zBase: 56, tolRadius: 60, renderKey: 'prop_anchor' },
    { id: 'prop_lifeguard_tower', name: '红白救生员瞭望椅', sheet: 2, zoneId: 'zone_harbor', w: 110, h: 160, targetX: 100, targetY: 1450, zBase: 54, tolRadius: 66, renderKey: 'prop_lifeguard_tower' },
    { id: 'prop_beach_chairs', name: '遮阳条纹躺椅组', sheet: 2, zoneId: 'zone_harbor', w: 150, h: 100, targetX: 150, targetY: 1300, zBase: 52, tolRadius: 66, renderKey: 'prop_beach_chairs' },
    { id: 'prop_parasol', name: '条纹沙滩遮阳伞', sheet: 2, zoneId: 'zone_harbor', w: 110, h: 130, targetX: 260, targetY: 1320, zBase: 58, tolRadius: 62, renderKey: 'prop_parasol', liveSway: 0.015 },
    { id: 'prop_telescope', name: '观海投币望远镜', sheet: 2, zoneId: 'zone_lighthouse', w: 60, h: 90, targetX: 880, targetY: 1060, zBase: 58, tolRadius: 58, renderKey: 'prop_telescope', toySound: 'chime' },
    { id: 'prop_postbox', name: '复古海滨红邮筒', sheet: 2, zoneId: 'zone_boardwalk', w: 60, h: 90, targetX: 950, targetY: 615, zBase: 56, tolRadius: 58, renderKey: 'prop_postbox' },
    { id: 'prop_bollards', name: '木帆船停泊桩', sheet: 2, zoneId: 'zone_harbor', w: 90, h: 64, targetX: 760, targetY: 1150, zBase: 55, tolRadius: 58, renderKey: 'prop_bollards' },
    { id: 'prop_bottle_crate', name: '漂流瓶木箱', sheet: 2, zoneId: 'zone_harbor', w: 76, h: 64, targetX: 520, targetY: 1180, zBase: 56, tolRadius: 58, renderKey: 'prop_bottle_crate' },
    { id: 'prop_book_stall', name: '堆叠旧书摊', sheet: 2, zoneId: 'zone_bookstore', w: 120, h: 90, targetX: 470, targetY: 650, zBase: 54, tolRadius: 62, renderKey: 'prop_book_stall' },
    { id: 'prop_bike_rack', name: '海边单车停靠架', sheet: 2, zoneId: 'zone_boardwalk', w: 110, h: 80, targetX: 1010, targetY: 580, zBase: 54, tolRadius: 60, renderKey: 'prop_bike_rack' },
    { id: 'boat_sailboat', name: '停泊白帆木船', sheet: 2, zoneId: 'zone_harbor', w: 150, h: 170, targetX: 840, targetY: 1290, zBase: 50, tolRadius: 70, renderKey: 'boat_sailboat', animType: 'boat_bob' },
    { id: 'boat_rowboat', name: '薄荷绿小划艇', sheet: 2, zoneId: 'zone_harbor', w: 120, h: 70, targetX: 600, targetY: 1300, zBase: 50, tolRadius: 62, renderKey: 'boat_rowboat', animType: 'boat_bob' },
    { id: 'prop_surfboard_rack', name: '彩色冲浪板竖架', sheet: 2, zoneId: 'zone_harbor', w: 100, h: 110, targetX: 370, targetY: 1180, zBase: 56, tolRadius: 60, renderKey: 'prop_surfboard_rack' },
    { id: 'prop_bench_sea', name: '观海木长椅', sheet: 2, zoneId: 'zone_boardwalk', w: 110, h: 80, targetX: 580, targetY: 890, zBase: 52, tolRadius: 60, renderKey: 'prop_bench_sea' },
    { id: 'prop_streetlamp', name: '海滨铸铁路灯', sheet: 2, zoneId: 'zone_boardwalk', w: 60, h: 150, targetX: 320, targetY: 900, zBase: 58, tolRadius: 60, renderKey: 'prop_streetlamp', nightGlow: { r: 80, oy: -48, col: 'rgba(255, 232, 150, 0.48)' } },
    { id: 'prop_streetlamp_2', name: '栈道船灯灯柱', sheet: 2, zoneId: 'zone_boardwalk', w: 60, h: 150, targetX: 880, targetY: 650, zBase: 58, tolRadius: 60, renderKey: 'prop_streetlamp_2', nightGlow: { r: 80, oy: -48, col: 'rgba(255, 232, 150, 0.48)' } },
    { id: 'prop_buoy', name: '红白航标浮标', sheet: 2, zoneId: 'zone_lighthouse', w: 60, h: 84, targetX: 1080, targetY: 1300, zBase: 50, tolRadius: 58, renderKey: 'prop_buoy', animType: 'boat_bob' },
    { id: 'prop_fishing_net', name: '晒渔网木架', sheet: 2, zoneId: 'zone_harbor', w: 120, h: 100, targetX: 380, targetY: 1030, zBase: 54, tolRadius: 62, renderKey: 'prop_fishing_net', liveSway: 0.015 },
    { id: 'prop_crab_bucket', name: '小螃蟹桶与沙滩玩具', sheet: 2, zoneId: 'zone_harbor', w: 76, h: 62, targetX: 220, targetY: 1500, zBase: 58, tolRadius: 58, renderKey: 'prop_crab_bucket' },
    { id: 'prop_sandcastle', name: '插小旗的沙堡', sheet: 2, zoneId: 'zone_harbor', w: 90, h: 74, targetX: 300, targetY: 1440, zBase: 56, tolRadius: 58, renderKey: 'prop_sandcastle' },

    // ==================== SHEET 4 (20): GREENERY ====================
    { id: 'tree_palm_1', name: '栈道边高棕榈树', sheet: 3, zoneId: 'zone_boardwalk', w: 120, h: 170, targetX: 1110, targetY: 600, zBase: 60, tolRadius: 64, renderKey: 'tree_palm_1', animType: 'palm_sway', liveSway: 0.02 },
    { id: 'tree_palm_2', name: '沙滩双子棕榈树', sheet: 3, zoneId: 'zone_harbor', w: 120, h: 170, targetX: 500, targetY: 960, zBase: 60, tolRadius: 64, renderKey: 'tree_palm_2', animType: 'palm_sway', liveSway: 0.02 },
    { id: 'tree_palm_3', name: '岬角迎风棕榈树', sheet: 3, zoneId: 'zone_lighthouse', w: 120, h: 170, targetX: 1110, targetY: 990, zBase: 60, tolRadius: 64, renderKey: 'tree_palm_3', animType: 'palm_sway', liveSway: 0.02 },
    { id: 'tree_lemon_1', name: '咖啡小院柠檬树', sheet: 3, zoneId: 'zone_cafe', w: 110, h: 130, targetX: 1100, targetY: 170, zBase: 60, tolRadius: 62, renderKey: 'tree_lemon_1', animType: 'leaf_sway', liveSway: 0.02 },
    { id: 'tree_lemon_2', name: '广场老柠檬树', sheet: 3, zoneId: 'zone_village', w: 110, h: 130, targetX: 400, targetY: 560, zBase: 60, tolRadius: 62, renderKey: 'tree_lemon_2', animType: 'leaf_sway', liveSway: 0.02 },
    { id: 'bush_hydrangea_1', name: '蓝绣球花丛（村口）', sheet: 3, zoneId: 'zone_village', w: 90, h: 70, targetX: 220, targetY: 470, zBase: 58, tolRadius: 58, renderKey: 'bush_hydrangea_1' },
    { id: 'bush_hydrangea_2', name: '蓝绣球花丛（书店前）', sheet: 3, zoneId: 'zone_bookstore', w: 90, h: 70, targetX: 420, targetY: 430, zBase: 58, tolRadius: 58, renderKey: 'bush_hydrangea_2' },
    { id: 'bush_hydrangea_3', name: '紫粉绣球花丛（阶梯）', sheet: 3, zoneId: 'zone_village', w: 90, h: 70, targetX: 230, targetY: 820, zBase: 58, tolRadius: 58, renderKey: 'bush_hydrangea_3' },
    { id: 'tree_olive', name: '银绿橄榄树', sheet: 3, zoneId: 'zone_cafe', w: 110, h: 130, targetX: 790, targetY: 150, zBase: 60, tolRadius: 62, renderKey: 'tree_olive', liveSway: 0.02 },
    { id: 'tree_pine_sea', name: '海岸迎风黑松', sheet: 3, zoneId: 'zone_lighthouse', w: 110, h: 130, targetX: 1100, targetY: 730, zBase: 60, tolRadius: 62, renderKey: 'tree_pine_sea', liveSway: 0.015 },
    { id: 'bush_lavender', name: '薰衣草长花槽', sheet: 3, zoneId: 'zone_cafe', w: 120, h: 60, targetX: 1080, targetY: 300, zBase: 58, tolRadius: 58, renderKey: 'bush_lavender' },
    { id: 'pot_cactus', name: '书店门口仙人掌陶盆', sheet: 3, zoneId: 'zone_bookstore', w: 60, h: 70, targetX: 700, targetY: 440, zBase: 58, tolRadius: 56, renderKey: 'pot_cactus' },
    { id: 'flower_cart', name: '小木轮鲜花推车', sheet: 3, zoneId: 'zone_bookstore', w: 100, h: 90, targetX: 530, targetY: 720, zBase: 56, tolRadius: 60, renderKey: 'flower_cart' },
    { id: 'grass_dune', name: '沙丘芒草丛', sheet: 3, zoneId: 'zone_harbor', w: 90, h: 60, targetX: 90, targetY: 1200, zBase: 56, tolRadius: 58, renderKey: 'grass_dune', liveSway: 0.03 },
    { id: 'grass_dune_2', name: '岬角海边芒草', sheet: 3, zoneId: 'zone_lighthouse', w: 80, h: 56, targetX: 900, targetY: 990, zBase: 56, tolRadius: 58, renderKey: 'grass_dune_2', liveSway: 0.03 },
    { id: 'rock_small', name: '海边鹅卵石堆', sheet: 3, zoneId: 'zone_harbor', w: 90, h: 60, targetX: 470, targetY: 1380, zBase: 52, tolRadius: 58, renderKey: 'rock_small' },
    { id: 'shell_cluster', name: '贝壳与小海星', sheet: 3, zoneId: 'zone_harbor', w: 90, h: 52, targetX: 380, targetY: 1545, zBase: 52, tolRadius: 58, renderKey: 'shell_cluster' },
    { id: 'seagull_post', name: '木桩上的小海鸥', sheet: 3, zoneId: 'zone_harbor', w: 60, h: 90, targetX: 860, targetY: 1190, zBase: 62, tolRadius: 58, renderKey: 'seagull_post' },
    { id: 'tree_cypress', name: '地中海柏树', sheet: 3, zoneId: 'zone_village', w: 70, h: 140, targetX: 75, targetY: 380, zBase: 60, tolRadius: 58, renderKey: 'tree_cypress', liveSway: 0.012 },
    { id: 'pot_succulent_stairs', name: '台阶多肉小盆栽', sheet: 3, zoneId: 'zone_village', w: 80, h: 60, targetX: 380, targetY: 760, zBase: 58, tolRadius: 56, renderKey: 'pot_succulent_stairs' },

    // ==================== SHEET 5 (20): RESIDENTS & 8 COASTAL CATS ====================
    { id: 'cat_cow_window', name: '趴书店橱窗晒太阳的奶牛猫', sheet: 4, zoneId: 'zone_bookstore', w: 84, h: 62, targetX: 640, targetY: 400, zBase: 72, tolRadius: 58, renderKey: 'cat_cow_window', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'cat_orange_steps', name: '灯塔石阶打盹的橘猫', sheet: 4, zoneId: 'zone_lighthouse', w: 80, h: 60, targetX: 960, targetY: 1030, zBase: 74, tolRadius: 58, renderKey: 'cat_orange_steps', isCat: true, animType: 'cat_zzz', toySound: 'cat' },
    { id: 'cat_grey_pier', name: '码头盯海鱼的灰狸花猫', sheet: 4, zoneId: 'zone_harbor', w: 66, h: 70, targetX: 800, targetY: 1170, zBase: 72, tolRadius: 58, renderKey: 'cat_grey_pier', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'cat_white_cafe', name: '咖啡桌旁讨奶泡的白猫', sheet: 4, zoneId: 'zone_cafe', w: 66, h: 70, targetX: 890, targetY: 470, zBase: 72, tolRadius: 58, renderKey: 'cat_white_cafe', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'cat_calico_lemon', name: '柠檬树下的三花猫', sheet: 4, zoneId: 'zone_village', w: 66, h: 70, targetX: 410, targetY: 615, zBase: 72, tolRadius: 58, renderKey: 'cat_calico_lemon', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'cat_siamese_chair', name: '躺椅上戴墨镜的暹罗猫', sheet: 4, zoneId: 'zone_harbor', w: 80, h: 60, targetX: 130, targetY: 1290, zBase: 74, tolRadius: 58, renderKey: 'cat_siamese_chair', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'cat_black_postbox', name: '邮筒顶上的小黑猫', sheet: 4, zoneId: 'zone_boardwalk', w: 62, h: 66, targetX: 950, targetY: 568, zBase: 74, tolRadius: 56, renderKey: 'cat_black_postbox', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'cat_yellow_boat', name: '帆船船头的小黄猫', sheet: 4, zoneId: 'zone_harbor', w: 62, h: 66, targetX: 800, targetY: 1265, zBase: 74, tolRadius: 56, renderKey: 'cat_yellow_boat', isCat: true, animType: 'cat_tail', toySound: 'cat' },
    { id: 'char_girl_book', name: '抱书看海的女孩', sheet: 4, zoneId: 'zone_boardwalk', w: 70, h: 90, targetX: 600, targetY: 870, zBase: 70, tolRadius: 60, renderKey: 'char_girl_book' },
    { id: 'char_painter', name: '写生画家与画架', sheet: 4, zoneId: 'zone_lighthouse', w: 96, h: 96, targetX: 960, targetY: 1110, zBase: 70, tolRadius: 62, renderKey: 'char_painter' },
    { id: 'char_surfer_boy', name: '抱冲浪板的少年', sheet: 4, zoneId: 'zone_harbor', w: 76, h: 100, targetX: 420, targetY: 1240, zBase: 70, tolRadius: 60, renderKey: 'char_surfer_boy' },
    { id: 'char_gelato_lady', name: '卖意式冰淇淋的阿姨', sheet: 4, zoneId: 'zone_boardwalk', w: 76, h: 92, targetX: 870, targetY: 765, zBase: 70, tolRadius: 60, renderKey: 'char_gelato_lady' },
    { id: 'char_grandpa_fishing', name: '码头垂钓的老爷爷', sheet: 4, zoneId: 'zone_harbor', w: 96, h: 96, targetX: 720, targetY: 1165, zBase: 70, tolRadius: 62, renderKey: 'char_grandpa_fishing' },
    { id: 'char_couple_bike', name: '推单车沿海漫步的情侣', sheet: 4, zoneId: 'zone_boardwalk', w: 116, h: 92, targetX: 330, targetY: 990, zBase: 70, tolRadius: 64, renderKey: 'char_couple_bike' },
    { id: 'char_kid_waves', name: '追海浪的小孩', sheet: 4, zoneId: 'zone_harbor', w: 70, h: 82, targetX: 400, targetY: 1420, zBase: 72, tolRadius: 58, renderKey: 'char_kid_waves', liveSway: 0.03 },
    { id: 'char_bookseller', name: '整理新书的书店店主', sheet: 4, zoneId: 'zone_bookstore', w: 76, h: 92, targetX: 510, targetY: 470, zBase: 70, tolRadius: 60, renderKey: 'char_bookseller' },
    { id: 'char_barista', name: '端拿铁的蓝鲸咖啡师', sheet: 4, zoneId: 'zone_cafe', w: 70, h: 90, targetX: 800, targetY: 330, zBase: 70, tolRadius: 60, renderKey: 'char_barista' },
    { id: 'char_postman', name: '骑车送信的邮递员', sheet: 4, zoneId: 'zone_village', w: 92, h: 92, targetX: 250, targetY: 960, zBase: 70, tolRadius: 62, renderKey: 'char_postman' },
    { id: 'char_lighthouse_keeper', name: '提油灯的守塔老人', sheet: 4, zoneId: 'zone_lighthouse', w: 72, h: 92, targetX: 1060, targetY: 1000, zBase: 70, tolRadius: 60, renderKey: 'char_lighthouse_keeper' },
    { id: 'char_dog_beach', name: '沙滩奔跑的小金毛', sheet: 4, zoneId: 'zone_harbor', w: 84, h: 66, targetX: 340, targetY: 1520, zBase: 72, tolRadius: 58, renderKey: 'char_dog_beach', toySound: 'dog', liveSway: 0.03 }
  ];

  var STORY_CHAINS = [
    {
      id: 'coast_story_book_sea',
      title: '海风吹翻第 23 页',
      icon: '📖',
      desc: '抱书看海的女孩在玻璃海风书屋旁找到一本带着海盐味的旧诗集！',
      hint: '把「抱书看海的女孩」贴在「玻璃阳光海边书店」附近',
      type: 'proximity',
      params: { stickerA: 'char_girl_book', stickerB: 'bldg_bookstore', maxDist: 420 }
    },
    {
      id: 'coast_story_painter_lighthouse',
      title: '画布里的红白灯塔',
      icon: '🎨',
      desc: '写生画家支起画架，把阳光与海浪里的礁石灯塔收入水彩画框！',
      hint: '把「写生画家与画架」贴在「红白条纹礁石灯塔」附近',
      type: 'proximity',
      params: { stickerA: 'char_painter', stickerB: 'bldg_lighthouse', maxDist: 320 }
    },
    {
      id: 'coast_story_pier_fish',
      title: '码头垂钓的猫咪监工',
      icon: '🐟',
      desc: '灰狸花猫紧紧盯着老爷爷的鱼竿，一有海鱼上钩就先喵一声报喜！',
      hint: '把「码头盯海鱼的灰狸花猫」贴在「码头垂钓的老爷爷」身旁',
      type: 'proximity',
      params: { stickerA: 'cat_grey_pier', stickerB: 'char_grandpa_fishing', maxDist: 170 }
    },
    {
      id: 'coast_story_cafe_foam',
      title: '蓝鲸咖啡的奶泡常客',
      icon: '☕',
      desc: '小白猫准点出现在蓝白圆顶咖啡桌旁，如愿舔到了热乎乎的海盐奶泡！',
      hint: '把「咖啡桌旁讨奶泡的白猫」贴在「蓝白遮阳伞咖啡桌」旁边',
      type: 'proximity',
      params: { stickerA: 'cat_white_cafe', stickerB: 'cafe_tables', maxDist: 160 }
    },
    {
      id: 'coast_story_sailor_cat',
      title: '小黄猫船长起航日',
      icon: '⛵',
      desc: '小黄猫跃上白帆木船的船头，迎着咸咸的海风准备出发巡航！',
      hint: '把「帆船船头的小黄猫」贴在「停泊白帆木船」附近',
      type: 'proximity',
      params: { stickerA: 'cat_yellow_boat', stickerB: 'boat_sailboat', maxDist: 160 }
    },
    {
      id: 'coast_story_postbox_cat',
      title: '邮筒顶上的黑猫邮差',
      icon: '📮',
      desc: '小黑猫守在复古海滨红邮筒顶上，目送每一张海风明信片寄往远方！',
      hint: '把「邮筒顶上的小黑猫」贴在「复古海滨红邮筒」附近',
      type: 'proximity',
      params: { stickerA: 'cat_black_postbox', stickerB: 'prop_postbox', maxDist: 130 }
    },
    {
      id: 'coast_story_rain_bookstore',
      title: '雨天玻璃书屋听海声',
      icon: '🌧️',
      desc: '细雨敲打在海风书屋的玻璃天窗上，暖黄灯光与翻书声格外治愈！',
      hint: '切换到「🌧️ 细雨」天气后，点击已贴好的「玻璃阳光海边书店」',
      type: 'weather_click',
      params: { stickerId: 'bldg_bookstore', weather: 'rain' }
    },
    {
      id: 'coast_story_rain_lighthouse',
      title: '细雨海湾的守望光束',
      icon: '🗼',
      desc: '海面下起细雨，红白灯塔穿透雨雾发出温暖的金色回响！',
      hint: '切换到「🌧️ 细雨」天气后，点击已贴好的「红白条纹礁石灯塔」',
      type: 'weather_click',
      params: { stickerId: 'bldg_lighthouse', weather: 'rain' }
    },
    {
      id: 'coast_story_bay_symphony',
      title: '蔚蓝海岸线全线点亮',
      icon: '✨',
      desc: '海风书屋、礁石灯塔与栈桥码头三片区全部苏醒，整座海湾奏响夏日协奏曲！',
      hint: '同时唤醒「海风书屋广场」「礁石灯塔岬角」「栈桥码头沙滩湾」三个片区',
      type: 'zone_combo',
      params: { zoneIds: ['zone_bookstore', 'zone_lighthouse', 'zone_harbor'] }
    },
    {
      id: 'coast_story_all_cats',
      title: '海岸八猫全员集合！',
      icon: '🐾',
      desc: '从书店橱窗到帆船船头，8 只海风猫咪全部被你找到并安顿好啦！',
      hint: '在海滨小镇贴齐并撸一撸全部 8 只海岸猫咪',
      type: 'all_cats',
      params: { count: 8 }
    }
  ];

  var ROAMERS = [
    {
      id: 'roam_bay_sailboat',
      kind: 'boat',
      zoneId: 'zone_harbor',
      path: [
        { x: 560, y: 1520 },
        { x: 780, y: 1470 },
        { x: 1020, y: 1380 },
        { x: 1130, y: 1260 },
        { x: 960, y: 1210 },
        { x: 740, y: 1370 }
      ],
      speed: 26,
      color: '#fffdf7',
      label: '海湾白帆',
      loop: true
    },
    {
      id: 'roam_seagull_lighthouse',
      kind: 'seagull',
      zoneId: 'zone_lighthouse',
      path: [
        { x: 780, y: 860 },
        { x: 990, y: 740 },
        { x: 1130, y: 920 },
        { x: 960, y: 1180 },
        { x: 760, y: 1050 }
      ],
      speed: 48,
      color: '#ffffff',
      label: '灯塔海鸥',
      loop: true
    },
    {
      id: 'roam_seagull_bookstore',
      kind: 'seagull',
      zoneId: 'zone_bookstore',
      path: [
        { x: 420, y: 240 },
        { x: 720, y: 170 },
        { x: 960, y: 310 },
        { x: 680, y: 450 }
      ],
      speed: 42,
      color: '#f4fbff',
      label: '书屋海鸥',
      loop: true
    },
    {
      id: 'roam_boardwalk_scooter',
      kind: 'scooter',
      zoneId: 'zone_boardwalk',
      path: [
        { x: 70, y: 1075 },
        { x: 460, y: 885 },
        { x: 850, y: 695 },
        { x: 1135, y: 555 }
      ],
      speed: 58,
      color: '#48b8c7',
      label: '海风小电驴',
      loop: 'pingpong'
    }
  ];

  // Auto-pack non-overlapping tray coordinates on each of the 5 PET sheets (accounting for DIE_PAD = 10!)
  function computeSheetLayouts(sheets, stickers) {
    var DIE_PAD = 10;
    for (var s = 0; s < sheets.length; s++) {
      var sheet = sheets[s];
      var list = stickers.filter(function (st) { return st.sheet === s; }).sort(function (a, b) {
        return ((a.zBase || 50) * 10000 + (a.targetY || 0)) - ((b.zBase || 50) * 10000 + (b.targetY || 0));
      });
      var cols = s === 0 ? 3 : 4;
      var padX = 22;
      var padTop = 58;
      var gapX = 14;
      var gapY = 18;
      var cellW = (sheet.sheetW - padX * 2 - gapX * (cols - 1)) / cols;
      var rows = Math.ceil(list.length / cols);
      var maxRowH = 0;

      var curY = padTop;
      for (var r = 0; r < rows; r++) {
        var rowH = 0;
        var rowItems = [];
        for (var c = 0; c < cols; c++) {
          var idx = r * cols + c;
          if (idx >= list.length) break;
          var item = list[idx];
          var logW = item.w + DIE_PAD * 2;
          var logH = item.h + DIE_PAD * 2;
          var maxW = cellW - 8;
          var maxH = s === 0 ? 156 : (s === 2 ? 138 : 124);
          var sc = Math.min(1, maxW / logW, maxH / logH);
          item.trayScale = sc;
          item.trayW = item.w * sc;
          item.trayH = item.h * sc;
          var fullH = logH * sc;
          if (fullH > rowH) rowH = fullH;
          rowItems.push({ item: item, col: c });
        }
        rowH = Math.max(rowH, 76);
        for (var j = 0; j < rowItems.length; j++) {
          var it = rowItems[j].item;
          var col = rowItems[j].col;
          it.trayX = padX + col * (cellW + gapX) + cellW * 0.5;
          it.trayY = curY + rowH * 0.5;
        }
        curY += rowH + gapY;
        if (curY > maxRowH) maxRowH = curY;
      }
      sheet.sheetH = Math.max(580, Math.ceil(maxRowH + 34));
    }
  }

  computeSheetLayouts(SHEETS, STICKERS);

  SP.packs = SP.packs || {};
  SP.registerPack = SP.registerPack || function (pack) {
    SP.packs[pack.id] = pack;
    if (!SP.defaultPackId) SP.defaultPackId = pack.id;
  };

  SP.registerPack({
    id: 'coastal-bookstore-23',
    title: '蔚蓝灯塔与海边书店',
    subtitle: '250×350mm 海岸书屋集市 · 5张PET / 100张刀切贴纸',
    badge: '海风治愈 · 100枚',
    coverPalette: ['#4aa3d8', '#68c7b8', '#ffe38e'],
    themeAudio: 'coastal',
    defaultTime: 'day',
    worldW: 1200,
    worldH: 1620,
    zones: ZONES,
    sheets: SHEETS,
    stickers: STICKERS,
    storyChains: STORY_CHAINS,
    roamers: ROAMERS,
    art: SP.CoastalBookstoreArt
  });
})(window);
