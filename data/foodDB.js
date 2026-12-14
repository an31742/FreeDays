// 常见食物营养数据库（每 100g 可食部）
// calories: kcal / protein: g / fat: g / carb: g / gi: 升糖指数（0 表示无明确 GI 数据）
// 数据参考《中国食物成分表》及常见 GI 表，仅供日常估算参考。

const FOOD_DB = [
  // ===== 主食 staple =====
  { id: 1, name: '米饭', category: 'staple', calories: 116, protein: 2.6, fat: 0.3, carb: 25.9, gi: 83 },
  { id: 2, name: '糙米饭', category: 'staple', calories: 111, protein: 2.6, fat: 0.9, carb: 23.0, gi: 68 },
  { id: 3, name: '白粥', category: 'staple', calories: 46, protein: 1.1, fat: 0.3, carb: 9.9, gi: 78 },
  { id: 4, name: '小米粥', category: 'staple', calories: 46, protein: 1.4, fat: 0.7, carb: 8.4, gi: 61 },
  { id: 5, name: '燕麦片', category: 'staple', calories: 377, protein: 15.0, fat: 6.7, carb: 66.9, gi: 55 },
  { id: 6, name: '全麦面包', category: 'staple', calories: 246, protein: 8.5, fat: 3.4, carb: 47.1, gi: 51 },
  { id: 7, name: '白面包', category: 'staple', calories: 266, protein: 8.3, fat: 3.1, carb: 50.9, gi: 75 },
  { id: 8, name: '馒头', category: 'staple', calories: 223, protein: 7.0, fat: 1.1, carb: 47.0, gi: 88 },
  { id: 9, name: '面条（煮）', category: 'staple', calories: 110, protein: 3.5, fat: 0.4, carb: 23.4, gi: 55 },
  { id: 10, name: '荞麦面（煮）', category: 'staple', calories: 99, protein: 5.1, fat: 0.7, carb: 20.7, gi: 54 },
  { id: 11, name: '玉米（鲜）', category: 'staple', calories: 112, protein: 4.0, fat: 1.2, carb: 22.8, gi: 55 },
  { id: 12, name: '红薯', category: 'staple', calories: 86, protein: 1.6, fat: 0.2, carb: 20.1, gi: 54 },
  { id: 13, name: '紫薯', category: 'staple', calories: 82, protein: 1.5, fat: 0.2, carb: 19.5, gi: 54 },
  { id: 14, name: '土豆', category: 'staple', calories: 81, protein: 2.0, fat: 0.2, carb: 17.8, gi: 66 },
  { id: 15, name: '山药', category: 'staple', calories: 57, protein: 1.9, fat: 0.2, carb: 12.4, gi: 51 },
  { id: 16, name: '藜麦（煮）', category: 'staple', calories: 120, protein: 4.4, fat: 1.9, carb: 21.3, gi: 53 },
  { id: 17, name: '意大利面（煮）', category: 'staple', calories: 131, protein: 5.0, fat: 1.1, carb: 25.0, gi: 49 },
  { id: 18, name: '粉丝（煮）', category: 'staple', calories: 82, protein: 0.8, fat: 0.2, carb: 19.3, gi: 39 },
  { id: 19, name: '玉米面窝头', category: 'staple', calories: 196, protein: 5.2, fat: 1.1, carb: 41.6, gi: 70 },
  { id: 20, name: '紫米饭', category: 'staple', calories: 118, protein: 3.0, fat: 0.7, carb: 24.5, gi: 55 },

  // ===== 肉蛋 meat =====
  { id: 21, name: '鸡胸肉', category: 'meat', calories: 133, protein: 19.4, fat: 5.0, carb: 2.5, gi: 0 },
  { id: 22, name: '鸡腿肉', category: 'meat', calories: 181, protein: 16.0, fat: 13.0, carb: 0, gi: 0 },
  { id: 23, name: '牛肉（瘦）', category: 'meat', calories: 143, protein: 20.2, fat: 6.2, carb: 1.2, gi: 0 },
  { id: 24, name: '羊肉（瘦）', category: 'meat', calories: 118, protein: 20.5, fat: 3.9, carb: 0.2, gi: 0 },
  { id: 25, name: '猪里脊', category: 'meat', calories: 155, protein: 20.2, fat: 7.9, carb: 0.7, gi: 0 },
  { id: 26, name: '猪肉（瘦）', category: 'meat', calories: 143, protein: 20.3, fat: 6.2, carb: 1.5, gi: 0 },
  { id: 27, name: '五花肉', category: 'meat', calories: 508, protein: 7.7, fat: 53.5, carb: 0, gi: 0 },
  { id: 28, name: '排骨', category: 'meat', calories: 278, protein: 16.7, fat: 23.1, carb: 0.7, gi: 0 },
  { id: 29, name: '鸭肉', category: 'meat', calories: 240, protein: 15.5, fat: 19.7, carb: 0.2, gi: 0 },
  { id: 30, name: '鸡蛋', category: 'meat', calories: 144, protein: 13.3, fat: 8.8, carb: 2.8, gi: 0 },
  { id: 31, name: '鸡蛋白', category: 'meat', calories: 60, protein: 11.6, fat: 0.1, carb: 3.1, gi: 0 },
  { id: 32, name: '蛋黄', category: 'meat', calories: 328, protein: 15.2, fat: 28.2, carb: 3.4, gi: 0 },
  { id: 33, name: '三文鱼', category: 'meat', calories: 139, protein: 17.2, fat: 7.8, carb: 0, gi: 0 },
  { id: 34, name: '鳕鱼', category: 'meat', calories: 88, protein: 20.4, fat: 0.5, carb: 0.5, gi: 0 },
  { id: 35, name: '鲈鱼', category: 'meat', calories: 105, protein: 18.6, fat: 3.4, carb: 0, gi: 0 },
  { id: 36, name: '虾仁', category: 'meat', calories: 93, protein: 18.6, fat: 0.8, carb: 2.8, gi: 0 },
  { id: 37, name: '鸡翅', category: 'meat', calories: 194, protein: 17.4, fat: 11.8, carb: 4.6, gi: 0 },
  { id: 38, name: '猪肝', category: 'meat', calories: 129, protein: 19.3, fat: 3.5, carb: 5.0, gi: 0 },

  // ===== 蔬菜 vegetable =====
  { id: 39, name: '西兰花', category: 'vegetable', calories: 36, protein: 4.1, fat: 0.6, carb: 4.3, gi: 15 },
  { id: 40, name: '菠菜', category: 'vegetable', calories: 28, protein: 2.6, fat: 0.3, carb: 4.5, gi: 15 },
  { id: 41, name: '生菜', category: 'vegetable', calories: 15, protein: 1.3, fat: 0.3, carb: 2.0, gi: 15 },
  { id: 42, name: '黄瓜', category: 'vegetable', calories: 16, protein: 0.8, fat: 0.2, carb: 2.9, gi: 15 },
  { id: 43, name: '番茄（西红柿）', category: 'vegetable', calories: 20, protein: 0.9, fat: 0.2, carb: 4.0, gi: 15 },
  { id: 44, name: '胡萝卜', category: 'vegetable', calories: 39, protein: 1.0, fat: 0.2, carb: 8.8, gi: 71 },
  { id: 45, name: '白萝卜', category: 'vegetable', calories: 21, protein: 0.9, fat: 0.1, carb: 5.0, gi: 0 },
  { id: 46, name: '茄子', category: 'vegetable', calories: 23, protein: 1.1, fat: 0.2, carb: 4.9, gi: 15 },
  { id: 47, name: '青椒', category: 'vegetable', calories: 22, protein: 1.0, fat: 0.2, carb: 5.4, gi: 15 },
  { id: 48, name: '芹菜', category: 'vegetable', calories: 17, protein: 0.8, fat: 0.1, carb: 3.9, gi: 15 },
  { id: 49, name: '大白菜', category: 'vegetable', calories: 17, protein: 1.5, fat: 0.1, carb: 3.2, gi: 15 },
  { id: 50, name: '油麦菜', category: 'vegetable', calories: 15, protein: 1.4, fat: 0.4, carb: 2.1, gi: 15 },
  { id: 51, name: '南瓜', category: 'vegetable', calories: 23, protein: 0.7, fat: 0.1, carb: 5.3, gi: 75 },
  { id: 52, name: '冬瓜', category: 'vegetable', calories: 12, protein: 0.4, fat: 0.2, carb: 2.6, gi: 15 },
  { id: 53, name: '香菇', category: 'vegetable', calories: 26, protein: 2.2, fat: 0.3, carb: 5.2, gi: 15 },
  { id: 54, name: '木耳（水发）', category: 'vegetable', calories: 27, protein: 1.5, fat: 0.2, carb: 6.0, gi: 15 },
  { id: 55, name: '绿豆芽', category: 'vegetable', calories: 18, protein: 2.1, fat: 0.1, carb: 2.9, gi: 15 },
  { id: 56, name: '荷兰豆', category: 'vegetable', calories: 30, protein: 2.5, fat: 0.3, carb: 4.9, gi: 15 },
  { id: 57, name: '紫甘蓝', category: 'vegetable', calories: 25, protein: 1.4, fat: 0.2, carb: 6.2, gi: 15 },
  { id: 58, name: '洋葱', category: 'vegetable', calories: 40, protein: 1.1, fat: 0.2, carb: 9.0, gi: 15 },
  { id: 59, name: '秋葵', category: 'vegetable', calories: 25, protein: 1.9, fat: 0.2, carb: 7.1, gi: 15 },

  // ===== 水果 fruit =====
  { id: 60, name: '苹果', category: 'fruit', calories: 52, protein: 0.3, fat: 0.2, carb: 13.8, gi: 36 },
  { id: 61, name: '香蕉', category: 'fruit', calories: 93, protein: 1.4, fat: 0.2, carb: 22.0, gi: 52 },
  { id: 62, name: '橙子', category: 'fruit', calories: 48, protein: 0.8, fat: 0.2, carb: 11.1, gi: 43 },
  { id: 63, name: '草莓', category: 'fruit', calories: 32, protein: 1.0, fat: 0.2, carb: 7.1, gi: 40 },
  { id: 64, name: '蓝莓', category: 'fruit', calories: 57, protein: 0.7, fat: 0.3, carb: 14.5, gi: 53 },
  { id: 65, name: '葡萄', category: 'fruit', calories: 44, protein: 0.5, fat: 0.2, carb: 10.3, gi: 43 },
  { id: 66, name: '西瓜', category: 'fruit', calories: 31, protein: 0.6, fat: 0.1, carb: 6.8, gi: 72 },
  { id: 67, name: '猕猴桃', category: 'fruit', calories: 61, protein: 1.1, fat: 0.5, carb: 14.5, gi: 52 },
  { id: 68, name: '梨', category: 'fruit', calories: 51, protein: 0.4, fat: 0.2, carb: 13.3, gi: 36 },
  { id: 69, name: '桃子', category: 'fruit', calories: 42, protein: 0.9, fat: 0.1, carb: 10.1, gi: 42 },
  { id: 70, name: '柚子', category: 'fruit', calories: 42, protein: 0.8, fat: 0.2, carb: 9.5, gi: 25 },
  { id: 71, name: '芒果', category: 'fruit', calories: 60, protein: 0.8, fat: 0.4, carb: 15.0, gi: 51 },
  { id: 72, name: '火龙果', category: 'fruit', calories: 55, protein: 1.1, fat: 0.2, carb: 13.3, gi: 48 },
  { id: 73, name: '樱桃', category: 'fruit', calories: 46, protein: 1.1, fat: 0.2, carb: 10.2, gi: 22 },
  { id: 74, name: '柠檬', category: 'fruit', calories: 37, protein: 1.1, fat: 1.2, carb: 6.2, gi: 20 },
  { id: 75, name: '哈密瓜', category: 'fruit', calories: 34, protein: 0.5, fat: 0.1, carb: 7.9, gi: 65 },
  { id: 76, name: '菠萝', category: 'fruit', calories: 44, protein: 0.5, fat: 0.1, carb: 10.8, gi: 66 },
  { id: 77, name: '牛油果', category: 'fruit', calories: 160, protein: 2.0, fat: 14.7, carb: 8.5, gi: 15 },

  // ===== 奶豆 dairy =====
  { id: 78, name: '纯牛奶', category: 'dairy', calories: 54, protein: 3.2, fat: 3.0, carb: 3.4, gi: 27 },
  { id: 79, name: '脱脂牛奶', category: 'dairy', calories: 33, protein: 3.4, fat: 0.2, carb: 4.8, gi: 32 },
  { id: 80, name: '酸奶', category: 'dairy', calories: 72, protein: 2.5, fat: 2.7, carb: 9.3, gi: 41 },
  { id: 81, name: '无糖酸奶', category: 'dairy', calories: 61, protein: 3.5, fat: 3.3, carb: 4.7, gi: 35 },
  { id: 82, name: '奶酪', category: 'dairy', calories: 328, protein: 25.7, fat: 23.5, carb: 3.5, gi: 0 },
  { id: 83, name: '豆浆', category: 'dairy', calories: 31, protein: 3.0, fat: 1.6, carb: 1.2, gi: 34 },
  { id: 84, name: '豆腐', category: 'dairy', calories: 84, protein: 8.1, fat: 3.7, carb: 3.8, gi: 15 },
  { id: 85, name: '豆腐干', category: 'dairy', calories: 140, protein: 16.2, fat: 8.6, carb: 3.1, gi: 15 },
  { id: 86, name: '腐竹', category: 'dairy', calories: 459, protein: 44.6, fat: 21.7, carb: 22.3, gi: 15 },
  { id: 87, name: '毛豆', category: 'dairy', calories: 131, protein: 13.1, fat: 5.0, carb: 10.5, gi: 18 },
  { id: 88, name: '黄豆', category: 'dairy', calories: 390, protein: 35.0, fat: 16.0, carb: 34.2, gi: 18 },
  { id: 89, name: '绿豆', category: 'dairy', calories: 329, protein: 21.6, fat: 0.8, carb: 62.0, gi: 27 },
  { id: 90, name: '红豆', category: 'dairy', calories: 324, protein: 20.2, fat: 0.6, carb: 63.4, gi: 23 },
  { id: 91, name: '鹰嘴豆（煮）', category: 'dairy', calories: 164, protein: 8.9, fat: 2.6, carb: 27.4, gi: 28 },
  { id: 92, name: '黑豆', category: 'dairy', calories: 401, protein: 36.0, fat: 15.9, carb: 33.6, gi: 18 },
  { id: 93, name: '千张', category: 'dairy', calories: 262, protein: 24.5, fat: 16.0, carb: 5.5, gi: 15 },

  // ===== 其他 other =====
  { id: 94, name: '核桃', category: 'other', calories: 646, protein: 14.9, fat: 58.8, carb: 19.1, gi: 0 },
  { id: 95, name: '杏仁', category: 'other', calories: 578, protein: 21.2, fat: 49.9, carb: 21.6, gi: 15 },
  { id: 96, name: '花生', category: 'other', calories: 574, protein: 24.8, fat: 44.3, carb: 21.7, gi: 14 },
  { id: 97, name: '橄榄油', category: 'other', calories: 899, protein: 0, fat: 99.9, carb: 0, gi: 0 },
  { id: 98, name: '白砂糖', category: 'other', calories: 400, protein: 0, fat: 0, carb: 99.9, gi: 65 },
  { id: 99, name: '蜂蜜', category: 'other', calories: 321, protein: 0.4, fat: 1.9, carb: 75.6, gi: 55 },
  { id: 100, name: '黑巧克力（70%）', category: 'other', calories: 598, protein: 7.8, fat: 42.6, carb: 45.9, gi: 23 },
  { id: 101, name: '薯片', category: 'other', calories: 548, protein: 7.0, fat: 34.0, carb: 53.0, gi: 54 },
  { id: 102, name: '方便面', category: 'other', calories: 473, protein: 9.5, fat: 21.1, carb: 61.6, gi: 73 },
  { id: 103, name: '苏打饼干', category: 'other', calories: 408, protein: 8.2, fat: 7.7, carb: 76.2, gi: 72 },
  { id: 104, name: '可乐', category: 'other', calories: 43, protein: 0, fat: 0, carb: 10.8, gi: 63 },
  { id: 105, name: '冰淇淋', category: 'other', calories: 127, protein: 2.4, fat: 5.3, carb: 17.3, gi: 51 },

  // ===== 肉蛋 meat（补充） =====
  { id: 106, name: '基围虾', category: 'meat', calories: 101, protein: 18.2, fat: 1.4, carb: 3.9, gi: 0 },
  { id: 107, name: '鸭蛋', category: 'meat', calories: 180, protein: 12.6, fat: 13.0, carb: 3.1, gi: 0 },

  // ===== 健康 healthy（补充） =====
  { id: 108, name: '苦瓜', category: 'healthy', calories: 22, protein: 1.0, fat: 0.1, carb: 5.0, gi: 15 },
  { id: 109, name: '金针菇', category: 'healthy', calories: 32, protein: 2.4, fat: 0.4, carb: 6.0, gi: 28 },
  { id: 110, name: '无糖希腊酸奶', category: 'healthy', calories: 59, protein: 10.0, fat: 0.4, carb: 3.6, gi: 30 },
  { id: 111, name: '巴旦木', category: 'healthy', calories: 575, protein: 21.0, fat: 50.0, carb: 22.0, gi: 20 },

  // ===== 其他 other（补充） =====
  { id: 112, name: '香油（芝麻油）', category: 'other', calories: 898, protein: 0, fat: 99.7, carb: 0, gi: 0 },

  // ===== 主食 staple（常见补充） =====
  { id: 113, name: '小米（干）', category: 'staple', calories: 361, protein: 9.0, fat: 3.1, carb: 75.1, gi: 71 },
  { id: 114, name: '黑米', category: 'staple', calories: 341, protein: 9.4, fat: 2.5, carb: 72.2, gi: 55 },
  { id: 115, name: '芋头', category: 'staple', calories: 81, protein: 2.2, fat: 0.2, carb: 18.1, gi: 48 },
  { id: 116, name: '油条', category: 'staple', calories: 386, protein: 6.9, fat: 17.6, carb: 51.0, gi: 75 },

  // ===== 肉蛋 meat（常见补充） =====
  { id: 117, name: '鹌鹑蛋', category: 'meat', calories: 160, protein: 12.8, fat: 11.1, carb: 2.1, gi: 0 },
  { id: 118, name: '带鱼', category: 'meat', calories: 127, protein: 17.7, fat: 4.9, carb: 3.1, gi: 0 },
  { id: 119, name: '草鱼', category: 'meat', calories: 113, protein: 16.6, fat: 5.2, carb: 0, gi: 0 },
  { id: 120, name: '鲫鱼', category: 'meat', calories: 108, protein: 17.1, fat: 2.7, carb: 3.8, gi: 0 },
  { id: 121, name: '蛤蜊', category: 'meat', calories: 62, protein: 10.1, fat: 1.1, carb: 2.8, gi: 0 },
  { id: 122, name: '牡蛎', category: 'meat', calories: 73, protein: 5.3, fat: 2.1, carb: 8.2, gi: 0 },

  // ===== 蔬菜 vegetable（常见补充） =====
  { id: 123, name: '西葫芦', category: 'vegetable', calories: 19, protein: 0.8, fat: 0.2, carb: 3.8, gi: 15 },
  { id: 124, name: '菜花', category: 'vegetable', calories: 24, protein: 2.1, fat: 0.2, carb: 4.6, gi: 15 },
  { id: 125, name: '包菜', category: 'vegetable', calories: 24, protein: 1.5, fat: 0.2, carb: 4.6, gi: 15 },
  { id: 126, name: '小白菜', category: 'vegetable', calories: 15, protein: 1.5, fat: 0.3, carb: 2.7, gi: 15 },
  { id: 127, name: '四季豆', category: 'vegetable', calories: 31, protein: 2.0, fat: 0.4, carb: 5.7, gi: 27 },
  { id: 128, name: '韭菜', category: 'vegetable', calories: 25, protein: 2.4, fat: 0.4, carb: 4.6, gi: 15 },
  { id: 129, name: '芦笋', category: 'vegetable', calories: 22, protein: 2.2, fat: 0.2, carb: 4.9, gi: 15 },
  { id: 130, name: '海带（水发）', category: 'vegetable', calories: 13, protein: 1.2, fat: 0.1, carb: 2.1, gi: 15 },
  { id: 131, name: '莲藕', category: 'vegetable', calories: 73, protein: 1.9, fat: 0.2, carb: 16.4, gi: 38 },

  // ===== 健康 healthy（常见补充） =====
  { id: 132, name: '魔芋', category: 'healthy', calories: 12, protein: 0.1, fat: 0, carb: 3.0, gi: 15 },
  { id: 133, name: '李子', category: 'healthy', calories: 38, protein: 0.7, fat: 0.2, carb: 8.7, gi: 24 },
  { id: 134, name: '杏', category: 'healthy', calories: 38, protein: 0.9, fat: 0.1, carb: 9.1, gi: 31 },
  { id: 135, name: '百香果', category: 'healthy', calories: 97, protein: 2.2, fat: 0.7, carb: 23.4, gi: 16 },

  // ===== 水果 fruit（常见补充） =====
  { id: 136, name: '橘子', category: 'fruit', calories: 44, protein: 0.7, fat: 0.2, carb: 10.3, gi: 43 },
  { id: 137, name: '荔枝', category: 'fruit', calories: 71, protein: 0.9, fat: 0.2, carb: 16.6, gi: 57 },
  { id: 138, name: '木瓜', category: 'fruit', calories: 30, protein: 0.4, fat: 0.1, carb: 7.0, gi: 59 },
  { id: 139, name: '石榴', category: 'fruit', calories: 72, protein: 1.4, fat: 0.2, carb: 18.7, gi: 35 },
  { id: 140, name: '香瓜', category: 'fruit', calories: 26, protein: 0.4, fat: 0.1, carb: 6.2, gi: 65 },

  // ===== 奶豆 dairy（常见补充） =====
  { id: 141, name: '嫩豆腐', category: 'dairy', calories: 50, protein: 5.0, fat: 1.9, carb: 2.9, gi: 15 },
  { id: 142, name: '豆腐脑', category: 'dairy', calories: 15, protein: 1.9, fat: 0.8, carb: 0, gi: 15 },
  { id: 143, name: '低脂牛奶', category: 'dairy', calories: 45, protein: 3.2, fat: 1.5, carb: 4.8, gi: 27 },

  // ===== 其他 other（常见补充） =====
  { id: 144, name: '腰果', category: 'other', calories: 559, protein: 17.3, fat: 36.7, carb: 41.6, gi: 25 },
  { id: 145, name: '葵花籽（炒）', category: 'other', calories: 616, protein: 22.6, fat: 52.8, carb: 17.3, gi: 15 },
  { id: 146, name: '菜籽油', category: 'other', calories: 899, protein: 0, fat: 99.9, carb: 0, gi: 0 }
];

