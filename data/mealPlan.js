// 食谱推荐规则
// meals 中的每一项引用 data/foodDB.js 里的食物 id 与推荐克数（g）
// macroRatio 为三大营养素供能占比：protein 蛋白质 / carb 碳水 / fat 脂肪

const mealPlan = {
  bmiPlans: {
    // 偏瘦：适当增量、保证优质蛋白
    underweight: {
      targetCalories: [2200, 2600],
      macroRatio: { protein: 0.18, carb: 0.55, fat: 0.27 },
      meals: {
        breakfast: [
          { foodId: 78, grams: 300 },
          { foodId: 6, grams: 100 },
          { foodId: 30, grams: 100 },
          { foodId: 61, grams: 120 }
        ],
        lunch: [
          { foodId: 1, grams: 250 },
          { foodId: 21, grams: 150 },
          { foodId: 39, grams: 150 },
          { foodId: 97, grams: 15 }
        ],
        dinner: [
          { foodId: 2, grams: 250 },
          { foodId: 23, grams: 150 },
          { foodId: 40, grams: 150 },
          { foodId: 84, grams: 150 }
        ],
        snack: [
          { foodId: 80, grams: 200 },
          { foodId: 94, grams: 30 },
          { foodId: 60, grams: 200 }
        ]
      },
      tips: [
        '在现有食量基础上逐步加餐，每周体重增长 0.25-0.5kg 较合适',
        '优先选择牛奶、鸡蛋、鱼禽肉等优质蛋白',
        '主食不要省，每餐至少一拳大小，可搭配杂粮',
        '加餐选坚果、酸奶、水果，避免只吃高糖零食',
        '配合力量训练，把增加的热量更多转化为肌肉'
      ]
    },

    // 正常：均衡为主
    normal: {
      targetCalories: [1800, 2200],
      macroRatio: { protein: 0.2, carb: 0.5, fat: 0.3 },
      meals: {
        breakfast: [
          { foodId: 5, grams: 60 },
          { foodId: 78, grams: 300 },
          { foodId: 30, grams: 60 },
          { foodId: 64, grams: 100 }
        ],
        lunch: [
          { foodId: 2, grams: 200 },
          { foodId: 21, grams: 130 },
          { foodId: 39, grams: 150 },
          { foodId: 43, grams: 100 },
          { foodId: 97, grams: 15 }
        ],
        dinner: [
          { foodId: 1, grams: 150 },
          { foodId: 35, grams: 150 },
          { foodId: 40, grams: 150 },
          { foodId: 84, grams: 120 }
        ],
        snack: [
          { foodId: 81, grams: 200 },
          { foodId: 60, grams: 200 },
          { foodId: 95, grams: 20 }
        ]
      },
      tips: [
        '三餐规律，吃到七八分饱即可',
        '每天保证 300-500g 蔬菜、200-350g 水果',
        '主食粗细搭配，全谷杂豆占 1/3 左右',
        '每周吃 2 次以上鱼虾，少油少盐',
        '每周累计 150 分钟中等强度运动'
      ]
    },

    // 超重：温和控能量，增加蛋白与蔬菜
    overweight: {
      targetCalories: [1400, 1800],
      macroRatio: { protein: 0.25, carb: 0.45, fat: 0.3 },
      meals: {
        breakfast: [
          { foodId: 5, grams: 50 },
          { foodId: 79, grams: 300 },
          { foodId: 31, grams: 80 },
          { foodId: 63, grams: 100 }
        ],
        lunch: [
          { foodId: 2, grams: 150 },
          { foodId: 21, grams: 150 },
          { foodId: 39, grams: 200 },
          { foodId: 42, grams: 100 },
          { foodId: 97, grams: 12 }
        ],
        dinner: [
          { foodId: 11, grams: 150 },
          { foodId: 34, grams: 180 },
          { foodId: 41, grams: 200 },
          { foodId: 84, grams: 120 }
        ],
        snack: [
          { foodId: 81, grams: 150 },
          { foodId: 70, grams: 150 },
          { foodId: 95, grams: 15 }
        ]
      },
      tips: [
        '控制总能量，每天比平时少吃约 300-500kcal',
        '主食减量但不要断碳水，可用粗粮替换部分精米面',
        '每餐先吃蔬菜再吃肉和主食，细嚼慢咽',
        '戒掉含糖饮料和油炸零食，酒精尽量不碰',
        '每周 3-5 次有氧运动，每次 30 分钟以上'
      ]
    },

    // 肥胖：在医生或营养师指导下控制能量
    obese: {
      targetCalories: [1200, 1500],
      macroRatio: { protein: 0.28, carb: 0.42, fat: 0.3 },
      meals: {
        breakfast: [
          { foodId: 5, grams: 40 },
          { foodId: 79, grams: 250 },
          { foodId: 31, grams: 100 },
          { foodId: 43, grams: 100 }
        ],
        lunch: [
          { foodId: 2, grams: 120 },
          { foodId: 21, grams: 150 },
          { foodId: 39, grams: 200 },
          { foodId: 41, grams: 150 },
          { foodId: 97, grams: 8 }
        ],
        dinner: [
          { foodId: 12, grams: 150 },
          { foodId: 34, grams: 150 },
          { foodId: 40, grams: 200 },
          { foodId: 84, grams: 100 }
        ],
        snack: [
          { foodId: 81, grams: 120 },
          { foodId: 42, grams: 100 },
          { foodId: 63, grams: 120 }
        ]
      },
      tips: [
        '建议先做一次体检，在医生或营养师指导下减重',
        '每日能量不低于 1200kcal，避免极低热量节食',
        '优先吃够蛋白质和蔬菜，主食定量并用粗粮替代',
        '记录每天的饮食和体重变化，更易坚持',
        '从快走、游泳等低冲击运动开始，循序渐进'
      ]
    }
  },

  bloodSugarPlan: {
    // 血糖友好：以低 GI 食物为主
    lowGI: {
      targetCalories: [1500, 1900],
      macroRatio: { protein: 0.22, carb: 0.45, fat: 0.33 },
      meals: {
        breakfast: [
          { foodId: 5, grams: 45 },
          { foodId: 78, grams: 300 },
          { foodId: 30, grams: 50 },
          { foodId: 64, grams: 80 }
        ],
        lunch: [
          { foodId: 10, grams: 180 },
          { foodId: 21, grams: 120 },
          { foodId: 39, grams: 150 },
          { foodId: 40, grams: 100 },
          { foodId: 97, grams: 10 }
        ],
        dinner: [
          { foodId: 2, grams: 120 },
          { foodId: 33, grams: 140 },
          { foodId: 41, grams: 150 },
          { foodId: 84, grams: 100 }
        ],
        snack: [
          { foodId: 81, grams: 120 },
          { foodId: 60, grams: 100 },
          { foodId: 95, grams: 10 }
        ]
      },
      tips: [
        '主食优先选全谷杂豆，如糙米、燕麦、荞麦面',
        '每餐保证一份优质蛋白和足量非淀粉类蔬菜',
        '水果选苹果、柚子、樱桃等低 GI 品种，放在两餐之间',
        '进餐顺序：先菜、再肉、最后主食，有助于平稳餐后血糖',
        '少喝粥和含糖饮料，烹饪以蒸煮炖拌为主'
      ]
    }
  }
};

module.exports = mealPlan;
