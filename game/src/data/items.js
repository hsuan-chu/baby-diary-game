// 食物與衣服資料；價格與心情回升讀自 config/game-balance.json（STEP 11）
import { BAL } from './balance.js';
export const FOODS = [
  { id: 'apple', name: '蘋果', color: 0xe94b4b, price: BAL.foods.apple.price },
  { id: 'onigiri', name: '飯糰', color: 0xf4f1e8, price: BAL.foods.onigiri.price },
  { id: 'cake', name: '草莓蛋糕', color: 0xf7a1c4, price: BAL.foods.cake.price },
  { id: 'donut', name: '甜甜圈', color: 0xd9a066, price: BAL.foods.donut.price },
  { id: 'juice', name: '柳橙汁', color: 0xffa630, price: BAL.foods.juice.price },
  { id: 'pudding', name: '布丁', color: 0xf6d55c, price: BAL.foods.pudding.price },
];
export const foodById = (id) => FOODS.find((f) => f.id === id);

// name / color 可為字串或 { boy, girl }
export const OUTFITS = {
  baby_a: { name: '寶寶連身衣', color: 0xfff1a8 },
  baby_b: { name: '小熊裝', color: 0xc69c6d },
  age8: { name: '小學制服', color: { boy: 0x6fa8dc, girl: 0xf4a6c0 } },
  age10: { name: '運動服', color: { boy: 0x4caf7a, girl: 0x9fd8c8 } },
  age12: { name: '休閒套裝', color: { boy: 0xe9a23b, girl: 0xffc9a3 } },
  age14: { name: '國中制服', color: { boy: 0x3d5a80, girl: 0x5d6fb0 } },
  age16: { name: '街頭潮服', color: { boy: 0x8e5bd1, girl: 0xb983ff } },
  age18: { name: '高中制服', color: { boy: 0x2f4858, girl: 0x8c3f5d } },
  age20: { name: { boy: '成年禮西裝', girl: '成年禮洋裝' }, color: { boy: 0x2b2b3a, girl: 0xd64f72 } },
  shop_sailor: { name: '水手服', color: { boy: 0x4a7bd0, girl: 0x4a7bd0 }, price: BAL.shopOutfits.shop_sailor },
  shop_pajama: { name: '恐龍睡衣', color: { boy: 0x7cc46b, girl: 0x7cc46b }, price: BAL.shopOutfits.shop_pajama },
  shop_yukata: { name: '夏日浴衣', color: { boy: 0x5b6dbf, girl: 0xf28fad }, price: BAL.shopOutfits.shop_yukata },
  shop_special: { name: { boy: '偵探裝', girl: '偶像裝' }, color: { boy: 0x8a6a4f, girl: 0xff7ec4 }, price: BAL.shopOutfits.shop_special },
};
export const SHOP_OUTFITS = ['shop_sailor', 'shop_pajama', 'shop_yukata', 'shop_special'];

const pick = (v, g) => (typeof v === 'object' ? v[g] : v);
export const outfitName = (id, g) => pick(OUTFITS[id].name, g);
export const outfitColor = (id, g) => pick(OUTFITS[id].color, g);