const CATEGORY_NAMES = {
  staple: '主食',
  meat: '肉蛋',
  vegetable: '蔬菜',
  fruit: '水果',
  dairy: '奶豆',
  healthy: '健康',
  other: '其他'
};

const map = {};
FOOD_DB.forEach((item) => {
  map[item.id] = item;
});

function getById(id) {
  return map[id] || null;
}

function getCategoryName(category) {
  return CATEGORY_NAMES[category] || '其他';
}

function searchByName(keyword, limit) {
  const q = (keyword || '').trim();
  if (!q) return [];
  const max = limit || 10;
  const list = [];
  for (let i = 0; i < FOOD_DB.length; i += 1) {
    if (FOOD_DB[i].name.indexOf(q) >= 0) {
      list.push(FOOD_DB[i]);
      if (list.length >= max) break;
    }
  }
  return list;
}

// 按克数换算营养，结果保留 1 位小数
function nutritionOf(food, grams) {
  const k = (Number(grams) || 0) / 100;
  return {
    calories: Math.round(food.calories * k),
    protein: Math.round(food.protein * k * 10) / 10,
    fat: Math.round(food.fat * k * 10) / 10,
    carb: Math.round(food.carb * k * 10) / 10
  };
}

module.exports = {
  FOOD_DB,
  CATEGORY_NAMES,
  getById,
  getCategoryName,
  searchByName,
  nutritionOf
};
