(function (global) {
  'use strict';

  // 《深夜千灯美食街》 night-market-22 — Pack metadata (zones, PET sheets, 100 stickers, stories, roamers)
  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  var ZONES = [
    { id: 'zone_onsen', name: '顶楼汤屋与猫茶室', icon: '♨️', desc: '屋顶露天温泉、二楼猫猫茶室与纸灯笼手作工坊', awakeDesc: '汤屋烟囱冒出白汽，橘猫顶着毛巾泡进了露天温泉！', threshold: 0.75 },
    { id: 'zone_ramen', name: '千灯拉面横丁', icon: '🍜', desc: '深夜拉面屋台、现烤章鱼烧与关东煮暖光小车', awakeDesc: '拉面汤头咕嘟冒泡，横丁里的红灯笼一盏盏亮起！', threshold: 0.75 },
    { id: 'zone_izakaya', name: '炭火居酒屋街', icon: '🏮', desc: '「千灯酒场」烧鸟居酒屋、复古录像厅与霓虹招财猫', awakeDesc: '炭火噼啪溅起火星，上班族举串干杯，录像厅霓虹闪烁！', threshold: 0.75 },
    { id: 'zone_canal', name: '运河石桥灯影', icon: '🌉', desc: '拱形红木桥、鸟居灯笼牌坊、河灯与垂柳', awakeDesc: '一盏盏河灯顺流漂下，桥下水面碎金般闪闪发亮！', threshold: 0.75 },
    { id: 'zone_sweets', name: '糖水甜品小路', icon: '🍡', desc: '铜锣烧甜品屋、街角糖水铺、捞金鱼与苹果糖小摊', awakeDesc: '糖水铺飘出桂花香，暖炉旁的白猫打起了小呼噜！', threshold: 0.75 },
    { id: 'zone_railway', name: '复古铁道口', icon: '🚃', desc: '红白道闸、闪烁信号灯、值班亭与千灯町小站月台', awakeDesc: '当当当——道闸放下，末班复古电车亮着暖灯驶过！', threshold: 0.75 }
  ];

  var SHEETS = [
    { id: 'sheet_1', index: 0, num: '01', shortName: '屋台楼阁', title: '第 1 张 PET · 屋台、酒场与大型建筑', wasteTint: 'rgba(214, 132, 110, 0.34)', sheetW: 660, sheetH: 1080 },
    { id: 'sheet_2', index: 1, num: '02', shortName: '灯笼暖帘', title: '第 2 张 PET · 千灯灯笼串、暖帘与招牌', wasteTint: 'rgba(240, 190, 112, 0.33)', sheetW: 660, sheetH: 1020 },
    { id: 'sheet_3', index: 2, num: '03', shortName: '道闸河灯', title: '第 3 张 PET · 铁道口、河灯与夜市设施', wasteTint: 'rgba(150, 170, 220, 0.32)', sheetW: 660, sheetH: 1020 },
    { id: 'sheet_4', index: 3, num: '04', shortName: '枫竹小物', title: '第 4 张 PET · 枫树竹丛与街角小物', wasteTint: 'rgba(214, 120, 120, 0.30)', sheetW: 660, sheetH: 1020 },
    { id: 'sheet_5', index: 4, num: '05', shortName: '夜市众生', title: '第 5 张 PET · 夜市住民与八只捉迷藏猫', wasteTint: 'rgba(186, 160, 226, 0.32)', sheetW: 660, sheetH: 960 }
  ];

  // zBase: 10-12 ground pads, 20 buildings, 22 bridge, 40-48 signs/lanterns/gates, 50-58 props, 60 trees, 70+ residents & cats
  // fx: animation emitter in sticker-local coordinates (used by drawStickerLiveOverlay)
  var STICKERS = [
    // ==================== SHEET 1 · 16 BUILDINGS & BASES (wall-to-wall interlocked!) ====================
    { id: 'bldg_onsen', name: '顶楼露天温泉澡堂「汤屋」', sheet: 0, zoneId: 'zone_onsen', w: 240, h: 250, worldScale: 1.22, targetX: 600, targetY: 250, zBase: 20, tolRadius: 84, isLarge: true, renderKey: 'bldg_onsen', animType: 'onsen_steam', fx: { x: 118, y: 62 }, nightGlow: { r: 110, oy: 10, col: 'rgba(255, 214, 150, 0.42)' } },
    { id: 'bldg_cat_teahouse', name: '二楼猫猫茶室', sheet: 0, zoneId: 'zone_onsen', w: 200, h: 240, worldScale: 1.22, targetX: 356, targetY: 250, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_cat_teahouse', nightGlow: { r: 95, oy: 10 } },
    { id: 'bldg_lantern_shop', name: '纸灯笼手作工坊', sheet: 0, zoneId: 'zone_onsen', w: 190, h: 210, worldScale: 1.22, targetX: 848, targetY: 266, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_lantern_shop', animType: 'lantern_sway', fx: { x: 36, y: 112 }, nightGlow: { r: 92, oy: 14, col: 'rgba(255, 170, 110, 0.45)' } },
    { id: 'bldg_ramen_yatai', name: '深夜拉面屋台「一碗拉面」', sheet: 0, zoneId: 'zone_ramen', w: 200, h: 200, worldScale: 1.22, targetX: 250, targetY: 678, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_ramen_yatai', animType: 'steam', fx: { x: 128, y: 92 }, toySound: 'sizzle', nightGlow: { r: 100, oy: 10, col: 'rgba(255, 196, 120, 0.46)' } },
    { id: 'bldg_takoyaki', name: '现烤章鱼烧铺', sheet: 0, zoneId: 'zone_ramen', w: 180, h: 190, worldScale: 1.20, targetX: 138, targetY: 790, zBase: 20, tolRadius: 74, isLarge: true, renderKey: 'bldg_takoyaki', animType: 'steam', fx: { x: 112, y: 100 }, toySound: 'sizzle', nightGlow: { r: 88, oy: 12 } },
    { id: 'bldg_oden_cart', name: '关东煮暖光小车', sheet: 0, zoneId: 'zone_ramen', w: 170, h: 150, worldScale: 1.18, targetX: 404, targetY: 758, zBase: 21, tolRadius: 72, isLarge: true, renderKey: 'bldg_oden_cart', animType: 'steam', fx: { x: 92, y: 62 }, nightGlow: { r: 84, oy: 6, col: 'rgba(255, 210, 130, 0.48)' } },
    { id: 'bldg_izakaya', name: '炭火烧鸟居酒屋「千灯酒场」', sheet: 0, zoneId: 'zone_izakaya', w: 230, h: 250, worldScale: 1.22, targetX: 952, targetY: 650, zBase: 20, tolRadius: 84, isLarge: true, renderKey: 'bldg_izakaya', animType: 'sparks', fx: { x: 168, y: 176 }, toySound: 'sizzle', nightGlow: { r: 115, oy: 16, col: 'rgba(255, 170, 100, 0.48)' } },
    { id: 'bldg_video_hall', name: '怀旧复古录像厅', sheet: 0, zoneId: 'zone_izakaya', w: 190, h: 210, worldScale: 1.18, targetX: 1058, targetY: 790, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_video_hall', animType: 'neon_glow', fx: { x: 128, y: 92 }, nightGlow: { r: 96, oy: 8, col: 'rgba(160, 190, 255, 0.42)' } },
    { id: 'gate_torii', name: '鸟居风红灯笼牌坊', sheet: 0, zoneId: 'zone_canal', w: 230, h: 200, worldScale: 1.18, targetX: 820, targetY: 560, zBase: 46, tolRadius: 78, isLarge: true, renderKey: 'gate_torii', animType: 'lantern_sway', fx: { x: 115, y: 96 }, nightGlow: { r: 100, oy: -10, col: 'rgba(255, 150, 110, 0.44)' } },
    { id: 'bridge_stone', name: '拱形红木石桥', sheet: 0, zoneId: 'zone_canal', w: 250, h: 150, worldScale: 1.20, targetX: 620, targetY: 690, zBase: 22, tolRadius: 84, isLarge: true, renderKey: 'bridge_stone', animType: 'water_twinkle', fx: { x: 125, y: 122 } },
    { id: 'canal_dock', name: '河岸石阶小码头', sheet: 0, zoneId: 'zone_canal', w: 200, h: 110, worldScale: 1.18, targetX: 340, targetY: 540, zBase: 12, tolRadius: 74, isLarge: true, renderKey: 'canal_dock' },
    { id: 'bldg_yatai_row', name: '烤鱿鱼与苹果糖夜市排档', sheet: 0, zoneId: 'zone_sweets', w: 220, h: 150, worldScale: 1.20, targetX: 760, targetY: 920, zBase: 21, tolRadius: 78, isLarge: true, renderKey: 'bldg_yatai_row', animType: 'steam', fx: { x: 70, y: 70 }, nightGlow: { r: 96, oy: 4 } },
    { id: 'bldg_dorayaki', name: '铜锣烧甜品屋', sheet: 0, zoneId: 'zone_sweets', w: 200, h: 210, worldScale: 1.22, targetX: 438, targetY: 1110, zBase: 20, tolRadius: 78, isLarge: true, renderKey: 'bldg_dorayaki', animType: 'steam', fx: { x: 60, y: 120 }, nightGlow: { r: 96, oy: 12, col: 'rgba(255, 200, 160, 0.44)' } },
    { id: 'bldg_tongsui', name: '街角糖水铺', sheet: 0, zoneId: 'zone_sweets', w: 190, h: 200, worldScale: 1.22, targetX: 226, targetY: 1130, zBase: 20, tolRadius: 76, isLarge: true, renderKey: 'bldg_tongsui', animType: 'steam', fx: { x: 128, y: 120 }, nightGlow: { r: 90, oy: 12 } },
    { id: 'platform_station', name: '千灯町复古小站月台', sheet: 0, zoneId: 'zone_railway', w: 250, h: 110, worldScale: 1.20, targetX: 380, targetY: 1450, zBase: 12, tolRadius: 84, isLarge: true, renderKey: 'platform_station' },
    { id: 'bldg_rail_booth', name: '铁道口复古值班亭', sheet: 0, zoneId: 'zone_railway', w: 150, h: 180, worldScale: 1.20, targetX: 800, targetY: 1300, zBase: 20, tolRadius: 72, isLarge: true, renderKey: 'bldg_rail_booth', nightGlow: { r: 80, oy: 10 } },

    // ==================== SHEET 2 · 22 LANTERNS, NOREN & SIGNS ====================
    { id: 'sign_ramen', name: '「一碗拉面」木招牌', sheet: 1, zoneId: 'zone_ramen', w: 130, h: 80, targetX: 240, targetY: 590, zBase: 42, tolRadius: 62, renderKey: 'sign_ramen', nightGlow: { r: 66, col: 'rgba(255, 200, 120, 0.42)' } },
    { id: 'noren_ramen', name: '「拉面」藏青暖帘', sheet: 1, zoneId: 'zone_ramen', w: 110, h: 80, targetX: 250, targetY: 700, zBase: 44, tolRadius: 60, renderKey: 'noren_ramen', liveSway: 0.03 },
    { id: 'sign_takoyaki', name: '章鱼烧红章鱼招牌', sheet: 1, zoneId: 'zone_ramen', w: 120, h: 80, targetX: 120, targetY: 720, zBase: 42, tolRadius: 60, renderKey: 'sign_takoyaki' },
    { id: 'sign_oden', name: '「おでん」关东煮小旗', sheet: 1, zoneId: 'zone_ramen', w: 80, h: 110, targetX: 470, targetY: 720, zBase: 44, tolRadius: 60, renderKey: 'sign_oden', liveSway: 0.04 },
    { id: 'lantern_string_alley', name: '横丁红灯笼串', sheet: 1, zoneId: 'zone_ramen', w: 230, h: 90, targetX: 330, targetY: 860, zBase: 48, tolRadius: 72, renderKey: 'lantern_string_alley', animType: 'lantern_sway', fx: { x: 115, y: 50 }, nightGlow: { r: 92, col: 'rgba(255, 120, 90, 0.42)' } },
    { id: 'sign_izakaya', name: '「千灯酒场」灯箱招牌', sheet: 1, zoneId: 'zone_izakaya', w: 150, h: 90, targetX: 960, targetY: 560, zBase: 42, tolRadius: 64, renderKey: 'sign_izakaya', animType: 'neon_glow', fx: { x: 75, y: 45 }, nightGlow: { r: 74, col: 'rgba(255, 180, 110, 0.46)' } },
    { id: 'noren_sake', name: '「酒」朱红暖帘', sheet: 1, zoneId: 'zone_izakaya', w: 110, h: 80, targetX: 930, targetY: 700, zBase: 44, tolRadius: 60, renderKey: 'noren_sake', liveSway: 0.03 },
    { id: 'noren_kushi', name: '「串」烧鸟暖帘', sheet: 1, zoneId: 'zone_izakaya', w: 110, h: 80, targetX: 1050, targetY: 640, zBase: 44, tolRadius: 60, renderKey: 'noren_kushi', liveSway: 0.03 },
    { id: 'sign_lucky_cat_neon', name: '霓虹招财猫灯箱', sheet: 1, zoneId: 'zone_izakaya', w: 110, h: 120, targetX: 1110, targetY: 520, zBase: 44, tolRadius: 62, renderKey: 'sign_lucky_cat_neon', animType: 'neon_glow', fx: { x: 55, y: 58 }, nightGlow: { r: 80, col: 'rgba(255, 150, 200, 0.48)' } },
    { id: 'sign_video', name: '录像厅霓虹片名灯箱', sheet: 1, zoneId: 'zone_izakaya', w: 130, h: 90, targetX: 1080, targetY: 720, zBase: 44, tolRadius: 62, renderKey: 'sign_video', animType: 'neon_glow', fx: { x: 65, y: 42 }, nightGlow: { r: 72, col: 'rgba(130, 220, 255, 0.44)' } },
    { id: 'lantern_big_red', name: '巨型「千」字红纸灯笼', sheet: 1, zoneId: 'zone_izakaya', w: 90, h: 120, targetX: 1120, targetY: 380, zBase: 46, tolRadius: 60, renderKey: 'lantern_big_red', animType: 'lantern_sway', fx: { x: 45, y: 62 }, nightGlow: { r: 76, col: 'rgba(255, 110, 80, 0.5)' } },
    { id: 'noren_yu', name: '「汤」靛蓝暖帘', sheet: 1, zoneId: 'zone_onsen', w: 110, h: 80, targetX: 600, targetY: 320, zBase: 44, tolRadius: 60, renderKey: 'noren_yu', liveSway: 0.03 },
    { id: 'sign_onsen_chimney', name: '汤屋砖砌大烟囱', sheet: 1, zoneId: 'zone_onsen', w: 80, h: 140, targetX: 720, targetY: 160, zBase: 42, tolRadius: 60, renderKey: 'sign_onsen_chimney', animType: 'onsen_steam', fx: { x: 40, y: 10 } },
    { id: 'lantern_tower', name: '千灯叠塔灯柱', sheet: 1, zoneId: 'zone_onsen', w: 90, h: 150, targetX: 500, targetY: 420, zBase: 46, tolRadius: 62, renderKey: 'lantern_tower', animType: 'lantern_sway', fx: { x: 45, y: 60 }, nightGlow: { r: 80, oy: -20, col: 'rgba(255, 190, 110, 0.46)' } },
    { id: 'sign_cat_teahouse', name: '猫猫茶室木吊牌', sheet: 1, zoneId: 'zone_onsen', w: 110, h: 90, targetX: 330, targetY: 180, zBase: 42, tolRadius: 60, renderKey: 'sign_cat_teahouse', liveSway: 0.03 },
    { id: 'lantern_string_canal', name: '运河岸灯笼串', sheet: 1, zoneId: 'zone_canal', w: 230, h: 90, targetX: 650, targetY: 610, zBase: 48, tolRadius: 72, renderKey: 'lantern_string_canal', animType: 'lantern_sway', fx: { x: 115, y: 50 }, nightGlow: { r: 92, col: 'rgba(255, 190, 110, 0.42)' } },
    { id: 'lantern_string_lane', name: '小路黄灯笼串', sheet: 1, zoneId: 'zone_sweets', w: 220, h: 90, targetX: 720, targetY: 1040, zBase: 48, tolRadius: 70, renderKey: 'lantern_string_lane', animType: 'lantern_sway', fx: { x: 110, y: 50 }, nightGlow: { r: 90, col: 'rgba(255, 220, 120, 0.42)' } },
    { id: 'lantern_string_station', name: '站台风铃灯串', sheet: 1, zoneId: 'zone_railway', w: 230, h: 90, targetX: 400, targetY: 1390, zBase: 48, tolRadius: 72, renderKey: 'lantern_string_station', animType: 'lantern_sway', fx: { x: 115, y: 50 }, nightGlow: { r: 90, col: 'rgba(255, 215, 150, 0.4)' } },
    { id: 'sign_dorayaki', name: '铜锣烧圆形招牌', sheet: 1, zoneId: 'zone_sweets', w: 130, h: 80, targetX: 450, targetY: 1040, zBase: 42, tolRadius: 60, renderKey: 'sign_dorayaki' },
    { id: 'sign_tongsui', name: '「糖水」竖招牌', sheet: 1, zoneId: 'zone_sweets', w: 70, h: 130, targetX: 100, targetY: 1080, zBase: 44, tolRadius: 60, renderKey: 'sign_tongsui', nightGlow: { r: 66, col: 'rgba(255, 170, 190, 0.42)' } },
    { id: 'sign_railway_cross', name: '铁道口×字警示牌', sheet: 1, zoneId: 'zone_railway', w: 80, h: 130, targetX: 1000, targetY: 1110, zBase: 46, tolRadius: 60, renderKey: 'sign_railway_cross' },
    { id: 'sign_station', name: '「千灯町」复古站名牌', sheet: 1, zoneId: 'zone_railway', w: 150, h: 80, targetX: 260, targetY: 1510, zBase: 42, tolRadius: 62, renderKey: 'sign_station', nightGlow: { r: 66, col: 'rgba(255, 236, 180, 0.4)' } },

    // ==================== SHEET 3 · 20 RAILWAY, RIVER & NIGHT-MARKET PROPS ====================
    { id: 'rail_gate_left', name: '红白道闸杆（北侧）', sheet: 2, zoneId: 'zone_railway', w: 150, h: 100, targetX: 850, targetY: 1120, zBase: 54, tolRadius: 66, renderKey: 'rail_gate_left', animType: 'crossing_gate', fx: { x: 26, y: 62 }, toySound: 'bell' },
    { id: 'rail_gate_right', name: '红白道闸杆（南侧）', sheet: 2, zoneId: 'zone_railway', w: 150, h: 100, targetX: 1010, targetY: 1215, zBase: 54, tolRadius: 66, renderKey: 'rail_gate_right', animType: 'crossing_gate', fx: { x: 26, y: 62 }, toySound: 'bell' },
    { id: 'rail_signal', name: '闪烁红灯道口信号柱', sheet: 2, zoneId: 'zone_railway', w: 80, h: 150, targetX: 870, targetY: 1060, zBase: 56, tolRadius: 60, renderKey: 'rail_signal', animType: 'signal_blink', fx: { x: 40, y: 44 }, toySound: 'bell' },
    { id: 'prop_vending', name: '铁道口蓝白自动售货机', sheet: 2, zoneId: 'zone_railway', w: 76, h: 100, targetX: 1130, targetY: 1180, zBase: 56, tolRadius: 58, renderKey: 'prop_vending', nightGlow: { r: 56, col: 'rgba(170, 230, 255, 0.44)' } },
    { id: 'prop_vending_red', name: '复古红色汽水售货机', sheet: 2, zoneId: 'zone_sweets', w: 76, h: 100, targetX: 560, targetY: 880, zBase: 56, tolRadius: 58, renderKey: 'prop_vending_red', nightGlow: { r: 56, col: 'rgba(255, 170, 160, 0.44)' } },
    { id: 'prop_onsen_barrel', name: '蒸汽温泉木桶浴', sheet: 2, zoneId: 'zone_onsen', w: 100, h: 100, targetX: 470, targetY: 200, zBase: 52, tolRadius: 62, renderKey: 'prop_onsen_barrel', animType: 'onsen_steam', fx: { x: 50, y: 36 } },
    { id: 'prop_onsen_bucket', name: '木桶小凳与叠好的毛巾', sheet: 2, zoneId: 'zone_onsen', w: 90, h: 76, targetX: 720, targetY: 320, zBase: 52, tolRadius: 58, renderKey: 'prop_onsen_bucket' },
    { id: 'prop_beer_crates', name: '冰啤酒箱堆', sheet: 2, zoneId: 'zone_izakaya', w: 100, h: 86, targetX: 1130, targetY: 620, zBase: 54, tolRadius: 60, renderKey: 'prop_beer_crates' },
    { id: 'prop_sake_barrels', name: '草绳酒樽堆', sheet: 2, zoneId: 'zone_izakaya', w: 110, h: 90, targetX: 1040, targetY: 450, zBase: 54, tolRadius: 60, renderKey: 'prop_sake_barrels' },
    { id: 'prop_folding_tables', name: '居酒屋门口木质折叠桌', sheet: 2, zoneId: 'zone_izakaya', w: 120, h: 96, targetX: 860, targetY: 700, zBase: 52, tolRadius: 62, renderKey: 'prop_folding_tables' },
    { id: 'prop_folding_tables_2', name: '横丁路边小板凳矮桌', sheet: 2, zoneId: 'zone_ramen', w: 110, h: 90, targetX: 330, targetY: 780, zBase: 52, tolRadius: 62, renderKey: 'prop_folding_tables_2' },
    { id: 'prop_yakitori_grill', name: '炭火烤串炉', sheet: 2, zoneId: 'zone_izakaya', w: 110, h: 90, targetX: 870, targetY: 620, zBase: 55, tolRadius: 60, renderKey: 'prop_yakitori_grill', animType: 'sparks', fx: { x: 55, y: 40 }, toySound: 'sizzle', nightGlow: { r: 60, col: 'rgba(255, 140, 70, 0.48)' } },
    { id: 'prop_ema_rack', name: '许愿绘马架', sheet: 2, zoneId: 'zone_canal', w: 120, h: 100, targetX: 720, targetY: 470, zBase: 52, tolRadius: 62, renderKey: 'prop_ema_rack', liveSway: 0.02 },
    { id: 'prop_river_lantern_1', name: '漂浮莲花河灯', sheet: 2, zoneId: 'zone_canal', w: 80, h: 60, targetX: 420, targetY: 595, zBase: 14, tolRadius: 56, renderKey: 'prop_river_lantern_1', animType: 'water_twinkle', fx: { x: 40, y: 34 }, nightGlow: { r: 52, col: 'rgba(255, 210, 130, 0.5)' } },
    { id: 'prop_river_lantern_2', name: '漂浮纸船河灯', sheet: 2, zoneId: 'zone_canal', w: 80, h: 60, targetX: 800, targetY: 780, zBase: 14, tolRadius: 56, renderKey: 'prop_river_lantern_2', animType: 'water_twinkle', fx: { x: 40, y: 36 }, nightGlow: { r: 52, col: 'rgba(255, 210, 130, 0.5)' } },
    { id: 'prop_river_lantern_3', name: '漂浮金鱼河灯', sheet: 2, zoneId: 'zone_canal', w: 80, h: 60, targetX: 1010, targetY: 885, zBase: 14, tolRadius: 56, renderKey: 'prop_river_lantern_3', animType: 'water_twinkle', fx: { x: 40, y: 34 }, nightGlow: { r: 52, col: 'rgba(255, 170, 120, 0.5)' } },
    { id: 'prop_boat', name: '运河小木舟', sheet: 2, zoneId: 'zone_canal', w: 150, h: 90, targetX: 190, targetY: 480, zBase: 16, tolRadius: 66, renderKey: 'prop_boat', animType: 'water_twinkle', fx: { x: 75, y: 66 }, liveSway: 0.02 },
    { id: 'prop_heater', name: '炭火暖炉火盆', sheet: 2, zoneId: 'zone_sweets', w: 80, h: 90, targetX: 180, targetY: 1230, zBase: 55, tolRadius: 58, renderKey: 'prop_heater', animType: 'sparks', fx: { x: 40, y: 34 }, nightGlow: { r: 56, col: 'rgba(255, 150, 80, 0.46)' } },
    { id: 'prop_bicycle', name: '停在铁道边的复古自行车', sheet: 2, zoneId: 'zone_railway', w: 100, h: 80, targetX: 640, targetY: 1170, zBase: 54, tolRadius: 60, renderKey: 'prop_bicycle' },
    { id: 'prop_mailbox_red', name: '站前圆筒红邮筒', sheet: 2, zoneId: 'zone_railway', w: 60, h: 90, targetX: 600, targetY: 1345, zBase: 56, tolRadius: 56, renderKey: 'prop_mailbox_red' },

    // ==================== SHEET 4 · 20 MAPLES, BAMBOO & STREET DETAILS ====================
    { id: 'tree_maple_1', name: '茶室旁枫叶红树', sheet: 3, zoneId: 'zone_onsen', w: 120, h: 140, targetX: 90, targetY: 300, zBase: 60, tolRadius: 64, renderKey: 'tree_maple_1', animType: 'leaf_fall', liveSway: 0.018 },
    { id: 'tree_maple_2', name: '运河边枫树', sheet: 3, zoneId: 'zone_canal', w: 120, h: 140, targetX: 980, targetY: 960, zBase: 60, tolRadius: 64, renderKey: 'tree_maple_2', animType: 'leaf_fall', liveSway: 0.018 },
    { id: 'tree_maple_3', name: '铁道边金红枫树', sheet: 3, zoneId: 'zone_railway', w: 120, h: 140, targetX: 1110, targetY: 1400, zBase: 60, tolRadius: 64, renderKey: 'tree_maple_3', animType: 'leaf_fall', liveSway: 0.018 },
    { id: 'bamboo_1', name: '糖水铺后翠竹丛', sheet: 3, zoneId: 'zone_sweets', w: 90, h: 130, targetX: 60, targetY: 1250, zBase: 60, tolRadius: 60, renderKey: 'bamboo_1', liveSway: 0.025 },
    { id: 'bamboo_2', name: '茶室竹篱笆', sheet: 3, zoneId: 'zone_onsen', w: 100, h: 120, targetX: 190, targetY: 330, zBase: 60, tolRadius: 60, renderKey: 'bamboo_2', liveSway: 0.02 },
    { id: 'bamboo_3', name: '小站竹林', sheet: 3, zoneId: 'zone_railway', w: 90, h: 120, targetX: 110, targetY: 1510, zBase: 60, tolRadius: 60, renderKey: 'bamboo_3', liveSway: 0.025 },
    { id: 'willow_canal', name: '运河垂柳', sheet: 3, zoneId: 'zone_canal', w: 120, h: 150, targetX: 470, targetY: 560, zBase: 60, tolRadius: 64, renderKey: 'willow_canal', liveSway: 0.03 },
    { id: 'tree_pine_bonsai', name: '汤屋松树盆景', sheet: 3, zoneId: 'zone_onsen', w: 90, h: 90, targetX: 790, targetY: 200, zBase: 58, tolRadius: 58, renderKey: 'tree_pine_bonsai' },
    { id: 'plant_pots_ramen', name: '屋台门前盆栽组', sheet: 3, zoneId: 'zone_ramen', w: 80, h: 70, targetX: 350, targetY: 660, zBase: 58, tolRadius: 56, renderKey: 'plant_pots_ramen' },
    { id: 'plant_hydrangea', name: '紫阳花丛', sheet: 3, zoneId: 'zone_sweets', w: 86, h: 70, targetX: 860, targetY: 1000, zBase: 58, tolRadius: 56, renderKey: 'plant_hydrangea' },
    { id: 'prop_umbrella_stand', name: '油纸伞架', sheet: 3, zoneId: 'zone_onsen', w: 80, h: 100, targetX: 650, targetY: 420, zBase: 58, tolRadius: 58, renderKey: 'prop_umbrella_stand' },
    { id: 'prop_stone_lantern', name: '桥头石灯笼', sheet: 3, zoneId: 'zone_canal', w: 70, h: 100, targetX: 480, targetY: 660, zBase: 58, tolRadius: 56, renderKey: 'prop_stone_lantern', nightGlow: { r: 50, oy: -14, col: 'rgba(255, 210, 130, 0.48)' } },
    { id: 'prop_wind_chime', name: '江户风铃挂架', sheet: 3, zoneId: 'zone_onsen', w: 70, h: 100, targetX: 170, targetY: 200, zBase: 58, tolRadius: 56, renderKey: 'prop_wind_chime', animType: 'chime', fx: { x: 35, y: 40 }, liveSway: 0.04 },
    { id: 'prop_lantern_pile', name: '彩色灯笼地摊', sheet: 3, zoneId: 'zone_sweets', w: 100, h: 70, targetX: 580, targetY: 1060, zBase: 56, tolRadius: 58, renderKey: 'prop_lantern_pile', nightGlow: { r: 54, col: 'rgba(255, 190, 120, 0.42)' } },
    { id: 'prop_goldfish_tub', name: '捞金鱼水槽小摊', sheet: 3, zoneId: 'zone_sweets', w: 110, h: 80, targetX: 340, targetY: 1010, zBase: 56, tolRadius: 60, renderKey: 'prop_goldfish_tub', animType: 'water_twinkle', fx: { x: 55, y: 44 } },
    { id: 'prop_candy_apple', name: '苹果糖插架', sheet: 3, zoneId: 'zone_sweets', w: 70, h: 100, targetX: 790, targetY: 1010, zBase: 56, tolRadius: 56, renderKey: 'prop_candy_apple' },
    { id: 'prop_ticket_machine', name: '小站复古售票机', sheet: 3, zoneId: 'zone_railway', w: 70, h: 96, targetX: 200, targetY: 1450, zBase: 56, tolRadius: 56, renderKey: 'prop_ticket_machine', nightGlow: { r: 48, col: 'rgba(200, 240, 255, 0.4)' } },
    { id: 'prop_bench_station', name: '站台木长椅', sheet: 3, zoneId: 'zone_railway', w: 110, h: 80, targetX: 500, targetY: 1480, zBase: 54, tolRadius: 60, renderKey: 'prop_bench_station' },
    { id: 'prop_puddle_neon', name: '霓虹倒影小水洼', sheet: 3, zoneId: 'zone_ramen', w: 120, h: 60, targetX: 560, targetY: 790, zBase: 11, tolRadius: 60, renderKey: 'prop_puddle_neon', animType: 'water_twinkle', fx: { x: 60, y: 30 } },
    { id: 'prop_noodle_crates', name: '面条木箱堆', sheet: 3, zoneId: 'zone_ramen', w: 90, h: 76, targetX: 70, targetY: 640, zBase: 56, tolRadius: 58, renderKey: 'prop_noodle_crates' },

    // ==================== SHEET 5 · 22 RESIDENTS & 8 HIDE-AND-SEEK CATS ====================
    { id: 'char_onsen_cat', name: '顶楼泡温泉戴毛巾的橘猫', sheet: 4, zoneId: 'zone_onsen', w: 90, h: 80, targetX: 610, targetY: 205, zBase: 74, tolRadius: 58, renderKey: 'char_onsen_cat', isCat: true, toySound: 'cat', animType: 'onsen_steam', fx: { x: 45, y: 20 } },
    { id: 'char_onsen_grandpa', name: '泡汤哼小曲的老爷爷', sheet: 4, zoneId: 'zone_onsen', w: 86, h: 80, targetX: 540, targetY: 215, zBase: 72, tolRadius: 58, renderKey: 'char_onsen_grandpa' },
    { id: 'char_tea_girl', name: '端抹茶的猫茶室店员', sheet: 4, zoneId: 'zone_onsen', w: 76, h: 90, targetX: 390, targetY: 330, zBase: 70, tolRadius: 58, renderKey: 'char_tea_girl' },
    { id: 'char_cat_calico_ramen', name: '蹲拉面摊等鱼干的三花猫', sheet: 4, zoneId: 'zone_ramen', w: 70, h: 76, targetX: 320, targetY: 720, zBase: 74, tolRadius: 56, renderKey: 'char_cat_calico_ramen', isCat: true, toySound: 'cat', animType: 'cat_tail', fx: { x: 50, y: 40 } },
    { id: 'char_ramen_chef', name: '系头巾的拉面师傅', sheet: 4, zoneId: 'zone_ramen', w: 76, h: 90, targetX: 200, targetY: 660, zBase: 72, tolRadius: 58, renderKey: 'char_ramen_chef' },
    { id: 'char_oden_uncle', name: '推关东煮车的大叔', sheet: 4, zoneId: 'zone_ramen', w: 80, h: 90, targetX: 480, targetY: 800, zBase: 72, tolRadius: 58, renderKey: 'char_oden_uncle' },
    { id: 'char_takoyaki_boy', name: '捧章鱼烧呼呼吹的小男孩', sheet: 4, zoneId: 'zone_ramen', w: 70, h: 86, targetX: 150, targetY: 870, zBase: 72, tolRadius: 58, renderKey: 'char_takoyaki_boy' },
    { id: 'char_salaryman_cheers', name: '举串干杯的上班族', sheet: 4, zoneId: 'zone_izakaya', w: 100, h: 90, targetX: 900, targetY: 740, zBase: 72, tolRadius: 60, renderKey: 'char_salaryman_cheers' },
    { id: 'char_izakaya_owner', name: '笑眯眯的居酒屋老板娘', sheet: 4, zoneId: 'zone_izakaya', w: 76, h: 90, targetX: 1010, targetY: 720, zBase: 72, tolRadius: 58, renderKey: 'char_izakaya_owner' },
    { id: 'char_cat_tabby_eave', name: '酒馆屋檐上的虎斑猫', sheet: 4, zoneId: 'zone_izakaya', w: 90, h: 70, targetX: 930, targetY: 540, zBase: 76, tolRadius: 58, renderKey: 'char_cat_tabby_eave', isCat: true, toySound: 'cat', animType: 'cat_tail', fx: { x: 74, y: 30 } },
    { id: 'char_video_fan', name: '录像厅门口的复古青年', sheet: 4, zoneId: 'zone_izakaya', w: 76, h: 90, targetX: 1120, targetY: 870, zBase: 72, tolRadius: 58, renderKey: 'char_video_fan' },
    { id: 'char_couple_bridge', name: '桥上赏灯的情侣', sheet: 4, zoneId: 'zone_canal', w: 100, h: 90, targetX: 600, targetY: 660, zBase: 72, tolRadius: 60, renderKey: 'char_couple_bridge' },
    { id: 'char_cat_lucky_bridge', name: '桥头招财胖猫', sheet: 4, zoneId: 'zone_canal', w: 80, h: 86, targetX: 760, targetY: 640, zBase: 74, tolRadius: 58, renderKey: 'char_cat_lucky_bridge', isCat: true, toySound: 'cat', animType: 'cat_beckon', fx: { x: 58, y: 30 } },
    { id: 'char_yukata_girl', name: '穿浴衣逛夜市的姑娘', sheet: 4, zoneId: 'zone_canal', w: 76, h: 96, targetX: 520, targetY: 790, zBase: 72, tolRadius: 58, renderKey: 'char_yukata_girl', liveSway: 0.02 },
    { id: 'char_lantern_kid', name: '拎灯笼的小朋友', sheet: 4, zoneId: 'zone_canal', w: 70, h: 90, targetX: 640, targetY: 800, zBase: 72, tolRadius: 58, renderKey: 'char_lantern_kid', animType: 'lantern_sway', fx: { x: 54, y: 62 }, nightGlow: { r: 44, oy: 18, col: 'rgba(255, 190, 110, 0.5)' } },
    { id: 'char_cat_kitten_box', name: '纸箱里的小奶猫', sheet: 4, zoneId: 'zone_sweets', w: 80, h: 76, targetX: 650, targetY: 900, zBase: 74, tolRadius: 56, renderKey: 'char_cat_kitten_box', isCat: true, toySound: 'cat', animType: 'cat_tail', fx: { x: 40, y: 24 } },
    { id: 'char_cat_ragdoll_dorayaki', name: '甜品店偷看铜锣烧的布偶猫', sheet: 4, zoneId: 'zone_sweets', w: 72, h: 80, targetX: 540, targetY: 1130, zBase: 74, tolRadius: 56, renderKey: 'char_cat_ragdoll_dorayaki', isCat: true, toySound: 'cat', animType: 'cat_tail', fx: { x: 52, y: 44 } },
    { id: 'char_cat_white_heater', name: '睡在暖炉旁的白猫', sheet: 4, zoneId: 'zone_sweets', w: 80, h: 64, targetX: 240, targetY: 1250, zBase: 74, tolRadius: 56, renderKey: 'char_cat_white_heater', isCat: true, toySound: 'cat', animType: 'cat_zzz', fx: { x: 30, y: 22 } },
    { id: 'char_tongsui_auntie', name: '舀红豆糖水的阿婆', sheet: 4, zoneId: 'zone_sweets', w: 76, h: 90, targetX: 310, targetY: 1160, zBase: 72, tolRadius: 58, renderKey: 'char_tongsui_auntie', animType: 'steam', fx: { x: 58, y: 44 } },
    { id: 'char_cat_black_rail', name: '铁道口看电车的黑猫', sheet: 4, zoneId: 'zone_railway', w: 70, h: 76, targetX: 950, targetY: 1270, zBase: 74, tolRadius: 56, renderKey: 'char_cat_black_rail', isCat: true, toySound: 'cat', animType: 'cat_tail', fx: { x: 50, y: 40 } },
    { id: 'char_photo_boy', name: '拍电车的摄影少年', sheet: 4, zoneId: 'zone_railway', w: 80, h: 92, targetX: 690, targetY: 1290, zBase: 72, tolRadius: 58, renderKey: 'char_photo_boy', animType: 'flash', fx: { x: 54, y: 30 } },
    { id: 'char_station_master', name: '吹哨的铁道员', sheet: 4, zoneId: 'zone_railway', w: 76, h: 90, targetX: 1060, targetY: 1320, zBase: 72, tolRadius: 58, renderKey: 'char_station_master' }
  ];

  // Hidden story chains (schema: { id, title, icon, desc, hint, type, params: { stickerA, stickerB, maxDist, stickerId, weather, zoneIds } })
  var STORY_CHAINS = [
    { id: 'story_fish_promise', title: '鱼干的约定', icon: '🐟', type: 'proximity', params: { stickerA: 'char_cat_calico_ramen', stickerB: 'char_ramen_chef', maxDist: 170 }, hint: '三花猫总蹲在拉面摊边，它在等谁？', desc: '拉面师傅偷偷丢下一条小鱼干，三花猫心满意足地蹭了蹭他的裤脚。' },
    { id: 'story_last_train', title: '末班电车的快门', icon: '📸', type: 'proximity', params: { stickerA: 'char_photo_boy', stickerB: 'rail_signal', maxDist: 325 }, hint: '摄影少年想拍下道口红灯闪烁的那一刻。', desc: '咔嚓！红灯闪烁、暖黄车窗掠过——少年拍到了今夜最美的末班电车。' },
    { id: 'story_snow_onsen', title: '雪见露天汤', icon: '♨️', type: 'weather_click', params: { stickerId: 'bldg_onsen', weather: 'snow' }, hint: '飘雪的夜里，去屋顶汤屋看看吧。', desc: '雪花落进热气腾腾的露天温泉，橘猫顶着毛巾眯起了眼睛。' },
    { id: 'story_rain_reflection', title: '雨夜千灯倒影', icon: '🌧️', type: 'weather_click', params: { stickerId: 'lantern_string_canal', weather: 'rain' }, hint: '细雨里点一点运河岸的灯笼串。', desc: '雨丝打湿石板，千盏灯笼在水洼与运河里摇出一片碎金。' },
    { id: 'story_river_wish', title: '河灯许愿', icon: '🪷', type: 'proximity', params: { stickerA: 'char_couple_bridge', stickerB: 'prop_river_lantern_1', maxDist: 240 }, hint: '桥上的情侣想放一盏莲花河灯。', desc: '两人一起把莲花河灯放进运河，愿望随着灯影慢慢漂远。' },
    { id: 'story_dorayaki_thief', title: '铜锣烧小偷', icon: '🥞', type: 'proximity', params: { stickerA: 'char_cat_ragdoll_dorayaki', stickerB: 'bldg_dorayaki', maxDist: 180 }, hint: '布偶猫的眼睛一直盯着甜品屋的柜台……', desc: '布偶猫趁店主转身，叼走了半个刚出炉的铜锣烧！' },
    { id: 'story_kanpai', title: '干杯！烧鸟', icon: '🍢', type: 'proximity', params: { stickerA: 'char_salaryman_cheers', stickerB: 'prop_yakitori_grill', maxDist: 200 }, hint: '下班的上班族闻到了炭火香。', desc: '「干杯——！」刚烤好的鸡肉串滋滋作响，一天的疲惫都散了。' },
    { id: 'story_kid_wish', title: '孩子的绘马', icon: '🎋', type: 'proximity', params: { stickerA: 'char_lantern_kid', stickerB: 'prop_ema_rack', maxDist: 365 }, hint: '拎灯笼的小朋友想写一块许愿绘马。', desc: '小朋友踮起脚挂上绘马：「希望明年还能和猫猫一起逛夜市！」' },
    { id: 'story_thousand_lights', title: '千灯齐明', icon: '🏮', type: 'zone_combo', params: { zoneIds: ['zone_ramen', 'zone_izakaya'] }, hint: '让拉面横丁与居酒屋街同时热闹起来。', desc: '两条街的灯笼同时亮起，整条美食街仿佛被点燃的银河。' },
    { id: 'story_rail_canal', title: '铁道与运河', icon: '🚃', type: 'zone_combo', params: { zoneIds: ['zone_railway', 'zone_canal'] }, hint: '唤醒铁道口和运河石桥。', desc: '电车驶过铁桥的倒影落进运河，与河灯的光交织在一起。' },
    { id: 'story_rain_crossing', title: '雨中道口', icon: '🚦', type: 'weather_click', params: { stickerId: 'rail_gate_left', weather: 'rain' }, hint: '下雨时按一按北侧道闸杆。', desc: '当当当……雨里的红灯格外温柔，黑猫在值班亭檐下躲雨。' },
    { id: 'story_eight_cats', title: '八猫夜巡', icon: '🐾', type: 'all_cats', params: { count: 8 }, hint: '美食街藏着 8 只猫，把它们全部找出来吧！', desc: '八只猫在千灯之下集合，一起开始了属于它们的深夜巡街。' }
  ];

  // Living roamers (world-fx): train along the diagonal track, river lanterns down the canal, a strolling market cat
  var ROAMERS = [
    { id: 'roam_train', kind: 'train', zoneId: 'zone_railway', path: [{ x: 60, y: 1450 }, { x: 600, y: 1272 }, { x: 1150, y: 1090 }], speed: 70, color: '#e9b44c', label: '末班复古电车', loop: 'pingpong' },
    { id: 'roam_lantern_1', kind: 'lantern_float', zoneId: 'zone_canal', path: [{ x: 60, y: 410 }, { x: 300, y: 530 }, { x: 620, y: 690 }, { x: 900, y: 830 }, { x: 1150, y: 955 }], speed: 22, color: '#ffb85c', label: '漂流河灯', loop: true },
    { id: 'roam_lantern_2', kind: 'lantern_float', zoneId: 'zone_canal', path: [{ x: 180, y: 470 }, { x: 460, y: 610 }, { x: 760, y: 760 }, { x: 1080, y: 920 }], speed: 18, color: '#ff8a6a', label: '莲花河灯', loop: true },
    { id: 'roam_cat', kind: 'cat', zoneId: 'zone_ramen', path: [{ x: 1100, y: 455 }, { x: 820, y: 595 }, { x: 520, y: 745 }, { x: 220, y: 895 }, { x: 520, y: 760 }, { x: 820, y: 610 }], speed: 26, color: '#f2a65a', label: '巡街的夜市猫', loop: true }
  ];

  // Auto-pack non-overlapping PET tray coordinates (shelf packing incl. die-cut pad, centered rows)
  function computeSheetLayouts(sheets, stickers) {
    var DIE = 10;
    for (var s = 0; s < sheets.length; s++) {
      var sheet = sheets[s];
      var list = stickers.filter(function (st) { return st.sheet === s; }).sort(function (a, b) {
        return ((a.zBase || 50) * 10000 + (a.targetY || 0)) - ((b.zBase || 50) * 10000 + (b.targetY || 0));
      });
      var maxW = s === 0 ? 184 : 136;
      var maxH = s === 0 ? 150 : 112;
      var margin = 24;
      var top = 56;
      var gapX = 12;
      var gapY = 14;
      var usable = sheet.sheetW - margin * 2;
      var rows = [];
      var row = { items: [], w: 0, h: 0 };
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var sc = Math.min(1, maxW / it.w, maxH / it.h);
        it.trayScale = sc;
        it.trayW = it.w * sc;
        it.trayH = it.h * sc;
        it._cellW = (it.w + DIE * 2) * sc;
        it._cellH = (it.h + DIE * 2) * sc;
        var addW = (row.items.length ? gapX : 0) + it._cellW;
        if (row.items.length && row.w + addW > usable) {
          rows.push(row);
          row = { items: [], w: 0, h: 0 };
          addW = it._cellW;
        }
        row.items.push(it);
        row.w += addW;
        row.h = Math.max(row.h, it._cellH);
      }
      if (row.items.length) rows.push(row);

      var curY = top;
      for (var r = 0; r < rows.length; r++) {
        var rw = rows[r];
        var x = margin + (usable - rw.w) * 0.5;
        for (var j = 0; j < rw.items.length; j++) {
          var item = rw.items[j];
          item.trayX = Math.round((x + item._cellW * 0.5) * 10) / 10;
          item.trayY = Math.round((curY + rw.h * 0.5) * 10) / 10;
          x += item._cellW + gapX;
          delete item._cellW;
          delete item._cellH;
        }
        curY += rw.h + gapY;
      }
      sheet.sheetH = Math.max(580, Math.ceil(curY + 30));
    }
  }

  computeSheetLayouts(SHEETS, STICKERS);

  SP.packs = SP.packs || {};
  if (typeof SP.registerPack !== 'function') {
    SP.registerPack = function (pack) {
      SP.packs[pack.id] = pack;
      if (!SP.defaultPackId) SP.defaultPackId = pack.id;
    };
  }

  SP.registerPack({
    id: 'night-market-22',
    title: '深夜千灯美食街',
    subtitle: '250×350mm 暖灯铁道夜市 · 5张PET / 100张刀切贴纸',
    badge: '暖灯夜市 · 100枚',
    coverPalette: ['#3d2b56', '#d95b4a', '#ffd984'],
    themeAudio: 'night_market',
    defaultTime: 'night',
    worldW: 1200,
    worldH: 1620,
    zones: ZONES,
    sheets: SHEETS,
    stickers: STICKERS,
    storyChains: STORY_CHAINS,
    roamers: ROAMERS,
    art: SP.NightMarketArt
  });
})(window);
