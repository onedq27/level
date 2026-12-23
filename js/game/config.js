// თამაშის ყველა რიცხვი ერთ ადგილას: ქულები, ჯარიმები, ბოსი, რანგები.
export const XP_PER_LEVEL = 100;
export const DAY_BASE = 50;        // სრულად შესრულებული დღის ქულები (იყოფა ვარჯიშებზე)
export const DAY_RAISE = 20;       // დამატებით, თუ ყველა ვარჯიშში მინიმუმს გაზრდი
export const DAY_FINE = 30;        // მაქსიმალური ჯარიმა დღეში ნაკლულ შესრულებაზე
export const MAX_MISS_LEVELS = 5;  // გაცდენილ დღეზე მაქსიმუმ ამდენი ლეველი იკლებს
export const DECAY = 0.9;          // ზედიზედ მე-2 გაცდენიდან მინიმუმი 10%-ით იკლებს
export const HISTORY_LIMIT = 400;

export const BOSS_MULT = 10;       // ბოსი: ერთი ვარჯიში, მინიმუმი × 10
export const BOSS_DAYS = 7;        // დაწყებიდან ამდენი დღე გაქვს (დაწყების დღის ჩათვლით)
export const BOSS_REWARD = 60;
export const BOSS_FAIL = 20;       // დაწყებული და წაგებული ბრძოლის ჯარიმა
export const HIDDEN_CHANCE = 0.3;  // ფარული ქვესტის ალბათობა დღეში
export const HIDDEN_REWARD = 20;
export const HIDDEN_MULT = 1;      // ფარული ქვესტი: ერთი ვარჯიშის მთელი მინიმუმი კიდევ ერთხელ
export const EXAM_MULT = [1, 1.25, 1.5, 1.75, 2];  // გამოცდა: ყველა ვარჯიში × ამდენი, რანგის მიხედვით რთულდება
export const EXAM_REWARD = 50;

export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
export const RANK_LEVELS = [10, 20, 35, 50, 75];  // რომელ ლეველზე იხსნება შემდეგი რანგის გამოცდა

export const SUGGESTIONS = [
  { key: 'plank', level: 5, name: 'პლანკი', unit: 'sec', min: 30 },
  { key: 'jacks', level: 10, name: 'გამოხტომები', unit: 'reps', min: 20 },
  { key: 'burpee', level: 15, name: 'ბერპი', unit: 'reps', min: 5 },
  { key: 'lunge', level: 20, name: 'გამოვარდნები', unit: 'reps', min: 10 }
];
