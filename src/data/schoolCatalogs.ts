import { ClubItem, LibraryBook, LibraryQuizQuestion, RewardItem } from '../types/school';

export const LIBRARY_BOOKS: LibraryBook[] = [
  {
    id: 'book_algebra_10',
    title: 'Algebra va analiz asoslari (10-sinf darsligi)',
    author: 'Sh. Alimov, O. Xolmuxamedov',
    category: 'textbook',
    gradeLabel: '10-sinf',
    subject: 'Matematika',
    description:
      'Trigonometrik funksiyalar, hosila va uning tatbiqlari, kombinatorika hamda ehtimollar nazariyasi bo‘yicha asosiy davlat darsligi.',
    pdfUrl: 'https://eduportal.uz',
    pagesCount: 248,
    totalCopies: 5,
    reservedCount: 0,
  },
  {
    id: 'book_informatika_9_11',
    title: 'Informatika va axborot texnologiyalari (Python & Algoritmlar)',
    author: 'B. Boltaboyev, M. Aripov',
    category: 'textbook',
    gradeLabel: '9–11-sinf',
    subject: 'Informatika',
    description:
      'Python dasturlash tili asoslari, ma’lumotlar tuzilmasi, HTML/CSS veb-texnologiyalar va ma’lumotlar bazasi bilan ishlash qo‘llanmasi.',
    pdfUrl: 'https://kitob.uz',
    pagesCount: 212,
    totalCopies: 5,
    reservedCount: 0,
  },
  {
    id: 'book_physics_10',
    title: 'Fizika: Mexanika, Molekulyar fizika va Elektrodinamika',
    author: 'N. Turdiyev, K. Tursunmetov',
    category: 'textbook',
    gradeLabel: '10–11-sinf',
    subject: 'Fizika',
    description:
      'Kinematika, dinamika qonunlari, termodinamika va elektr zanjirlari bo‘yicha laboratoriya mashg‘ulotlari bilan darslik.',
    pdfUrl: 'https://eduportal.uz',
    pagesCount: 236,
    totalCopies: 5,
    reservedCount: 0,
  },
  {
    id: 'book_english_prep',
    title: 'English Grammar & Academic Vocabulary (B1–B2)',
    author: 'R. Murphy & 131-IDUM Metodika Kengashi',
    category: 'textbook',
    gradeLabel: '7–11-sinf',
    subject: 'Ingliz tili',
    description:
      'Ingliz tili grammatikasi, matn o‘qish (Reading) va insho yozish ko‘nikmalarini rivojlantiruvchi maktab o‘quv qo‘llanmasi.',
    pdfUrl: 'https://kitob.uz',
    pagesCount: 194,
    totalCopies: 5,
    reservedCount: 0,
  },
  {
    id: 'book_olympiad_math',
    title: 'Olimpiada masalalari to‘plami (Matematika & Mantiq)',
    author: 'T. Azlarov, H. Mansurov',
    category: 'olympiad',
    gradeLabel: '6–11-sinf',
    subject: 'Matematika',
    description:
      'Tuman, shahar va respublika fan olimpiadalariga tayyorgarlik ko‘ruvchi iqtidorli o‘quvchilar uchun saralangan masalalar va yechimlar.',
    pdfUrl: 'https://ziyonet.uz',
    pagesCount: 176,
    totalCopies: 5,
    reservedCount: 0,
  },
  {
    id: 'book_o_tgan_kunlar',
    title: 'O‘tkan kunlar (Tavsiya etilgan badiiy adabiyot)',
    author: 'Abdulla Qodiriy',
    category: 'fiction',
    gradeLabel: '8–11-sinf',
    subject: 'Adabiyot',
    description:
      'O‘zbek romanchiligining ilk va eng sara durdonasi. Vatanparvarlik, ma’rifat va insoniy qadriyatlar haqida o‘lmas asar.',
    pdfUrl: 'https://ziyonet.uz',
    pagesCount: 380,
    totalCopies: 5,
    reservedCount: 0,
  },
  {
    id: 'book_sariq_dev',
    title: 'Sariq devni minib (Tavsiya etilgan badiiy adabiyot)',
    author: 'Xudoyberdi To‘xtaboyev',
    category: 'fiction',
    gradeLabel: '5–8-sinf',
    subject: 'Adabiyot',
    description:
      'Hoshimjonning sarguzashtlari orqali mehnatsevarlik, ilm olish va halollikning qadrini ko‘rsatuvchi qiziqarli qissa.',
    pdfUrl: 'https://ziyonet.uz',
    pagesCount: 224,
    totalCopies: 5,
    reservedCount: 0,
  },
];

