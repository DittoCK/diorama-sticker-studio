(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  var ZONES = [
    {
      id: 'zone_west',
      name: '左上生活街',
      icon: '☕',
      desc: '丽人服装店、午后下午茶与绿植露台组成的慵懒街角',
      awakeDesc: '咖啡馆飘起暖香，二楼阳台花木随风轻摇！',
      threshold: 0.75
    },
    {
      id: 'zone_center',
      name: '中心老街商铺',
      icon: '🏪',
      desc: '大明连锁超市、洗剪吹理发店与红砖转角小酒馆',
      awakeDesc: '洗剪吹三色灯柱转起来了，老街商铺热热闹闹开业！',
      threshold: 0.75
    },
    {
      id: 'zone_construction',
      name: '路中施工现场',
      icon: '🚧',
      desc: '十字路口的黄色大挖掘机、施工围挡、绿货车与分类回收站',
      awakeDesc: '挖掘机开动挖土，警示灯一闪一闪守护街角安全！',
      threshold: 0.75
    },
    {
      id: 'zone_food',
      name: '右侧烟火美食巷',
      icon: '🧋',
      desc: '蜜宝饮品、真真鸡排、李记小吃与巨型猫爪霓虹招牌',
      awakeDesc: '鸡排滋滋冒热气，猫爪灯牌点亮整条美食巷！',
      threshold: 0.75
    },
    {
      id: 'zone_rooftop',
      name: '屋顶晒被与猫角',
      icon: '🐱',
      desc: '暖橙瓦片露台、条纹花被子、巨幅披萨招牌与大橘猫',
      awakeDesc: '花被子随风鼓动，大橘猫在屋顶发出满足的呼噜声！',
      threshold: 0.75
    },
    {
      id: 'zone_playground',
      name: '底部蘑菇儿童乐园',
      icon: '🍄',
      desc: '蘑菇亭滑梯、小猫攀岩洞洞板、扭扭滑道与大榕树广场',
      awakeDesc: '小朋友在蘑菇滑梯和气球摊间欢笑奔跑，整座乐园活了！',
      threshold: 0.75
    }
  ];

  var SHEETS = [
    {
      id: 'sheet_1',
      index: 0,
      num: '01',
      shortName: '楼房骨架',
      title: '第 1 张 PET · 街道楼房与大骨架',
      wasteTint: 'rgba(245, 205, 165, 0.34)',
      sheetW: 660,
      sheetH: 1080
    },
    {
      id: 'sheet_2',
      index: 1,
      num: '02',
      shortName: '招牌烟火',
      title: '第 2 张 PET · 门头招牌与屋顶生活',
      wasteTint: 'rgba(244, 178, 192, 0.32)',
      sheetW: 660,
      sheetH: 1020
    },
    {
      id: 'sheet_3',
      index: 2,
      num: '03',
      shortName: '施工乐园',
      title: '第 3 张 PET · 核心设施、施工与游乐场',
      wasteTint: 'rgba(246, 224, 148, 0.33)',
      sheetW: 660,
      sheetH: 1080
    },
    {
      id: 'sheet_4',
      index: 3,
      num: '04',
      shortName: '绿植小摊',
      title: '第 4 张 PET · 绿植、小摊与市井细节',
      wasteTint: 'rgba(166, 222, 186, 0.32)',
      sheetW: 660,
      sheetH: 1020
    },
    {
      id: 'sheet_5',
      index: 4,
      num: '05',
      shortName: '住民猫狗',
      title: '第 5 张 PET · 小镇众生相与猫狗彩蛋',
      wasteTint: 'rgba(176, 206, 245, 0.32)',
      sheetW: 660,
      sheetH: 960
    }
  ];

  // Raw definition list of all 120 unique handcrafted stickers (96 classic + 24 flagship storytelling additions)!
  // zBase: 10 = ground pads/pits, 20 = buildings, 30 = roofs/decks/walls, 40 = signs/awnings/balconies,
  //        50 = vehicles/playground/street props, 60 = trees/stalls/small props, 70 = characters & pets
  var STICKERS = [
    // ==================== SHEET 1 (18 stickers · wall-to-wall interlocked town blocks!) ====================
    { id: 'bldg_west_apt', name: '左上花砖公寓楼', sheet: 0, zoneId: 'zone_west', w: 204, h: 252, worldScale: 1.24, targetX: 162, targetY: 196, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_west_apt', nightGlow: { r: 95, oy: 10 } },
    { id: 'bldg_fashion', name: '丽人服装店主体', sheet: 0, zoneId: 'zone_west', w: 200, h: 236, worldScale: 1.26, targetX: 334, targetY: 294, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_fashion', nightGlow: { r: 95, oy: 18 } },
    { id: 'bldg_cafe', name: '午后下午茶咖啡馆', sheet: 0, zoneId: 'zone_west', w: 214, h: 256, worldScale: 1.28, targetX: 218, targetY: 676, zBase: 20, tolRadius: 82, isLarge: true, renderKey: 'bldg_cafe', animType: 'steam', nightGlow: { r: 100, oy: 20 } },
    { id: 'bldg_south_balcony', name: '左下晾衣阳台楼', sheet: 0, zoneId: 'zone_west', w: 200, h: 220, worldScale: 1.26, targetX: 162, targetY: 1286, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_south_balcony', nightGlow: { r: 90, oy: 12 } },

    { id: 'bldg_barber', name: '洗剪吹老街理发店', sheet: 0, zoneId: 'zone_center', w: 164, h: 214, worldScale: 1.28, targetX: 500, targetY: 184, zBase: 20, tolRadius: 74, isLarge: true, renderKey: 'bldg_barber', animType: 'roof_blink', nightGlow: { r: 85, oy: 10 } },
    { id: 'bldg_supermarket', name: '大明连锁超市主楼', sheet: 0, zoneId: 'zone_center', w: 246, h: 268, worldScale: 1.26, targetX: 626, targetY: 326, zBase: 20, tolRadius: 86, isLarge: true, renderKey: 'bldg_supermarket', animType: 'roof_blink', nightGlow: { r: 125, oy: 20 } },
    { id: 'bldg_tavern', name: '红砖转角小酒馆', sheet: 0, zoneId: 'zone_center', w: 174, h: 186, worldScale: 1.28, targetX: 478, targetY: 486, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_tavern', nightGlow: { r: 95, oy: 12 } },

    { id: 'bldg_pizza_wall', name: '顶楼披萨屋顶阁楼', sheet: 0, zoneId: 'zone_rooftop', w: 184, h: 228, worldScale: 1.30, targetX: 822, targetY: 194, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_pizza_wall', nightGlow: { r: 85, oy: 12 } },
    { id: 'bldg_rooftop_house', name: '暖橙屋顶露台小楼', sheet: 0, zoneId: 'zone_rooftop', w: 214, h: 232, worldScale: 1.28, targetX: 992, targetY: 304, zBase: 20, tolRadius: 82, isLarge: true, renderKey: 'bldg_rooftop_house', nightGlow: { r: 95, oy: 18 } },
    { id: 'roof_terrace_deck', name: '露台木地板平台', sheet: 0, zoneId: 'zone_rooftop', w: 206, h: 114, worldScale: 1.30, targetX: 888, targetY: 386, zBase: 26, tolRadius: 78, isLarge: true, renderKey: 'roof_terrace_deck' },

    { id: 'bldg_milktea', name: '蜜宝饮品奶茶铺', sheet: 0, zoneId: 'zone_food', w: 194, h: 232, worldScale: 1.30, targetX: 874, targetY: 672, zBase: 20, tolRadius: 80, isLarge: true, renderKey: 'bldg_milktea', animType: 'steam', nightGlow: { r: 95, oy: 16 } },
    { id: 'bldg_chicken', name: '真真鸡排档口', sheet: 0, zoneId: 'zone_food', w: 180, h: 216, worldScale: 1.30, targetX: 1006, targetY: 750, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_chicken', animType: 'fryer', toySound: 'sizzle', nightGlow: { r: 95, oy: 16 } },
    { id: 'bldg_liji', name: '李记小吃转角店', sheet: 0, zoneId: 'zone_food', w: 174, h: 190, worldScale: 1.28, targetX: 1022, targetY: 912, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_liji', nightGlow: { r: 88, oy: 14 } },

    { id: 'road_dig_pit', name: '路中施工挖土坑', sheet: 0, zoneId: 'zone_construction', w: 174, h: 112, worldScale: 1.20, targetX: 556, targetY: 816, zBase: 10, tolRadius: 76, isLarge: true, renderKey: 'road_dig_pit' },
    { id: 'play_fence_wall', name: '游乐场彩绘矮围墙', sheet: 0, zoneId: 'zone_playground', w: 230, h: 132, worldScale: 1.28, targetX: 584, targetY: 1078, zBase: 22, tolRadius: 86, isLarge: true, renderKey: 'play_fence_wall' },
    { id: 'play_sandbox', name: '游乐场彩色沙坑地垫', sheet: 0, zoneId: 'zone_playground', w: 210, h: 120, worldScale: 1.30, targetX: 604, targetY: 1348, zBase: 12, tolRadius: 86, isLarge: true, renderKey: 'play_sandbox' },
    // ---- Flagship additions (Sheet 1) ----
    { id: 'bldg_newsstand', name: '老街绿顶报刊书亭', sheet: 0, zoneId: 'zone_center', w: 150, h: 170, worldScale: 1.26, targetX: 332, targetY: 470, zBase: 20, tolRadius: 72, isLarge: true, renderKey: 'bldg_newsstand', nightGlow: { r: 70, oy: 10 } },
    { id: 'roof_greenhouse', name: '屋顶玻璃温室花架', sheet: 0, zoneId: 'zone_rooftop', w: 170, h: 150, worldScale: 1.24, targetX: 1036, targetY: 146, zBase: 30, tolRadius: 74, isLarge: true, renderKey: 'roof_greenhouse', nightGlow: { r: 72, oy: 8, col: 'rgba(200,255,190,0.36)' } },

    // ==================== SHEET 2 (26 stickers · signs & awnings welded snugly to host facades!) ====================
    { id: 'sign_shine', name: '「保持闪耀」猫咪大灯牌', sheet: 1, zoneId: 'zone_west', w: 126, h: 98, worldScale: 1.12, targetX: 236, targetY: 112, zBase: 42, tolRadius: 64, renderKey: 'sign_shine', animType: 'neon_glow', nightGlow: { r: 72, col: 'rgba(255,180,206,0.45)' } },
    { id: 'sign_fashion', name: '丽人服装店粉红门头', sheet: 1, zoneId: 'zone_west', w: 130, h: 86, worldScale: 1.14, targetX: 326, targetY: 278, zBase: 42, tolRadius: 64, renderKey: 'sign_fashion' },
    { id: 'sign_penguin', name: '「好喝」企鹅广告牌', sheet: 1, zoneId: 'zone_west', w: 124, h: 84, worldScale: 1.12, targetX: 196, targetY: 426, zBase: 42, tolRadius: 62, renderKey: 'sign_penguin', nightGlow: { r: 64, col: 'rgba(165,222,255,0.42)' } },
    { id: 'sign_cafe', name: '午后下午茶绿底招牌', sheet: 1, zoneId: 'zone_west', w: 134, h: 86, worldScale: 1.15, targetX: 244, targetY: 692, zBase: 42, tolRadius: 64, renderKey: 'sign_cafe' },
    { id: 'balcony_flowers_1', name: '服装店二楼垂吊花箱', sheet: 1, zoneId: 'zone_west', w: 124, h: 74, worldScale: 1.12, targetX: 306, targetY: 226, zBase: 40, tolRadius: 62, renderKey: 'balcony_flowers_1' },
    { id: 'balcony_flowers_2', name: '咖啡馆藤蔓露台花栏', sheet: 1, zoneId: 'zone_west', w: 124, h: 74, worldScale: 1.14, targetX: 214, targetY: 582, zBase: 40, tolRadius: 62, renderKey: 'balcony_flowers_2' },
    { id: 'roof_laundry_west', name: '二楼阳台彩色晾衣架', sheet: 1, zoneId: 'zone_west', w: 112, h: 76, worldScale: 1.12, targetX: 146, targetY: 124, zBase: 40, tolRadius: 62, renderKey: 'roof_laundry_west', liveSway: 0.03 },
    { id: 'roof_laundry_south', name: '左下阳台晒床单毛巾', sheet: 1, zoneId: 'zone_west', w: 102, h: 74, worldScale: 1.12, targetX: 158, targetY: 1192, zBase: 40, tolRadius: 62, renderKey: 'roof_laundry_south', liveSway: 0.035 },
    { id: 'roof_ac_unit_1', name: '墙面双机空调外机', sheet: 1, zoneId: 'zone_west', w: 96, h: 78, worldScale: 1.10, targetX: 138, targetY: 604, zBase: 40, tolRadius: 62, renderKey: 'roof_ac_unit_1' },

    { id: 'sign_supermarket', name: '大明连锁超市橙白门头', sheet: 1, zoneId: 'zone_center', w: 168, h: 108, worldScale: 1.16, targetX: 598, targetY: 326, zBase: 42, tolRadius: 70, renderKey: 'sign_supermarket', nightGlow: { r: 85, col: 'rgba(255,212,135,0.42)' } },
    { id: 'sign_barber', name: '洗剪吹招牌与三色转灯', sheet: 1, zoneId: 'zone_center', w: 118, h: 94, worldScale: 1.14, targetX: 486, targetY: 182, zBase: 42, tolRadius: 64, renderKey: 'sign_barber', animType: 'barber_pole' },
    { id: 'sign_tavern', name: '小酒馆红灯笼与招牌', sheet: 1, zoneId: 'zone_center', w: 110, h: 78, worldScale: 1.14, targetX: 478, targetY: 474, zBase: 42, tolRadius: 62, renderKey: 'sign_tavern', nightGlow: { r: 72, col: 'rgba(255,146,110,0.48)' } },

    { id: 'sign_pizza_billboard', name: '顶楼巨幅手绘披萨招牌', sheet: 1, zoneId: 'zone_rooftop', w: 136, h: 92, worldScale: 1.16, targetX: 846, targetY: 112, zBase: 42, tolRadius: 66, renderKey: 'sign_pizza_billboard', nightGlow: { r: 76, col: 'rgba(255,220,140,0.4)' } },
    { id: 'roof_quilt', name: '露台暴晒红蓝条纹被子', sheet: 1, zoneId: 'zone_rooftop', w: 136, h: 86, worldScale: 1.16, targetX: 896, targetY: 360, zBase: 40, tolRadius: 66, renderKey: 'roof_quilt', liveSway: 0.025 },
    { id: 'roof_ac_unit_2', name: '屋顶铁皮烟囱与管道', sheet: 1, zoneId: 'zone_rooftop', w: 88, h: 86, worldScale: 1.12, targetX: 766, targetY: 146, zBase: 40, tolRadius: 60, renderKey: 'roof_ac_unit_2' },

    { id: 'sign_milktea', name: '蜜宝饮品红底招牌', sheet: 1, zoneId: 'zone_food', w: 140, h: 100, worldScale: 1.18, targetX: 856, targetY: 656, zBase: 42, tolRadius: 66, renderKey: 'sign_milktea', nightGlow: { r: 76, col: 'rgba(255,155,155,0.45)' } },
    { id: 'sign_chicken', name: '真真鸡排金黄招牌', sheet: 1, zoneId: 'zone_food', w: 124, h: 84, worldScale: 1.18, targetX: 988, targetY: 736, zBase: 42, tolRadius: 64, renderKey: 'sign_chicken', nightGlow: { r: 74, col: 'rgba(255,214,120,0.45)' } },
    { id: 'sign_liji', name: '李记条纹雨棚与招牌', sheet: 1, zoneId: 'zone_food', w: 120, h: 80, worldScale: 1.16, targetX: 1000, targetY: 898, zBase: 42, tolRadius: 62, renderKey: 'sign_liji' },
    { id: 'sign_cat_paw', name: '美食巷巨型猫爪霓虹牌', sheet: 1, zoneId: 'zone_food', w: 94, h: 84, worldScale: 1.14, targetX: 932, targetY: 562, zBase: 44, tolRadius: 62, renderKey: 'sign_cat_paw', animType: 'neon_glow', nightGlow: { r: 80, col: 'rgba(255,172,202,0.52)' } },
    { id: 'sign_banner_street', name: '路口红色文明施工横幅', sheet: 1, zoneId: 'zone_construction', w: 136, h: 68, worldScale: 1.12, targetX: 578, targetY: 942, zBase: 48, tolRadius: 68, renderKey: 'sign_banner_street' },
    // ---- Flagship additions (Sheet 2) ----
    { id: 'deco_string_lights', name: '跨街彩色小灯泡串灯', sheet: 1, zoneId: 'zone_food', w: 210, h: 70, targetX: 902, targetY: 612, zBase: 48, tolRadius: 70, renderKey: 'deco_string_lights', animType: 'fairy_lights', nightGlow: { r: 92, col: 'rgba(255,226,150,0.36)' } },
    { id: 'sign_notice_board', name: '社区邻里公告栏', sheet: 1, zoneId: 'zone_center', w: 110, h: 96, targetX: 662, targetY: 576, zBase: 46, tolRadius: 62, renderKey: 'sign_notice_board' },
    { id: 'sign_boba_mascot', name: '珍珠奶茶巨杯吉祥物', sheet: 1, zoneId: 'zone_food', w: 88, h: 120, targetX: 952, targetY: 706, zBase: 46, tolRadius: 62, renderKey: 'sign_boba_mascot', animType: 'boba_bounce', liveSway: 0.02, nightGlow: { r: 64, col: 'rgba(255,200,160,0.4)' } },
    { id: 'roof_water_tower', name: '屋顶天蓝色储水塔', sheet: 1, zoneId: 'zone_rooftop', w: 90, h: 120, targetX: 1124, targetY: 430, zBase: 40, tolRadius: 60, renderKey: 'roof_water_tower' },
    { id: 'roof_antenna_tv', name: '屋顶天线与风向鸡', sheet: 1, zoneId: 'zone_rooftop', w: 80, h: 110, targetX: 790, targetY: 252, zBase: 40, tolRadius: 60, renderKey: 'roof_antenna_tv', animType: 'roof_blink' },
    { id: 'sign_arcade_neon', name: '「电玩城」霓虹灯牌', sheet: 1, zoneId: 'zone_center', w: 120, h: 80, targetX: 700, targetY: 230, zBase: 44, tolRadius: 62, renderKey: 'sign_arcade_neon', animType: 'neon_glow', nightGlow: { r: 76, col: 'rgba(180,160,255,0.45)' } },

    // ==================== SHEET 3 (24 stickers) ====================
    { id: 'const_excavator', name: '黄色大挖掘机', sheet: 2, zoneId: 'zone_construction', w: 186, h: 152, worldScale: 1.16, targetX: 582, targetY: 760, zBase: 54, tolRadius: 78, isLarge: true, renderKey: 'const_excavator', animType: 'excavator', toySound: 'excavator' },
    { id: 'const_barrier_left', name: '红白施工围挡（左）', sheet: 2, zoneId: 'zone_construction', w: 106, h: 72, targetX: 446, targetY: 808, zBase: 55, tolRadius: 64, renderKey: 'const_barrier_left' },
    { id: 'const_barrier_right', name: '施工围挡与警示灯（右）', sheet: 2, zoneId: 'zone_construction', w: 108, h: 78, targetX: 678, targetY: 838, zBase: 55, tolRadius: 64, renderKey: 'const_barrier_right', animType: 'beacon' },
    { id: 'const_sign_30', name: '「限速30」与施工三角牌', sheet: 2, zoneId: 'zone_construction', w: 66, h: 98, targetX: 526, targetY: 874, zBase: 56, tolRadius: 60, renderKey: 'const_sign_30' },
    { id: 'const_truck_green', name: '绿色满载蔬菜小货车', sheet: 2, zoneId: 'zone_construction', w: 132, h: 104, worldScale: 1.14, targetX: 196, targetY: 916, zBase: 52, tolRadius: 70, isLarge: true, renderKey: 'const_truck_green' },
    { id: 'const_trash_station', name: '四色「垃圾分类投放站」', sheet: 2, zoneId: 'zone_construction', w: 142, h: 118, worldScale: 1.14, targetX: 224, targetY: 1072, zBase: 52, tolRadius: 70, isLarge: true, renderKey: 'const_trash_station' },
    { id: 'const_scooter_mint', name: '薄荷绿社区小电驴', sheet: 2, zoneId: 'zone_construction', w: 82, h: 76, targetX: 374, targetY: 856, zBase: 53, tolRadius: 60, renderKey: 'const_scooter_mint' },

    { id: 'const_scooter_yellow', name: '外卖小黄车与保温箱', sheet: 2, zoneId: 'zone_food', w: 84, h: 76, targetX: 832, targetY: 836, zBase: 53, tolRadius: 62, renderKey: 'const_scooter_yellow' },
    { id: 'street_pole_2', name: '美食巷复古路灯杆', sheet: 2, zoneId: 'zone_food', w: 72, h: 134, targetX: 738, targetY: 716, zBase: 58, tolRadius: 62, renderKey: 'street_pole_2', nightGlow: { r: 86, oy: -38, col: 'rgba(255,230,145,0.48)' } },

    { id: 'street_pole_1', name: '老街转角路灯与电线杆', sheet: 2, zoneId: 'zone_west', w: 72, h: 134, targetX: 332, targetY: 974, zBase: 58, tolRadius: 62, renderKey: 'street_pole_1', nightGlow: { r: 86, oy: -38, col: 'rgba(255,230,145,0.48)' } },
    { id: 'shop_cafe_tables', name: '下午茶遮阳伞户外圆桌', sheet: 2, zoneId: 'zone_west', w: 94, h: 98, targetX: 342, targetY: 732, zBase: 52, tolRadius: 62, renderKey: 'shop_cafe_tables' },
    { id: 'shop_supermarket_rack', name: '超市门口新鲜蔬果货架', sheet: 2, zoneId: 'zone_center', w: 104, h: 86, targetX: 650, targetY: 484, zBase: 52, tolRadius: 62, renderKey: 'shop_supermarket_rack' },

    { id: 'play_mushroom_slide', name: '红白波点蘑菇亭滑梯', sheet: 2, zoneId: 'zone_playground', w: 168, h: 148, worldScale: 1.24, targetX: 505, targetY: 1412, zBase: 54, tolRadius: 80, isLarge: true, renderKey: 'play_mushroom_slide', animType: 'slide_sparkle', toySound: 'slide' },
    { id: 'play_cat_climb', name: '巨型小猫造型攀岩洞洞板', sheet: 2, zoneId: 'zone_playground', w: 134, h: 152, worldScale: 1.24, targetX: 534, targetY: 1218, zBase: 54, tolRadius: 76, isLarge: true, renderKey: 'play_cat_climb' },
    { id: 'play_twist_slide', name: '彩色S形扭扭滑道', sheet: 2, zoneId: 'zone_playground', w: 136, h: 108, worldScale: 1.20, targetX: 368, targetY: 1326, zBase: 52, tolRadius: 70, renderKey: 'play_twist_slide', toySound: 'slide' },
    { id: 'play_tunnel_crawl', name: '彩虹毛毛虫钻洞隧道', sheet: 2, zoneId: 'zone_playground', w: 134, h: 90, worldScale: 1.20, targetX: 702, targetY: 1396, zBase: 52, tolRadius: 70, renderKey: 'play_tunnel_crawl' },
    { id: 'play_seesaw', name: '公园木质跷跷板', sheet: 2, zoneId: 'zone_playground', w: 112, h: 74, targetX: 742, targetY: 1244, zBase: 52, tolRadius: 64, renderKey: 'play_seesaw', liveSway: 0.05 },
    { id: 'play_balloon_cart', name: '彩色动物气球小推车', sheet: 2, zoneId: 'zone_playground', w: 96, h: 122, targetX: 680, targetY: 1152, zBase: 55, tolRadius: 64, renderKey: 'play_balloon_cart', animType: 'balloon_bob', liveSway: 0.025 },
    { id: 'play_bench_1', name: '薄荷遮阳伞社区长椅', sheet: 2, zoneId: 'zone_playground', w: 102, h: 104, targetX: 356, targetY: 1185, zBase: 52, tolRadius: 62, renderKey: 'play_bench_1' },
    { id: 'play_bench_2', name: '广场休闲圆桌与小凳', sheet: 2, zoneId: 'zone_playground', w: 92, h: 78, targetX: 840, targetY: 1182, zBase: 52, tolRadius: 62, renderKey: 'play_bench_2' },
    // ---- Flagship additions (Sheet 3) ----
    { id: 'prop_claw_machine', name: '超市门口粉色娃娃机', sheet: 2, zoneId: 'zone_center', w: 84, h: 116, targetX: 722, targetY: 540, zBase: 56, tolRadius: 60, renderKey: 'prop_claw_machine', animType: 'claw_machine', nightGlow: { r: 58, col: 'rgba(255,170,220,0.42)' } },
    { id: 'const_road_roller', name: '橙色小型压路机', sheet: 2, zoneId: 'zone_construction', w: 140, h: 110, targetX: 738, targetY: 962, zBase: 53, tolRadius: 66, isLarge: true, renderKey: 'const_road_roller', toySound: 'excavator' },
    { id: 'play_carousel', name: '彩虹顶迷你旋转木马', sheet: 2, zoneId: 'zone_playground', w: 150, h: 140, worldScale: 1.22, targetX: 404, targetY: 1472, zBase: 54, tolRadius: 74, isLarge: true, renderKey: 'play_carousel', animType: 'carousel', toySound: 'slide', nightGlow: { r: 80, oy: -10, col: 'rgba(255,226,160,0.4)' } },
    { id: 'prop_stone_lions', name: '老街口一对石狮子路桩', sheet: 2, zoneId: 'zone_center', w: 110, h: 80, targetX: 488, targetY: 628, zBase: 56, tolRadius: 60, renderKey: 'prop_stone_lions' },

    // ==================== SHEET 4 (26 stickers) ====================
    { id: 'tree_big_plaza', name: '广场右下参天大榕树', sheet: 3, zoneId: 'zone_playground', w: 162, h: 168, worldScale: 1.26, targetX: 926, targetY: 1358, zBase: 62, tolRadius: 82, isLarge: true, renderKey: 'tree_big_plaza', animType: 'leaf_fall', liveSway: 0.018 },
    { id: 'tree_street_1', name: '咖啡馆门前葱郁行道树', sheet: 3, zoneId: 'zone_west', w: 106, h: 120, targetX: 118, targetY: 794, zBase: 60, tolRadius: 64, renderKey: 'tree_street_1', liveSway: 0.02 },
    { id: 'tree_street_2', name: '超市旁圆冠桂花树', sheet: 3, zoneId: 'zone_center', w: 106, h: 120, targetX: 742, targetY: 444, zBase: 60, tolRadius: 64, renderKey: 'tree_street_2', liveSway: 0.02 },
    { id: 'tree_street_3', name: '美食巷金黄银杏树', sheet: 3, zoneId: 'zone_food', w: 106, h: 120, targetX: 774, targetY: 572, zBase: 60, tolRadius: 64, renderKey: 'tree_street_3', liveSway: 0.02 },
    { id: 'tree_roof_potted', name: '屋顶露台大盆橘子树', sheet: 3, zoneId: 'zone_rooftop', w: 86, h: 104, targetX: 836, targetY: 364, zBase: 58, tolRadius: 60, renderKey: 'tree_roof_potted', liveSway: 0.02 },
    { id: 'tree_play_left', name: '游乐场西侧遮荫小树', sheet: 3, zoneId: 'zone_playground', w: 106, h: 120, targetX: 256, targetY: 1388, zBase: 60, tolRadius: 64, renderKey: 'tree_play_left', liveSway: 0.02 },

    { id: 'bush_flower_1', name: '街头粉花绿植灌木丛', sheet: 3, zoneId: 'zone_west', w: 82, h: 72, targetX: 408, targetY: 402, zBase: 58, tolRadius: 60, renderKey: 'bush_flower_1' },
    { id: 'bush_flower_2', name: '游乐场向日葵花坛', sheet: 3, zoneId: 'zone_playground', w: 82, h: 72, targetX: 766, targetY: 1474, zBase: 58, tolRadius: 60, renderKey: 'bush_flower_2' },
    { id: 'bush_flower_3', name: '鸡排店转角橙花花箱', sheet: 3, zoneId: 'zone_food', w: 82, h: 72, targetX: 1106, targetY: 856, zBase: 58, tolRadius: 60, renderKey: 'bush_flower_3' },

    { id: 'stall_drinks', name: '街边薄荷冰粉小推车', sheet: 3, zoneId: 'zone_center', w: 94, h: 90, targetX: 548, targetY: 576, zBase: 58, tolRadius: 62, renderKey: 'stall_drinks' },
    { id: 'stall_flowers', name: '服装店旁转角鲜花摊', sheet: 3, zoneId: 'zone_west', w: 96, h: 82, targetX: 248, targetY: 382, zBase: 58, tolRadius: 62, renderKey: 'stall_flowers' },
    { id: 'stall_snacks', name: '糖葫芦与烤肠烟火小摊', sheet: 3, zoneId: 'zone_food', w: 94, h: 92, targetX: 936, targetY: 882, zBase: 58, tolRadius: 62, renderKey: 'stall_snacks', animType: 'steam', toySound: 'sizzle' },

    { id: 'prop_vending_machine', name: '复古蓝白自动贩卖机', sheet: 3, zoneId: 'zone_food', w: 74, h: 86, targetX: 758, targetY: 794, zBase: 58, tolRadius: 58, renderKey: 'prop_vending_machine', nightGlow: { r: 52, col: 'rgba(175,235,255,0.4)' } },
    { id: 'prop_mailbox', name: '复古绿老街邮筒', sheet: 3, zoneId: 'zone_west', w: 58, h: 82, targetX: 118, targetY: 668, zBase: 58, tolRadius: 58, renderKey: 'prop_mailbox' },
    { id: 'prop_fire_hydrant', name: '路口红色消防栓', sheet: 3, zoneId: 'zone_construction', w: 56, h: 72, targetX: 392, targetY: 912, zBase: 58, tolRadius: 58, renderKey: 'prop_fire_hydrant' },
    { id: 'prop_boxes_stack', name: '超市门口饮料纸箱堆', sheet: 3, zoneId: 'zone_center', w: 80, h: 74, targetX: 726, targetY: 386, zBase: 58, tolRadius: 58, renderKey: 'prop_boxes_stack' },
    { id: 'prop_cones_pile', name: '橙白反光路锥组', sheet: 3, zoneId: 'zone_construction', w: 80, h: 66, targetX: 642, targetY: 730, zBase: 58, tolRadius: 60, renderKey: 'prop_cones_pile' },
    { id: 'prop_bike_rack', name: '老街共享单车停放点', sheet: 3, zoneId: 'zone_center', w: 98, h: 72, targetX: 380, targetY: 572, zBase: 58, tolRadius: 62, renderKey: 'prop_bike_rack' },
    { id: 'prop_guitar_window', name: '街角音像橱窗与吉他', sheet: 3, zoneId: 'zone_playground', w: 84, h: 84, targetX: 896, targetY: 1054, zBase: 58, tolRadius: 62, renderKey: 'prop_guitar_window', nightGlow: { r: 62, col: 'rgba(255,222,150,0.4)' } },
    { id: 'prop_pigeons_roof', name: '屋顶晒太阳的一对白鸽', sheet: 3, zoneId: 'zone_rooftop', w: 78, h: 62, targetX: 982, targetY: 184, zBase: 64, tolRadius: 60, renderKey: 'prop_pigeons_roof' },
    // ---- Flagship additions (Sheet 4) ----
    { id: 'stall_cotton_candy', name: '彩虹棉花糖小推车', sheet: 3, zoneId: 'zone_playground', w: 94, h: 112, targetX: 800, targetY: 1300, zBase: 58, tolRadius: 62, renderKey: 'stall_cotton_candy', animType: 'balloon_bob', liveSway: 0.02 },
    { id: 'stall_sweet_potato', name: '冒热气的烤红薯铁桶炉', sheet: 3, zoneId: 'zone_food', w: 84, h: 96, targetX: 1124, targetY: 652, zBase: 58, tolRadius: 60, renderKey: 'stall_sweet_potato', animType: 'steam', toySound: 'sizzle' },
    { id: 'stall_jianbing', name: '煎饼果子早餐三轮车', sheet: 3, zoneId: 'zone_construction', w: 100, h: 92, targetX: 316, targetY: 1040, zBase: 58, tolRadius: 62, renderKey: 'stall_jianbing', animType: 'steam', toySound: 'sizzle' },
    { id: 'tree_sakura', name: '老街口粉色樱花树', sheet: 3, zoneId: 'zone_west', w: 110, h: 124, targetX: 382, targetY: 112, zBase: 60, tolRadius: 64, renderKey: 'tree_sakura', animType: 'leaf_fall', liveSway: 0.02 },
    { id: 'bush_hydrangea', name: '蓝紫绣球花坛', sheet: 3, zoneId: 'zone_center', w: 84, h: 72, targetX: 576, targetY: 656, zBase: 58, tolRadius: 60, renderKey: 'bush_hydrangea' },
    { id: 'prop_bus_stop', name: '社区复古公交站亭', sheet: 3, zoneId: 'zone_west', w: 120, h: 104, targetX: 92, targetY: 872, zBase: 56, tolRadius: 62, renderKey: 'prop_bus_stop', nightGlow: { r: 64, col: 'rgba(255,236,170,0.4)' } },

    // ==================== SHEET 5 (20 stickers) ====================
    { id: 'char_big_orange_cat', name: '趴在屋顶晒太阳的大橘猫', sheet: 4, zoneId: 'zone_rooftop', w: 104, h: 82, targetX: 1042, targetY: 356, zBase: 72, tolRadius: 64, renderKey: 'char_big_orange_cat', animType: 'cat_tail', liveSway: 0.02, toySound: 'cat', isCat: true },
    { id: 'char_cat_quilt', name: '睡在花被子上的小白猫', sheet: 4, zoneId: 'zone_rooftop', w: 70, h: 62, targetX: 918, targetY: 342, zBase: 74, tolRadius: 58, renderKey: 'char_cat_quilt', animType: 'cat_zzz', toySound: 'cat', isCat: true },
    { id: 'char_balcony_girl', name: '屋顶给橘子树浇水的姑娘', sheet: 4, zoneId: 'zone_rooftop', w: 68, h: 84, targetX: 874, targetY: 392, zBase: 70, tolRadius: 60, renderKey: 'char_balcony_girl' },

    { id: 'char_cat_milktea', name: '鸡排店门口馋嘴三花猫', sheet: 4, zoneId: 'zone_food', w: 66, h: 72, targetX: 966, targetY: 828, zBase: 72, tolRadius: 58, renderKey: 'char_cat_milktea', animType: 'cat_tail', toySound: 'cat', isCat: true },
    { id: 'char_delivery', name: '提奶茶袋飞奔的外卖小哥', sheet: 4, zoneId: 'zone_food', w: 70, h: 86, targetX: 792, targetY: 878, zBase: 70, tolRadius: 62, renderKey: 'char_delivery' },
    { id: 'char_milktea_girl', name: '举着珍珠奶茶打卡的女孩', sheet: 4, zoneId: 'zone_food', w: 68, h: 86, targetX: 882, targetY: 794, zBase: 70, tolRadius: 60, renderKey: 'char_milktea_girl' },
    { id: 'char_chicken_boy', name: '啃香喷喷鸡排的少年', sheet: 4, zoneId: 'zone_food', w: 68, h: 86, targetX: 1020, targetY: 868, zBase: 70, tolRadius: 60, renderKey: 'char_chicken_boy' },

    { id: 'char_worker_1', name: '挥红旗指挥交通的工人', sheet: 4, zoneId: 'zone_construction', w: 78, h: 88, targetX: 468, targetY: 748, zBase: 70, tolRadius: 62, renderKey: 'char_worker_1', liveSway: 0.03 },
    { id: 'char_worker_2', name: '拎红工具箱的维修师傅', sheet: 4, zoneId: 'zone_construction', w: 74, h: 86, targetX: 652, targetY: 884, zBase: 70, tolRadius: 62, renderKey: 'char_worker_2' },

    { id: 'char_shopper_mom', name: '提大明超市购物袋的阿姨', sheet: 4, zoneId: 'zone_center', w: 70, h: 86, targetX: 572, targetY: 468, zBase: 70, tolRadius: 62, renderKey: 'char_shopper_mom' },
    { id: 'char_barber_guest', name: '刚剪完新发型的潮男', sheet: 4, zoneId: 'zone_center', w: 66, h: 86, targetX: 454, targetY: 282, zBase: 70, tolRadius: 60, renderKey: 'char_barber_guest' },

    { id: 'char_couple_cafe', name: '下午茶门前约会的情侣', sheet: 4, zoneId: 'zone_west', w: 94, h: 86, targetX: 294, targetY: 778, zBase: 70, tolRadius: 64, renderKey: 'char_couple_cafe' },
    { id: 'char_dog_corgi', name: '街头撒欢奔跑的小柯基', sheet: 4, zoneId: 'zone_west', w: 76, h: 66, targetX: 266, targetY: 874, zBase: 72, tolRadius: 60, renderKey: 'char_dog_corgi', toySound: 'dog', liveSway: 0.03 },
    { id: 'char_cyclist', name: '骑红单车路过的上班族', sheet: 4, zoneId: 'zone_west', w: 86, h: 88, targetX: 422, targetY: 670, zBase: 70, tolRadius: 64, renderKey: 'char_cyclist' },

    { id: 'char_cat_play', name: '趴在蘑菇亭屋顶的小黑猫', sheet: 4, zoneId: 'zone_playground', w: 66, h: 72, targetX: 492, targetY: 1326, zBase: 75, tolRadius: 58, renderKey: 'char_cat_play', animType: 'cat_tail', toySound: 'cat', isCat: true },
    { id: 'char_kid_slide', name: '欢呼滑下蘑菇滑梯的小孩', sheet: 4, zoneId: 'zone_playground', w: 64, h: 78, targetX: 562, targetY: 1418, zBase: 72, tolRadius: 58, renderKey: 'char_kid_slide', toySound: 'slide' },
    { id: 'char_kid_climb', name: '挑战小猫攀岩墙的小男孩', sheet: 4, zoneId: 'zone_playground', w: 64, h: 78, targetX: 534, targetY: 1228, zBase: 72, tolRadius: 58, renderKey: 'char_kid_climb' },
    { id: 'char_kid_balloon', name: '牵粉气球奔跑的小女孩', sheet: 4, zoneId: 'zone_playground', w: 72, h: 102, targetX: 652, targetY: 1224, zBase: 72, tolRadius: 62, renderKey: 'char_kid_balloon', liveSway: 0.03 },
    { id: 'char_mom_stroller', name: '推婴儿车散步的妈妈', sheet: 4, zoneId: 'zone_playground', w: 94, h: 86, targetX: 438, targetY: 1126, zBase: 70, tolRadius: 64, renderKey: 'char_mom_stroller' },
    { id: 'char_grandpa_tea', name: '大榕树下摇蒲扇纳凉的爷爷', sheet: 4, zoneId: 'zone_playground', w: 72, h: 86, targetX: 842, targetY: 1408, zBase: 70, tolRadius: 62, renderKey: 'char_grandpa_tea', liveSway: 0.02 },
    // ---- Flagship additions (Sheet 5) · 4 more hide-and-seek cats ----
    { id: 'char_cat_calico_ac', name: '空调外机上酣睡的三花猫', sheet: 4, zoneId: 'zone_west', w: 72, h: 58, targetX: 138, targetY: 556, zBase: 74, tolRadius: 56, renderKey: 'char_cat_calico_ac', animType: 'cat_zzz', toySound: 'cat', isCat: true },
    { id: 'char_kitten_box', name: '纸箱里探头的橘色小奶猫', sheet: 4, zoneId: 'zone_center', w: 70, h: 70, targetX: 712, targetY: 404, zBase: 74, tolRadius: 56, renderKey: 'char_kitten_box', animType: 'cat_tail', toySound: 'cat', isCat: true },
    { id: 'char_cat_flowerpot', name: '花盆里打盹的狸花猫', sheet: 4, zoneId: 'zone_playground', w: 66, h: 76, targetX: 822, targetY: 1490, zBase: 74, tolRadius: 56, renderKey: 'char_cat_flowerpot', animType: 'cat_tail', toySound: 'cat', isCat: true },
    { id: 'char_cat_tuxedo', name: '咖啡馆遮阳棚上的奶牛猫', sheet: 4, zoneId: 'zone_west', w: 70, h: 60, targetX: 250, targetY: 640, zBase: 76, tolRadius: 56, renderKey: 'char_cat_tuxedo', animType: 'cat_tail', toySound: 'cat', isCat: true },
    { id: 'char_grandma_poodle', name: '遛白色泰迪的银发奶奶', sheet: 4, zoneId: 'zone_playground', w: 96, h: 86, targetX: 292, targetY: 1244, zBase: 70, tolRadius: 62, renderKey: 'char_grandma_poodle', toySound: 'dog' },
    { id: 'char_street_musician', name: '街角弹吉他的流浪歌手', sheet: 4, zoneId: 'zone_center', w: 76, h: 92, targetX: 404, targetY: 612, zBase: 70, tolRadius: 60, renderKey: 'char_street_musician', animType: 'music_notes', liveSway: 0.02 }
  ];

  // Flagship shelf-packer: lays every sticker (INCLUDING its PET die-cut pad) into clean, non-overlapping rows.
  var TRAY_DIE_PAD = 10;
  function computeSheetLayouts(sheets, stickers) {
    for (var s = 0; s < sheets.length; s++) {
      var sheet = sheets[s];
      // Sort sheet items back-to-front so PET sheet numbers (01, 02, 03...) match authentic build order!
      var list = stickers.filter(function (st) { return st.sheet === s; }).sort(function (a, b) {
        var za = (a.zBase || 50) * 10000 + (a.targetY || 0);
        var zb = (b.zBase || 50) * 10000 + (b.targetY || 0);
        return za - zb;
      });
      var padX = 22;
      var padTop = 54;
      var gapX = 10;
      var gapY = 12;
      var usableW = sheet.sheetW - padX * 2;
      var maxH = s === 0 ? 150 : (s === 2 ? 128 : 112);
      var maxW = s === 0 ? 196 : 150;

      // 1. Determine uniform tray scale per sticker (padded box fits inside maxW x maxH)
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var bw = it.w + TRAY_DIE_PAD * 2;
        var bh = it.h + TRAY_DIE_PAD * 2;
        var sc = Math.min(1, maxW / bw, maxH / bh);
        it.trayScale = sc;
        it.trayW = it.w * sc;
        it.trayH = it.h * sc;
        it._boxW = bw * sc;
        it._boxH = bh * sc;
      }

      // 2. Greedy row flow, each row horizontally centered for a tidy PET sheet look
      var rows = [];
      var row = { items: [], w: 0, h: 0 };
      for (var j = 0; j < list.length; j++) {
        var item = list[j];
        var need = (row.items.length ? gapX : 0) + item._boxW;
        if (row.items.length && row.w + need > usableW) {
          rows.push(row);
          row = { items: [], w: 0, h: 0 };
          need = item._boxW;
        }
        row.items.push(item);
        row.w += need;
        if (item._boxH > row.h) row.h = item._boxH;
      }
      if (row.items.length) rows.push(row);

      var curY = padTop;
      for (var r = 0; r < rows.length; r++) {
        var rw = rows[r];
        var extra = (usableW - rw.w) / (rw.items.length + 1);
        var curX = padX + extra;
        for (var k = 0; k < rw.items.length; k++) {
          var ri = rw.items[k];
          ri.trayX = Math.round((curX + ri._boxW * 0.5) * 10) / 10;
          ri.trayY = Math.round((curY + rw.h * 0.5) * 10) / 10;
          curX += ri._boxW + gapX + extra;
          delete ri._boxW;
          delete ri._boxH;
        }
        curY += rw.h + gapY;
      }
      sheet.sheetH = Math.max(580, Math.ceil(curY + 26));
    }
  }

  computeSheetLayouts(SHEETS, STICKERS);

  // ==================== HIDDEN STORY CHAINS (13 storybook easter eggs) ====================
  var STORY_CHAINS = [
    { id: 'tc_cat_chicken', title: '馋嘴三花的鸡排梦', icon: '🍗', type: 'proximity',
      desc: '三花猫蹲到真真鸡排门口，老板偷偷丢下一块香喷喷的鸡皮！',
      hint: '试试把一只馋嘴小猫放到炸鸡排档口旁边……',
      params: { stickerA: 'char_cat_milktea', stickerB: 'bldg_chicken', maxDist: 160 } },
    { id: 'tc_quilt_rain', title: '下雨啦！快收被子！', icon: '🌧️', type: 'weather_click',
      desc: '细雨飘落，屋顶姑娘飞奔着把红蓝条纹花被子抱回了家。',
      hint: '下雨天的时候，屋顶上晒着的东西是不是该收一收？',
      params: { stickerId: 'roof_quilt', weather: 'rain' } },
    { id: 'tc_delivery_boba', title: '30 分钟必达奶茶', icon: '🧋', type: 'proximity',
      desc: '外卖小哥冲进蜜宝饮品，拎起刚封口的珍珠奶茶一路狂奔！',
      hint: '外卖小哥好像在找一家奶茶铺取餐……',
      params: { stickerA: 'char_delivery', stickerB: 'bldg_milktea', maxDist: 170 } },
    { id: 'tc_corgi_balloon', title: '柯基与气球', icon: '🎈', type: 'proximity',
      desc: '小柯基追着彩色动物气球转圈圈，气球摊大叔送了它一只狗狗气球！',
      hint: '撒欢的小狗遇见飘飘的彩色气球会怎样？',
      params: { stickerA: 'char_dog_corgi', stickerB: 'play_balloon_cart', maxDist: 160 } },
    { id: 'tc_food_center_fest', title: '老街夜宵节开幕', icon: '🏮', type: 'zone_combo',
      desc: '美食巷与中心老街同时苏醒——整条街挂起灯笼，夜宵节正式开张！',
      hint: '让「中心老街商铺」和「右侧烟火美食巷」一起活过来。',
      params: { zoneIds: ['zone_food', 'zone_center'] } },
    { id: 'tc_all_cats', title: '小镇八猫全图鉴', icon: '🐾', type: 'all_cats',
      desc: '屋顶、空调外机、纸箱、花盆、遮阳棚……八只小镇猫猫全部找到啦！',
      hint: '小镇里一共藏着 8 只猫，有的在屋顶，有的在箱子里……',
      params: { count: 8 } },
    { id: 'tc_poodle_corgi', title: '狗狗社交时间', icon: '🐶', type: 'proximity',
      desc: '奶奶的小泰迪和柯基碰鼻子打招呼，两只狗狗成了好朋友。',
      hint: '让两只小狗在街上偶遇一下吧。',
      params: { stickerA: 'char_grandma_poodle', stickerB: 'char_dog_corgi', maxDist: 150 } },
    { id: 'tc_kitten_snow', title: '纸箱里的暖窝', icon: '❄️', type: 'weather_click',
      desc: '飘雪天，超市阿姨给纸箱小奶猫垫上了一条毛巾小被。',
      hint: '下雪的时候去看看纸箱里那个小家伙。',
      params: { stickerId: 'char_kitten_box', weather: 'snow' } },
    { id: 'tc_sweet_potato_snow', title: '雪天第一口烤红薯', icon: '🍠', type: 'weather_click',
      desc: '雪花飘飘，铁桶炉里的烤红薯冒着甜香热气，一整条街都排起了队。',
      hint: '冷天里最想吃的街边小吃是什么？在飘雪天点点它。',
      params: { stickerId: 'stall_sweet_potato', weather: 'snow' } },
    { id: 'tc_tuxedo_cafe', title: '奶牛猫的拿铁拉花', icon: '☕', type: 'proximity',
      desc: '奶牛猫从遮阳棚跳到户外圆桌，咖啡师给它画了一杯猫爪拉花。',
      hint: '遮阳棚上的猫猫好像闻到了咖啡香……',
      params: { stickerA: 'char_cat_tuxedo', stickerB: 'shop_cafe_tables', maxDist: 150 } },
    { id: 'tc_musician_lights', title: '串灯下的街头演唱会', icon: '🎸', type: 'proximity',
      desc: '流浪歌手站到彩色串灯下拨响吉他，路人们围成一圈跟着哼唱。',
      hint: '吉他歌手需要一个有灯光的小舞台。',
      params: { stickerA: 'char_street_musician', stickerB: 'deco_string_lights', maxDist: 170 } },
    { id: 'tc_little_engineer', title: '小小工程师', icon: '🚜', type: 'zone_combo',
      desc: '施工现场和蘑菇乐园同时苏醒，小朋友隔着围墙给挖掘机叔叔加油！',
      hint: '唤醒「路中施工现场」与「底部蘑菇儿童乐园」。',
      params: { zoneIds: ['zone_construction', 'zone_playground'] } },
    { id: 'tc_rooftop_sunset', title: '屋顶看晚霞', icon: '🌇', type: 'zone_combo',
      desc: '生活街和屋顶露台同时醒来，大家搬着小板凳上楼顶看晚霞。',
      hint: '唤醒「左上生活街」与「屋顶晒被与猫角」。',
      params: { zoneIds: ['zone_west', 'zone_rooftop'] } }
  ];

  // ==================== ROAMING STREET LIFE (follows clean street centerlines) ====================
  var ROAMERS = [
    { id: 'tc_roam_delivery', kind: 'scooter', zoneId: 'zone_food', label: '外卖小黄车', color: '#ffca3a', speed: 46, loop: 'pingpong',
      path: [{ x: 1140, y: 482 }, { x: 860, y: 616 }, { x: 560, y: 760 }, { x: 300, y: 884 }, { x: 64, y: 996 }] },
    { id: 'tc_roam_corgi', kind: 'corgi', zoneId: 'zone_playground', label: '散步的小柯基', color: '#e99a4c', speed: 30, loop: true,
      path: [{ x: 300, y: 1236 }, { x: 430, y: 1160 }, { x: 640, y: 1170 }, { x: 830, y: 1250 }, { x: 860, y: 1360 }, { x: 700, y: 1440 }, { x: 470, y: 1430 }, { x: 320, y: 1340 }] },
    { id: 'tc_roam_scooter_mint', kind: 'scooter', zoneId: 'zone_center', label: '薄荷绿小电驴', color: '#7fd1be', speed: 40, loop: 'pingpong',
      path: [{ x: 64, y: 540 }, { x: 330, y: 676 }, { x: 600, y: 816 }, { x: 880, y: 960 }, { x: 1140, y: 1094 }] },
    { id: 'tc_roam_lantern', kind: 'lantern_float', zoneId: 'zone_rooftop', label: '屋顶孔明灯', color: '#ffb35c', speed: 14, loop: true,
      path: [{ x: 820, y: 130 }, { x: 960, y: 78 }, { x: 1120, y: 112 }, { x: 1140, y: 230 }, { x: 980, y: 260 }, { x: 860, y: 220 }] }
  ];

  // Standardized Platform Pack Registration (keeps any registry already installed by another pack/core)
  SP.packs = SP.packs || {};
  if (typeof SP.registerPack !== 'function') {
    SP.registerPack = function (pack) {
      SP.packs[pack.id] = pack;
      if (!SP.defaultPackId) SP.defaultPackId = pack.id;
    };
  }

  SP.registerPack({
    id: 'town-corner-21',
    title: '小镇一角 · 旗舰版',
    subtitle: '250×350mm 高密度市井造景 · 5张PET / 120张刀切贴纸',
    badge: '市井烟火 · 120枚',
    coverPalette: ['#f3a661', '#e06954', '#ffe8a8'],
    themeAudio: 'town',
    defaultTime: 'day',
    worldW: 1200,
    worldH: 1620,
    zones: ZONES,
    sheets: SHEETS,
    stickers: STICKERS,
    storyChains: STORY_CHAINS,
    roamers: ROAMERS,
    art: SP.TownCornerArt
  });
})(window);
