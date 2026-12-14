import { DailyQuestionItem } from '../types/school';

export const DAILY_QUESTIONS_CATALOG: DailyQuestionItem[] = [
  {
    id: 'dq_math_01',
    subject: 'Matematika',
    difficulty: 'Mantiqiy',
    question: 'Ketma-ketlikni davom ettiring: 2, 6, 12, 20, 30, ... Keyingi son nechaga teng?',
    options: ['40', '42', '44', '38'],
    correctIndex: 1,
    explanation: 'Har bir keyingi hadga mos ravishda +4, +6, +8, +10, +12 qo‘shiladi: 30 + 12 = 42 (yoki n(n+1): 6×7 = 42).',
  },
  {
    id: 'dq_phys_01',
    subject: 'Fizika',
    difficulty: 'O‘rta',
    question: 'Jism 18 m/s tezlik bilan harakatlanmoqda. Bu tezlik km/soat da nechaga teng?',
    options: ['54 km/soat', '64.8 km/soat', '72 km/soat', '48.6 km/soat'],
    correctIndex: 1,
    explanation: 'm/s ni km/soat ga o‘tkazish uchun 3.6 ga ko‘paytiriladi: 18 × 3.6 = 64.8 km/soat.',
  },
  {
    id: 'dq_info_01',
    subject: 'Informatika',
    difficulty: 'Oson',
    question: 'Ikkilik sanoq sistemasidagi 10110₂ soni o‘nlik sanoq sistemasida nechaga teng?',
    options: ['20', '22', '24', '18'],
    correctIndex: 1,
    explanation: '1×16 + 0×8 + 1×4 + 1×2 + 0×1 = 16 + 4 + 2 = 22.',
  },
  {
    id: 'dq_logic_01',
    subject: 'Mantiq',
    difficulty: 'Mantiqiy',
    question: 'Soat 3:15 da soat va minut strelkalari orasidagi o‘tkir burchak necha gradusni tashkil etadi?',
    options: ['0°', '7.5°', '15°', '5°'],
    correctIndex: 1,
    explanation: 'Minut strelkasi 90° da turadi. Soat strelkasi 3 dan 15 minutda 15 × 0.5° = 7.5° siljiydi. Farq: 7.5°.',
  },
  {
    id: 'dq_uz_01',
    subject: 'Ona tili',
    difficulty: 'Oson',
    question: 'Qaysi qatordagi barcha so‘zlar imlo qoidalariga muvofiq to‘g‘ri yozilgan?',
    options: [
      'taassurot, muammo, tashabbus',
      'taasurot, muommo, tashabbus',
      'taassurot, muammo, tashabus',
      'tasurot, muammo, tashabbus',
    ],
    correctIndex: 0,
    explanation: 'To‘g‘ri shakllar: taassurot (qo‘sh s), muammo (qo‘sh m), tashabbus (qo‘sh b).',
  },
  {
    id: 'dq_chem_01',
    subject: 'Kimyo',
    difficulty: 'O‘rta',
    question: 'Suv (H₂O) molekulasida kislorodning massa ulushi taxminan necha foizni tashkil qiladi?',
    options: ['11.1%', '50.0%', '88.9%', '33.3%'],
    correctIndex: 2,
    explanation: 'Mr(H₂O) = 2×1 + 16 = 18. Kislorod ulushi: (16 / 18) × 100% ≈ 88.9%.',
  },
  {
    id: 'dq_bio_01',
    subject: 'Biologiya',
    difficulty: 'Oson',
    question: 'Inson hujayrasida energiya (ATF) sintezlanadigan asosiy organoid qaysi?',
    options: ['Ribosoma', 'Mitoxondriya', 'Golji majmuasi', 'Lizosoma'],
    correctIndex: 1,
    explanation: 'Mitoxondriya "hujayraning quvvat stansiyasi" bo‘lib, hujayra nafas olishi va ATF sintezini bajaradi.',
  },
  {
    id: 'dq_eng_01',
    subject: 'Ingliz tili',
    difficulty: 'O‘rta',
    question: 'To‘g‘ri variantni tanlang: "If she ___ harder, she would pass the exam easily."',
    options: ['studies', 'studied', 'has studied', 'will study'],
    correctIndex: 1,
    explanation: 'Second Conditional tuzilmasi: If + Past Simple, ... would + V1. Shu sababli "studied" to‘g‘ri.',
  },
  {
    id: 'dq_math_02',
    subject: 'Matematika',
    difficulty: 'Mantiqiy',
    question: 'Uchta ketma-ket juft sonning yig‘indisi 78 ga teng. Eng katta sonni toping.',
    options: ['24', '26', '28', '30'],
    correctIndex: 2,
    explanation: 'O‘rtadagi son 78 / 3 = 26. Uchta juft son: 24, 26, 28. Eng kattasi 28.',
  },
  {
    id: 'dq_info_02',
    subject: 'Informatika',
    difficulty: 'O‘rta',
    question: '1 Megabayt (MB) axborot necha Kilobayt (KB) ga teng (ikkilik standartda)?',
    options: ['1000 KB', '1024 KB', '512 KB', '2048 KB'],
    correctIndex: 1,
    explanation: 'Xotira o‘lchovida 1 MB = 2¹⁰ KB = 1024 KB.',
  },
  {
    id: 'dq_phys_02',
    subject: 'Fizika',
    difficulty: 'Oson',
    question: 'Elektr tokining xalqaro birliklar tizimidagi (SI) o‘lchov birligi nima?',
    options: ['Volt', 'Om', 'Amper', 'Vatt'],
    correctIndex: 2,
    explanation: 'Tok kuchi Amper (A) da o‘lchanadi; kuchlanish Volt, qarshilik Om, quvvat Vatt da o‘lchanadi.',
  },
  {
    id: 'dq_logic_02',
    subject: 'Mantiq',
    difficulty: 'Mantiqiy',
    question: '5 ta mashina 5 ta detalni 5 daqiqada tayyorlaydi. 100 ta mashina 100 ta detalni necha daqiqada tayyorlaydi?',
    options: ['100 daqiqa', '20 daqiqa', '5 daqiqa', '1 daqiqa'],
    correctIndex: 2,
    explanation: 'Har bir mashina 1 ta detalni 5 daqiqada tayyorlaydi. Demak, 100 ta mashina parallel ravishda 100 ta detalni ham 5 daqiqada tayyorlaydi.',
  },
  {
    id: 'dq_math_03',
    subject: 'Matematika',
    difficulty: 'O‘rta',
    question: 'To‘g‘ri burchakli uchburchakning katetlari 6 sm va 8 sm. Gipotenuzasini toping.',
    options: ['12 sm', '10 sm', '14 sm', '9 sm'],
    correctIndex: 1,
    explanation: 'Pifagor teoremasi: √(6² + 8²) = √(36 + 64) = √100 = 10 sm.',
  },
  {
    id: 'dq_chem_02',
    subject: 'Kimyo',
    difficulty: 'Oson',
    question: 'Mendeleyev davriy jadvalidagi eng yengil metall qaysi?',
    options: ['Natriy', 'Litiy', 'Alyuminiy', 'Magniy'],
    correctIndex: 1,
    explanation: 'Litiy (Li, tartib raqami 3, nisbiy atom massasi ≈ 7) barcha metallar orasida eng yengilidir.',
  },
  {
    id: 'dq_uz_02',
    subject: 'Ona tili',
    difficulty: 'O‘rta',
    question: '"Kitobni o‘qib chiqdim" gapida "kitobni" so‘zi qaysi gap bo‘lagi vazifasida kelgan?',
    options: ['Ega', 'Aniqlovchi', 'Vositasiz to‘ldiruvchi', 'Hol'],
    correctIndex: 2,
    explanation: 'Tushum kelishigidagi (-ni) ot fe’l kesimga bog‘lanib, vositasiz to‘ldiruvchi vazifasini bajaradi.',
  },
  {
    id: 'dq_eng_02',
    subject: 'Ingliz tili',
    difficulty: 'Oson',
    question: 'Sinonim juftlikni toping: "enormous" so‘ziga ma’nodosh so‘z qaysi?',
    options: ['tiny', 'huge', 'narrow', 'fragile'],
    correctIndex: 1,
    explanation: '"Enormous" — juda katta, ulkan degani. Uning sinonimi "huge".',
  },
  {
    id: 'dq_bio_02',
    subject: 'Biologiya',
    difficulty: 'O‘rta',
    question: 'Fotosintez jarayonida o‘simliklar havoga qaysi gazni ajratib chiqaradi?',
    options: ['Azot', 'Karbonat angidrid', 'Kislorod', 'Vodorod'],
    correctIndex: 2,
    explanation: 'O‘simliklar quyosh nuri ta’sirida CO₂ va suvdan glyukoza hosil qilib, kislorod (O₂) ajratadi.',
  },
  {
    id: 'dq_logic_03',
    subject: 'Mantiq',
    difficulty: 'Mantiqiy',
    question: 'Bir oilada 4 nafar aka-uka bor. Har birining bittadan singlisi bor. Oilada jami nechta farzand bor?',
    options: ['8 ta', '5 ta', '6 ta', '7 ta'],
    correctIndex: 1,
    explanation: '4 nafar o‘g‘il bolaning bitta umumiy singlisi bor. Jami: 4 + 1 = 5 nafar farzand.',
  },
  {
    id: 'dq_math_04',
    subject: 'Matematika',
    difficulty: 'O‘rta',
    question: 'Narxi 200 000 so‘m bo‘lgan mahsulotga avval 10% chegirma berildi, keyin narxi 10% oshirildi. Yakuniy narx qancha?',
    options: ['200 000 so‘m', '198 000 so‘m', '202 000 so‘m', '196 000 so‘m'],
    correctIndex: 1,
    explanation: '10% chegirma: 200 000 × 0.9 = 180 000. 10% oshirish: 180 000 × 1.1 = 198 000 so‘m.',
  },
  {
    id: 'dq_info_03',
    subject: 'Informatika',
    difficulty: 'O‘rta',
    question: 'Python dasturlash tilida `[x**2 for x in range(1, 4)]` ifodasining natijasi nima bo‘ladi?',
    options: ['[1, 4, 9, 16]', '[1, 4, 9]', '[0, 1, 4, 9]', '[2, 4, 6]'],
    correctIndex: 1,
    explanation: 'range(1, 4) da 1, 2, 3 sonlari bor. Ularning kvadratlari: [1, 4, 9].',
  },
  {
    id: 'dq_phys_03',
    subject: 'Fizika',
    difficulty: 'O‘rta',
    question: 'Qarshiligi 10 Om bo‘lgan o‘tkazgichdan 2 A tok o‘tmoqda. Uning uchlaridagi kuchlanish nechaga teng?',
    options: ['5 V', '12 V', '20 V', '8 V'],
    correctIndex: 2,
    explanation: 'Om qonuni: U = I × R = 2 A × 10 Om = 20 V.',
  },
  {
    id: 'dq_logic_04',
    subject: 'Mantiq',
    difficulty: 'Mantiqiy',
    question: 'Agar YANVAR = 6, FEVRAL = 6, MART = 4 bo‘lsa, OKTABR nechaga teng?',
    options: ['5', '6', '7', '8'],
    correctIndex: 1,
    explanation: 'Har bir oy nomidagi harflar soni yozilgan. OKTABR so‘zida 6 ta harf bor.',
  },
  {
    id: 'dq_math_05',
    subject: 'Matematika',
    difficulty: 'Oson',
    question: 'log₂(32) ning qiymati nechaga teng?',
    options: ['4', '5', '6', '16'],
    correctIndex: 1,
    explanation: '2⁵ = 32 bo‘lgani uchun log₂(32) = 5.',
  },
  {
    id: 'dq_eng_03',
    subject: 'Ingliz tili',
    difficulty: 'O‘rta',
    question: 'Bo‘sh joyni to‘ldiring: "Neither Ali nor his friends ___ ready for the trip."',
    options: ['is', 'was', 'are', 'has'],
    correctIndex: 2,
    explanation: '"Neither ... nor" tuzilmasida fe’l o‘ziga eng yaqin turgan ega ("his friends" — ko‘plik) bilan moslashadi -> "are".',
  },
];

export function getTodayIsoDateLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStartOfWeekIsoDateLocal(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyQuestionForDate(dateIso: string): DailyQuestionItem {
  let hash = 0;
  for (let i = 0; i < dateIso.length; i += 1) {
    hash = (hash * 31 + dateIso.charCodeAt(i)) >>> 0;
  }
  const idx = hash % DAILY_QUESTIONS_CATALOG.length;
  return DAILY_QUESTIONS_CATALOG[idx];
}