export const BOOK_READER_SUMMARIES: Record<string, string[]> = {
  book_algebra_10: [
    '1-bob: Haqiqiy sonlar va sonli ketma-ketliklar. Limit tushunchasi va uzluksizlik xossalari.',
    '2-bob: Trigonometrik funksiyalar, yig‘indi va ayirma formulalari hamda tenglamalarni yechish usullari.',
    '3-bob: Hosila, funksiyaning o‘sish-kamayish oraliqlari va ekstremum nuqtalarini topish.',
  ],
  book_informatika_9_11: [
    '1-bo‘lim: Algoritmlash asoslari, chiziqli, tarmoqlanuvchi va takrorlanuvchi jarayonlar.',
    '2-bo‘lim: Python dasturlash tilida ro‘yxatlar, funksiyalar va fayllar bilan ishlash.',
    '3-bo‘lim: Zamonaviy veb-ilovalar arxitekturasi va ma’lumotlar bazasi xavfsizligi.',
  ],
  book_physics_10: [
    '1-bob: To‘g‘ri chiziqli tekis va tekis tezlanuvchan harakat. Nyuton qonunlari.',
    '2-bob: Molekulyar-kinetik nazariya asoslari, ideal gaz holat tenglamasi.',
    '3-bob: Elektrostatika, doimiy elektr toki va Om qonuni amaliy masalalari.',
  ],
  book_english_prep: [
    'Unit 1–4: Present, Past & Future Tenses in Academic Contexts.',
    'Unit 5–8: Modal Verbs, Conditionals, and Passive Voice for IELTS Writing.',
    'Unit 9–12: Reading Strategies, Skimming, Scanning, and Essay Structure.',
  ],
  book_olympiad_math: [
    'Bo‘lim 1: Sonlar nazariyasi — bo‘linish alomatlari, qoldiqlar arifmetikasi va Diofant tenglamalari.',
    'Bo‘lim 2: Kombinatorika — Dirixle prinsipi, graflar va invariant usuli.',
    'Bo‘lim 3: Planimetriya — uchburchaklar va aylanalarga oid nostandart masalalar.',
  ],
  book_o_tgan_kunlar: [
    '1-qism: Otabek va Kumushbibi taqdiri, XIX asr o‘rtalaridagi Toshkent va Marg‘ilon hayoti.',
    '2-qism: Ma’rifatparvarlik g‘oyalari, adolat va halollik uchun kurash.',
    '3-qism: Asarning tarbiyaviy ahamiyati va tarixiy xotira saboqlari.',
  ],
  book_sariq_dev: [
    '1-bob: Sehrli qalpoqcha va Hoshimjonning darsdan qochish bilan bog‘liq sarguzashtlari.',
    '2-bob: Bilimsizlik oqibatlari — kasb tanlash va mehnatning haqiqiy qadrini anglash.',
    '3-bob: Xulosa — haqiqiy muvaffaqiyat faqat bilim, intizom va halol mehnat bilan keladi.',
  ],
};

