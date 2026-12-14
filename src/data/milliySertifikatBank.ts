import { MilliySertifikatSubject } from '../types/school';

export interface MilliySertifikatQuestion {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface MilliySertifikatSubjectConfig {
  subject: MilliySertifikatSubject;
  title: string;
  subtitle: string;
  durationMinutes: number;
  dtmMaxBall: number;
  questions: MilliySertifikatQuestion[];
}

export const MILLIY_SERTIFIKAT_SUBJECTS: MilliySertifikatSubjectConfig[] = [
  {
    subject: 'Matematika',
    title: 'Matematika — Milliy sertifikat',
    subtitle: 'Algebra, geometriya, funksiya va ehtimollar nazariyasi',
    durationMinutes: 25,
    dtmMaxBall: 93,
    questions: [
      {
        id: 'ms_math_1',
        topic: 'Kvadrat tenglama',
        question: 'x² - 7x + 12 = 0 tenglamaning ildizlari yig‘indisi va ko‘paytmasi yig‘indisini toping.',
        options: ['19', '5', '12', '7'],
        correctIndex: 0,
        explanation: 'Viyet teoremasi bo‘yicha x₁ + x₂ = 7, x₁·x₂ = 12. Yig‘indisi: 7 + 12 = 19.',
      },
      {
        id: 'ms_math_2',
        topic: 'Progressiya',
        question: 'Arifmetik progressiyada a₁ = 3 va d = 4 bo‘lsa, dastlabki 10 ta had yig‘indisi S₁₀ nechaga teng?',
        options: ['190', '210', '220', '180'],
        correctIndex: 1,
        explanation: 'S₁₀ = (2a₁ + 9d)/2 × 10 = (6 + 36) × 5 = 42 × 5 = 210.',
      },
      {
        id: 'ms_math_3',
        topic: 'Trigonometriya',
        question: 'sin²(15°) + cos²(15°) + tg(45°) ifodaning qiymatini hisoblang.',
        options: ['1', '2', '1.5', '0'],
        correctIndex: 1,
        explanation: 'Asosiy trigonometrik ayniyatga ko‘ra sin²α + cos²α = 1, tg(45°) = 1. Demak, 1 + 1 = 2.',
      },
      {
        id: 'ms_math_4',
        topic: 'Logarifm',
        question: 'log₃(27) + log₂(16) - log₅(1) ning qiymatini toping.',
        options: ['6', '7', '8', '5'],
        correctIndex: 1,
        explanation: 'log₃(27)=3, log₂(16)=4, log₅(1)=0. Natija: 3 + 4 - 0 = 7.',
      },
      {
        id: 'ms_math_5',
        topic: 'Geometriya',
        question: 'Aylana radiusi 5 sm bo‘lsa, uning yuzasi S (π orqali) nechaga teng?',
        options: ['10π sm²', '25π sm²', '20π sm²', '50π sm²'],
        correctIndex: 1,
        explanation: 'Doira yuzasi S = πR² = π × 5² = 25π sm².',
      },
      {
        id: 'ms_math_6',
        topic: 'Hosila',
        question: 'f(x) = 3x⁴ - 2x + 5 funksiyaning x = 1 nuqtadagi hosilasini toping.',
        options: ['10', '12', '8', '15'],
        correctIndex: 0,
        explanation: "f'(x) = 12x³ - 2. x = 1 da: f'(1) = 12(1) - 2 = 10.",
      },
      {
        id: 'ms_math_7',
        topic: 'Tengsizlik',
        question: '2x - 5 > 7 tengsizlikni qanoatlantiruvchi eng kichik butun son qaysi?',
        options: ['6', '7', '5', '8'],
        correctIndex: 1,
        explanation: '2x > 12 => x > 6. 6 dan katta eng kichik butun son — 7.',
      },
      {
        id: 'ms_math_8',
        topic: 'Ehtimollik',
        question: 'O‘yin toshi (kubik) bir marta tashlanganda juft son tushish ehtimolligi qancha?',
        options: ['1/3', '1/2', '2/3', '1/6'],
        correctIndex: 1,
        explanation: 'Juft sonlar {2, 4, 6} — 3 ta; jami holatlar 6 ta. P = 3/6 = 1/2.',
      },
      {
        id: 'ms_math_9',
        topic: 'Ko‘rsatkichli tenglama',
        question: '3^(x+1) = 81 tenglamaning ildizini toping.',
        options: ['2', '3', '4', '1'],
        correctIndex: 1,
        explanation: '81 = 3⁴. Demak x + 1 = 4 => x = 3.',
      },
      {
        id: 'ms_math_10',
        topic: 'Planimetriya',
        question: 'Muntazam uchburchakning tomoni 4 sm bo‘lsa, uning perimetri nechaga teng?',
        options: ['8 sm', '12 sm', '16 sm', '10 sm'],
        correctIndex: 1,
        explanation: 'Muntazam uchburchakning 3 ta tomoni teng: P = 3 × 4 = 12 sm.',
      },
    ],
  },
  {
    subject: 'Fizika',
    title: 'Fizika — Milliy sertifikat',
    subtitle: 'Mexanika, molekulyar fizika, elektr va optika',
    durationMinutes: 25,
    dtmMaxBall: 93,
    questions: [
      {
        id: 'ms_phys_1',
        topic: 'Kinematika',
        question: 'Tinch holatdan 2 m/s² tezlanish bilan harakatlangan jism 5 sekundda qancha yo‘l bosadi?',
        options: ['10 m', '25 m', '50 m', '20 m'],
        correctIndex: 1,
        explanation: 'S = (a·t²)/2 = (2 × 25)/2 = 25 m.',
      },
      {
        id: 'ms_phys_2',
        topic: 'Dinamika',
        question: 'Massasi 4 kg bo‘lgan jismga 20 N kuch ta’sir qilsa, u qanday tezlanish oladi?',
        options: ['4 m/s²', '5 m/s²', '80 m/s²', '0.2 m/s²'],
        correctIndex: 1,
        explanation: 'Nyutonning 2-qonuni: a = F/m = 20 / 4 = 5 m/s².',
      },
      {
        id: 'ms_phys_3',
        topic: 'Energiya',
        question: 'Massasi 2 kg jism 6 m/s tezlik bilan harakatlanmoqda. Uning kinetik energiyasi qancha?',
        options: ['12 J', '36 J', '72 J', '18 J'],
        correctIndex: 1,
        explanation: 'Ek = (m·v²)/2 = (2 × 36)/2 = 36 J.',
      },
      {
        id: 'ms_phys_4',
        topic: 'Molekulyar fizika',
        question: '27 °C harorat Kelvin shkalasida nechaga teng?',
        options: ['273 K', '300 K', '246 K', '327 K'],
        correctIndex: 1,
        explanation: 'T = t + 273 = 27 + 273 = 300 K.',
      },
      {
        id: 'ms_phys_5',
        topic: 'Elektrostatika',
        question: 'Zaryadlar orasidagi masofa 2 marta oshirilsa, Kulon o‘zaro ta’sir kuchi qanday o‘zgaradi?',
        options: ['2 marta kamayadi', '4 marta kamayadi', '2 marta ortadi', '4 marta ortadi'],
        correctIndex: 1,
        explanation: 'Kulon kuchi F ~ 1/r² bo‘lgani uchun r 2 marta oshsa, kuch 4 marta kamayadi.',
      },
      {
        id: 'ms_phys_6',
        topic: 'O‘zgarmas tok',
        question: 'Qarshiligi 6 Om va 3 Om bo‘lgan ikkita rezistor parallel ulansa, umumiy qarshilik qancha bo‘ladi?',
        options: ['9 Om', '2 Om', '4.5 Om', '1.5 Om'],
        correctIndex: 1,
        explanation: 'R = (R₁·R₂)/(R₁+R₂) = (6×3)/(6+3) = 18/9 = 2 Om.',
      },
      {
        id: 'ms_phys_7',
        topic: 'Optika',
        question: 'Linzaning fokus masofasi F = 0.2 m bo‘lsa, uning optik kuchi nechaga teng?',
        options: ['2 dptr', '5 dptr', '0.5 dptr', '10 dptr'],
        correctIndex: 1,
        explanation: 'D = 1/F = 1 / 0.2 = 5 dioptriya.',
      },
      {
        id: 'ms_phys_8',
        topic: 'Tebranishlar',
        question: 'Tebranish davri T = 0.02 s bo‘lgan to‘lqinning chastotasi qancha?',
        options: ['20 Hz', '50 Hz', '100 Hz', '2 Hz'],
        correctIndex: 1,
        explanation: 'ν = 1/T = 1 / 0.02 = 50 Hz.',
      },
      {
        id: 'ms_phys_9',
        topic: 'Gidrostatika',
        question: 'Zichligi 1000 kg/m³ bo‘lgan suvda 2 m chuqurlikdagi gidrostatik bosim (g=10 m/s²) qancha?',
        options: ['2000 Pa', '20 000 Pa', '500 Pa', '10 000 Pa'],
        correctIndex: 1,
        explanation: 'P = ρ·g·h = 1000 × 10 × 2 = 20 000 Pa (20 kPa).',
      },
      {
        id: 'ms_phys_10',
        topic: 'Atom fizikasi',
        question: 'Alfa-zarracha tarkibi qaysi element yadrosiga mos keladi?',
        options: ['Vodorod', 'Geliy', 'Litiy', 'Neytron'],
        correctIndex: 1,
        explanation: 'Alfa-zarracha 2 ta proton va 2 ta neytrondan iborat Geliy (⁴₂He) yadrosidir.',
      },
    ],
  },
  {
    subject: 'Ona tili',
    title: 'Ona tili va adabiyot — Milliy sertifikat',
    subtitle: 'Fonetika, morfologiya, sintaksis, imlo va adabiy tahlil',
    durationMinutes: 20,
    dtmMaxBall: 63,
    questions: [
      {
        id: 'ms_uz_1',
        topic: 'Fonetika',
        question: 'Qaysi so‘zda jarangsiz undoshlar soni jaranglilardan ko‘p?',
        options: ['kitob', 'paxtakor', 'maktab', 'daraxt'],
        correctIndex: 1,
        explanation: '"Paxtakor" so‘zida p, x, t, k — 4 ta jarangsiz, r — 1 ta jarangli undosh mavjud.',
      },
      {
        id: 'ms_uz_2',
        topic: 'Imlo',
        question: 'Qaysi so‘zda tutuq belgisi (‘) noto‘g‘ri qo‘llangan?',
        options: ['ma’no', 'sa’nat', 'e’lon', 'ta’lim'],
        correctIndex: 1,
        explanation: '"San’at" so‘zida tutuq belgisi "n" dan keyin qo‘yiladi ("sa’nat" emas).',
      },
      {
        id: 'ms_uz_3',
        topic: 'Leksikologiya',
        question: 'O‘zaro antonim so‘zlar berilgan qatorni aniqlang.',
        options: ['baland — yuksak', 'saxiylik — baxillik', 'tez — chaqqon', 'yorug‘ — nurli'],
        correctIndex: 1,
        explanation: 'Saxiylik va baxillik qarama-qarshi ma’noli (antonim) so‘zlardir.',
      },
      {
        id: 'ms_uz_4',
        topic: 'Morfologiya',
        question: 'Sifatning orttirma darajasini hosil qilgan so‘zni toping.',
        options: ['qizg‘ish', 'eng baland', 'katta-katta', 'yashilroq'],
        correctIndex: 1,
        explanation: '"Eng" so‘zi sifat oldidan kelib orttirma darajani hosil qiladi.',
      },
      {
        id: 'ms_uz_5',
        topic: 'Kelishiklar',
        question: 'Qaysi gapda jo‘nalish kelishigi (-ga) o‘rin-payt ma’nosida qo‘llangan?',
        options: [
          'Ukamga kitob oldim',
          'Shaharga bordik',
          'Bahorga qadar kutamiz',
          'O‘qishga kirdi',
        ],
        correctIndex: 2,
        explanation: '"Bahorga qadar" birikmasida -ga qo‘shimchasi payt ma’nosini anglatadi.',
      },
      {
        id: 'ms_uz_6',
        topic: 'Sintaksis',
        question: '"Ilm — baxt kaliti." Ushbu gapda tire (—) nima sababdan qo‘yilgan?',
        options: [
          'Kirish so‘z ajratilgan',
          'Bog‘lamasiz ot-kesim va ega orasida',
          'Uyushiq bo‘laklar orasida',
          'Ko‘chirma gapni ajratish uchun',
        ],
        correctIndex: 1,
        explanation: 'Ega va ot-kesim bog‘lamasiz kelganda ular orasiga tire qo‘yiladi.',
      },
      {
        id: 'ms_uz_7',
        topic: 'So‘z yasalishi',
        question: 'Yasama fe’lni aniqlang.',
        options: ['yozdi', 'ishladi', 'kelmoq', 'bordik'],
        correctIndex: 1,
        explanation: '"Ish" otidan "-la" yasovchi qo‘shimchasi orqali "ishla" fe’li yasalgan.',
      },
      {
        id: 'ms_uz_8',
        topic: 'Adabiyot',
        question: 'Alisher Navoiyning "Xamsa" dostonlaridan birinchisi qaysi?',
        options: ['Farhod va Shirin', 'Hayrat ul-abror', 'Layli va Majnun', 'Sab’ai sayyor'],
        correctIndex: 1,
        explanation: '"Xamsa"ning birinchi dostoni 1483-yilda yozilgan "Hayrat ul-abror" dir.',
      },
      {
        id: 'ms_uz_9',
        topic: 'Adabiyot',
        question: '"O‘tkan kunlar" romanining muallifi kim?',
        options: ['Cho‘lpon', 'Abdulla Qodiriy', 'Oybek', 'G‘afur G‘ulom'],
        correctIndex: 1,
        explanation: 'O‘zbek romanchiligi asoschisi Abdulla Qodiriy "O‘tkan kunlar" asarini yozgan.',
      },
      {
        id: 'ms_uz_10',
        topic: 'Punktuatsiya',
        question: 'Undalma gap boshida kelganda undan keyin qaysi tinish belgisi qo‘yiladi?',
        options: ['Nuqta', 'Vergul yoki undov', 'Ikki nuqta', 'Tire'],
        correctIndex: 1,
        explanation: 'Gap boshidagi undalmadan keyin vergul, kuchli his-hayajon bilan aytilsa undov belgisi qo‘yiladi.',
      },
    ],
  },
  {
    subject: 'Ingliz tili',
    title: 'Ingliz tili — Milliy sertifikat (CEFR)',
    subtitle: 'Grammar, Vocabulary, Reading & Use of English',
    durationMinutes: 20,
    dtmMaxBall: 93,
    questions: [
      {
        id: 'ms_eng_1',
        topic: 'Tenses',
        question: 'By the time we arrived at the station, the train ___ already ___.',
        options: ['has / left', 'had / left', 'was / leaving', 'will / leave'],
        correctIndex: 1,
        explanation: 'O‘tgan zamondagi boshqa bir harakatdan oldin tugallangan ish-harakat uchun Past Perfect (had + V3) ishlatiladi.',
      },
      {
        id: 'ms_eng_2',
        topic: 'Passive Voice',
        question: 'The new school library ___ next month.',
        options: ['will open', 'will be opened', 'is opening', 'opened'],
        correctIndex: 1,
        explanation: 'Majhul nisbat kelasi zamonda: will + be + V3 ("will be opened").',
      },
      {
        id: 'ms_eng_3',
        topic: 'Conditionals',
        question: 'If he ___ earlier, he wouldn’t have missed the flight.',
        options: ['woke up', 'had woken up', 'wakes up', 'would wake up'],
        correctIndex: 1,
        explanation: 'Third Conditional (o‘tgan zamon afsusi): If + Past Perfect, ... would have + V3.',
      },
      {
        id: 'ms_eng_4',
        topic: 'Modals',
        question: 'You ___ wear a uniform at 131-IDUM; it is a mandatory school rule.',
        options: ['must', 'might', 'could', 'needn’t'],
        correctIndex: 0,
        explanation: 'Majburiy qoida (mandatory rule) uchun "must" modal fe’li ishlatiladi.',
      },
      {
        id: 'ms_eng_5',
        topic: 'Relative Clauses',
        question: 'The student ___ won the math olympiad received a gold medal.',
        options: ['which', 'who', 'whose', 'whom'],
        correctIndex: 1,
        explanation: 'Shaxs (student) ga nisbatan ega vazifasida "who" ishlatiladi.',
      },
      {
        id: 'ms_eng_6',
        topic: 'Prepositions',
        question: 'She is very interested ___ learning artificial intelligence.',
        options: ['on', 'at', 'in', 'with'],
        correctIndex: 2,
        explanation: 'Doimiy predlogli birikma: interested in + V-ing / noun.',
      },
      {
        id: 'ms_eng_7',
        topic: 'Vocabulary',
        question: 'Choose the closest synonym for "accurate":',
        options: ['careless', 'precise', 'vague', 'delayed'],
        correctIndex: 1,
        explanation: '"Accurate" — aniq, to‘g‘ri; sinonimi "precise".',
      },
      {
        id: 'ms_eng_8',
        topic: 'Gerund vs Infinitive',
        question: 'We decided ___ our science project before Friday.',
        options: ['finishing', 'to finish', 'finish', 'finished'],
        correctIndex: 1,
        explanation: '"Decide" fe’lidan keyin to-infinitive ishlatiladi: decide to do.',
      },
      {
        id: 'ms_eng_9',
        topic: 'Comparatives',
        question: 'The ___ you practice, the ___ your results become.',
        options: ['more / good', 'more / better', 'most / best', 'much / well'],
        correctIndex: 1,
        explanation: 'Juft qiyosiy konstruksiya: The + comparative ..., the + comparative ... ("The more ..., the better ...").',
      },
      {
        id: 'ms_eng_10',
        topic: 'Articles',
        question: 'Tashkent is ___ capital of Uzbekistan.',
        options: ['a', 'an', 'the', '— (article kerak emas)'],
        correctIndex: 2,
        explanation: 'Yagona poytaxt ma’nosida aniq artikl "the" ishlatiladi.',
      },
    ],
  },
  {
    subject: 'Informatika',
    title: 'Informatika — Milliy sertifikat',
    subtitle: 'Algoritmlar, Python, sanoq sistemalari, ma’lumotlar bazasi va tarmoqlar',
    durationMinutes: 20,
    dtmMaxBall: 93,
    questions: [
      {
        id: 'ms_info_1',
        topic: 'Sanoq sistemalari',
        question: 'O‘n oltilik sanoq sistemasidagi 2F₁₆ soni o‘nlikda nechaga teng?',
        options: ['45', '47', '39', '51'],
        correctIndex: 1,
        explanation: '2×16 + 15×1 = 32 + 15 = 47.',
      },
      {
        id: 'ms_info_2',
        topic: 'Algoritm murakkabligi',
        question: 'Saralangan massivda ikkilik qidiruv (Binary Search) algoritmining vaqt murakkabligi qanday?',
        options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'],
        correctIndex: 1,
        explanation: 'Har bir qadamda izlash sohasi 2 barobar qisqargani uchun murakkablik O(log n).',
      },
      {
        id: 'ms_info_3',
        topic: 'Python',
        question: 'Python da `len("131-IDUM")` funksiyasi qanday qiymat qaytaradi?',
        options: ['7', '8', '9', '6'],
        correctIndex: 1,
        explanation: '"131-IDUM" satrida 8 ta belgi bor (1, 3, 1, -, I, D, U, M).',
      },
      {
        id: 'ms_info_4',
        topic: 'Mantiqiy amallar',
        question: '(1 AND 0) OR (NOT 0) mantiqiy ifodaning natijasi nima?',
        options: ['0', '1', 'Null', '2'],
        correctIndex: 1,
        explanation: '1 AND 0 = 0; NOT 0 = 1; 0 OR 1 = 1.',
      },
      {
        id: 'ms_info_5',
        topic: 'Ma’lumotlar bazasi',
        question: 'SQL so‘rovlar tilida jadvaldan ma’lumotlarni saralab olish uchun qaysi kalit so‘z ishlatiladi?',
        options: ['GROUP BY', 'ORDER BY', 'WHERE', 'INSERT INTO'],
        correctIndex: 1,
        explanation: 'ORDER BY natijalarni o‘sish (ASC) yoki kamayish (DESC) tartibida saralaydi.',
      },
      {
        id: 'ms_info_6',
        topic: 'Kompyuter tarmoqlari',
        question: 'HTTPS protokoli standart holatda qaysi TCP portdan foydalanadi?',
        options: ['80', '21', '443', '25'],
        correctIndex: 2,
        explanation: 'HTTP 80-portda, xavfsiz HTTPS esa 443-portda ishlaydi.',
      },
      {
        id: 'ms_info_7',
        topic: 'Veb texnologiyalar',
        question: 'HTML da tashqi giperhavola yaratish uchun qaysi teg ishlatiladi?',
        options: ['<link>', '<a>', '<href>', '<url>'],
        correctIndex: 1,
        explanation: '<a href="...">...</a> tegi havola yaratadi.',
      },
      {
        id: 'ms_info_8',
        topic: 'Axborot hajmi',
        question: '64 ta belgili alifbodan tuzilgan 10 ta belgili parol necha bit axborot tashkil etadi?',
        options: ['60 bit', '64 bit', '80 bit', '10 bit'],
        correctIndex: 0,
        explanation: '64 = 2⁶ => 1 belgi = 6 bit. 10 ta belgi = 10 × 6 = 60 bit.',
      },
      {
        id: 'ms_info_9',
        topic: 'Python',
        question: 'Quyidagi kod natijasi nima? `a = [10, 20, 30]; print(a[-1])`',
        options: ['10', '20', '30', 'Xato beradi'],
        correctIndex: 2,
        explanation: 'Python ro‘yxatlarida -1 indeks oxirgi elementni (30) qaytaradi.',
      },
      {
        id: 'ms_info_10',
        topic: 'Kiberxavfsizlik',
        question: 'Foydalanuvchi parolini aldash yo‘li bilan soxta sayt orqali o‘g‘irlash hujumi nima deb ataladi?',
        options: ['DDoS', 'Phishing', 'Firewall', 'Backup'],
        correctIndex: 1,
        explanation: 'Phishing — ishonchli tashkilot nomidan niqoblanib maxfiy ma’lumotlarni qo‘lga kiritish.',
      },
    ],
  },
  {
    subject: 'Kimyo',
    title: 'Kimyo — Milliy sertifikat',
    subtitle: 'Umumiy, anorganik va organik kimyo hamda stexiometriya',
    durationMinutes: 25,
    dtmMaxBall: 93,
    questions: [
      {
        id: 'ms_chem_1',
        topic: 'Molyar massa',
        question: 'Sulfat kislota (H₂SO₄) ning nisbiy molekulyar massasi nechaga teng? (H=1, S=32, O=16)',
        options: ['82', '98', '96', '100'],
        correctIndex: 1,
        explanation: 'Mr(H₂SO₄) = 2×1 + 32 + 4×16 = 2 + 32 + 64 = 98.',
      },
      {
        id: 'ms_chem_2',
        topic: 'Gaz qonunlari',
        question: 'Normal sharoitda (n.sh.) 2 mol kislorod (O₂) gazi qancha hajm egallaydi?',
        options: ['22.4 L', '44.8 L', '11.2 L', '67.2 L'],
        correctIndex: 1,
        explanation: 'V = n × Vm = 2 × 22.4 = 44.8 litr.',
      },
      {
        id: 'ms_chem_3',
        topic: 'Atom tuzilishi',
        question: '²³₁₁Na atomi yadrosida nechta neytron mavjud?',
        options: ['11', '12', '23', '34'],
        correctIndex: 1,
        explanation: 'Neytronlar soni N = A - Z = 23 - 11 = 12.',
      },
      {
        id: 'ms_chem_4',
        topic: 'Kimyoviy bog‘lanish',
        question: 'Osh tuzi (NaCl) kristall panjarasida qanday kimyoviy bog‘lanish ustunlik qiladi?',
        options: ['Kovalent qutbsiz', 'Ion bog‘lanish', 'Metall bog‘lanish', 'Vodorod bog‘lanish'],
        correctIndex: 1,
        explanation: 'Tipik metall (Na) va tipik metalmas (Cl) orasida ion bog‘lanish hosil bo‘ladi.',
      },
      {
        id: 'ms_chem_5',
        topic: 'Eritmalar',
        question: '20 g tuz 180 g suvda eritildi. Hosil bo‘lgan eritmadagi tuzning massa ulushi (%) qancha?',
        options: ['10%', '11.1%', '20%', '9%'],
        correctIndex: 0,
        explanation: 'Eritma massasi = 20 + 180 = 200 g. ω = (20 / 200) × 100% = 10%.',
      },
      {
        id: 'ms_chem_6',
        topic: 'Oksidlanish darajasi',
        question: 'KMnO₄ birikmasida marganes (Mn) ning oksidlanish darajasi nechaga teng?',
        options: ['+4', '+6', '+7', '+5'],
        correctIndex: 2,
        explanation: '+1 + x + 4(-2) = 0 => x = +7.',
      },
      {
        id: 'ms_chem_7',
        topic: 'Organik kimyo',
        question: 'Alkanlar gomologik qatorining umumiy formulasi qaysi?',
        options: ['CₙH₂ₙ', 'CₙH₂ₙ₊₂', 'CₙH₂ₙ₋₂', 'CₙH₂ₙ₋₆'],
        correctIndex: 1,
        explanation: 'To‘yingan uglevodorodlar — alkanlar formulasi CₙH₂ₙ₊₂.',
      },
      {
        id: 'ms_chem_8',
        topic: 'pH muhit',
        question: 'Neytral suvli eritmaning 25 °C dagi pH ko‘rsatkichi nechaga teng?',
        options: ['0', '7', '14', '5'],
        correctIndex: 1,
        explanation: 'pH = 7 neytral muhitni bildiradi (<7 kislotali, >7 ishqoriy).',
      },
      {
        id: 'ms_chem_9',
        topic: 'Reaksiya turlari',
        question: 'CaCO₃ -> CaO + CO₂ reaksiyasi qaysi reaksiya turiga kiradi?',
        options: ['Birikish', 'Ajralish (parchalanish)', 'O‘rin olish', 'Almashinish'],
        correctIndex: 1,
        explanation: 'Bitta murakkab moddadan ikki yoki undan ortiq modda hosil bo‘lishi parchalanish reaksiyasidir.',
      },
      {
        id: 'ms_chem_10',
        topic: 'Metallurgiya',
        question: 'Elektr tokini eng yaxshi o‘tkazuvchi metall qaysi?',
        options: ['Temir', 'Kumush', 'Qo‘rg‘oshin', 'Alyuminiy'],
        correctIndex: 1,
        explanation: 'Kumush (Ag) barcha metallar ichida eng yuqori elektr o‘tkazuvchanlikka ega.',
      },
    ],
  },
  {
    subject: 'Biologiya',
    title: 'Biologiya — Milliy sertifikat',
    subtitle: 'Sitologiya, genetika, botanika, zoologiya va odam anatomiyasi',
    durationMinutes: 20,
    dtmMaxBall: 93,
    questions: [
      {
        id: 'ms_bio_1',
        topic: 'Genetika',
        question: 'DNK molekulasida adenin (A) nukleotidiga komplementar bo‘lgan azotli asos qaysi?',
        options: ['Guanin (G)', 'Timin (T)', 'Sitozin (S)', 'Uratsil (U)'],
        correctIndex: 1,
        explanation: 'Chargaff qoidasiga ko‘ra DNK da A=T, G=S komplementar juftlar hosil qiladi.',
      },
      {
        id: 'ms_bio_2',
        topic: 'Sitologiya',
        question: 'Oqsillar sintezi bevosita qaysi hujayra organoidida amalga oshadi?',
        options: ['Lizosoma', 'Ribosoma', 'Sitoplazma membranasi', 'Vakuola'],
        correctIndex: 1,
        explanation: 'Ribosoma iRNK asosida aminokislotalardan oqsil sintezlaydi.',
      },
      {
        id: 'ms_bio_3',
        topic: 'Anatomiya',
        question: 'Odam yuragi nechta kameradan iborat?',
        options: ['2 ta', '3 ta', '4 ta', '5 ta'],
        correctIndex: 2,
        explanation: 'Sutemizuvchilar va odam yuragi 4 kameradan (2 bo‘lmacha va 2 qorincha) iborat.',
      },
      {
        id: 'ms_bio_4',
        topic: 'Hujayra bo‘linishi',
        question: 'Jinsiy hujayralar (gametalar) hosil bo‘lishida xromosomalar soni 2 marta kamayadigan bo‘linish turi qaysi?',
        options: ['Mitoz', 'Meyoz', 'Amitoz', 'Shizogoniya'],
        correctIndex: 1,
        explanation: 'Meyoz natijasida diploid (2n) hujayradan gaploid (n) gametalar hosil bo‘ladi.',
      },
      {
        id: 'ms_bio_5',
        topic: 'Mendel qonunlari',
        question: 'Aa × Aa monogibrid chatishtirishda fenotip bo‘yicha ajralish nisbati (to‘liq dominantlikda) qanday bo‘ladi?',
        options: ['1 : 1', '3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1'],
        correctIndex: 1,
        explanation: 'Dominant belgi (AA, Aa) — 3 qism, retsessiv belgi (aa) — 1 qism (3:1).',
      },
      {
        id: 'ms_bio_6',
        topic: 'Vitaminlar',
        question: 'C vitamini (askorbin kislota) yetishmasligi qaysi kasallikka olib keladi?',
        options: ['Raxit', 'Singa (tsinga)', 'Beri-beri', 'Shapko‘rlik'],
        correctIndex: 1,
        explanation: 'C vitamini tanqisligida milklar qonab, singa kasalligi kelib chiqadi.',
      },
      {
        id: 'ms_bio_7',
        topic: 'Botanika',
        question: 'O‘simlik ildizidan suv va mineral tuzlarni barglarga ko‘taruvchi o‘tkazuvchi to‘qima qaysi?',
        options: ['Floema', 'Ksilema (yog‘ochlik)', 'Po‘kak', 'Kambiy'],
        correctIndex: 1,
        explanation: 'Ksilema suv va minerallarni yuqoriga, floema esa organik moddalarni pastga tashiydi.',
      },
      {
        id: 'ms_bio_8',
        topic: 'Qon tizimi',
        question: 'Qonda kislorod tashuvchi oqsil qanday nomlanadi?',
        options: ['Insulin', 'Gemoglobin', 'Fibrinogen', 'Keratin'],
        correctIndex: 1,
        explanation: 'Eritrotsitlar tarkibidagi gemoglobin o‘pkadan to‘qimalarga kislorod tashiydi.',
      },
      {
        id: 'ms_bio_9',
        topic: 'Ekologiya',
        question: 'Oziq zanjirining birinchi bo‘g‘inini tashkil etuvchi avtotrof organizmlar nima deyiladi?',
        options: ['Konsumentlar', 'Produtsentlar', 'Redutsentlar', 'Parazitlar'],
        correctIndex: 1,
        explanation: 'Produtsentlar (yashil o‘simliklar) noorganik moddalardan organik modda hosil qiladi.',
      },
      {
        id: 'ms_bio_10',
        topic: 'Evolyutsiya',
        question: 'Tabiiy tanlanish nazariyasining asoschisi kim?',
        options: ['Gregor Mendel', 'Charlz Darvin', 'Karl Linney', 'Lui Paster'],
        correctIndex: 1,
        explanation: 'Charlz Darvin 1859-yilda "Turlarning kelib chiqishi" asarida tabiiy tanlanishni asoslab berdi.',
      },
    ],
  },
];

export interface MilliySertifikatEvaluation {
  percentage: number;
  estimatedScore: number;
  gradeLevel: 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'Sertifikatsiz';
  dtmEquivalentPercent: number;
  privilegeNote: string;
}

export function calculateMilliySertifikatResult(
  correctCount: number,
  totalQuestions: number
): MilliySertifikatEvaluation {
  if (totalQuestions <= 0) {
    return {
      percentage: 0,
      estimatedScore: 0,
      gradeLevel: 'Sertifikatsiz',
      dtmEquivalentPercent: 0,
      privilegeNote: 'Natija hisoblanmadi.',
    };
  }
  const percentage = Math.round((correctCount / totalQuestions) * 100);
  // Rash model approximation mapped cleanly to 0-75 / 100 scale:
  // In Uzbekistan Milliy Sertifikat: >=70% -> A+ (100% DTM max), 65-69.9 -> A (100% DTM max),
  // 60-64.9 -> B+ (proportional), 55-59.9 -> B, 50-54.9 -> C+, 46-49.9 -> C
  const estimatedScore = Math.min(100, Math.max(0, Math.round(percentage * 0.92 + (correctCount === totalQuestions ? 8 : 0))));

  let gradeLevel: MilliySertifikatEvaluation['gradeLevel'] = 'Sertifikatsiz';
  let dtmEquivalentPercent = 0;
  let privilegeNote = 'Sertifikat olish uchun kamida 46 ball (C daraja) to‘plash kerak.';

  if (estimatedScore >= 70) {
    gradeLevel = 'A+';
    dtmEquivalentPercent = 100;
    privilegeNote = 'OTMga kirish imtihonida ushbu fandan 100% maksimal ball avtomatik beriladi!';
  } else if (estimatedScore >= 65) {
    gradeLevel = 'A';
    dtmEquivalentPercent = 100;
    privilegeNote = 'A daraja! Ushbu fandan kirish imtihonida maksimal ball olish huquqini beradi.';
  } else if (estimatedScore >= 60) {
    gradeLevel = 'B+';
    dtmEquivalentPercent = Math.round((estimatedScore / 65) * 100);
    privilegeNote = `B+ daraja! OTM testida maksimal ballning ~${dtmEquivalentPercent}% i proporsional qo‘shiladi.`;
  } else if (estimatedScore >= 55) {
    gradeLevel = 'B';
    dtmEquivalentPercent = Math.round((estimatedScore / 65) * 100);
    privilegeNote = `B daraja! Proporsional imtiyoz (${dtmEquivalentPercent}%) amal qiladi.`;
  } else if (estimatedScore >= 50) {
    gradeLevel = 'C+';
    dtmEquivalentPercent = Math.round((estimatedScore / 65) * 100);
    privilegeNote = `C+ daraja! Proporsional ball (${dtmEquivalentPercent}%) olish mumkin.`;
  } else if (estimatedScore >= 46) {
    gradeLevel = 'C';
    dtmEquivalentPercent = Math.round((estimatedScore / 65) * 100);
    privilegeNote = `C daraja (o‘tish chegarasi). Yuqoriroq imtiyoz uchun 65+ ball maqsad qiling.`;
  }

  return {
    percentage,
    estimatedScore,
    gradeLevel,
    dtmEquivalentPercent: Math.min(100, dtmEquivalentPercent),
    privilegeNote,
  };
}
