// 正式數值：一律來自 config/game-balance.json（STEP 11）。
// 這裡只把 JSON 轉成程式慣用的欄位名稱，不要在此或其他檔案寫死平衡數字。
import raw from '../../../config/game-balance.json';

export const RAW_BALANCE = raw;

export const BAL = {
  msPerMonth: raw.time.msPerGameMonth,
  startAgeMonths: raw.time.startAgeMonths,
  endAgeMonths: raw.time.endAgeMonths,
  babyUntilMonths: raw.stages.babyUntilMonths,
  activityUnlockMonths: raw.stages.picnicShopUnlockMonths, // 「參與活動」按鈕解鎖（野餐、逛街）
  ballUnlockMonths: raw.stages.ballUnlockMonths,
  clothesUnlockAges: raw.stages.clothesUnlockAgesYears,
  cry: { ...raw.cry },
  mood: {
    start: raw.mood.start,
    drainPerSec: raw.mood.cryDrainPerSec,
    fixGain: raw.mood.resolveCryGain,
    basicFoodGain: raw.mood.basicFoodGain,
    diaperGain: raw.mood.diaperNoCryGain,
    clothesGain: raw.mood.changeClothesGain,
    picnicEatGain: raw.mood.picnicSelfEatGain,
    picnicCorrectGain: raw.mood.picnicCorrectGain,
    chatGain: raw.mood.chatGain,
    dancePointsPerMood: raw.mood.dancePointsPerMood,
    bonusThreshold: raw.mood.allowanceBonusThreshold,
    bonusRate: raw.mood.allowanceBonusRate,
  },
  allowance: { startMonths: raw.allowance.startMonths, base: raw.allowance.baseYuan, perYear: raw.allowance.perYearYuan },
  picnic: {
    friends: raw.picnic.friends,
    timeSec: raw.picnic.timeSec,
    baseReward: raw.picnic.baseRewardYuan,
    perSecReward: raw.picnic.perSecRewardYuan,
    timeoutReward: raw.picnic.timeoutRewardYuan,
  },
  dance: {
    durationSec: raw.dance.durationSec,
    bpm: raw.dance.bpm,
    travelMs: raw.dance.noteTravelMs,
    perfectMs: raw.dance.perfectWindowMs,
    goodMs: raw.dance.goodWindowMs,
    perfectPts: raw.dance.perfectPoints,
    goodPts: raw.dance.goodPoints,
    density: raw.dance.noteDensity,
  },
  moveSpeed: raw.movement.walkSpeedPxPerSec,
  weather: raw.weather,
  foods: raw.foods,
  shopOutfits: raw.shopOutfits,
};