export const BOOK_MINI_QUIZZES: Record<string, LibraryQuizQuestion[]> = {
  book_algebra_10: [
    {
      question: '10-sinf Algebra darsligining 1-bobida qaysi asosiy tushuncha yoritilgan?',
      options: [
        'Haqiqiy sonlar, limit va uzluksizlik xossalari',
        'Faqat natural sonlarni ko‘paytirish jadvali',
        'Geometrik jismlarning hajmi',
      ],
      correctIndex: 0,
    },
    {
      question: 'Funksiyaning o‘sish-kamayish oraliqlari va ekstremum nuqtalarini topishda nima qo‘llaniladi?',
      options: ['Vektor skalyar ko‘paytmasi', 'Hosila', 'Pifagor teoremasi'],
      correctIndex: 1,
    },
    {
      question: 'Trigonometrik tenglamalar va yig‘indi formulalari nechanchi bobda keltirilgan?',
      options: ['3-bobda', '1-bobda', '2-bobda'],
      correctIndex: 2,
    },
  ],
  book_informatika_9_11: [
    {
      question: 'Algoritm turlari haqidagi 1-bo‘limda qaysi jarayonlar o‘rganiladi?',
      options: [
        'Chiziqli, tarmoqlanuvchi va takrorlanuvchi jarayonlar',
        'Faqat matn terish qoidalari',
        'Elektr zanjirini kavsharlash',
      ],
      correctIndex: 0,
    },
    {
      question: 'Qo‘llanmaning 2-bo‘limida qaysi dasturlash tilidagi ro‘yxatlar va funksiyalar ko‘riladi?',
      options: ['Pascal', 'Python', 'Assembler'],
      correctIndex: 1,
    },
    {
      question: '3-bo‘lim qaysi mavzuga bag‘ishlangan?',
      options: [
        'Matn muharriri shriftlari',
        'Kompyuter sichqonchasini tozalash',
        'Zamonaviy veb-ilovalar arxitekturasi va ma’lumotlar bazasi xavfsizligi',
      ],
      correctIndex: 2,
    },
  ],
  book_physics_10: [
    {
      question: 'Mexanika qismida harakat qonunlarini kimning qonunlari asosida tahlil qilamiz?',
      options: ['Nyuton qonunlari', 'Mendeleyev qonuni', 'Guk va Paskal jadvali'],
      correctIndex: 0,
    },
    {
      question: 'Ideal gaz holat tenglamasi fizikaning qaysi bo‘limiga kiradi?',
      options: ['Optika', 'Molekulyar-kinetik nazariya', 'Yadro fizikasi'],
      correctIndex: 1,
    },
    {
      question: 'Doimiy elektr toki zanjiridagi asosiy bog‘lanish qaysi qonun orqali ifodalanadi?',
      options: ['Arximed qonuni', 'Boyle-Mariott qonuni', 'Om qonuni'],
      correctIndex: 2,
    },
  ],
  book_english_prep: [
    {
      question: 'Unit 1–4 bo‘limlarida asosan nima o‘rganiladi?',
      options: [
        'Present, Past & Future Tenses in Academic Contexts',
        'Faqat fonetik belgilar',
        'Badiiy adabiyot tarjimalari',
      ],
      correctIndex: 0,
    },
    {
      question: 'IELTS Writing uchun zarur grammatik mavzular qaysi bo‘limda jamlangan?',
      options: ['Unit 1–4', 'Unit 5–8 (Modal Verbs, Conditionals, Passive Voice)', 'Faqat lug‘at qismida'],
      correctIndex: 1,
    },
    {
      question: 'Skimming va Scanning usullari qaysi ko‘nikma uchun o‘rgatiladi?',
      options: ['Listening', 'Speaking', 'Reading Strategies'],
      correctIndex: 2,
    },
  ],
  book_olympiad_math: [
    {
      question: 'Diofant tenglamalari va qoldiqlar arifmetikasi qaysi bo‘lim tarkibiga kiradi?',
      options: ['Sonlar nazariyasi (Bo‘lim 1)', 'Stereometriya', 'Ehtimollar nazariyasi'],
      correctIndex: 0,
    },
    {
      question: 'Dirixle prinsipi va invariant usuli qaysi yo‘nalishda qo‘llaniladi?',
      options: ['Trigonometriya', 'Kombinatorika (Bo‘lim 2)', 'Logarifmlar'],
      correctIndex: 1,
    },
    {
      question: 'Uchburchaklar va aylanalarga oid nostandart masalalar qaysi bo‘limda berilgan?',
      options: ['Bo‘lim 1', 'Bo‘lim 2', 'Planimetriya (Bo‘lim 3)'],
      correctIndex: 2,
    },
  ],
  book_o_tgan_kunlar: [
    {
      question: '«O‘tkan kunlar» romanining muallifi kim?',
      options: ['Abdulla Qodiriy', 'Cho‘lpon', 'Oybek'],
      correctIndex: 0,
    },
    {
      question: 'Asardagi asosiy qahramonlar Otabek va Kumushbibining hayoti qaysi shaharlar bilan bog‘liq?',
      options: ['Buxoro va Xiva', 'Toshkent va Marg‘ilon', 'Samarqand va Termiz'],
      correctIndex: 1,
    },
    {
      question: 'Romanda qaysi asosiy g‘oyalar ilgari surilgan?',
      options: [
        'Texnik kashfiyotlar tarixi',
        'Sayohat kundaliklari',
        'Ma’rifatparvarlik, adolat, halollik va tarixiy xotira',
      ],
      correctIndex: 2,
    },
  ],
  book_sariq_dev: [
    {
      question: '«Sariq devni minib» qissasining bosh qahramoni kim?',
      options: ['Hoshimjon', 'Qoravoy', 'Otabek'],
      correctIndex: 0,
    },
    {
      question: 'Qissada sehrli qalpoqcha bilan bog‘liq sarguzashtlar nimani ko‘rsatib beradi?',
      options: [
        'Ilmsiz ham muvaffaqiyatga erishish mumkinligini',
        'Bilimsizlikning salbiy oqibatlarini va mehnat qadrini',
        'Faqat sehrgarlik sirlarini',
      ],
      correctIndex: 1,
    },
    {
      question: 'Asarning asosiy xulosasi nimadan iborat?',
      options: [
        'Darsdan qochish foydali',
        'Barcha ishlarni tasodif hal qiladi',
        'Haqiqiy muvaffaqiyat faqat bilim, intizom va halol mehnat bilan keladi',
      ],
      correctIndex: 2,
    },
  ],
};

