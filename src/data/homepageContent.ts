import { UserRole } from '../types/school';

export type LanguageCode = 'uz' | 'ru' | 'en';

export type ShowcaseTabId = 'live-system' | 'today' | 'daily-question' | 'future' | 'mentoring';

export type LivePreviewRole = 'student' | 'teacher' | 'parent';

export interface AcademicTrackShowcaseItem {
  id: 'math' | 'physics' | 'it' | 'english';
  title: string;
  weeklyHours: string;
  focusLabel: string;
  description: string;
  facultyNote: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ProblemSolutionCard {
  metric: string;
  problem: string;
  solutionLabel: string;
  solutionText: string;
  source: string;
  targetTab: ShowcaseTabId;
}

export interface DailyChallengeItem {
  id: string;
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CareerTrackItem {
  id: string;
  title: string;
  subjects: string[];
  sertifikatHint: string;
  careers: string;
  weeklyHoursTip: string;
}

export interface HomepageTranslation {
  nav: {
    home: string;
    loginNav: string;
    why: string;
    today: string;
    capabilities: string;
    news: string;
    contact: string;
    loginAction: string;
    fontToggleLabel: string;
  };
  hero: {
    kicker: string;
    titleLead: string;
    titleAccent: string;
    titleTail: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    quickToday: string;
    quickQuestion: string;
    quickHelp: string;
    motto: string;
    mottoAuthor: string;
    schoolPhotoTitle: string;
    schoolPhotoDesc: string;
  };
  stats: {
    kicker: string;
    title: string;
    subtitle: string;
    studentsLabel: string;
    studentsCaption: string;
    teachersLabel: string;
    teachersCaption: string;
    classesLabel: string;
    classesCaption: string;
    modulesLabel: string;
    modulesCaption: string;
    pendingData: string;
  };
  why: {
    kicker: string;
    title: string;
    subtitle: string;
    cards: ProblemSolutionCard[];
    pisaHighlight: string;
    pisaNote: string;
    advantageTitle: string;
    advantages: {
      title: string;
      desc: string;
    }[];
  };
  interactive: {
    kicker: string;
    title: string;
    subtitle: string;
    tabs: {
      id: ShowcaseTabId;
      label: string;
    }[];
    livePreviewPanel: {
      heading: string;
      desc: string;
      sampleTag: string;
      roleTabs: { id: LivePreviewRole; label: string }[];
      student: {
        title: string;
        coinLabel: string;
        coinValue: string;
        timetableTitle: string;
        lessons: { period: string; subject: string; room: string }[];
        gradesTitle: string;
        grades: { subject: string; score: string }[];
        cta: string;
      };
      teacher: {
        title: string;
        classLabel: string;
        matrixHint: string;
        rows: { label: string; scores: number[] }[];
        dates: string[];
        toolsNote: string;
        cta: string;
      };
      parent: {
        title: string;
        attendanceTitle: string;
        attendanceStatus: string;
        gpaLabel: string;
        gpaValue: string;
        noticeTitle: string;
        noticeText: string;
        cta: string;
      };
    };
    todayPanel: {
      heading: string;
      classSelectLabel: string;
      liveStatusPrefix: string;
      activeLessonLabel: string;
      breakLabel: string;
      offHoursLabel: string;
      minutesLeft: string;
      lessonWord: string;
      bellScheduleTitle: string;
      openCabinetCta: string;
    };
    dailyQuestionPanel: {
      heading: string;
      desc: string;
      correctMsg: string;
      wrongMsg: string;
      tryAgain: string;
      claimCoinCta: string;
      questions: DailyChallengeItem[];
    };
    futurePanel: {
      heading: string;
      desc: string;
      subjectsLabel: string;
      sertifikatLabel: string;
      careersLabel: string;
      tipLabel: string;
      openSimulatorCta: string;
      tracks: CareerTrackItem[];
    };
    mentoringPanel: {
      heading: string;
      desc: string;
      studentTitle: string;
      studentItems: { title: string; detail: string }[];
      teacherTitle: string;
      teacherItems: { title: string; detail: string }[];
      openPortalCta: string;
    };
  };
  tracksShowcase: {
    kicker: string;
    title: string;
    subtitle: string;
    items: AcademicTrackShowcaseItem[];
  };
  capabilities: {
    kicker: string;
    title: string;
    subtitle: string;
    items: {
      id: string;
      title: string;
      description: string;
    }[];
  };
  portals: {
    kicker: string;
    title: string;
    subtitle: string;
    cabinetSuffix: string;
    roleTitles: Record<UserRole, string>;
    roleSubtitles: Record<UserRole, string>;
  };
  news: {
    kicker: string;
    title: string;
    ctaLogin: string;
    readMore: string;
    emptyTitle: string;
    emptyDesc: string;
    closeBtn: string;
    defaultCategory: string;
    viewAllBtn: string;
    telegramChannelCta: string;
    telegramHandle: string;
    readFullBtn: string;
    openTelegramPost: string;
    videoBadge: string;
    viewsLabel: string;
    filters: {
      all: string;
      news: string;
      achievements: string;
    };
    loadMoreBtn: string;
    loadingMore: string;
    fetchErrorNotice: string;
    retryBtn: string;
    staleNotice: string;
    allNewsTitle: string;
    allNewsSubtitle: string;
    backHomeBtn: string;
  };
  eventsSection: {
    kicker: string;
    title: string;
    subtitle: string;
    seatsLabel: string;
    registerCta: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  prideSection: {
    kicker: string;
    title: string;
    subtitle: string;
    rankingCta: string;
    emptyTitle: string;
    emptyDesc: string;
    achievementLabel: string;
  };
  faqSection: {
    kicker: string;
    title: string;
    subtitle: string;
    items: FaqItem[];
  };
  telegramBanner: {
    kicker: string;
    title: string;
    description: string;
    note: string;
    cta: string;
    channelCta: string;
  };
  footer: {
    description: string;
    quickLinksTitle: string;
    contactTitle: string;
    address: string;
    scheduleHours: string;
    supportTitle: string;
    supportDesc: string;
    resetBtn: string;
    copyright: string;
    cityTag: string;
    privacyLabel: string;
    termsLabel: string;
    channelLabel: string;
  };
  legal: {
    privacyTitle: string;
    privacyUpdated: string;
    privacyIntro: string;
    privacySections: { heading: string; body: string }[];
    termsTitle: string;
    termsUpdated: string;
    termsIntro: string;
    termsSections: { heading: string; body: string }[];
    backHomeBtn: string;
  };
}

export const HOMEPAGE_COPY: Record<LanguageCode, HomepageTranslation> = {
  uz: {
    nav: {
      home: 'Bosh sahifa',
      loginNav: 'Kirish',
      why: 'Nega kerak?',
      today: 'Bugun',
      capabilities: 'Imkoniyatlar',
      news: 'Yangiliklar',
      contact: 'Aloqa',
      loginAction: 'Kirish',
      fontToggleLabel: 'Matn o‘lchami (100% / 112% / 125%)',
    },
    hero: {
      kicker: 'Toshkent shahri · 131-sonli ixtisoslashtirilgan maktab',
      titleLead: '131-IDUM — ',
      titleAccent: 'raqamli ta’lim platformasi',
      titleTail: ' yangi avlodi',
      subtitle:
        'O‘quvchilar, o‘qituvchilar, ota-onalar va maktab ma’muriyati uchun yagona raqamli ta’lim platformasi. Elektron jurnal, jonli dars jadvali, E-kutubxona, Milliy sertifikat va o‘zaro yordam — barchasi bir joyda.',
      primaryCta: 'Kabinetga kirish',
      secondaryCta: 'Imkoniyatlar bilan tanishish',
      quickToday: 'Bugungi jadval',
      quickQuestion: 'Kun savoli',
      quickHelp: 'Yordam',
      motto: '«Yangi O‘zbekiston maktab ostonasidan boshlanadi!»',
      mottoAuthor: 'Shavkat Mirziyoyev',
      schoolPhotoTitle: '131-IDUM raqamli ekotizimi',
      schoolPhotoDesc:
        '5 ta shaxsiy kabinet, matritsa elektron jurnal, onlayn testlar va shaffof davomat nazorati.',
    },
    stats: {
      kicker: 'Jonli ko‘rsatkichlar',
      title: '131-IDUM raqamlarda',
      subtitle: 'Ma’lumotlar maktabning haqiqiy Firestore bazasidan olinadi va muntazam yangilanadi.',
      studentsLabel: 'O‘quvchilar soni',
      studentsCaption: 'Tasdiqlangan o‘quvchilar',
      teachersLabel: 'O‘qituvchilar soni',
      teachersCaption: 'Faol pedagoglar tarkibi',
      classesLabel: 'Sinflar soni',
      classesCaption: 'Faol sinflar',
      modulesLabel: 'Asosiy modullar',
      modulesCaption: 'Yagona ekotizim imkoniyatlari',
      pendingData: 'Bazadan kutilmoqda',
    },
    why: {
      kicker: 'Ilmiy asos va yechim',
      title: 'Nega aynan 131-IDUM platformasi?',
      subtitle:
        'Xalqaro tadqiqotlar (OECD PISA, TALIS) va mahalliy maktab muammolari tahlili asosida yaratilgan amaliy yechimlar.',
      cards: [
        {
          metric: '141 000',
          problem:
            'o‘quvchi o‘rni Toshkentda yetishmaydi. Sinflar gavjum bo‘lgani uchun ustoz har bir o‘quvchiga alohida vaqt topa olmaydi.',
          solutionLabel: 'YECHIM →',
          solutionText: 'Yordam markazi: kuchli o‘quvchilar tengdoshlariga mentorlik qilib +10 IDUM Coin oladi',
          source: 'Kun.uz · 15.10.2026',
          targetTab: 'mentoring',
        },
        {
          metric: '14%',
          problem:
            '15 yoshli o‘quvchilardan matnni tushunishda minimal darajaga yetgan. Matematikada esa bu ko‘rsatkich — 19%.',
          solutionLabel: 'YECHIM →',
          solutionText: 'Milliy sertifikat simulyatori, Kun savoli va E-Kutubxona konspektlari',
          source: 'OECD PISA 2022',
          targetTab: 'future',
        },
        {
          metric: '55%',
          problem:
            'ustozlar uchun eng katta stress — sinf intizomi va turli darajadagi o‘quvchilarga moslashish hamda hujjatbozlik.',
          solutionLabel: 'YECHIM →',
          solutionText: 'Matritsa jurnal, 6 bosqichli Dars ishlanmasi (Word/PDF) va Avto-test tuzuvchi',
          source: 'OECD TALIS 2024',
          targetTab: 'mentoring',
        },
        {
          metric: '40%',
          problem:
            'o‘quvchi 2 hafta ichida kamida bir marta kechikkan, 37% i esa kamida bitta darsni qoldirgan.',
          solutionLabel: 'YECHIM →',
          solutionText: '«Bugun» jonli dars taymeri, kunlik davomat va ota-ona ma’lumotnomasi',
          source: 'OECD PISA 2025',
          targetTab: 'today',
        },
        {
          metric: '48%',
          problem:
            'o‘quvchigina ota-onasi bilan haftada bir marta maktabdagi o‘zlashtirishi va muammolari haqida gaplashadi.',
          solutionLabel: 'YECHIM →',
          solutionText: 'Ota-onalar kabineti, sinf rahbari e’lonlari va maktab bilan jonli chat',
          source: 'OECD PISA 2025',
          targetTab: 'mentoring',
        },
        {
          metric: '10%',
          problem:
            'o‘quvchi oyiga bir necha marta bulling yoki bosimga uchraydi. Bu har 10 o‘quvchidan biri degani.',
          solutionLabel: 'YECHIM →',
          solutionText: 'Anonim Ishonch qutisi va Profilaktika inspektori bilan tezkor himoya',
          source: 'OECD PISA 2025',
          targetTab: 'mentoring',
        },
      ],
      pisaHighlight:
        'OECD PISA maktablarni «peer-to-peer tutoring» (o‘quvchilarning bir-biriga yordam berishi) bo‘yicha ham baholaydi. 131-IDUM platformasidagi Yordam markazi va Mentorlik tizimi aynan shu xalqaro standart asosida ishlaydi.',
      pisaNote:
        'PISA va TALIS raqamlari xalqaro tadqiqotlarga, 141 000 raqami esa Toshkent shahri ko‘rsatkichiga asoslangan.',
      advantageTitle: 'Oddiy saytlardan nimasi bilan ustun?',
      advantages: [
        {
          title: 'Matritsa jurnal + Choraklik avtomatik hisob',
          desc: 'O‘qituvchi kimda baho kamligini chorak oxirida emas, shu haftaning o‘zida ko‘radi.',
        },
        {
          title: 'Avto-baholanadigan test va uyga vazifalar',
          desc: 'Yechilgan test natijasi jurnalga tushadi va avtomatik IDUM Coin qo‘shiladi.',
        },
        {
          title: 'E-Kutubxona + Viktorina + Kitob broni',
          desc: 'PDF darslik va konspektni o‘qib, 3 ta savol bilan +15 Coin yutish va kutubxonadan kitob band qilish.',
        },
        {
          title: '5 ta himoyalangan kabinet + QR pasport',
          desc: 'O‘quvchi, Ustoz, Ota-ona, Admin va Inspektor rollari real Firestore qoidalari bilan ajratilgan.',
        },
      ],
    },
    interactive: {
      kicker: 'Jonli maktab vositalari',
      title: 'Tizimga kirmasdan imkoniyatlarni sinab ko‘ring',
      subtitle:
        'Platformaning asosiy interaktiv modullari bilan shu yerning o‘zida tanishing — to‘liq ma’lumotlar kabinet ichida saqlanadi.',
      tabs: [
        { id: 'live-system', label: 'Jonli tizim' },
        { id: 'today', label: 'Bugun va Qo‘ng‘iroqlar' },
        { id: 'daily-question', label: 'Kun savoli' },
        { id: 'future', label: 'Kelajak yo‘li' },
        { id: 'mentoring', label: 'Yordam va Ustozlar' },
      ],
      livePreviewPanel: {
        heading: 'Jonli tizim — 1 klik bilan kabinetlarni ko‘ring',
        desc: 'Tizimga kirmasdan turib O‘quvchi, O‘qituvchi va Ota-ona kabinetlari qanday ishlashini amalda sinab ko‘ring.',
        sampleTag: 'Interaktiv namuna ko‘rinishi',
        roleTabs: [
          { id: 'student', label: 'O‘quvchi kabineti' },
          { id: 'teacher', label: 'O‘qituvchi kabineti' },
          { id: 'parent', label: 'Ota-ona kabineti' },
        ],
        student: {
          title: 'O‘quvchi kundalik paneli',
          coinLabel: 'IDUM Coin balansi',
          coinValue: '145 Coin',
          timetableTitle: 'Bugungi darslar namunasi',
          lessons: [
            { period: '1-dars · 08:30', subject: 'Matematika', room: '204-xona' },
            { period: '2-dars · 09:25', subject: 'Fizika', room: '308-xona' },
            { period: '3-dars · 10:25', subject: 'Ingliz tili', room: '112-xona' },
          ],
          gradesTitle: 'So‘nggi baholar',
          grades: [
            { subject: 'Matematika', score: '5' },
            { subject: 'Fizika', score: '5' },
            { subject: 'Informatika', score: '5' },
          ],
          cta: 'O‘quvchi kabinetiga kirish',
        },
        teacher: {
          title: 'Matritsa elektron jurnal (10-B namuna)',
          classLabel: 'Katakchani bosib bahoni o‘zgartirib ko‘ring',
          matrixHint: 'O‘qituvchi baholarni bir jadvalda kiritadi, choraklik ball avtomatik hisoblanadi.',
          dates: ['02.12', '04.12', '06.12'],
          rows: [
            { label: 'O‘quvchi #1 (10-B)', scores: [5, 4, 5] },
            { label: 'O‘quvchi #2 (10-B)', scores: [4, 5, 5] },
            { label: 'O‘quvchi #3 (10-B)', scores: [5, 5, 5] },
          ],
          toolsNote: 'Kabinet ichida: 6 bosqichli Dars ishlanmasi (Word/PDF) va Avto-test tuzuvchi ham mavjud.',
          cta: 'O‘qituvchi kabinetiga kirish',
        },
        parent: {
          title: 'Ota-onalar nazorat paneli',
          attendanceTitle: 'Bugungi davomat holati',
          attendanceStatus: 'Darsda · 08:25 qayd etilgan',
          gpaLabel: 'Joriy o‘rtacha ball',
          gpaValue: '4.8 / 5.0',
          noticeTitle: 'Sinf rahbari e’loni',
          noticeText: 'Juma kuni soat 14:30 da Matematika olimpiadasi tayyorgarlik mashg‘uloti o‘tkaziladi.',
          cta: 'Ota-ona kabinetiga kirish',
        },
      },
      todayPanel: {
        heading: 'Bugungi darslar va jonli qo‘ng‘iroq taymeri',
        classSelectLabel: 'Sinfni tanlang',
        liveStatusPrefix: 'Hozirgi holat',
        activeLessonLabel: 'dars davom etmoqda',
        breakLabel: 'Tanaffus vaqti — keyingi darsga tayyorgarlik',
        offHoursLabel: 'Darsdan tashqari vaqt (1-smena 08:30 da boshlanadi)',
        minutesLeft: 'daq. qoldi',
        lessonWord: 'dars',
        bellScheduleTitle: 'Rasmiy qo‘ng‘iroqlar jadvali (1–8 soat)',
        openCabinetCta: 'Shaxsiy jadvalni kabinetda ko‘rish',
      },
      dailyQuestionPanel: {
        heading: 'Kun savoli — Bilimingizni hozir sinang',
        desc: 'Har kuni mantiq, matematika, fizika yoki informatika bo‘yicha 1 ta savol. O‘quvchi kabinetida to‘g‘ri javob uchun +5 IDUM Coin beriladi!',
        correctMsg: 'Barakalla! Javobingiz to‘g‘ri.',
        wrongMsg: 'Bu safar biroz boshqacha. Izohni o‘qib qayta urinib ko‘ring.',
        tryAgain: 'Qayta urinish',
        claimCoinCta: 'Kabinetga kirib +5 IDUM Coin olish',
        questions: [
          {
            id: 'dq-1',
            subject: 'Matematika',
            question: 'Agar sinfdagi 24 nafar o‘quvchining 75 foizi olimpiada mashg‘ulotiga qatnashsa, nechta o‘quvchi qatnashmaydi?',
            options: ['4 nafar', '6 nafar', '8 nafar', '18 nafar'],
            correctIndex: 1,
            explanation: '24 ning 75% i — 18 nafar o‘quvchi. Qolgan 25% i esa 24 - 18 = 6 nafar o‘quvchi.',
          },
          {
            id: 'dq-2',
            subject: 'Informatika',
            question: 'Ikkilik sanoq tizimidagi 10110₂ soni o‘nlik sanoq tizimida nechaga teng?',
            options: ['18', '20', '22', '26'],
            correctIndex: 2,
            explanation: '1×16 + 0×8 + 1×4 + 1×2 + 0×1 = 16 + 4 + 2 = 22.',
          },
          {
            id: 'dq-3',
            subject: 'Fizika',
            question: 'Jism 18 km/soat tezlik bilan harakatlanmoqda. Uning tezligi m/s da qanchaga teng?',
            options: ['3 m/s', '5 m/s', '6.5 m/s', '10 m/s'],
            correctIndex: 1,
            explanation: '18 km/soat ni 3.6 ga bo‘lamiz: 18 / 3.6 = 5 m/s.',
          },
        ],
      },
      futurePanel: {
        heading: 'Kelajak yo‘li va Milliy sertifikat tayyorgarligi',
        desc: '9–11-sinf o‘quvchilari yo‘nalishini tanlab, Milliy sertifikat simulyatorida vaqtga qarshi mashq qilishi va ballarini oldindan hisoblashi mumkin.',
        subjectsLabel: 'Asosiy fanlar',
        sertifikatLabel: 'Milliy sertifikat imtiyozi',
        careersLabel: 'Kelajak kasblari',
        tipLabel: 'Haftalik tavsiya',
        openSimulatorCta: 'Simulyatorni kabinetda ochish',
        tracks: [
          {
            id: 'it',
            title: 'IT, Dasturlash va Sun’iy intellekt',
            subjects: ['Matematika', 'Informatika', 'Ingliz tili'],
            sertifikatHint: 'Matematika va Ingliz tilidan B2/Milliy sertifikat kirish imtihonida maksimal ball beradi.',
            careers: 'Software Engineer, Data Scientist, Kiberxavfsizlik mutaxassisi',
            weeklyHoursTip: 'Haftada 3 ta algoritmik masala + 2 ta Milliy sertifikat mini-testi.',
          },
          {
            id: 'engineering',
            title: 'Muhandislik va Fizika',
            subjects: ['Fizika', 'Matematika', 'Chizmachilik'],
            sertifikatHint: 'Fizika va Matematika fanlaridan Milliy sertifikat 60+ ball bilan oliygohda ustunlik beradi.',
            careers: 'Robototexnika muhandisi, Energetika, Aviatsiya va Arxitektura',
            weeklyHoursTip: 'Formula bankini takrorlash + haftalik 20 savolli vaqt simulyatsiyasi.',
          },
          {
            id: 'medicine',
            title: 'Tibbiyot va Biotexnologiya',
            subjects: ['Biologiya', 'Kimyo', 'Ona tili'],
            sertifikatHint: 'Biologiya va Kimyodan Milliy sertifikat tibbiyot yo‘nalishlarida hal qiluvchi ahamiyatga ega.',
            careers: 'Shifokor, Genetik, Farmatsevt, Biotexnolog',
            weeklyHoursTip: 'E-Kutubxonadagi konspektlar + har kuni 15 daqiqa Kimyo/Biologiya testi.',
          },
          {
            id: 'economics',
            title: 'Iqtisodiyot, Moliya va Boshqaruv',
            subjects: ['Matematika', 'Ingliz tili', 'Tarix'],
            sertifikatHint: 'Matematika va Ingliz tili (IELTS/CEFR) xalqaro universitetlar uchun asosiy talab.',
            careers: 'Moliyaviy tahlilchi, Biznes menejer, Iqtisodchi',
            weeklyHoursTip: 'Mantiqiy foiz masalalari + iqtisodiy matnlarni tahlil qilish.',
          },
        ],
      },
      mentoringPanel: {
        heading: 'O‘quvchi va O‘qituvchi kabinetidagi kuchli vositalar',
        desc: '131-IDUM platformasi har ikkala tomonning vaqtini tejash va o‘zaro yordam madaniyatini rivojlantirish uchun qurilgan.',
        studentTitle: 'O‘quvchilar uchun',
        studentItems: [
          {
            title: 'Yordam markazi (Peer Mentoring)',
            detail: 'Qiyin mavzuda savol bering — yordam bergan tengdoshingizga +10 IDUM Coin va Mentor nishoni beriladi.',
          },
          {
            title: 'Qo‘shimcha darsga yozilish & QR Pasport',
            detail: 'Ustozning bo‘sh konsultatsiya vaqtiga bir bosishda yoziling va shaxsiy QR pasportdan foydalaning.',
          },
          {
            title: 'Sinf chati va Anonim Ishonch qutisi',
            detail: 'O‘ng tomondan ochiluvchi ixcham chat paneli va psixolog/inspektorga maxfiy murojaat.',
          },
        ],
        teacherTitle: 'O‘qituvchilar uchun',
        teacherItems: [
          {
            title: 'Matritsa elektron jurnal',
            detail: '24 nafar o‘quvchi va sanalar bir jadvalda, choraklik yakuniy baho avtomatik hisoblanadi.',
          },
          {
            title: '6 bosqichli Dars ishlanmasi + Word/PDF',
            detail: '45 daqiqalik rasmiy dars rejasini interaktiv metodlar bilan yaratib darhol yuklab olish.',
          },
          {
            title: 'Test tuzuvchi va Sinf rahbari e’loni',
            detail: '4 variantli testlarni sinfga yuborib avtomatik baholash va ota-onalarga o‘qilganlik nazorati bilan xabar yuborish.',
          },
        ],
        openPortalCta: 'Kabinetga kirish',
      },
    },
    capabilities: {
      kicker: 'Platforma imkoniyatlari',
      title: 'Bitta platforma — barcha imkoniyatlar',
      subtitle: 'Maktab hayotidagi asosiy o‘quv, nazorat va muloqot jarayonlari yagona tizimga birlashtirilgan.',
      items: [
        {
          id: 'schedule',
          title: 'Dars jadvali',
          description: 'Haftalik darslar, xona raqamlari va jonli dars taymeri bir ekranda tartiblangan.',
        },
        {
          id: 'grading',
          title: 'Elektron baholash',
          description: 'Matritsa ko‘rinishidagi elektron jurnal va avtomatik choraklik hisob-kitob.',
        },
        {
          id: 'attendance',
          title: 'Davomat nazorati',
          description: 'Kunlik davomat qaydnomasi, sababli ma’lumotnomalar va tezkor bildirishnomalar.',
        },
        {
          id: 'homework',
          title: 'Uyga vazifalar',
          description: 'Har bir fan bo‘yicha topshiriqlar, muddat nazorati va dars konspektlari.',
        },
        {
          id: 'tests',
          title: 'Onlayn testlar',
          description: 'Avtomatik tekshiriladigan fan testlari, Milliy sertifikat mashqlari va IDUM Coin.',
        },
        {
          id: 'classes',
          title: 'Sinflar boshqaruvi',
          description: 'Sinflar ro‘yxati, o‘zlashtirish reytingi va sinf rahbari nazorati tizimi.',
        },
        {
          id: 'communication',
          title: 'Muloqot va Ishonch qutisi',
          description: 'O‘quvchi, ota-ona, sinf rahbari va anonim ishonch qutisi uchun xavfsiz aloqa.',
        },
        {
          id: 'library',
          title: 'Elektron kutubxona',
          description: 'PDF darsliklar, konspektlar, +15 Coin mini-viktorina va maktab kutubxonasi broni.',
        },
      ],
    },
    portals: {
      kicker: 'Shaxsiy kabinetlar',
      title: 'Rolingizni tanlab tizimga kiring',
      subtitle:
        'O‘quvchi va ota-onalar ro‘yxatdan o‘tishlari mumkin; o‘qituvchi, admin va inspektor hisoblari maktab ma’muriyati tomonidan ochiladi.',
      cabinetSuffix: 'kabineti',
      roleTitles: {
        student: 'O‘quvchi',
        teacher: 'O‘qituvchi',
        admin: 'Admin',
        inspector: 'Profilaktika inspektori',
        parent: 'Ota-ona',
      },
      roleSubtitles: {
        student: 'Dars jadvali, baholar, testlar, kutubxona va IDUM Coin kabineti',
        teacher: 'Matritsa jurnal, dars ishlanmasi, test tuzuvchi va konsultatsiyalar',
        admin: 'Maktab, sinflar, foydalanuvchilar, e-kutubxona va jadvallar',
        inspector: 'Tasdiqlangan profilaktik holatlar, ishonch qutisi va nazorat',
        parent: 'Farzand baholari, davomat va sinf rahbariga ma’lumotnoma',
      },
    },
    news: {
      kicker: 'Yangiliklar va e’lonlar',
      title: 'Maktab hayotidan so‘nggi yangiliklar',
      ctaLogin: 'Kabinet orqali kirish',
      readMore: 'Batafsil →',
      emptyTitle: 'Maktab yangiliklari Telegram kanalimizda',
      emptyDesc:
        'Rasmiy @chilonzor131_IDUMhayoti Telegram kanalimizdagi barcha e’lonlar va tadbirlar shu yerda sinxron ko‘rsatiladi.',
      closeBtn: 'Yopish',
      defaultCategory: 'Maktab hayoti',
      viewAllBtn: 'Barcha yangiliklar →',
      telegramChannelCta: 'Telegram kanalga o‘tish',
      telegramHandle: '@chilonzor131_IDUMhayoti',
      readFullBtn: 'Davomi',
      openTelegramPost: 'Telegramda ko‘rish',
      videoBadge: 'Video',
      viewsLabel: 'ko‘rish',
      filters: {
        all: 'Hammasi',
        news: 'Yangiliklar',
        achievements: 'Yutuqlar',
      },
      loadMoreBtn: 'Yana yuklash',
      loadingMore: 'Yuklanmoqda...',
      fetchErrorNotice:
        'Yangiliklarni yuklashda vaqtinchalik uzilish yuz berdi. Rasmiy kanalimiz orqali barcha nashrlarni bevosita ko‘rishingiz mumkin.',
      retryBtn: 'Qayta urinish',
      staleNotice: 'Oxirgi saqlangan ma’lumotlar ko‘rsatilmoqda',
      allNewsTitle: '131-IDUM — Barcha yangiliklar va yutuqlar',
      allNewsSubtitle:
        '@chilonzor131_IDUMhayoti rasmiy Telegram kanalidan jonli e’lonlar, maktab tadbirlari va o‘quvchilarimiz yutuqlari.',
      backHomeBtn: 'Bosh sahifaga qaytish',
    },
    tracksShowcase: {
      kicker: 'Ixtisoslashtirilgan yo‘nalishlar',
      title: 'Chuqurlashtirilgan fanlar va ustozlar jamoasi',
      subtitle: '131-IDUM o‘quvchilarni olimpiada, Milliy sertifikat va yetakchi oliygohlarga tayyorlaydigan 4 asosiy yo‘nalish.',
      items: [
        {
          id: 'math',
          title: 'Matematika',
          weeklyHours: 'Haftada 8+ soat',
          focusLabel: 'Olimpiada va Milliy sertifikat',
          description: 'Algebra, geometriya, mantiqiy tahlil va xalqaro olimpiada masalalari bo‘yicha chuqurlashtirilgan darslar.',
          facultyNote: 'Matematika kafedrasi ustozlari hamda peer-mentorlik mashg‘ulotlari',
        },
        {
          id: 'physics',
          title: 'Fizika',
          weeklyHours: 'Haftada 6+ soat',
          focusLabel: 'Tajriba va Muhandislik',
          description: 'Mexanika, elektr, optika va laboratoriya tajribalari bilan muhandislik oliygohlariga tizimli tayyorgarlik.',
          facultyNote: 'Fizika-matematika ustozlari va amaliy laboratoriya mashg‘ulotlari',
        },
        {
          id: 'it',
          title: 'IT va Informatika',
          weeklyHours: 'Haftada 6+ soat',
          focusLabel: 'Algoritmlar va Dasturlash',
          description: 'Python, veb-texnologiyalar, algoritmik fikrlash va sun’iy intellekt asoslari bo‘yicha amaliy kurslar.',
          facultyNote: 'Axborot texnologiyalari jamoasi va loyihaviy seminarlar',
        },
        {
          id: 'english',
          title: 'Ingliz tili',
          weeklyHours: 'Haftada 6+ soat',
          focusLabel: 'IELTS / CEFR B2–C1',
          description: 'Akademik o‘qish, tinglab tushunish, yozish va erkin muloqot orqali xalqaro sertifikatlarga tayyorgarlik.',
          facultyNote: 'Xorijiy tillar kafedrasi va nutq amaliyoti klublari',
        },
      ],
    },
    eventsSection: {
      kicker: 'Tadbirlar taqvimi',
      title: 'Ochiq tadbirlar va olimpiadalar',
      subtitle: 'Maktab ma’muriyati tomonidan e’lon qilingan yaqinlashib kelayotgan tadbirlar — joylar Firestore bazasidan real vaqtda ko‘rsatiladi.',
      seatsLabel: 'O‘rinlar',
      registerCta: 'Kabinet orqali yozilish',
      emptyTitle: 'Hozircha rejalashtirilgan ochiq tadbirlar kutilmoqda',
      emptyDesc: 'Yangi olimpiada, uchrashuv yoki ochiq eshiklar kuni e’lon qilinishi bilan shu taqvimda ko‘rinadi.',
    },
    prideSection: {
      kicker: 'Maktab faxrlari',
      title: 'Olimpiada yutuqlari va sinf faolligi',
      subtitle: 'Rasmiy e’lon qilingan olimpiada natijalari, tanlov g‘oliblari va sinf reytingi bir joyda.',
      rankingCta: 'Sinf va o‘quvchi reytingini kabinetda ko‘rish',
      emptyTitle: 'Maktabimiz yutuqlari bilan tanishing',
      emptyDesc: 'Olimpiada va tanlov g‘oliblari haqidagi eng so‘nggi xabarlarni @chilonzor131_IDUMhayoti kanalidan kuzating.',
      achievementLabel: 'Yutuq',
    },
    faqSection: {
      kicker: 'Ko‘p beriladigan savollar',
      title: 'Platformadan foydalanish bo‘yicha savol-javoblar',
      subtitle: 'Ota-onalar va o‘quvchilar tomonidan eng ko‘p beriladigan savollarga qisqa va aniq javoblar.',
      items: [
        {
          id: 'faq-reg',
          question: 'O‘quvchi va ota-onalar tizimga qanday ro‘yxatdan o‘tadi?',
          answer: 'Yuqoridagi «Kirish» tugmasi yoki kabinetlar bo‘limidan «Ro‘yxatdan o‘tish» ni tanlang. O‘quvchi o‘z sinfini, ota-ona esa farzandining sinfi va ism-familiyasini ko‘rsatadi. Maktab administratori tasdiqlaganidan so‘ng kabinet darhol ochiladi.',
        },
        {
          id: 'faq-staff',
          question: 'O‘qituvchi, admin va inspektorlar ham mustaqil ro‘yxatdan o‘tadimi?',
          answer: 'Yo‘q. Xavfsizlik qoidasiga ko‘ra xodimlar (o‘qituvchi, admin, profilaktika inspektori) hisoblari faqat maktab administratori tomonidan yaratiladi va berilgan login-parol bilan kiriladi.',
        },
        {
          id: 'faq-coin',
          question: 'IDUM Coin qanday yig‘iladi va nimaga xizmat qiladi?',
          answer: 'O‘quvchilar Kun savoliga to‘g‘ri javob (+5 Coin), E-Kutubxona viktorinasi (+15 Coin), Yordam markazida tengdoshiga yordam (+10 Coin) hamda fan testlari orqali coin to‘plab sinf reytingida faolligini oshiradi.',
        },
        {
          id: 'faq-trust',
          question: 'Ishonch qutisi haqiqatan ham maxfiymi?',
          answer: 'Ha. O‘quvchi chat panelidagi «Ishonch qutisi» bo‘limidan anonim murojaat yuborishi mumkin — bunday xabarlarda o‘quvchining ismi saqlanmaydi va murojaat bevosita profilaktika inspektori hamda mas’ul ma’muriyatga yetkaziladi.',
        },
        {
          id: 'faq-pwa',
          question: 'Platformani telefonga ilova kabi o‘rnatsa bo‘ladimi?',
          answer: 'Ha. Android/Chrome’da «Ilova sifatida o‘rnatish» tugmasi orqali, iPhone Safari’da esa Ulashish → «Bosh ekranga qo‘shish» orqali telefoningiz ekraniga alohida ilova ikonkasini qo‘shishingiz mumkin.',
        },
      ],
    },
    telegramBanner: {
      kicker: 'Rasmiy Telegram ekotizimi',
      title: '131-IDUM Telegram kanali va boti',
      description: 'Maktab hayoti, olimpiada g‘oliblari va kundalik e’lonlarni @chilonzor131_IDUMhayoti kanalida hamda @131idum_bot orqali kuzatib boring.',
      note: 'Yangiliklar rasmiy Telegram kanalimiz bilan bevosita sinxronlanadi va maktab saytida real vaqt rejimida ko‘rsatiladi.',
      cta: '@131idum_bot ni ochish',
      channelCta: '@chilonzor131_IDUMhayoti kanaliga o‘tish',
    },
    footer: {
      description:
        '131-sonli ixtisoslashtirilgan davlat umumta’lim maktabining yagona raqamli ta’lim, baholash, davomat va muloqot platformasi.',
      quickLinksTitle: 'Tezkor havolalar',
      contactTitle: 'Maktab manzili va aloqa',
      address: 'Toshkent shahri, Chilonzor tumani, 131-sonli ixtisoslashtirilgan davlat umumta’lim maktabi',
      scheduleHours: 'Dush–Shan, 08:00–18:00',
      supportTitle: 'Qo‘llab-quvvatlash xizmati',
      supportDesc: 'Kirishda muammo yoki parolni tiklash zarur bo‘lsa, maktab IT-administratori bilan bog‘laning.',
      resetBtn: 'Parolni tiklash / Texnik yordam',
      copyright: 'Barcha huquqlar himoyalangan.',
      cityTag: 'Toshkent shahri · Raqamli maktab ekotizimi',
      privacyLabel: 'Maxfiylik siyosati',
      termsLabel: 'Foydalanish shartlari',
      channelLabel: 'Kanal: @chilonzor131_IDUMhayoti',
    },
    legal: {
      privacyTitle: 'Maxfiylik siyosati',
      privacyUpdated: 'Oxirgi yangilanish: 2026-yil',
      privacyIntro:
        '131-sonli ixtisoslashtirilgan davlat umumta’lim maktabi (131-IDUM) raqamli ta’lim platformasi foydalanuvchilarining shaxsiy ma’lumotlarini himoya qilishga jiddiy yondashadi.',
      privacySections: [
        {
          heading: '1. To‘planadigan ma’lumotlar',
          body: 'Platforma o‘quvchilar, ota-onalar, o‘qituvchilar va ma’muriyat uchun faqat ta’lim jarayoni (dars jadvali, baholar, davomat, uyga vazifa va rasmiy muloqot) uchun zarur bo‘lgan ism-familiya, sinf va aloqa ma’lumotlarini saqlaydi.',
        },
        {
          heading: '2. Ma’lumotlardan foydalanish va xavfsizlik',
          body: 'Barcha ma’lumotlar himoyalangan Firebase infratuzilmasida shifrlangan holda saqlanadi va rolga asoslangan kirish nazorati (RBAC) bilan himoyalanadi. Uchinchi shaxslarga tijorat maqsadida ma’lumot berilmaydi.',
        },
        {
          heading: '3. Ommaviy yangiliklar va Telegram kanali',
          body: 'Bosh sahifa va «Yangiliklar» bo‘limida maktabning rasmiy @chilonzor131_IDUMhayoti Telegram kanalidan olingan ochiq maktab e’lonlari va tadbir xabarlari ko‘rsatiladi.',
        },
        {
          heading: '4. Aloqa va murojaatlar',
          body: 'Shaxsiy ma’lumotlarni yangilash yoki o‘chirish bo‘yicha maktab IT-ma’muriyatiga +998 71 200 01 31 telefon raqami orqali murojaat qilishingiz mumkin.',
        },
      ],
      termsTitle: 'Foydalanish shartlari',
      termsUpdated: 'Oxirgi yangilanish: 2026-yil',
      termsIntro:
        '131-IDUM raqamli platformasidan foydalanish orqali siz maktabning ichki tartib-qoidalari va raqamli axloq me’yorlariga amal qilishga rozilik bildirasiz.',
      termsSections: [
        {
          heading: '1. Hisob va kirish huquqi',
          body: 'Har bir foydalanuvchi o‘z login va parolini maxfiy saqlashi shart. O‘quvchi va ota-ona hisoblari maktab administratori tomonidan tasdiqlanganidan so‘ng faollashadi.',
        },
        {
          heading: '2. Akademik halollik va muloqot madaniyati',
          body: 'Sinf chatlari, Yordam markazi va onlayn testlarda hurmat, halollik va ta’lim standartlariga rioya qilinishi lozim. Taqiqlangan yoki haqoratli kontent joylash man etiladi.',
        },
        {
          heading: '3. Ishonch qutisi va xavfsizlik',
          body: 'Anonim Ishonch qutisi faqat o‘quvchilar xavfsizligi va ruhiy qo‘llab-quvvatlash uchun mo‘ljallangan. Yolg‘on xabarlar yuborish tavsiya etilmaydi.',
        },
        {
          heading: '4. O‘zgartirishlar',
          body: 'Maktab ma’muriyati platforma imkoniyatlarini rivojlantirish barobarida foydalanish shartlarini yangilash huquqini saqlab qoladi.',
        },
      ],
      backHomeBtn: 'Bosh sahifaga qaytish',
    },
  },
  ru: {
    nav: {
      home: 'Главная',
      loginNav: 'Вход',
      why: 'Зачем это?',
      today: 'Сегодня',
      capabilities: 'Возможности',
      news: 'Новости',
      contact: 'Контакты',
      loginAction: 'Войти',
      fontToggleLabel: 'Размер текста (100% / 112% / 125%)',
    },
    hero: {
      kicker: 'г. Ташкент · Специализированная школа №131',
      titleLead: '131-IDUM — ',
      titleAccent: 'цифровая образовательная',
      titleTail: ' платформа нового поколения',
      subtitle:
        'Единая цифровая образовательная платформа для учеников, учителей, родителей и администрации школы. Электронный журнал, живое расписание, E-библиотека, Нацсертификат и взаимопомощь — всё в одном месте.',
      primaryCta: 'Войти в кабинет',
      secondaryCta: 'Ознакомиться с возможностями',
      quickToday: 'Расписание дня',
      quickQuestion: 'Вопрос дня',
      quickHelp: 'Помощь',
      motto: '«Новый Узбекистан начинается со школьного порога!»',
      mottoAuthor: 'Шавкат Мирзиёев',
      schoolPhotoTitle: 'Цифровая экосистема 131-IDUM',
      schoolPhotoDesc:
        '5 личных кабинетов, матричный электронный журнал, онлайн-тесты и прозрачный контроль посещаемости.',
    },
    stats: {
      kicker: 'Живые показатели',
      title: '131-IDUM в цифрах',
      subtitle: 'Данные загружаются напрямую из школьной базы Firestore и регулярно обновляются.',
      studentsLabel: 'Учеников',
      studentsCaption: 'Подтверждённые учащиеся',
      teachersLabel: 'Учителей',
      teachersCaption: 'Активный педсостав',
      classesLabel: 'Классов',
      classesCaption: 'Активные классы',
      modulesLabel: 'Модулей платформы',
      modulesCaption: 'Инструменты единой экосистемы',
      pendingData: 'Ожидание данных из базы',
    },
    why: {
      kicker: 'Исследования и решения',
      title: 'Зачем школе платформа 131-IDUM?',
      subtitle:
        'Реальные школьные задачи и международные исследования (OECD PISA, TALIS), решённые внутри единой системы.',
      cards: [
        {
          metric: '141 000',
          problem:
            'ученических мест не хватает в Ташкенте. Из-за переполненных классов учитель не успевает уделить внимание каждому.',
          solutionLabel: 'РЕШЕНИЕ →',
          solutionText: 'Центр помощи: сильные ученики помогают одноклассникам и получают +10 IDUM Coin',
          source: 'Kun.uz · 15.10.2026',
          targetTab: 'mentoring',
        },
        {
          metric: '14%',
          problem:
            '15-летних учащихся испытывают трудности с пониманием текста, а по математике этот показатель достигает 19%.',
          solutionLabel: 'РЕШЕНИЕ →',
          solutionText: 'Тренажёр Нацсертификата, Вопрос дня и конспекты E-библиотеки',
          source: 'OECD PISA 2022',
          targetTab: 'future',
        },
        {
          metric: '55%',
          problem:
            'учителей отмечают главным стрессом дисциплину, разный уровень подготовки в классе и бумажную нагрузку.',
          solutionLabel: 'РЕШЕНИЕ →',
          solutionText: 'Матричный журнал, конструктор планов уроков (Word/PDF) и авто-тесты',
          source: 'OECD TALIS 2024',
          targetTab: 'mentoring',
        },
        {
          metric: '40%',
          problem:
            'учеников хотя бы раз опоздали за последние 2 недели, а 37% пропустили хотя бы один урок.',
          solutionLabel: 'РЕШЕНИЕ →',
          solutionText: 'Живой таймер уроков «Сегодня», ежедневная посещаемость и справки родителей',
          source: 'OECD PISA 2025',
          targetTab: 'today',
        },
        {
          metric: '48%',
          problem:
            'учеников обсуждают школьные дела и успеваемость с родителями хотя бы раз в неделю.',
          solutionLabel: 'РЕШЕНИЕ →',
          solutionText: 'Кабинет родителей, объявления классного руководителя и живой чат',
          source: 'OECD PISA 2025',
          targetTab: 'mentoring',
        },
        {
          metric: '10%',
          problem:
            'учащихся сталкиваются с буллингом несколько раз в месяц — это каждый десятый школьник.',
          solutionLabel: 'РЕШЕНИЕ →',
          solutionText: 'Анонимный ящик доверия и оперативная связь с инспектором профилактики',
          source: 'OECD PISA 2025',
          targetTab: 'mentoring',
        },
      ],
      pisaHighlight:
        'OECD PISA также оценивает школы по модели «peer-to-peer tutoring» (взаимообучение учеников). Центр помощи и менторство 131-IDUM построены именно по этому стандарту.',
      pisaNote: 'Данные PISA и TALIS относятся к исследованиям образования, а 141 000 — к показателю по Ташкенту.',
      advantageTitle: 'Ключевые преимущества экосистемы 131-IDUM',
      advantages: [
        {
          title: 'Матричный журнал + авторасчёт четверти',
          desc: 'Пробелы в оценках видны сразу на текущей неделе, а не в конце четверти.',
        },
        {
          title: 'Автопроверка тестов и домашних заданий',
          desc: 'Оценки автоматически попадают в журнал с начислением IDUM Coin.',
        },
        {
          title: 'E-библиотека + викторина + бронь книг',
          desc: 'Чтение PDF и конспектов, +15 Coin за 3 вопроса и бронирование бумажных книг.',
        },
        {
          title: '5 защищённых кабинетов + QR-паспорт',
          desc: 'Разделение прав для ученика, учителя, родителя, админа и инспектора в Firestore.',
        },
      ],
    },
    interactive: {
      kicker: 'Интерактивные инструменты',
      title: 'Попробуйте модули платформы до входа',
      subtitle: 'Оцените живые школьные функции прямо на главной странице — личные данные доступны в кабинете.',
      tabs: [
        { id: 'live-system', label: 'Живая система' },
        { id: 'today', label: 'Сегодня и Звонки' },
        { id: 'daily-question', label: 'Вопрос дня' },
        { id: 'future', label: 'Путь будущего' },
        { id: 'mentoring', label: 'Помощь и Учителя' },
      ],
      livePreviewPanel: {
        heading: 'Живая система — обзор кабинетов в 1 клик',
        desc: 'Посмотрите прямо на главной странице, как устроены кабинеты ученика, учителя и родителя без предварительного входа.',
        sampleTag: 'Интерактивный пример интерфейса',
        roleTabs: [
          { id: 'student', label: 'Кабинет ученика' },
          { id: 'teacher', label: 'Кабинет учителя' },
          { id: 'parent', label: 'Кабинет родителя' },
        ],
        student: {
          title: 'Дневник и панель ученика',
          coinLabel: 'Баланс IDUM Coin',
          coinValue: '145 Coin',
          timetableTitle: 'Пример расписания на сегодня',
          lessons: [
            { period: '1 урок · 08:30', subject: 'Математика', room: 'Каб. 204' },
            { period: '2 урок · 09:25', subject: 'Физика', room: 'Каб. 308' },
            { period: '3 урок · 10:25', subject: 'Английский язык', room: 'Каб. 112' },
          ],
          gradesTitle: 'Последние оценки',
          grades: [
            { subject: 'Математика', score: '5' },
            { subject: 'Физика', score: '5' },
            { subject: 'Информатика', score: '5' },
          ],
          cta: 'Войти в кабинет ученика',
        },
        teacher: {
          title: 'Матричный электронный журнал (пример 10-B)',
          classLabel: 'Нажмите на ячейку, чтобы изменить оценку в примере',
          matrixHint: 'Учитель выставляет оценки в единой таблице, четвертной балл считается автоматически.',
          dates: ['02.12', '04.12', '06.12'],
          rows: [
            { label: 'Ученик #1 (10-B)', scores: [5, 4, 5] },
            { label: 'Ученик #2 (10-B)', scores: [4, 5, 5] },
            { label: 'Ученик #3 (10-B)', scores: [5, 5, 5] },
          ],
          toolsNote: 'Внутри кабинета: 6-этапный план урока (Word/PDF) и конструктор онлайн-тестов.',
          cta: 'Войти в кабинет учителя',
        },
        parent: {
          title: 'Панель контроля для родителей',
          attendanceTitle: 'Посещаемость сегодня',
          attendanceStatus: 'На уроке · отмечено в 08:25',
          gpaLabel: 'Текущий средний балл',
          gpaValue: '4.8 / 5.0',
          noticeTitle: 'Объявление классного руководителя',
          noticeText: 'В пятницу в 14:30 состоится дополнительная подготовка к олимпиаде по математике.',
          cta: 'Войти в кабинет родителя',
        },
      },
      todayPanel: {
        heading: 'Расписание дня и живой таймер звонков',
        classSelectLabel: 'Выберите класс',
        liveStatusPrefix: 'Текущий статус',
        activeLessonLabel: 'идёт урок',
        breakLabel: 'Перемена — подготовка к следующему уроку',
        offHoursLabel: 'Внеурочное время (1-я смена начинается в 08:30)',
        minutesLeft: 'мин. осталось',
        lessonWord: 'урок',
        bellScheduleTitle: 'Официальное расписание звонков (1–8 уроки)',
        openCabinetCta: 'Открыть личное расписание',
      },
      dailyQuestionPanel: {
        heading: 'Вопрос дня — проверьте знания прямо сейчас',
        desc: 'Каждый день 1 задача по логике, математике, физике или информатике. В кабинете ученика за верный ответ начисляется +5 IDUM Coin!',
        correctMsg: 'Отлично! Ответ верный.',
        wrongMsg: 'Не совсем так. Посмотрите объяснение и попробуйте снова.',
        tryAgain: 'Попробовать снова',
        claimCoinCta: 'Войти и получить +5 IDUM Coin',
        questions: [
          {
            id: 'dq-1',
            subject: 'Математика',
            question: 'Если 75% из 24 учеников класса посещают олимпиадный кружок, сколько учеников не посещают его?',
            options: ['4 ученика', '6 учеников', '8 учеников', '18 учеников'],
            correctIndex: 1,
            explanation: '75% от 24 — это 18 учеников. Оставшиеся 25%: 24 - 18 = 6 учеников.',
          },
          {
            id: 'dq-2',
            subject: 'Информатика',
            question: 'Чему равно двоичное число 10110₂ в десятичной системе счисления?',
            options: ['18', '20', '22', '26'],
            correctIndex: 2,
            explanation: '1×16 + 0×8 + 1×4 + 1×2 + 0×1 = 16 + 4 + 2 = 22.',
          },
          {
            id: 'dq-3',
            subject: 'Физика',
            question: 'Тело движется со скоростью 18 км/ч. Чему равна его скорость в м/с?',
            options: ['3 м/с', '5 м/с', '6.5 м/с', '10 м/с'],
            correctIndex: 1,
            explanation: 'Чтобы перевести км/ч в м/с, делим на 3.6: 18 / 3.6 = 5 м/с.',
          },
        ],
      },
      futurePanel: {
        heading: 'Путь будущего и подготовка к Нацсертификату',
        desc: 'Ученики 9–11 классов выбирают направление, тренируются в тайм-симуляторе Нацсертификата и отслеживают прогноз баллов.',
        subjectsLabel: 'Профильные предметы',
        sertifikatLabel: 'Льгота Нацсертификата',
        careersLabel: 'Перспективные профессии',
        tipLabel: 'Рекомендация недели',
        openSimulatorCta: 'Открыть симулятор в кабинете',
        tracks: [
          {
            id: 'it',
            title: 'IT, Программирование и ИИ',
            subjects: ['Математика', 'Информатика', 'Английский язык'],
            sertifikatHint: 'Нацсертификат по математике и английскому B2 даёт максимальный балл при поступлении.',
            careers: 'Software Engineer, Data Scientist, Специалист по кибербезопасности',
            weeklyHoursTip: '3 алгоритмические задачи в неделю + 2 мини-теста Нацсертификата.',
          },
          {
            id: 'engineering',
            title: 'Инженерия и Физика',
            subjects: ['Физика', 'Математика', 'Черчение'],
            sertifikatHint: 'Сертификат 60+ баллов по физике и математике открывает путь в ведущие технические вузы.',
            careers: 'Инженер-робототехник, Энергетика, Авиация и Архитектура',
            weeklyHoursTip: 'Повторение формул + еженедельная симуляция на 20 вопросов.',
          },
          {
            id: 'medicine',
            title: 'Медицина и Биотехнологии',
            subjects: ['Биология', 'Химия', 'Родной язык'],
            sertifikatHint: 'Нацсертификат по биологии и химии даёт решающее преимущество в медвузах.',
            careers: 'Врач, Генетик, Фармацевт, Биотехнолог',
            weeklyHoursTip: 'Конспекты в E-библиотеке + ежедневные 15-минутные тесты.',
          },
          {
            id: 'economics',
            title: 'Экономика, Финансы и Менеджмент',
            subjects: ['Математика', 'Английский язык', 'История'],
            sertifikatHint: 'Математика и английский (IELTS/CEFR) — база для международных вузов.',
            careers: 'Финансовый аналитик, Бизнес-менеджер, Экономист',
            weeklyHoursTip: 'Задачи на проценты + анализ экономических кейсов.',
          },
        ],
      },
      mentoringPanel: {
        heading: 'Инструменты для учеников и учителей',
        desc: 'Платформа 131-IDUM экономит время педагогов и развивает культуру взаимопомощи среди школьников.',
        studentTitle: 'Для учеников',
        studentItems: [
          {
            title: 'Центр помощи (Peer Mentoring)',
            detail: 'Задайте вопрос по сложной теме — лучший ответ приносит +10 IDUM Coin и значок ментора.',
          },
          {
            title: 'Запись на консультации и QR-паспорт',
            detail: 'Бронируйте свободное время учителя в 1 клик и используйте личный QR-паспорт.',
          },
          {
            title: 'Чат класса и Анонимный ящик доверия',
            detail: 'Компактная боковая панель чата и конфиденциальное обращение к психологу/инспектору.',
          },
        ],
        teacherTitle: 'Для учителей',
        teacherItems: [
          {
            title: 'Матричный электронный журнал',
            detail: '24 ученика и даты в одной таблице с автоматическим расчётом четвертных оценок.',
          },
          {
            title: '6-этапный план урока (Word / PDF)',
            detail: 'Генерация официального 45-минутного плана с интерактивными методами и экспортом.',
          },
          {
            title: 'Конструктор тестов и объявления классу',
            detail: 'Онлайн-тесты с автопроверкой и рассылка родителям с контролем прочтения.',
          },
        ],
        openPortalCta: 'Перейти к входу',
      },
    },
    capabilities: {
      kicker: 'Возможности платформы',
      title: 'Одна платформа — все возможности',
      subtitle: 'Учебный процесс, контроль посещаемости, оценка знаний и коммуникация объединены в одной системе.',
      items: [
        {
          id: 'schedule',
          title: 'Расписание уроков',
          description: 'Недельное расписание, номера кабинетов и живой таймер окончания урока.',
        },
        {
          id: 'grading',
          title: 'Электронные оценки',
          description: 'Матричный журнал класса и автоматический подсчёт четвертных итогов.',
        },
        {
          id: 'attendance',
          title: 'Контроль посещаемости',
          description: 'Ежедневный учёт, справки от родителей и мгновенные уведомления.',
        },
        {
          id: 'homework',
          title: 'Домашние задания',
          description: 'Задания по предметам, контроль дедлайнов и прикреплённые конспекты.',
        },
        {
          id: 'tests',
          title: 'Онлайн-тесты',
          description: 'Автоматическая проверка, симулятор Нацсертификата и баллы IDUM Coin.',
        },
        {
          id: 'classes',
          title: 'Управление классами',
          description: 'Списки классов, рейтинг успеваемости и инструменты классного руководителя.',
        },
        {
          id: 'communication',
          title: 'Коммуникация и доверие',
          description: 'Безопасные чаты класса, связь с родителями и анонимный ящик доверия.',
        },
        {
          id: 'library',
          title: 'Электронная библиотека',
          description: 'PDF-учебники, конспекты, мини-викторина на +15 Coin и бронь книг в школе.',
        },
      ],
    },
    portals: {
      kicker: 'Личные кабинеты',
      title: 'Выберите свою роль для входа',
      subtitle:
        'Ученики и родители могут зарегистрироваться самостоятельно; аккаунты учителей, админов и инспекторов создаёт администрация школы.',
      cabinetSuffix: 'кабинет',
      roleTitles: {
        student: 'Ученик',
        teacher: 'Учитель',
        admin: 'Администратор',
        inspector: 'Инспектор профилактики',
        parent: 'Родитель',
      },
      roleSubtitles: {
        student: 'Расписание, оценки, тесты, E-библиотека и IDUM Coin',
        teacher: 'Матричный журнал, планы уроков, тесты и консультации',
        admin: 'Школа, классы, пользователи, библиотека и расписание',
        inspector: 'Профилактические кейсы, ящик доверия и уведомления',
        parent: 'Оценки ребёнка, посещаемость и справки классному руководителю',
      },
    },
    news: {
      kicker: 'Новости и объявления',
      title: 'Свежие новости из жизни школы',
      ctaLogin: 'Войти в кабинет',
      readMore: 'Подробнее →',
      emptyTitle: 'Новости школы в официальном Telegram-канале',
      emptyDesc:
        'Публикации официального канала @chilonzor131_IDUMhayoti автоматически синхронизируются с платформой.',
      closeBtn: 'Закрыть',
      defaultCategory: 'Школьная жизнь',
      viewAllBtn: 'Все новости →',
      telegramChannelCta: 'Открыть Telegram-канал',
      telegramHandle: '@chilonzor131_IDUMhayoti',
      readFullBtn: 'Читать далее',
      openTelegramPost: 'Открыть в Telegram',
      videoBadge: 'Видео',
      viewsLabel: 'просм.',
      filters: {
        all: 'Все',
        news: 'Новости',
        achievements: 'Достижения',
      },
      loadMoreBtn: 'Загрузить ещё',
      loadingMore: 'Загрузка...',
      fetchErrorNotice:
        'Временный сбой при загрузке ленты новостей. Вы можете читать все публикации напрямую в нашем официальном Telegram-канале.',
      retryBtn: 'Повторить',
      staleNotice: 'Показаны последние сохранённые публикации',
      allNewsTitle: '131-IDUM — Все новости и достижения',
      allNewsSubtitle:
        'Живая лента публикаций, школьных событий и олимпиадных достижений из официального канала @chilonzor131_IDUMhayoti.',
      backHomeBtn: 'На главную',
    },
    tracksShowcase: {
      kicker: 'Профильные направления',
      title: 'Углублённые предметы и кафедра педагогов',
      subtitle: '4 ключевых направления школы №131 для подготовки к предметным олимпиадам, Нацсертификату и ведущим вузам.',
      items: [
        {
          id: 'math',
          title: 'Математика',
          weeklyHours: '8+ часов в неделю',
          focusLabel: 'Олимпиады и Нацсертификат',
          description: 'Углублённая алгебра, геометрия, логический анализ и решение олимпиадных задач повышенной сложности.',
          facultyNote: 'Кафедра математики и программа взаимного менторства',
        },
        {
          id: 'physics',
          title: 'Физика',
          weeklyHours: '6+ часов в неделю',
          focusLabel: 'Практика и Инженерия',
          description: 'Механика, электричество, оптика и лабораторные практикумы для поступления в технические университеты.',
          facultyNote: 'Преподаватели физики и инженерные лабораторные модули',
        },
        {
          id: 'it',
          title: 'IT и Информатика',
          weeklyHours: '6+ часов в неделю',
          focusLabel: 'Алгоритмы и Разработка',
          description: 'Python, веб-технологии, алгоритмическое мышление и прикладные проекты по основам ИИ.',
          facultyNote: 'Команда информатики и практические проектные семинары',
        },
        {
          id: 'english',
          title: 'Английский язык',
          weeklyHours: '6+ часов в неделю',
          focusLabel: 'IELTS / CEFR B2–C1',
          description: 'Академическое чтение, аудирование, эссе и разговорная практика для успешной сдачи международных экзаменов.',
          facultyNote: 'Кафедра иностранных языков и разговорные клубы',
        },
      ],
    },
    eventsSection: {
      kicker: 'Календарь событий',
      title: 'Открытые мероприятия и олимпиады',
      subtitle: 'Актуальные школьные мероприятия из базы Firestore — свободные места и время отображаются в реальном времени.',
      seatsLabel: 'Места',
      registerCta: 'Записаться через кабинет',
      emptyTitle: 'Открытые мероприятия скоро появятся',
      emptyDesc: 'Как только администрация опубликует олимпиаду, встречу или день открытых дверей, карточка появится здесь.',
    },
    prideSection: {
      kicker: 'Гордость школы',
      title: 'Олимпиадные достижения и активность классов',
      subtitle: 'Официальные новости о победах на олимпиадах, призёрах конкурсов и рейтинг активности в единой системе.',
      rankingCta: 'Открыть рейтинг классов в кабинете',
      emptyTitle: 'Достижения учеников школы №131',
      emptyDesc: 'Следите за победами на олимпиадах и конкурсах в официальном канале @chilonzor131_IDUMhayoti.',
      achievementLabel: 'Достижение',
    },
    faqSection: {
      kicker: 'Частые вопросы',
      title: 'Ответы на популярные вопросы о платформе',
      subtitle: 'Понятная инструкция для учеников и родителей по регистрации, баллам и безопасности.',
      items: [
        {
          id: 'faq-reg',
          question: 'Как ученику или родителю зарегистрироваться на платформе?',
          answer: 'Нажмите кнопку «Войти» вверху или выберите роль в разделе кабинетов и перейдите во вкладку «Регистрация». После подтверждения заявки администратором школы кабинет откроется автоматически.',
        },
        {
          id: 'faq-staff',
          question: 'Могут ли учителя, админы и инспекторы регистрироваться сами?',
          answer: 'Нет. В целях безопасности аккаунты сотрудников (учитель, администратор, инспектор профилактики) создаются только администрацией школы.',
        },
        {
          id: 'faq-coin',
          question: 'Как начисляются IDUM Coin и зачем они нужны?',
          answer: 'Баллы IDUM Coin начисляются за верный ответ на Вопрос дня (+5 Coin), мини-викторину в E-библиотеке (+15 Coin), помощь однокласснику в Центре помощи (+10 Coin) и онлайн-тесты.',
        },
        {
          id: 'faq-trust',
          question: 'Насколько конфиденциален Анонимный ящик доверия?',
          answer: 'В разделе чата ученик может отправить анонимное обращение в Ящик доверия — имя отправителя не сохраняется, а сигнал направляется напрямую инспектору профилактики и уполномоченной администрации.',
        },
        {
          id: 'faq-pwa',
          question: 'Можно ли установить 131-IDUM на телефон как приложение?',
          answer: 'Да. На Android/Chrome нажмите «Установить приложение», а на iPhone в Safari выберите Поделиться → «На экран Домой», чтобы запускать платформу в один клик.',
        },
      ],
    },
    telegramBanner: {
      kicker: 'Telegram-канал и бот',
      title: 'Официальный канал и бот 131-IDUM',
      description: 'Подписывайтесь на @chilonzor131_IDUMhayoti и @131idum_bot для получения школьных новостей, побед учеников и уведомлений.',
      note: 'Публикации с официального Telegram-канала автоматически отображаются на сайте в разделе новостей.',
      cta: 'Открыть @131idum_bot',
      channelCta: 'Канал @chilonzor131_IDUMhayoti',
    },
    footer: {
      description:
        'Единая цифровая платформа обучения, оценивания, контроля посещаемости и коммуникации специализированной школы №131.',
      quickLinksTitle: 'Быстрые ссылки',
      contactTitle: 'Адрес и контакты',
      address: 'г. Ташкент, Чиланзарский район, специализированная государственная школа №131',
      scheduleHours: 'Пн–Сб, 08:00–18:00',
      supportTitle: 'Служба поддержки',
      supportDesc: 'При проблемах со входом или сбросом пароля обратитесь к IT-администратору школы.',
      resetBtn: 'Сброс пароля / Техподдержка',
      copyright: 'Все права защищены.',
      cityTag: 'Ташкент · Цифровая школьная экосистема',
      privacyLabel: 'Политика конфиденциальности',
      termsLabel: 'Условия использования',
      channelLabel: 'Канал: @chilonzor131_IDUMhayoti',
    },
    legal: {
      privacyTitle: 'Политика конфиденциальности',
      privacyUpdated: 'Обновлено: 2026 год',
      privacyIntro:
        'Цифровая платформа специализированной государственной школы №131 (131-IDUM) обеспечивает строгую защиту персональных данных учеников, родителей и сотрудников.',
      privacySections: [
        {
          heading: '1. Собираемые данные',
          body: 'Платформа хранит только сведения, необходимые для учебного процесса: ФИО, класс, оценки, посещаемость, домашние задания и официальные школьные сообщения.',
        },
        {
          heading: '2. Защита и хранение данных',
          body: 'Все записи размещены в защищённой облачной базе Firebase с ролевым разграничением доступа (RBAC). Персональные данные не передаются третьим лицам в рекламных целях.',
        },
        {
          heading: '3. Публичная лента новостей',
          body: 'На главной странице и в разделе новостей отображаются открытые публикации из официального школьного Telegram-канала @chilonzor131_IDUMhayoti.',
        },
        {
          heading: '4. Контакты по вопросам данных',
          body: 'По вопросам обновления или удаления учётной записи обращайтесь к администрации школы по телефону +998 71 200 01 31.',
        },
      ],
      termsTitle: 'Условия использования',
      termsUpdated: 'Обновлено: 2026 год',
      termsIntro:
        'Используя образовательную платформу 131-IDUM, вы соглашаетесь соблюдать правила школьной этики и цифровой безопасности.',
      termsSections: [
        {
          heading: '1. Доступ к учётной записи',
          body: 'Пользователи обязаны хранить свои логин и пароль в тайне. Заявки учеников и родителей активируются после подтверждения администрацией школы.',
        },
        {
          heading: '2. Академическая честность и общение',
          body: 'В классных чатах, Центре помощи и онлайн-тестах действуют нормы уважительного общения и академической добросовестности.',
        },
        {
          heading: '3. Анонимный ящик доверия',
          body: 'Сервис предназначен исключительно для психологической поддержки и защиты безопасности учащихся.',
        },
        {
          heading: '4. Обновления условий',
          body: 'Администрация школы вправе обновлять настоящие правила по мере развития функциональности платформы.',
        },
      ],
      backHomeBtn: 'На главную',
    },
  },
  en: {
    nav: {
      home: 'Home',
      loginNav: 'Sign In',
      why: 'Why 131-IDUM?',
      today: 'Today',
      capabilities: 'Features',
      news: 'News',
      contact: 'Contact',
      loginAction: 'Sign In',
      fontToggleLabel: 'Text scale (100% / 112% / 125%)',
    },
    hero: {
      kicker: 'Tashkent City · Specialized School No. 131',
      titleLead: '131-IDUM — ',
      titleAccent: 'next-generation',
      titleTail: ' digital learning platform',
      subtitle:
        'A unified digital learning platform for students, teachers, parents, and school administration. Matrix gradebook, live schedule, E-Library, National Certificate prep, and peer support — all in one place.',
      primaryCta: 'Enter Portal',
      secondaryCta: 'Explore Capabilities',
      quickToday: 'Today’s Schedule',
      quickQuestion: 'Daily Question',
      quickHelp: 'Help',
      motto: '“New Uzbekistan begins at the threshold of the school!”',
      mottoAuthor: 'Shavkat Mirziyoyev',
      schoolPhotoTitle: '131-IDUM Digital Ecosystem',
      schoolPhotoDesc:
        '5 role-based portals, matrix electronic journal, online tests, and transparent attendance tracking.',
    },
    stats: {
      kicker: 'Live Metrics',
      title: '131-IDUM in numbers',
      subtitle: 'Statistics are fetched live from the school’s Firestore database and stay synchronized.',
      studentsLabel: 'Students',
      studentsCaption: 'Approved student roster',
      teachersLabel: 'Teachers',
      teachersCaption: 'Active teaching staff',
      classesLabel: 'Classes',
      classesCaption: 'Active school classes',
      modulesLabel: 'Core Modules',
      modulesCaption: 'Integrated ecosystem tools',
      pendingData: 'Awaiting database sync',
    },
    why: {
      kicker: 'Research & Impact',
      title: 'Why the 131-IDUM platform?',
      subtitle:
        'Built directly around real classroom bottlenecks identified by OECD PISA, OECD TALIS, and Tashkent school data.',
      cards: [
        {
          metric: '141 000',
          problem:
            'student seats are short in Tashkent. Crowded classrooms prevent teachers from reaching every student individually.',
          solutionLabel: 'SOLUTION →',
          solutionText: 'Help Center: peer mentors answer classmates’ questions and earn +10 IDUM Coin',
          source: 'Kun.uz · 15.10.2026',
          targetTab: 'mentoring',
        },
        {
          metric: '14%',
          problem:
            'of 15-year-olds reach only baseline reading literacy, and 19% struggle with core mathematics.',
          solutionLabel: 'SOLUTION →',
          solutionText: 'National Certificate simulator, Daily Question, and E-Library study notes',
          source: 'OECD PISA 2022',
          targetTab: 'future',
        },
        {
          metric: '55%',
          problem:
            'of teachers cite classroom discipline, mixed-level instruction, and paperwork as top stressors.',
          solutionLabel: 'SOLUTION →',
          solutionText: 'Matrix gradebook, 6-stage Lesson Plan export (Word/PDF), and auto-quizzes',
          source: 'OECD TALIS 2024',
          targetTab: 'mentoring',
        },
        {
          metric: '40%',
          problem:
            'of students arrived late at least once in two weeks, and 37% missed at least one full lesson.',
          solutionLabel: 'SOLUTION →',
          solutionText: 'Live “Today” bell timer, daily attendance logs, and parent excuse notes',
          source: 'OECD PISA 2025',
          targetTab: 'today',
        },
        {
          metric: '48%',
          problem:
            'of students talk with parents about school progress at least once a week.',
          solutionLabel: 'SOLUTION →',
          solutionText: 'Dedicated Parent Portal, homeroom announcements, and live class chat',
          source: 'OECD PISA 2025',
          targetTab: 'mentoring',
        },
        {
          metric: '10%',
          problem:
            'of students face bullying multiple times a month — roughly 1 in every 10 students.',
          solutionLabel: 'SOLUTION →',
          solutionText: 'Anonymous Trust Box and direct Prevention Inspector escalation',
          source: 'OECD PISA 2025',
          targetTab: 'mentoring',
        },
      ],
      pisaHighlight:
        'OECD PISA evaluates schools on peer-to-peer tutoring as well. The 131-IDUM Help Center and Peer Mentoring system operationalize that framework inside our school.',
      pisaNote: 'PISA and TALIS figures reflect international education studies; 141,000 reflects Tashkent capacity data.',
      advantageTitle: 'Built as a real school system — not a static mockup',
      advantages: [
        {
          title: 'Matrix Gradebook + Auto Quarter Average',
          desc: 'Teachers spot missing grades this week instead of at the end of the term.',
        },
        {
          title: 'Auto-Graded Quizzes & Homework',
          desc: 'Scores write directly to the journal and award IDUM Coin automatically.',
        },
        {
          title: 'E-Library + Mini-Quiz + Book Hold',
          desc: 'Read PDFs and summaries, earn +15 Coin via 3 quick checks, and reserve physical copies.',
        },
        {
          title: '5 Secured Portals + Student QR Passport',
          desc: 'Student, Teacher, Parent, Admin, and Inspector views enforced by Firestore rules.',
        },
      ],
    },
    interactive: {
      kicker: 'Interactive Preview',
      title: 'Explore live school tools before signing in',
      subtitle: 'Test key interactive modules right here — personalized records unlock inside your cabinet.',
      tabs: [
        { id: 'live-system', label: 'Live System' },
        { id: 'today', label: 'Today & Bell Timer' },
        { id: 'daily-question', label: 'Daily Question' },
        { id: 'future', label: 'Future Path' },
        { id: 'mentoring', label: 'Help & Teachers' },
      ],
      livePreviewPanel: {
        heading: 'Live System — switch portals in one click',
        desc: 'Preview how the Student, Teacher, and Parent portals operate right on the homepage before signing in.',
        sampleTag: 'Interactive Sample Preview',
        roleTabs: [
          { id: 'student', label: 'Student Portal' },
          { id: 'teacher', label: 'Teacher Portal' },
          { id: 'parent', label: 'Parent Portal' },
        ],
        student: {
          title: 'Student Daily Dashboard',
          coinLabel: 'IDUM Coin Balance',
          coinValue: '145 Coin',
          timetableTitle: 'Sample Timetable Today',
          lessons: [
            { period: 'Period 1 · 08:30', subject: 'Mathematics', room: 'Room 204' },
            { period: 'Period 2 · 09:25', subject: 'Physics', room: 'Room 308' },
            { period: 'Period 3 · 10:25', subject: 'English', room: 'Room 112' },
          ],
          gradesTitle: 'Recent Grades',
          grades: [
            { subject: 'Mathematics', score: '5' },
            { subject: 'Physics', score: '5' },
            { subject: 'Computer Science', score: '5' },
          ],
          cta: 'Open Student Portal',
        },
        teacher: {
          title: 'Matrix Electronic Gradebook (10-B Sample)',
          classLabel: 'Click any cell to toggle sample scores',
          matrixHint: 'Teachers log grades in one spreadsheet grid while quarterly averages compute automatically.',
          dates: ['02.12', '04.12', '06.12'],
          rows: [
            { label: 'Student #1 (10-B)', scores: [5, 4, 5] },
            { label: 'Student #2 (10-B)', scores: [4, 5, 5] },
            { label: 'Student #3 (10-B)', scores: [5, 5, 5] },
          ],
          toolsNote: 'Inside portal: 6-stage Lesson Plan Builder (Word/PDF) & Auto-Quiz Generator.',
          cta: 'Open Teacher Portal',
        },
        parent: {
          title: 'Parent Oversight Dashboard',
          attendanceTitle: 'Attendance Today',
          attendanceStatus: 'In class · checked in at 08:25',
          gpaLabel: 'Current Term GPA',
          gpaValue: '4.8 / 5.0',
          noticeTitle: 'Homeroom Announcement',
          noticeText: 'Friday at 14:30 — Mathematics Olympiad preparation session in Room 204.',
          cta: 'Open Parent Portal',
        },
      },
      todayPanel: {
        heading: 'Today’s schedule & live bell countdown',
        classSelectLabel: 'Select class',
        liveStatusPrefix: 'Live status',
        activeLessonLabel: 'lesson in progress',
        breakLabel: 'Break time — prepare for the next lesson',
        offHoursLabel: 'Outside school hours (First shift begins at 08:30)',
        minutesLeft: 'min left',
        lessonWord: 'lesson',
        bellScheduleTitle: 'Official Bell Schedule (Periods 1–8)',
        openCabinetCta: 'View personal timetable in portal',
      },
      dailyQuestionPanel: {
        heading: 'Daily Question — test your skills now',
        desc: 'One curated Logic, Math, Physics, or CS challenge every day. Answering correctly inside the Student Portal awards +5 IDUM Coin!',
        correctMsg: 'Well done! That is correct.',
        wrongMsg: 'Not quite — check the explanation and try again.',
        tryAgain: 'Try again',
        claimCoinCta: 'Sign in to earn +5 IDUM Coin',
        questions: [
          {
            id: 'dq-1',
            subject: 'Mathematics',
            question: 'If 75% of 24 students in a class attend Olympiad prep, how many students do not attend?',
            options: ['4 students', '6 students', '8 students', '18 students'],
            correctIndex: 1,
            explanation: '75% of 24 equals 18 students. The remaining 25% is 24 - 18 = 6 students.',
          },
          {
            id: 'dq-2',
            subject: 'Computer Science',
            question: 'What is the binary number 10110₂ in decimal?',
            options: ['18', '20', '22', '26'],
            correctIndex: 2,
            explanation: '1×16 + 0×8 + 1×4 + 1×2 + 0×1 = 16 + 4 + 2 = 22.',
          },
          {
            id: 'dq-3',
            subject: 'Physics',
            question: 'An object moves at 18 km/h. What is its speed in m/s?',
            options: ['3 m/s', '5 m/s', '6.5 m/s', '10 m/s'],
            correctIndex: 1,
            explanation: 'Divide km/h by 3.6 to get m/s: 18 / 3.6 = 5 m/s.',
          },
        ],
      },
      futurePanel: {
        heading: 'Future Path & National Certificate Prep',
        desc: 'Grades 9–11 select their academic track, practice timed National Certificate exams, and estimate scores.',
        subjectsLabel: 'Core subjects',
        sertifikatLabel: 'Certificate advantage',
        careersLabel: 'Career paths',
        tipLabel: 'Weekly study tip',
        openSimulatorCta: 'Open simulator in portal',
        tracks: [
          {
            id: 'it',
            title: 'IT, Software Engineering & AI',
            subjects: ['Mathematics', 'Computer Science', 'English'],
            sertifikatHint: 'National Certificate in Math plus B2 English grants top university admission credit.',
            careers: 'Software Engineer, Data Scientist, Cybersecurity Specialist',
            weeklyHoursTip: '3 algorithm problems weekly + 2 timed National Certificate mini-tests.',
          },
          {
            id: 'engineering',
            title: 'Engineering & Physics',
            subjects: ['Physics', 'Mathematics', 'Technical Drawing'],
            sertifikatHint: '60+ National Certificate scores in Physics and Math give major admission leverage.',
            careers: 'Robotics Engineer, Energy Systems, Aviation & Architecture',
            weeklyHoursTip: 'Formula review + one 20-question timed simulation every week.',
          },
          {
            id: 'medicine',
            title: 'Medicine & Biotechnology',
            subjects: ['Biology', 'Chemistry', 'Native Language'],
            sertifikatHint: 'National Certificates in Biology and Chemistry are decisive for medical universities.',
            careers: 'Physician, Geneticist, Pharmacist, Biotechnologist',
            weeklyHoursTip: 'E-Library summaries + 15 minutes of daily Chemistry/Biology drills.',
          },
          {
            id: 'economics',
            title: 'Economics, Finance & Management',
            subjects: ['Mathematics', 'English', 'History'],
            sertifikatHint: 'Math and English (IELTS/CEFR) are core prerequisites for international business schools.',
            careers: 'Financial Analyst, Product Manager, Economist',
            weeklyHoursTip: 'Applied percentage modeling + economic case analysis.',
          },
        ],
      },
      mentoringPanel: {
        heading: 'Built-in tools for Students & Teachers',
        desc: '131-IDUM saves faculty preparation time while fostering peer support across every grade.',
        studentTitle: 'For Students',
        studentItems: [
          {
            title: 'Help Center (Peer Mentoring)',
            detail: 'Ask questions on tough topics — accepted peer solutions award +10 IDUM Coin and a Mentor badge.',
          },
          {
            title: 'Office-Hour Booking & QR Passport',
            detail: 'Reserve teacher consultation slots in one click and carry your personal QR passport.',
          },
          {
            title: 'Class Chat & Anonymous Trust Box',
            detail: 'Slide-over chat drawer plus confidential reporting directly to the school counselor/inspector.',
          },
        ],
        teacherTitle: 'For Teachers',
        teacherItems: [
          {
            title: 'Matrix Electronic Journal',
            detail: '24 students by date in one spreadsheet-style view with automatic term grade calculation.',
          },
          {
            title: '6-Stage Lesson Plan (Word / PDF)',
            detail: 'Generate structured 45-minute lesson plans with interactive pedagogy and instant download.',
          },
          {
            title: 'Quiz Builder & Parent Broadcasts',
            detail: 'Send auto-graded 4-option tests to classes and track parent announcement read receipts.',
          },
        ],
        openPortalCta: 'Go to Sign In',
      },
    },
    capabilities: {
      kicker: 'Platform Capabilities',
      title: 'One platform — all capabilities',
      subtitle: 'Academic instruction, attendance tracking, assessment, and communication unified in one ecosystem.',
      items: [
        {
          id: 'schedule',
          title: 'Timetable',
          description: 'Weekly class schedule, classroom numbers, and live lesson countdown timer.',
        },
        {
          id: 'grading',
          title: 'Electronic Grading',
          description: 'Matrix-style school journal with automatic quarterly average calculation.',
        },
        {
          id: 'attendance',
          title: 'Attendance Control',
          description: 'Daily attendance roll, parent excuse submissions, and instant alerts.',
        },
        {
          id: 'homework',
          title: 'Homework',
          description: 'Subject assignments, deadline tracking, and linked lesson summaries.',
        },
        {
          id: 'tests',
          title: 'Online Tests',
          description: 'Auto-graded subject tests, National Certificate practice, and IDUM Coin.',
        },
        {
          id: 'classes',
          title: 'Class Management',
          description: 'Class rosters, performance rankings, and homeroom teacher oversight.',
        },
        {
          id: 'communication',
          title: 'Communication & Trust Box',
          description: 'Homeroom chat, parent messaging, and anonymous safety reporting.',
        },
        {
          id: 'library',
          title: 'E-Library',
          description: 'PDF textbooks, study summaries, +15 Coin mini-quizzes, and physical book holds.',
        },
      ],
    },
    portals: {
      kicker: 'Role Portals',
      title: 'Choose your role to sign in',
      subtitle:
        'Students and parents can register directly; teacher, admin, and inspector accounts are provisioned by school administration.',
      cabinetSuffix: 'portal',
      roleTitles: {
        student: 'Student',
        teacher: 'Teacher',
        admin: 'Admin',
        inspector: 'Prevention Inspector',
        parent: 'Parent',
      },
      roleSubtitles: {
        student: 'Timetable, grades, quizzes, E-Library, and IDUM Coin portal',
        teacher: 'Matrix journal, lesson plans, quiz builder, and consultations',
        admin: 'School, classes, users, E-Library, and schedule management',
        inspector: 'Verified prevention cases, Trust Box, and safety alerts',
        parent: 'Child grades, daily attendance, and excuse requests',
      },
    },
    news: {
      kicker: 'News & Announcements',
      title: 'Latest School Updates',
      ctaLogin: 'Sign in via portal',
      readMore: 'Read more →',
      emptyTitle: 'Follow School News on Telegram',
      emptyDesc: 'Official news and announcements from @chilonzor131_IDUMhayoti synchronize directly with this portal.',
      closeBtn: 'Close',
      defaultCategory: 'School Life',
      viewAllBtn: 'All news →',
      telegramChannelCta: 'Open Telegram channel',
      telegramHandle: '@chilonzor131_IDUMhayoti',
      readFullBtn: 'Read more',
      openTelegramPost: 'Open in Telegram',
      videoBadge: 'Video',
      viewsLabel: 'views',
      filters: {
        all: 'All',
        news: 'News',
        achievements: 'Achievements',
      },
      loadMoreBtn: 'Load more',
      loadingMore: 'Loading...',
      fetchErrorNotice:
        'Temporary issue loading the live feed. You can view all official school posts directly on our Telegram channel.',
      retryBtn: 'Retry',
      staleNotice: 'Showing recently cached updates',
      allNewsTitle: '131-IDUM — All News & Achievements',
      allNewsSubtitle:
        'Live school updates, Olympiad wins, and official campus announcements from @chilonzor131_IDUMhayoti.',
      backHomeBtn: 'Back to Home',
    },
    tracksShowcase: {
      kicker: 'Academic Tracks',
      title: 'Specialized tracks & teaching faculty',
      subtitle: 'Four specialized tracks at 131-IDUM preparing students for Olympiads, National Certificates, and top universities.',
      items: [
        {
          id: 'math',
          title: 'Mathematics',
          weeklyHours: '8+ hrs/week',
          focusLabel: 'Olympiad & National Certificate',
          description: 'Advanced algebra, geometry, logical modeling, and Olympiad problem sets with structured peer practice.',
          facultyNote: 'Mathematics Department & peer-tutoring lab',
        },
        {
          id: 'physics',
          title: 'Physics',
          weeklyHours: '6+ hrs/week',
          focusLabel: 'Labs & Engineering',
          description: 'Mechanics, electromagnetism, optics, and experimental problem-solving for engineering tracks.',
          facultyNote: 'Physics & Applied Engineering Faculty',
        },
        {
          id: 'it',
          title: 'IT & Computer Science',
          weeklyHours: '6+ hrs/week',
          focusLabel: 'Algorithms & Coding',
          description: 'Python, web engineering, algorithmic thinking, and foundational AI project workshops.',
          facultyNote: 'Computer Science Team & Hackathon Seminars',
        },
        {
          id: 'english',
          title: 'English Language',
          weeklyHours: '6+ hrs/week',
          focusLabel: 'IELTS / CEFR B2–C1',
          description: 'Academic reading, listening, structured writing, and fluency practice for international exams.',
          facultyNote: 'Foreign Languages Department & Speaking Clubs',
        },
      ],
    },
    eventsSection: {
      kicker: 'Events Calendar',
      title: 'Open Events & Olympiads',
      subtitle: 'Upcoming school events published directly from Firestore with live seat capacity.',
      seatsLabel: 'Seats',
      registerCta: 'Register in Portal',
      emptyTitle: 'No upcoming public events scheduled',
      emptyDesc: 'Once administration publishes an Olympiad, seminar, or open-house day, it appears here automatically.',
    },
    prideSection: {
      kicker: 'School Pride',
      title: 'Olympiad Highlights & Class Activity',
      subtitle: 'Official Olympiad announcements, competition winners, and live class participation rankings inside portals.',
      rankingCta: 'View class rankings in portal',
      emptyTitle: 'Celebrating Student Achievements',
      emptyDesc: 'Follow Olympiad winners and student competitions directly via @chilonzor131_IDUMhayoti.',
      achievementLabel: 'Achievement',
    },
    faqSection: {
      kicker: 'FAQ',
      title: 'Frequently Asked Questions',
      subtitle: 'Clear answers for students and parents on registration, IDUM Coin, and platform safety.',
      items: [
        {
          id: 'faq-reg',
          question: 'How do students and parents create an account?',
          answer: 'Click “Sign In” at the top or choose Student/Parent under Role Portals and open the Registration tab. Once verified by the school administrator, your cabinet activates automatically.',
        },
        {
          id: 'faq-staff',
          question: 'Can teachers, admins, or inspectors self-register?',
          answer: 'No. For institutional security, staff accounts (Teacher, Admin, Prevention Inspector) are provisioned exclusively by school administration.',
        },
        {
          id: 'faq-coin',
          question: 'How are IDUM Coins earned and tracked?',
          answer: 'Students earn IDUM Coin by solving the Daily Question (+5 Coin), passing E-Library mini-quizzes (+15 Coin), helping peers in the Help Center (+10 Coin), and completing online tests.',
        },
        {
          id: 'faq-trust',
          question: 'Is the Anonymous Trust Box truly confidential?',
          answer: 'Yes. Submissions sent via the Trust Box tab omit student identity fields and route directly to the Prevention Inspector and authorized school administration.',
        },
        {
          id: 'faq-pwa',
          question: 'Can I install 131-IDUM like a mobile app?',
          answer: 'Yes. Tap “Install App” on Android/Chrome or use Share → “Add to Home Screen” in iOS Safari for instant home-screen access.',
        },
      ],
    },
    telegramBanner: {
      kicker: 'Official Telegram Ecosystem',
      title: '131-IDUM Telegram Channel & Bot',
      description: 'Connect to @chilonzor131_IDUMhayoti and @131idum_bot to follow school updates and student achievements.',
      note: 'Posts published on our official Telegram channel synchronize live with the school homepage and archive.',
      cta: 'Open @131idum_bot',
      channelCta: 'Open @chilonzor131_IDUMhayoti',
    },
    footer: {
      description:
        'Unified digital learning, grading, attendance, and communication platform of Specialized State School No. 131.',
      quickLinksTitle: 'Quick Links',
      contactTitle: 'Address & Contact',
      address: 'Tashkent, Chilonzor District, Specialized State School No. 131',
      scheduleHours: 'Mon–Sat, 08:00–18:00',
      supportTitle: 'Support Service',
      supportDesc: 'For sign-in issues or password recovery, reach out to the school IT administrator.',
      resetBtn: 'Reset Password / IT Support',
      copyright: 'All rights reserved.',
      cityTag: 'Tashkent · Digital School Ecosystem',
      privacyLabel: 'Privacy Policy',
      termsLabel: 'Terms of Use',
      channelLabel: 'Channel: @chilonzor131_IDUMhayoti',
    },
    legal: {
      privacyTitle: 'Privacy Policy',
      privacyUpdated: 'Last updated: 2026',
      privacyIntro:
        'Specialized State School No. 131 (131-IDUM) is committed to protecting the personal information of students, parents, teachers, and staff.',
      privacySections: [
        {
          heading: '1. Data We Collect',
          body: 'The platform stores only records needed for education management: full name, class assignment, grades, attendance logs, homework, and official school announcements.',
        },
        {
          heading: '2. Security & Access Control',
          body: 'All data is stored in Firebase with strict role-based access control (RBAC). Student and family records are never shared or sold to third parties.',
        },
        {
          heading: '3. Public News & Telegram Feed',
          body: 'The homepage and News section display public school updates sourced from the official @chilonzor131_IDUMhayoti Telegram channel.',
        },
        {
          heading: '4. Contact',
          body: 'For account corrections or deletion inquiries, contact the school IT office at +998 71 200 01 31.',
        },
      ],
      termsTitle: 'Terms of Use',
      termsUpdated: 'Last updated: 2026',
      termsIntro:
        'By accessing the 131-IDUM digital platform, users agree to uphold school conduct and academic integrity guidelines.',
      termsSections: [
        {
          heading: '1. Account Security',
          body: 'Users must keep login credentials confidential. Student and parent registrations activate upon verification by school administration.',
        },
        {
          heading: '2. Academic Integrity',
          body: 'Respectful communication and honest participation are required across class chats, Help Center mentoring, and online assessments.',
        },
        {
          heading: '3. Anonymous Trust Box',
          body: 'The Trust Box is dedicated solely to student safety and well-being support.',
        },
        {
          heading: '4. Policy Updates',
          body: 'School administration may update these terms as platform features evolve.',
        },
      ],
      backHomeBtn: 'Back to Home',
    },
  },
};

export interface AuthTranslation {
  navAria: string;
  mobileNavAria: string;
  menuOpenLabel: string;
  menuCloseLabel: string;
  lightModeLabel: string;
  darkModeLabel: string;
  langMenuLabel: string;
  langMenuAria: string;
  backBtn: string;
  portalBanner: string;
  tabLogin: string;
  tabRegister: string;
  loginOrEmail: string;
  password: string;
  passwordPlaceholder: string;
  showPasswordAria: string;
  forgotPassword: string;
  checking: string;
  signInAsRole: (roleTitle: string) => string;
  orWord: string;
  googleSignIn: string;
  staffSecurityRule: (roleTitle: string) => string;
  consoleGuideNote: string;
  parentFirstName: string;
  studentFirstName: string;
  lastName: string;
  childClass: string;
  studentClass: string;
  childFullName: string;
  childFullNamePlaceholder: string;
  phoneOptional: string;
  loginLabel: string;
  minSixChars: string;
  submitting: string;
  registerBtn: string;
  registerAsParent: string;
  registerAsStudent: string;
  parentApprovalHint: string;
  studentApprovalHint: string;
  noClassesNotice: string;
  modalTitle: string;
  modalSubtitle: string;
  closeModalAria: string;
  selectRoleLabel: string;
  staffOnlyRegisterTitle: (roleTitle: string) => string;
  staffOnlyRegisterDesc: string;
  switchToLoginBtn: (roleTitle: string) => string;
  statusBanner: string;
  statusRejectedTitle: string;
  statusPendingTitle: string;
  statusRejectedDefault: string;
  statusPendingParent: (childName: string, className: string) => string;
  statusPendingStudent: (className: string) => string;
  statusLabel: string;
  statusRejectedWord: string;
  statusPendingWord: string;
  signOutBtn: string;
  googleCompleteBanner: string;
  googleCompleteTitle: string;
  googleCompleteDesc: (email: string) => string;
  asStudentBtn: string;
  asParentBtn: string;
  cancelBtn: string;
  submitForApprovalBtn: string;
  forgotModalTitle: string;
  forgotModalDesc: string;
  resetSuccessTitle: string;
  resetSuccessAdmin: string;
  resetSuccessEmail: string;
  resetSuccessSms: string;
  requestNumberLabel: string;
  understoodBtn: string;
  userRoleLabel: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  contactPhoneOptional: string;
  resetMethodLabel: string;
  methodAdminTitle: string;
  methodAdminDesc: string;
  methodSmsTitle: string;
  methodSmsDesc: string;
  sendRequestBtn: string;
  errors: {
    operationNotAllowed: string;
    invalidCredential: string;
    emailInUse: string;
    weakPassword: string;
    popupClosed: string;
    missingLoginPassword: string;
    missingStudentFields: string;
    missingParentFields: string;
    missingGoogleFields: string;
    missingGoogleChild: string;
    missingResetIdentifier: string;
    missingResetPhone: string;
    resetGenericError: string;
  };
}

export const AUTH_COPY: Record<LanguageCode, AuthTranslation> = {
  uz: {
    navAria: 'Asosiy navigatsiya',
    mobileNavAria: 'Mobil navigatsiya',
    menuOpenLabel: 'Menyuni ochish',
    menuCloseLabel: 'Menyuni yopish',
    lightModeLabel: 'Quyoshli rejim',
    darkModeLabel: 'Qorong‘u rejim',
    langMenuLabel: 'Tilni tanlash',
    langMenuAria: 'Til tanlash menyusi',
    backBtn: 'Orqaga qaytish',
    portalBanner: '131-IDUM · Kabinetga kirish',
    tabLogin: 'Tizimga kirish',
    tabRegister: 'Ro‘yxatdan o‘tish',
    loginOrEmail: 'Login yoki Email',
    password: 'Parol',
    passwordPlaceholder: 'Parolingizni kiriting',
    showPasswordAria: 'Parolni ko‘rsatish',
    forgotPassword: 'Parolni unutdingizmi?',
    checking: 'Tekshirilmoqda...',
    signInAsRole: (roleTitle) => `${roleTitle} sifatida kirish`,
    orWord: 'yoki',
    googleSignIn: 'Google hisob bilan kirish',
    staffSecurityRule: (roleTitle) =>
      `Xavfsizlik qoidasi: ${roleTitle} hisobi faqat maktab administratori tomonidan yaratiladi.`,
    consoleGuideNote:
      'Sozlash: Firebase Console → Authentication → Sign-in method → Email/Password → Enable.',
    parentFirstName: 'Ota-ona ismi',
    studentFirstName: 'Ism',
    lastName: 'Familiya',
    childClass: 'Farzandingizning sinfi',
    studentClass: 'Sinf',
    childFullName: 'Farzandingizning ism-familiyasi',
    childFullNamePlaceholder: 'Masalan: Karimov Azizbek',
    phoneOptional: 'Telefon raqami (ixtiyoriy)',
    loginLabel: 'Login',
    minSixChars: 'Kamida 6 ta belgi',
    submitting: 'Yuborilmoqda...',
    registerBtn: 'Ro‘yxatdan o‘tish',
    registerAsParent: 'Ota-ona sifatida ro‘yxatdan o‘tish',
    registerAsStudent: 'O‘quvchi sifatida ro‘yxatdan o‘tish',
    parentApprovalHint:
      'Administrator farzandingiz profiliga bog‘lab tasdiqlaganidan so‘ng kabinetingiz ochiladi.',
    studentApprovalHint:
      'Ro‘yxatdan o‘tgach, arizangiz maktab administratori tomonidan tasdiqlanadi.',
    noClassesNotice:
      'Hozircha sinflar yaratilmagan. Administrator sinf qo‘shgandan so‘ng ro‘yxatdan o‘tishingiz mumkin.',
    modalTitle: '131-IDUM · Shaxsiy kabinet',
    modalSubtitle: 'Kirish yoki ro‘yxatdan o‘tish turini tanlang',
    closeModalAria: 'Oynani yopish',
    selectRoleLabel: 'Foydalanuvchi rolini tanlang',
    staffOnlyRegisterTitle: (roleTitle) => `${roleTitle} hisobi admin tomonidan yaratiladi`,
    staffOnlyRegisterDesc:
      'Xavfsizlik qoidasiga ko‘ra mustaqil ro‘yxatdan o‘tish faqat O‘quvchi va Ota-ona rollari uchun ochiq. Agar sizga hisob berilgan bo‘lsa, Kirish bo‘limidan tizimga kiring.',
    switchToLoginBtn: (roleTitle) => `${roleTitle} sifatida kirishga o‘tish`,
    statusBanner: '131-IDUM Maktab Platformasi',
    statusRejectedTitle: 'Hisobingiz faol emas yoki rad etildi',
    statusPendingTitle: 'Administrator tasdig‘i kutilmoqda',
    statusRejectedDefault: 'Hisobingiz faol holatda emas. Maktab ma’muriyatiga murojaat qiling.',
    statusPendingParent: (childName, className) =>
      `Siz ota-ona sifatida (${childName} · ${className}) muvaffaqiyatli ro‘yxatdan o‘tdingiz. Maktab administratori farzandingiz hisobiga bog‘lab tasdiqlaganidan so‘ng ota-onalar kabineti ochiladi.`,
    statusPendingStudent: (className) =>
      `Siz ${className} sinf o‘quvchisi sifatida muvaffaqiyatli ro‘yxatdan o‘tdingiz. Maktab administratori hisobingizni tasdiqlaganidan so‘ng shaxsiy kabinetingiz ochiladi.`,
    statusLabel: 'Holat',
    statusRejectedWord: 'Rad etilgan',
    statusPendingWord: 'Kutilmoqda',
    signOutBtn: 'Chiqish',
    googleCompleteBanner: '131-IDUM · Ro‘yxatdan o‘tishni yakunlash',
    googleCompleteTitle: 'Ma’lumotlaringizni yakunlang',
    googleCompleteDesc: (email) =>
      `Google hisobingiz (${email}) ulandi. Kim sifatida ro‘yxatdan o‘tayotganingizni tanlab ma’lumotlarni kiriting.`,
    asStudentBtn: 'O‘quvchi sifatida',
    asParentBtn: 'Ota-ona sifatida',
    cancelBtn: 'Bekor qilish',
    submitForApprovalBtn: 'Tasdiqlashga yuborish',
    forgotModalTitle: 'Parolni tiklash',
    forgotModalDesc: 'Admin yoki SMS/Email orqali tiklash so‘rovini yuboring',
    resetSuccessTitle: 'So‘rovingiz muvaffaqiyatli yuborildi',
    resetSuccessAdmin:
      'Maktab administratori so‘rovingizni qabul qildi va tez orada hisobingizga kirishni tiklab beradi.',
    resetSuccessEmail:
      'Ko‘rsatilgan elektron pochtaga parolni tiklash havolasi yuborildi hamda qo‘llab-quvvatlash navbatiga qayd etildi.',
    resetSuccessSms:
      'So‘rovingiz ro‘yxatga olindi. Mas’ul administrator tez orada siz bilan bog‘lanadi.',
    requestNumberLabel: 'So‘rov raqami',
    understoodBtn: 'Tushunarli',
    userRoleLabel: 'Foydalanuvchi roli',
    identifierLabel: 'Login, Email yoki telefon raqam',
    identifierPlaceholder: 'Masalan: azizbek_10b yoki +998901234567',
    contactPhoneOptional: 'Bog‘lanish uchun telefon raqam (ixtiyoriy)',
    resetMethodLabel: 'Tiklash usuli',
    methodAdminTitle: 'Admin orqali',
    methodAdminDesc: 'Maktab mas’uliga yuborish',
    methodSmsTitle: 'SMS / Email',
    methodSmsDesc: 'Kod yoki havola yuborish',
    sendRequestBtn: 'So‘rov yuborish',
    errors: {
      operationNotAllowed:
        'Firebase Console’da Email/Parol autentifikatsiyasi hali yoqilmagan. Google orqali kirishingiz yoki Email/Password usulini yoqishingiz mumkin.',
      invalidCredential: 'Login yoki parol noto‘g‘ri. Iltimos, qayta tekshirib kiriting.',
      emailInUse: 'Ushbu login allaqachon band qilingan. Boshqa login tanlang.',
      weakPassword: 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak.',
      popupClosed: 'Google oynasi yopildi. Qaytadan urinib ko‘ring.',
      missingLoginPassword: 'Login va parolni kiriting.',
      missingStudentFields: 'Barcha maydonlarni to‘ldiring (parol kamida 6 ta belgi bo‘lsin).',
      missingParentFields:
        'Barcha maydonlarni to‘ldiring: ismingiz, farzandingiz ism-familiyasi, sinf va parol (kamida 6 belgi).',
      missingGoogleFields: 'Ism, familiya va sinfni tanlang.',
      missingGoogleChild: 'Farzandingizning ism-familiyasini kiriting.',
      missingResetIdentifier: 'Login, email yoki telefon raqamingizni kiriting.',
      missingResetPhone: 'SMS orqali tiklash uchun telefon raqamingizni kiriting.',
      resetGenericError: 'So‘rov yuborishda xatolik yuz berdi. Qaytadan urinib ko‘ring.',
    },
  },
  ru: {
    navAria: 'Основная навигация',
    mobileNavAria: 'Мобильная навигация',
    menuOpenLabel: 'Открыть меню',
    menuCloseLabel: 'Закрыть меню',
    lightModeLabel: 'Светлая тема',
    darkModeLabel: 'Тёмная тема',
    langMenuLabel: 'Выбор языка',
    langMenuAria: 'Меню выбора языка',
    backBtn: 'Назад',
    portalBanner: '131-IDUM · Вход в кабинет',
    tabLogin: 'Войти',
    tabRegister: 'Регистрация',
    loginOrEmail: 'Логин или Email',
    password: 'Пароль',
    passwordPlaceholder: 'Введите ваш пароль',
    showPasswordAria: 'Показать пароль',
    forgotPassword: 'Забыли пароль?',
    checking: 'Проверка...',
    signInAsRole: (roleTitle) => `Войти как ${roleTitle}`,
    orWord: 'или',
    googleSignIn: 'Войти через Google',
    staffSecurityRule: (roleTitle) =>
      `Правило безопасности: аккаунт «${roleTitle}» создаётся только администратором школы.`,
    consoleGuideNote:
      'Настройка: Firebase Console → Authentication → Sign-in method → Email/Password → Enable.',
    parentFirstName: 'Имя родителя',
    studentFirstName: 'Имя',
    lastName: 'Фамилия',
    childClass: 'Класс ребёнка',
    studentClass: 'Класс',
    childFullName: 'Имя и фамилия ребёнка',
    childFullNamePlaceholder: 'Например: Каримов Азизбек',
    phoneOptional: 'Телефон (необязательно)',
    loginLabel: 'Логин',
    minSixChars: 'Минимум 6 символов',
    submitting: 'Отправка...',
    registerBtn: 'Зарегистрироваться',
    registerAsParent: 'Зарегистрироваться как родитель',
    registerAsStudent: 'Зарегистрироваться как ученик',
    parentApprovalHint:
      'Кабинет откроется после привязки и подтверждения вашего профиля администратором школы.',
    studentApprovalHint: 'После регистрации заявка будет подтверждена администратором школы.',
    noClassesNotice:
      'Классы ещё не добавлены. Регистрация станет доступна после создания классов администратором.',
    modalTitle: '131-IDUM · Личный кабинет',
    modalSubtitle: 'Выберите вход или регистрацию',
    closeModalAria: 'Закрыть окно',
    selectRoleLabel: 'Выберите вашу роль',
    staffOnlyRegisterTitle: (roleTitle) => `Аккаунт «${roleTitle}» выдаётся администратором`,
    staffOnlyRegisterDesc:
      'По правилам безопасности самостоятельная регистрация открыта только для учеников и родителей. Если у вас уже есть логин, перейдите на вкладку «Войти».',
    switchToLoginBtn: (roleTitle) => `Перейти ко входу (${roleTitle})`,
    statusBanner: 'Школьная платформа 131-IDUM',
    statusRejectedTitle: 'Аккаунт не активен или отклонён',
    statusPendingTitle: 'Ожидается подтверждение администратора',
    statusRejectedDefault: 'Ваш аккаунт не активен. Обратитесь к администрации школы.',
    statusPendingParent: (childName, className) =>
      `Вы зарегистрированы как родитель (${childName} · ${className}). Кабинет откроется после проверки и привязки администратором школы.`,
    statusPendingStudent: (className) =>
      `Вы зарегистрированы как ученик класса ${className}. Личный кабинет откроется после подтверждения администратором.`,
    statusLabel: 'Статус',
    statusRejectedWord: 'Отклонён',
    statusPendingWord: 'Ожидание',
    signOutBtn: 'Выйти',
    googleCompleteBanner: '131-IDUM · Завершение регистрации',
    googleCompleteTitle: 'Заполните данные профиля',
    googleCompleteDesc: (email) =>
      `Аккаунт Google (${email}) подключён. Выберите роль и заполните данные ниже.`,
    asStudentBtn: 'Как ученик',
    asParentBtn: 'Как родитель',
    cancelBtn: 'Отмена',
    submitForApprovalBtn: 'Отправить на проверку',
    forgotModalTitle: 'Восстановление пароля',
    forgotModalDesc: 'Отправьте запрос администратору или через SMS/Email',
    resetSuccessTitle: 'Запрос успешно отправлен',
    resetSuccessAdmin:
      'Администратор школы получил заявку и в ближайшее время восстановит доступ.',
    resetSuccessEmail:
      'Ссылка для сброса пароля отправлена на указанный email, а заявка добавлена в очередь поддержки.',
    resetSuccessSms:
      'Ваш запрос зарегистрирован. Ответственный администратор свяжется с вами.',
    requestNumberLabel: 'Номер заявки',
    understoodBtn: 'Понятно',
    userRoleLabel: 'Роль пользователя',
    identifierLabel: 'Логин, Email или телефон',
    identifierPlaceholder: 'Например: azizbek_10b или +998901234567',
    contactPhoneOptional: 'Контактный телефон (необязательно)',
    resetMethodLabel: 'Способ восстановления',
    methodAdminTitle: 'Через админа',
    methodAdminDesc: 'Запрос администратору школы',
    methodSmsTitle: 'SMS / Email',
    methodSmsDesc: 'Отправить код или ссылку',
    sendRequestBtn: 'Отправить запрос',
    errors: {
      operationNotAllowed:
        'Метод Email/Пароль ещё не включён в Firebase Console. Используйте вход через Google.',
      invalidCredential: 'Неверный логин или пароль. Проверьте данные и попробуйте снова.',
      emailInUse: 'Этот логин уже занят. Выберите другой логин.',
      weakPassword: 'Пароль должен содержать не менее 6 символов.',
      popupClosed: 'Окно Google было закрыто. Попробуйте ещё раз.',
      missingLoginPassword: 'Введите логин и пароль.',
      missingStudentFields: 'Заполните все поля (пароль минимум 6 символов).',
      missingParentFields:
        'Заполните все поля: ваше имя, ФИО ребёнка, класс и пароль (минимум 6 символов).',
      missingGoogleFields: 'Укажите имя, фамилию и выберите класс.',
      missingGoogleChild: 'Введите имя и фамилию ребёнка.',
      missingResetIdentifier: 'Введите логин, email или номер телефона.',
      missingResetPhone: 'Для восстановления по SMS укажите номер телефона.',
      resetGenericError: 'Ошибка при отправке запроса. Попробуйте снова.',
    },
  },
  en: {
    navAria: 'Primary navigation',
    mobileNavAria: 'Mobile navigation',
    menuOpenLabel: 'Open menu',
    menuCloseLabel: 'Close menu',
    lightModeLabel: 'Light mode',
    darkModeLabel: 'Dark mode',
    langMenuLabel: 'Select language',
    langMenuAria: 'Language menu',
    backBtn: 'Back',
    portalBanner: '131-IDUM · Portal Sign In',
    tabLogin: 'Sign In',
    tabRegister: 'Register',
    loginOrEmail: 'Username or Email',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    showPasswordAria: 'Toggle password visibility',
    forgotPassword: 'Forgot password?',
    checking: 'Checking...',
    signInAsRole: (roleTitle) => `Sign in as ${roleTitle}`,
    orWord: 'or',
    googleSignIn: 'Continue with Google',
    staffSecurityRule: (roleTitle) =>
      `Security policy: ${roleTitle} accounts are created exclusively by school administration.`,
    consoleGuideNote:
      'Setup: Firebase Console → Authentication → Sign-in method → Email/Password → Enable.',
    parentFirstName: 'Parent First Name',
    studentFirstName: 'First Name',
    lastName: 'Last Name',
    childClass: 'Child’s Class',
    studentClass: 'Class',
    childFullName: 'Child’s Full Name',
    childFullNamePlaceholder: 'e.g. Azizbek Karimov',
    phoneOptional: 'Phone number (optional)',
    loginLabel: 'Username',
    minSixChars: 'At least 6 characters',
    submitting: 'Submitting...',
    registerBtn: 'Create Account',
    registerAsParent: 'Register as Parent',
    registerAsStudent: 'Register as Student',
    parentApprovalHint:
      'Your Parent Portal unlocks after school administration links and approves your child’s profile.',
    studentApprovalHint:
      'After registering, your application will be reviewed by the school administrator.',
    noClassesNotice:
      'No classes are available yet. Registration opens once administration creates classes.',
    modalTitle: '131-IDUM · Personal Portal',
    modalSubtitle: 'Sign in or create a new student/parent account',
    closeModalAria: 'Close modal',
    selectRoleLabel: 'Select your role',
    staffOnlyRegisterTitle: (roleTitle) => `${roleTitle} accounts are provisioned by admin`,
    staffOnlyRegisterDesc:
      'Self-registration is enabled for Students and Parents only. If you were issued staff credentials, switch to the Sign In tab.',
    switchToLoginBtn: (roleTitle) => `Go to ${roleTitle} Sign In`,
    statusBanner: '131-IDUM School Platform',
    statusRejectedTitle: 'Account inactive or declined',
    statusPendingTitle: 'Awaiting administrator approval',
    statusRejectedDefault: 'Your account is not active. Please contact school administration.',
    statusPendingParent: (childName, className) =>
      `You registered as a parent (${childName} · ${className}). Your Parent Portal will open once approved by the school administrator.`,
    statusPendingStudent: (className) =>
      `You registered as a student in ${className}. Your Student Portal will unlock after administrator approval.`,
    statusLabel: 'Status',
    statusRejectedWord: 'Declined',
    statusPendingWord: 'Pending',
    signOutBtn: 'Sign Out',
    googleCompleteBanner: '131-IDUM · Complete Registration',
    googleCompleteTitle: 'Complete your profile',
    googleCompleteDesc: (email) =>
      `Your Google account (${email}) is connected. Choose your role and fill in the details below.`,
    asStudentBtn: 'As Student',
    asParentBtn: 'As Parent',
    cancelBtn: 'Cancel',
    submitForApprovalBtn: 'Submit for Approval',
    forgotModalTitle: 'Password Recovery',
    forgotModalDesc: 'Send a recovery request to admin or via SMS/Email',
    resetSuccessTitle: 'Request submitted successfully',
    resetSuccessAdmin:
      'The school administrator has received your request and will restore your access shortly.',
    resetSuccessEmail:
      'A password reset link was sent to your email address and logged with IT support.',
    resetSuccessSms:
      'Your recovery request has been logged. A school administrator will contact you soon.',
    requestNumberLabel: 'Request ID',
    understoodBtn: 'Got it',
    userRoleLabel: 'Account Role',
    identifierLabel: 'Username, Email, or Phone',
    identifierPlaceholder: 'e.g. azizbek_10b or +998901234567',
    contactPhoneOptional: 'Contact phone (optional)',
    resetMethodLabel: 'Recovery Method',
    methodAdminTitle: 'Via Admin',
    methodAdminDesc: 'Send to school IT admin',
    methodSmsTitle: 'SMS / Email',
    methodSmsDesc: 'Send reset link or code',
    sendRequestBtn: 'Submit Request',
    errors: {
      operationNotAllowed:
        'Email/Password sign-in is not enabled in Firebase Console yet. Please sign in with Google.',
      invalidCredential: 'Incorrect username or password. Please check and try again.',
      emailInUse: 'This username is already taken. Please choose another one.',
      weakPassword: 'Password must be at least 6 characters long.',
      popupClosed: 'Google sign-in popup was closed. Please try again.',
      missingLoginPassword: 'Enter both your username and password.',
      missingStudentFields: 'Fill in all fields (password must be at least 6 characters).',
      missingParentFields:
        'Fill in all required fields: your name, child’s full name, class, and password (min 6 characters).',
      missingGoogleFields: 'Enter your first name, last name, and select a class.',
      missingGoogleChild: 'Enter your child’s full name.',
      missingResetIdentifier: 'Enter your username, email, or phone number.',
      missingResetPhone: 'Enter your phone number for SMS recovery.',
      resetGenericError: 'Failed to submit request. Please try again.',
    },
  },
};