export function getBookMiniQuiz(book: LibraryBook): LibraryQuizQuestion[] {
  if (
    book.quizQuestions &&
    book.quizQuestions.length === 3 &&
    book.quizQuestions.every(
      (q) =>
        q.question?.trim() &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        q.options.every((opt) => opt.trim())
    )
  ) {
    return book.quizQuestions;
  }
  if (BOOK_MINI_QUIZZES[book.id]) {
    return BOOK_MINI_QUIZZES[book.id];
  }
  const chapters =
    book.chaptersSummary && book.chaptersSummary.length > 0
      ? book.chaptersSummary
      : BOOK_READER_SUMMARIES[book.id] || [];
  const firstChapter = chapters[0] || book.description.slice(0, 110);
  const categoryLabel =
    book.category === 'textbook'
      ? 'O‘quv darsligi'
      : book.category === 'olympiad'
        ? 'Olimpiada to‘plami'
        : 'Badiiy adabiyot';

  return [
    {
      question: `«${book.title}» kitobi qaysi fan va yo‘nalishga oid?`,
      options: [
        `${book.subject} (${categoryLabel})`,
        'Jismoniy tarbiya va suzish',
        'Musiqa asboblari tarixi',
      ],
      correctIndex: 0,
    },
    {
      question: `Ushbu kitob muallifi va maqsadli sinfi to‘g‘ri ko‘rsatilgan qatorni toping:`,
      options: [
        'Noma’lum muallif · 1-sinf',
        `${book.author} · ${book.gradeLabel}`,
        'Faqat o‘qituvchilar uchun nizom',
      ],
      correctIndex: 1,
    },
    {
      question: 'Kitob konspekti / mazmunida keltirilgan asosiy mavzu qaysi?',
      options: [
        'Sport musobaqalari jadvali',
        'Maktab oshxonasi menyusi',
        firstChapter,
      ],
      correctIndex: 2,
    },
  ];
}

export const SCHOOL_CLUBS: ClubItem[] = [
  {
    id: 'club_dasturlash',
    name: 'Dasturlash',
    category: 'IT va Texnologiya',
    teacherName: 'Axmedov Dilshod (Informatika)',
    scheduleText: 'Dushanba va Chorshanba · 15:00 – 16:30',
    room: '304-xona (IT Lab)',
    description:
      'Python, JavaScript va zamonaviy veb-dasturlash asoslarini amaliy loyihalar orqali o‘rganish to‘garagi.',
    maxCapacity: 24,
  },
  {
    id: 'club_robototexnika',
    name: 'Robototexnika',
    category: 'Muhandislik',
    teacherName: 'Tursunov Sardor (Fizika/Texnologiya)',
    scheduleText: 'Seshanba va Payshanba · 15:00 – 16:30',
    room: '108-xona (STEM Lab)',
    description:
      'Arduino, sensorlar, Lego Mindstorms hamda robotlar musobaqalariga tayyorlov amaliy mashg‘ulotlari.',
    maxCapacity: 20,
  },
  {
    id: 'club_shaxmat',
    name: 'Shaxmat',
    category: 'Intellektual sport',
    teacherName: 'Karimov Rustam (Sport ustasi)',
    scheduleText: 'Dushanba, Chorshanba, Juma · 14:30 – 16:00',
    room: '205-xona (Shaxmat zali)',
    description:
      'Debyutlar nazariyasi, taktik kombinatsiyalar, endshpil mahorati va maktablararo turnirlarga tayyorgarlik.',
    maxCapacity: 30,
  },
  {
    id: 'club_ingliz_tili',
    name: 'Ingliz tili',
    category: 'Xorijiy tillar',
    teacherName: 'Rahimova Dilnoza (Ingliz tili)',
    scheduleText: 'Seshanba va Juma · 14:45 – 16:15',
    room: '214-xona',
    description:
      'Speaking Club, debatlar, akademik o‘qish hamda IELTS va CEFR B2 darajasiga tayyorlov klubi.',
    maxCapacity: 25,
  },
  {
    id: 'club_matematika_olimpiada',
    name: 'Matematika olimpiada zaxirasi',
    category: 'Aniq fanlar',
    teacherName: 'Xasanov Otabek (Matematika)',
    scheduleText: 'Payshanba va Shanba · 14:30 – 16:00',
    room: '301-xona',
    description:
      'Tuman va shahar olimpiadalariga tayyorgarlik ko‘ruvchi 6–11-sinf o‘quvchilari uchun chuqurlashtirilgan mashg‘ulotlar.',
    maxCapacity: 22,
  },
];

export const REWARD_ITEMS: RewardItem[] = [
  {
    id: 'reward_library_book',
    title: 'Kutubxonadan badiiy yoki test kitob',
    description:
      'Maktab kutubxonasidan tanlangan yangi badiiy adabiyot yoki imtihon tayyorlov to‘plamini esdalik sifatida olish.',
    costCoins: 100,
    category: 'book',
  },
  {
    id: 'reward_souvenir_pack',
    title: '131-IDUM esdalik sovg‘alar to‘plami',
    description:
      'Maktab logotipi tushirilgan maxsus daftar, ruchka va «IDUM Faol O‘quvchisi» ko‘krak nishoni.',
    costCoins: 150,
    category: 'gift',
  },
  {
    id: 'reward_event_pass',
    title: 'Tadbir va ekskursiyaga bepul imtiyozli yo‘llanma',
    description:
      'Maktab tomonidan tashkil etiladigan madaniy-ma’rifiy safar yoki maxsus tadbirga bepul VIP yo‘llanma.',
    costCoins: 200,
    category: 'pass',
  },
  {
    id: 'reward_honor_cert',
    title: 'Direktor imzosi bilan «IDUM Faxriy Yorlig‘i»',
    description:
      'Maktab direktori tomonidan tantanali ravishda topshiriladigan faxriy yorliq va ota-onaga tashakkurnoma.',
    costCoins: 250,
    category: 'certificate',
  },
];
