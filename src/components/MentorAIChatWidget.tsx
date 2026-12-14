import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Copy,
  Eraser,
  GraduationCap,
  History,
  Loader2,
  MessageCircle,
  PanelRightClose,
  Plus,
  RotateCcw,
  Send,
  Snowflake,
  Sparkles,
  Target,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useWinterSeason } from '../context/WinterSeasonContext';
import { LanguageCode } from '../data/homepageContent';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  MentorAiStudentContext,
  clearMentorAiMessages,
  deleteMentorAiSession,
  fetchMentorAiMessages,
  fetchStudentAcademicSnapshot,
  saveMentorAiMessage,
  streamMentorAiApi,
} from '../services/schoolService';
import { MentorAiMessage, MentorModeId, UserRole } from '../types/school';

export interface MentorAIChatWidgetProps {
  uid: string | null;
  userName?: string;
  firstName?: string;
  className?: string;
  userRole?: UserRole;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
  lang?: LanguageCode;
}

type DockSide = 'left' | 'right';

interface OrbPosition {
  side: DockSide;
  y: number;
}

interface LocalChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  subject?: string;
  sessionId: string;
  sessionTitle?: string;
  mode: MentorModeId;
  createdAtMs: number;
}

interface ConversationSummary {
  sessionId: string;
  title: string;
  mode: MentorModeId;
  lastText: string;
  messageCount: number;
  updatedAtMs: number;
}

const STORAGE_POS_KEY = '131idum_mentor_ai_pos';
const STORAGE_FREE_POS_PREFIX = '131idum_mentor_free_pos:';
const STORAGE_STATE_KEY = '131idum_mentor_ai_ui';

function createSessionId(): string {
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getUserScope(uid: string | null): string {
  return uid && uid.trim() ? uid.trim() : 'guest';
}

function clampOrbY(y: number): number {
  if (typeof window === 'undefined') return 520;
  const minY = 76;
  const maxY = Math.max(minY + 24, window.innerHeight - 62);
  return Math.min(maxY, Math.max(minY, y));
}

function clampFreeCoords(x: number, y: number, elWidth: number, elHeight: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 24, y: 520 };
  const maxX = Math.max(12, window.innerWidth - elWidth - 12);
  const maxY = Math.max(76, window.innerHeight - elHeight - 12);
  return {
    x: Math.min(maxX, Math.max(12, x)),
    y: Math.min(maxY, Math.max(76, y)),
  };
}

function readUserFreeCoords(uid: string | null): { x: number; y: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_FREE_POS_PREFIX}${getUserScope(uid)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { x?: number; y?: number };
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      const approxW = window.innerWidth < 640 ? 48 : 140;
      return clampFreeCoords(parsed.x, parsed.y, approxW, 48);
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function deriveSessionTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Yangi suhbat';
  return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned;
}

interface ModeMeta {
  id: MentorModeId;
  label: string;
  shortDesc: string;
  starters: Array<{ title: string; prompt: string; subject?: string }>;
}

const MODES_BY_LANG: Record<LanguageCode, ModeMeta[]> = {
  uz: [
    {
      id: 'free',
      label: 'Erkin suhbat',
      shortDesc: 'Tabiiy suhbat va kunlik o‘qish bo‘yicha maslahat',
      starters: [
        {
          title: 'Salomlashish va kun rejasini tuzish',
          prompt: 'Salom! Bugungi darslarim va o‘qishimni yaxshiroq tashkil qilishda yordam berasizmi?',
        },
        {
          title: 'Qiyin mavzuni muhokama qilish',
          prompt: 'Bugun bir fandan biroz qiynaldim, birgalikda tushunib olsak bo‘ladimi?',
        },
        {
          title: 'Diqqat va motivatsiya',
          prompt: 'Dars tayyorlayotganda chalg‘imaslik va diqqatni jamlash uchun qanday usul tavsiya qilasiz?',
        },
      ],
    },
    {
      id: 'subjects',
      label: 'Fanlardan yordam',
      shortDesc: 'Matematika, fizika, kimyo, biologiya va boshqa fanlar',
      starters: [
        {
          title: 'Matematika: sodda tushuntirish',
          subject: 'Matematika',
          prompt: 'Matematikadan kvadrat tenglamalar yoki funksiyalar mavzusini sodda misollar bilan tushuntirib bering.',
        },
        {
          title: 'Fizika: formula va mantiq',
          subject: 'Fizika',
          prompt: 'Fizikadan masalalarda formulalarni yodlamasdan mantiqan qanday eslab qolish mumkin?',
        },
        {
          title: 'Kimyo: reaksiyalarni tenglashtirish',
          subject: 'Kimyo',
          prompt: 'Kimyoviy reaksiyalarni oson va xatosiz tenglashtirish usulini bosqichma-bosqich ko‘rsating.',
        },
      ],
    },
    {
      id: 'homework',
      label: 'Uy vazifasi',
      shortDesc: 'Tayyor javobsiz, bosqichma-bosqich yo‘naltirish',
      starters: [
        {
          title: 'Masalani birga yechish',
          prompt: 'Uy vazifamdagi bir masalani mustaqil yechishim uchun faqat birinchi qadam va yo‘nalish bering.',
        },
        {
          title: 'Yechimimdagi xatoni topish',
          prompt: 'Men o‘z yechimimni yozaman, qayerda xato qilganimni tekshirib tushuntirib bering.',
        },
        {
          title: 'Insho yoki matn rejasi',
          subject: 'Ona tili',
          prompt: 'Uy vazifasiga berilgan insho mavzusi bo‘yicha fikrlash va reja tuzishga yordam bering.',
        },
      ],
    },
    {
      id: 'mentor',
      label: 'Mening mentorim',
      shortDesc: 'Shaxsiy o‘quv reja, maqsadlar va takrorlash',
      starters: [
        {
          title: 'Shaxsiy haftalik o‘quv reja',
          prompt: 'Mening sinfim va fanlarimga mos haftalik shaxsiy o‘quv reja tuzishga yordam bering.',
        },
        {
          title: 'Sustroq fanlarimni aniqlash',
          prompt: 'Qaysi fanlarda qiynalayotganimni aniqlash uchun menga bir nechta qisqa savol bering.',
        },
        {
          title: 'O‘tilgan mavzuni takrorlash',
          prompt: 'Oldin o‘tgan mavzularimni mustahkamlash uchun menga qisqa takrorlash savoli bering.',
        },
      ],
    },
    {
      id: 'quiz',
      label: 'Bilimni tekshirish',
      shortDesc: 'Mavzular bo‘yicha interaktiv mini-savol va tahlil',
      starters: [
        {
          title: 'Matematikadan 5 savollik mini-test',
          subject: 'Matematika',
          prompt: 'Matematikadan sinfimga mos 5 ta savollik mini-tekshiruv boshlaylik (bitta-bittadan bering).',
        },
        {
          title: 'Ingliz tili grammatika sinovi',
          subject: 'Ingliz tili',
          prompt: 'Ingliz tilidan bilim darajamni aniqlash uchun 1-savolni bering.',
        },
        {
          title: 'Tabiiy fanlar ekspress-savoli',
          subject: 'Biologiya',
          prompt: 'Biologiya yoki fizika bo‘yicha mantiqiy test savoli bering va javobimni tahlil qiling.',
        },
      ],
    },
    {
      id: 'career',
      label: 'Kasb tanlash',
      shortDesc: 'Qobiliyat va qiziqishlarga mos kasblarni o‘rganish',
      starters: [
        {
          title: 'Qiziqishlarimga mos kasb topish',
          prompt: 'Menga qaysi soha va kasblar mos kelishini aniqlash uchun savollar bering.',
        },
        {
          title: 'IT, muhandislik yoki tibbiyot',
          prompt: 'Zamonaviy IT va muhandislik kasblariga maktabdan qanday tayyorlanish kerak?',
        },
        {
          title: 'OTM va Milliy Sertifikat strategiyasi',
          prompt: 'Tanlagan yo‘nalishim bo‘yicha qaysi fanlarga va sertifikatlarga e’tibor berishim zarur?',
        },
      ],
    },
  ],
  ru: [
    {
      id: 'free',
      label: 'Свободный чат',
      shortDesc: 'Живое общение и советы по учёбе',
      starters: [
        {
          title: 'Поговорить о сегодняшних уроках',
          prompt: 'Привет! Поможешь лучше организовать сегодняшнюю подготовку к урокам?',
        },
        {
          title: 'Разобрать сложную тему',
          prompt: 'Сегодня на уроке возникли трудности по одному предмету, разберём вместе?',
        },
      ],
    },
    {
      id: 'subjects',
      label: 'Помощь по предметам',
      shortDesc: 'Математика, физика, химия, биология и другие',
      starters: [
        {
          title: 'Объяснить тему простыми словами',
          subject: 'Matematika',
          prompt: 'Объясни квадратные уравнения или функции на простых примерах из жизни.',
        },
        {
          title: 'Понять формулы без зубрёжки',
          subject: 'Fizika',
          prompt: 'Как понимать и запоминать формулы физики логически?',
        },
      ],
    },
    {
      id: 'homework',
      label: 'Домашнее задание',
      shortDesc: 'Пошаговые подсказки без готового списывания',
      starters: [
        {
          title: 'Подсказка для первого шага',
          prompt: 'Дай только направление и первый шаг, чтобы я сам решил задачу из домашнего задания.',
        },
        {
          title: 'Проверить моё решение',
          prompt: 'Я напишу своё решение — проверь и подскажи, где ошибка.',
        },
      ],
    },
    {
      id: 'mentor',
      label: 'Мой ментор',
      shortDesc: 'Личный учебный план, цели и повторение',
      starters: [
        {
          title: 'Составить учебный план на неделю',
          prompt: 'Помоги составить персональный план учёбы на неделю для моего класса.',
        },
        {
          title: 'Повторение пройденного',
          prompt: 'Задай короткий вопрос для повторения прошлых тем.',
        },
      ],
    },
    {
      id: 'quiz',
      label: 'Проверка знаний',
      shortDesc: 'Мини-тест и разбор каждого ответа',
      starters: [
        {
          title: 'Мини-тест из 5 вопросов',
          subject: 'Matematika',
          prompt: 'Проведи мини-проверку из 5 вопросов для моего класса, задавай по одному вопросу.',
        },
      ],
    },
    {
      id: 'career',
      label: 'Выбор профессии',
      shortDesc: 'Подбор профессии по сильным сторонам и интересам',
      starters: [
        {
          title: 'Определить подходящую профессию',
          prompt: 'Задай мне вопросы, чтобы определить подходящие профессии и направления.',
        },
      ],
    },
  ],
  en: [
    {
      id: 'free',
      label: 'Free Chat',
      shortDesc: 'Natural study chat and daily motivation',
      starters: [
        {
          title: 'Plan today’s study session',
          prompt: 'Hi! Can you help me organize my study schedule for today?',
        },
        {
          title: 'Talk through a tough lesson',
          prompt: 'I struggled with a topic in class today. Can we unpack it together?',
        },
      ],
    },
    {
      id: 'subjects',
      label: 'Subject Help',
      shortDesc: 'Math, physics, chemistry, biology, and languages',
      starters: [
        {
          title: 'Explain simply with analogies',
          subject: 'Matematika',
          prompt: 'Explain quadratic equations using simple everyday analogies.',
        },
        {
          title: 'Understand physics logically',
          subject: 'Fizika',
          prompt: 'How can I derive and understand physics formulas instead of memorizing?',
        },
      ],
    },
    {
      id: 'homework',
      label: 'Homework Coach',
      shortDesc: 'Guided hints without spoiling the final answer',
      starters: [
        {
          title: 'Guide my first step',
          prompt: 'Give me just the starting hint for my homework problem so I can solve it myself.',
        },
        {
          title: 'Review my attempt',
          prompt: 'I will share my solution — help me find and understand any mistake.',
        },
      ],
    },
    {
      id: 'mentor',
      label: 'My Mentor',
      shortDesc: 'Personal study roadmap, goals, and spaced review',
      starters: [
        {
          title: 'Build a weekly study plan',
          prompt: 'Help me build a realistic weekly study plan suited for my grade.',
        },
        {
          title: 'Quick review question',
          prompt: 'Ask me a short review question to check what I learned recently.',
        },
      ],
    },
    {
      id: 'quiz',
      label: 'Knowledge Check',
      shortDesc: 'Interactive one-by-one mini quiz and feedback',
      starters: [
        {
          title: 'Start a 5-question checkup',
          subject: 'Matematika',
          prompt: 'Quiz me with 5 questions suited for my grade, one question at a time.',
        },
      ],
    },
    {
      id: 'career',
      label: 'Career Guide',
      shortDesc: 'Discover careers aligned with your talents',
      starters: [
        {
          title: 'Explore fitting career paths',
          prompt: 'Ask me about my interests and suggest suitable modern careers and school subjects.',
        },
      ],
    },
  ],
};

const QUICK_SUBJECTS = [
  'Matematika',
  'Fizika',
  'Kimyo',
  'Biologiya',
  'Ingliz tili',
  'Ona tili',
  'Tarix',
  'Informatika',
];

const UI_COPY: Record<
  LanguageCode,
  {
    title: string;
    online: string;
    offline: string;
    newChat: string;
    history: string;
    close: string;
    openLabel: string;
    restoreTab: string;
    welcomeHi: string;
    welcomeGuest: string;
    welcomeSub: string;
    gradeLabel: string;
    weakNote: string;
    starterHeading: string;
    placeholder: string;
    send: string;
    composerHint: string;
    thinking: string;
    simplerBtn: string;
    simplerPrompt: string;
    anotherMethodBtn: string;
    anotherMethodPrompt: string;
    exampleBtn: string;
    examplePrompt: string;
    checkMeBtn: string;
    checkMePrompt: string;
    copyBtn: string;
    copiedBtn: string;
    historyTitle: string;
    historyEmpty: string;
    historyPrivateNote: string;
    clearAllBtn: string;
    clearConfirmBtn: string;
    cancelBtn: string;
    backToChat: string;
    messagesCount: string;
    subjectFocusLabel: string;
    allSubjects: string;
    youLabel: string;
    retryBtn: string;
  }
> = {
  uz: {
    title: 'Mentor AI',
    online: 'Onlayn',
    offline: 'Oflayn',
    newChat: 'Yangi suhbat',
    history: 'Tarix',
    close: 'Yopish',
    openLabel: 'Mentor AI shaxsiy ustozini ochish',
    restoreTab: 'Mentor AI',
    welcomeHi: 'Assalomu alaykum',
    welcomeGuest: 'Assalomu alaykum! Men Mentor AI.',
    welcomeSub:
      'Bugun kayfiyatingiz qanday? Darslaringiz yaxshimi? Qaysi fan yoki maqsad ustida birga ishlaymiz?',
    gradeLabel: 'sinf o‘quvchisi',
    weakNote: 'E’tibor qaratilayotgan fanlar:',
    starterHeading: 'Suhbatni boshlash uchun tanlang',
    placeholder: 'Savolingizni yozing yoki fikringiz bilan bo‘lishing...',
    send: 'Yuborish',
    composerHint: 'Enter — yuborish · Shift+Enter — yangi qator',
    thinking: 'Mentor AI javob tayyorlamoqda...',
    simplerBtn: 'Sodda tushuntir',
    simplerPrompt: 'Buni yanada sodda tilda va hayotiy misol bilan tushuntirib bering.',
    anotherMethodBtn: 'Boshqa usulda',
    anotherMethodPrompt: 'Tushunishim oson bo‘lishi uchun buni boshqa usulda tushuntirib bera olasizmi?',
    exampleBtn: 'Misol ko‘rsat',
    examplePrompt: 'Shu mavzuga oid yana bir tushunarli misol ko‘rsating.',
    checkMeBtn: 'Bilimimni tekshir',
    checkMePrompt: 'Shu mavzu bo‘yicha menga bitta kichik tekshiruv savoli bering.',
    copyBtn: 'Nusxalash',
    copiedBtn: 'Nusxalandi',
    historyTitle: 'Shaxsiy suhbatlar tarixi',
    historyEmpty: 'Hozircha saqlangan suhbatlar yo‘q. Yangi savol yoki salomlashish bilan boshlang.',
    historyPrivateNote: 'Barcha suhbatlaringiz faqat sizning hisobingizda maxfiy saqlanadi.',
    clearAllBtn: 'Hammasini tozalash',
    clearConfirmBtn: 'Tasdiqlash: o‘chirish',
    cancelBtn: 'Bekor qilish',
    backToChat: 'Suhbatga qaytish',
    messagesCount: 'xabar',
    subjectFocusLabel: 'Fan:',
    allSubjects: 'Barchasi',
    youLabel: 'Siz',
    retryBtn: 'Qayta urinish',
  },
  ru: {
    title: 'Mentor AI',
    online: 'Онлайн',
    offline: 'Офлайн',
    newChat: 'Новый чат',
    history: 'История',
    close: 'Закрыть',
    openLabel: 'Открыть Mentor AI',
    restoreTab: 'Mentor AI',
    welcomeHi: 'Здравствуйте',
    welcomeGuest: 'Здравствуйте! Я Mentor AI.',
    welcomeSub:
      'Как ваше настроение сегодня? Как идут уроки? Над каким предметом или целью поработаем вместе?',
    gradeLabel: 'класс',
    weakNote: 'Предметы для усиления:',
    starterHeading: 'Выберите, с чего начать',
    placeholder: 'Напишите вопрос или поделитесь мыслями...',
    send: 'Отправить',
    composerHint: 'Enter — отправить · Shift+Enter — новая строка',
    thinking: 'Mentor AI готовит ответ...',
    simplerBtn: 'Объясни проще',
    simplerPrompt: 'Объясните это ещё проще, с примером из жизни.',
    anotherMethodBtn: 'Другим способом',
    anotherMethodPrompt: 'Можете объяснить это другим способом?',
    exampleBtn: 'Покажи пример',
    examplePrompt: 'Покажите ещё один похожий пример по этой теме.',
    checkMeBtn: 'Проверь меня',
    checkMePrompt: 'Задайте мне один короткий проверочный вопрос по этой теме.',
    copyBtn: 'Копировать',
    copiedBtn: 'Скопировано',
    historyTitle: 'История личных бесед',
    historyEmpty: 'Сохранённых бесед пока нет. Начните новый диалог!',
    historyPrivateNote: 'История доступна только в вашем личном аккаунте.',
    clearAllBtn: 'Очистить всё',
    clearConfirmBtn: 'Подтвердить удаление',
    cancelBtn: 'Отмена',
    backToChat: 'Вернуться в чат',
    messagesCount: 'сообщ.',
    subjectFocusLabel: 'Предмет:',
    allSubjects: 'Все',
    youLabel: 'Вы',
    retryBtn: 'Повторить',
  },
  en: {
    title: 'Mentor AI',
    online: 'Online',
    offline: 'Offline',
    newChat: 'New chat',
    history: 'History',
    close: 'Close',
    openLabel: 'Open Mentor AI personal tutor',
    restoreTab: 'Mentor AI',
    welcomeHi: 'Hello',
    welcomeGuest: 'Hello! I am Mentor AI.',
    welcomeSub:
      'How are you feeling today? How are classes going? Which subject or study goal should we work on together?',
    gradeLabel: 'grade student',
    weakNote: 'Focus subjects:',
    starterHeading: 'Choose a conversation starter',
    placeholder: 'Ask a question or share what you are working on...',
    send: 'Send',
    composerHint: 'Enter to send · Shift+Enter for new line',
    thinking: 'Mentor AI is thinking...',
    simplerBtn: 'Explain simpler',
    simplerPrompt: 'Please explain that more simply using an everyday analogy.',
    anotherMethodBtn: 'Different way',
    anotherMethodPrompt: 'Could you explain this using a completely different method?',
    exampleBtn: 'Show example',
    examplePrompt: 'Show me one more clear example on this topic.',
    checkMeBtn: 'Quiz me',
    checkMePrompt: 'Ask me one quick check question on what we just discussed.',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    historyTitle: 'Private Conversation History',
    historyEmpty: 'No saved conversations yet. Start chatting to save your progress.',
    historyPrivateNote: 'Your conversations are stored privately inside your own account.',
    clearAllBtn: 'Clear all',
    clearConfirmBtn: 'Confirm delete',
    cancelBtn: 'Cancel',
    backToChat: 'Back to chat',
    messagesCount: 'msgs',
    subjectFocusLabel: 'Subject:',
    allSubjects: 'All',
    youLabel: 'You',
    retryBtn: 'Retry',
  },
};

function ModeIcon({ mode, className }: { mode: MentorModeId; className?: string }) {
  switch (mode) {
    case 'free':
      return <MessageCircle className={className} />;
    case 'subjects':
      return <BookOpen className={className} />;
    case 'homework':
      return <GraduationCap className={className} />;
    case 'mentor':
      return <Target className={className} />;
    case 'quiz':
      return <ClipboardCheck className={className} />;
    case 'career':
      return <Briefcase className={className} />;
  }
}

function renderInlineSegments(text: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] font-mono text-[12px] text-[var(--text)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMentorText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-[14px] leading-[1.65] text-[var(--text)] break-words overflow-hidden">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" />;
        }
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          const clean = trimmed.replace(/^#{1,3}\s+/, '');
          return (
            <p key={i} className="font-display font-bold text-[15px] text-[var(--text)] pt-1">
              {renderInlineSegments(clean)}
            </p>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          const clean = trimmed.replace(/^[-*•]\s+/, '');
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span className="text-[var(--accent)] font-bold shrink-0 mt-0.5">•</span>
              <span className="flex-1 min-w-0 break-words">{renderInlineSegments(clean)}</span>
            </div>
          );
        }
        const numMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span className="font-mono-num font-bold text-[var(--accent)] shrink-0">
                {numMatch[1]}.
              </span>
              <span className="flex-1 min-w-0 break-words">{renderInlineSegments(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={i} className="break-words">{renderInlineSegments(trimmed)}</p>;
      })}
    </div>
  );
}

export const MentorAIChatWidget: React.FC<MentorAIChatWidgetProps> = ({
  uid,
  userName,
  firstName,
  className,
  userRole,
  preparingSubjects,
  targetUniversity,
  careerInterests,
  lang = 'uz',
}) => {
  const copy = UI_COPY[lang];
  const modes = MODES_BY_LANG[lang];
  const isOnline = useOnlineStatus();
  const { newYearMode } = useWinterSeason();

  const [isOpen, setIsOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(STORAGE_STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { isOpen?: boolean };
        return Boolean(parsed.isOpen);
      }
    } catch {
      // ignore storage errors
    }
    return false;
  });

  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(STORAGE_STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { isDismissed?: boolean };
        return Boolean(parsed.isDismissed);
      }
    } catch {
      // ignore storage errors
    }
    return false;
  });

  const [orbPos, setOrbPos] = useState<OrbPosition>(() => {
    if (typeof window === 'undefined') return { side: 'right', y: 520 };
    try {
      const saved = window.localStorage.getItem(STORAGE_POS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { side?: DockSide; y?: number };
        return {
          side: parsed.side === 'left' ? 'left' : 'right',
          y: clampOrbY(typeof parsed.y === 'number' ? parsed.y : window.innerHeight - 72),
        };
      }
    } catch {
      // ignore storage errors
    }
    return { side: 'right', y: clampOrbY(window.innerHeight - 72) };
  });

  const [savedFreeCoords, setSavedFreeCoords] = useState<{ x: number; y: number } | null>(() =>
    readUserFreeCoords(uid)
  );
  const [dragCoords, setDragCoords] = useState<{ x: number; y: number } | null>(null);
  const dragSessionRef = useRef<{
    startX: number;
    startY: number;
    orbStartX: number;
    orbStartY: number;
    elWidth: number;
    elHeight: number;
    moved: boolean;
  } | null>(null);

  const [allMessages, setAllMessages] = useState<LocalChatMessage[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => createSessionId());
  const [activeMode, setActiveMode] = useState<MentorModeId>('free');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [showHistory, setShowHistory] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [historyLoading, setHistoryLoading] = useState(false);
  const [weakSubjects, setWeakSubjects] = useState<string[]>([]);
  const [strongSubjects, setStrongSubjects] = useState<string[]>([]);

  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [retryPayload, setRetryPayload] = useState<{
    thread: Array<{ role: 'user' | 'assistant'; text: string }>;
    subjectHint?: string;
    mode: MentorModeId;
    sessionId: string;
    sessionTitle: string;
  } | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const activeUidRef = useRef<string | null>(uid);
  const requestAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_STATE_KEY,
        JSON.stringify({ isOpen, isDismissed })
      );
    } catch {
      // ignore storage errors
    }
  }, [isOpen, isDismissed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(orbPos));
    } catch {
      // ignore storage errors
    }
  }, [orbPos]);

  useEffect(() => {
    setSavedFreeCoords(readUserFreeCoords(uid));
  }, [uid]);

  useEffect(() => {
    const onResize = () => {
      setOrbPos((prev) => ({
        side: prev.side,
        y: clampOrbY(prev.y),
      }));
      setSavedFreeCoords((prev) => {
        if (!prev) return null;
        const approxW = window.innerWidth < 640 ? 48 : 140;
        return clampFreeCoords(prev.x, prev.y, approxW, 48);
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Strict per-user history & academic snapshot isolation
  useEffect(() => {
    activeUidRef.current = uid;
    setAllMessages([]);
    setWeakSubjects([]);
    setStrongSubjects([]);
    setActiveSessionId(createSessionId());
    setShowHistory(false);
    setConfirmClearAll(false);
    setErrorText(null);
    setStreamingText('');
    setInputText('');

    if (!uid) {
      setHistoryLoading(false);
      return;
    }

    let cancelled = false;
    setHistoryLoading(true);

    Promise.all([
      fetchMentorAiMessages(uid),
      userRole === 'student' ? fetchStudentAcademicSnapshot(uid) : Promise.resolve(null),
    ])
      .then(([rows, academic]) => {
        if (cancelled || activeUidRef.current !== uid) return;

        const mapped: LocalChatMessage[] = rows.map((row: MentorAiMessage) => ({
          id: row.id,
          role: row.role,
          text: row.text,
          subject: row.subject,
          sessionId: row.sessionId || 'legacy_session',
          sessionTitle: row.sessionTitle,
          mode: row.mode || 'free',
          createdAtMs:
            row.createdAt && typeof row.createdAt.toMillis === 'function'
              ? row.createdAt.toMillis()
              : Date.now(),
        }));
        setAllMessages(mapped);

        if (mapped.length > 0) {
          const latest = mapped[mapped.length - 1];
          setActiveSessionId(latest.sessionId);
          setActiveMode(latest.mode);
          if (latest.subject) setSelectedSubject(latest.subject);
        }

        if (academic) {
          setWeakSubjects(academic.weakSubjects);
          setStrongSubjects(academic.strongSubjects);
        }
      })
      .finally(() => {
        if (!cancelled && activeUidRef.current === uid) {
          setHistoryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [uid, userRole]);

  const currentMessages = useMemo(
    () => allMessages.filter((m) => m.sessionId === activeSessionId),
    [allMessages, activeSessionId]
  );

  const conversations = useMemo<ConversationSummary[]>(() => {
    const map = new Map<string, ConversationSummary>();
    for (const msg of allMessages) {
      const existing = map.get(msg.sessionId);
      const fallbackTitle =
        msg.sessionTitle ||
        (msg.role === 'user' ? deriveSessionTitle(msg.text) : 'Mentor AI suhbati');
      if (!existing) {
        map.set(msg.sessionId, {
          sessionId: msg.sessionId,
          title: fallbackTitle,
          mode: msg.mode,
          lastText: msg.text,
          messageCount: 1,
          updatedAtMs: msg.createdAtMs,
        });
      } else {
        existing.messageCount += 1;
        existing.lastText = msg.text;
        if (msg.createdAtMs >= existing.updatedAtMs) {
          existing.updatedAtMs = msg.createdAtMs;
          existing.mode = msg.mode;
        }
        if (msg.sessionTitle && existing.title === 'Mentor AI suhbati') {
          existing.title = msg.sessionTitle;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [allMessages]);

  const recentTopics = useMemo(() => {
    return conversations
      .filter((c) => c.sessionId !== activeSessionId)
      .slice(0, 5)
      .map((c) => c.title);
  }, [conversations, activeSessionId]);

  useEffect(() => {
    if (!isOpen || showHistory) return;
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    } else {
      scrollEndRef.current?.scrollIntoView({ behavior: streamingText ? 'auto' : 'smooth' });
    }
  }, [currentMessages, sending, streamingText, errorText, isOpen, showHistory]);

  const studentContext = useMemo<MentorAiStudentContext>(() => {
    const resolvedFirstName = firstName || (userName ? userName.split(' ')[0] : undefined);
    return {
      firstName: resolvedFirstName,
      className,
      preparingSubjects,
      targetUniversity,
      careerInterests,
      weakSubjects: weakSubjects.length > 0 ? weakSubjects : undefined,
      strongSubjects: strongSubjects.length > 0 ? strongSubjects : undefined,
      recentTopics: recentTopics.length > 0 ? recentTopics : undefined,
    };
  }, [
    firstName,
    userName,
    className,
    preparingSubjects,
    targetUniversity,
    careerInterests,
    weakSubjects,
    strongSubjects,
    recentTopics,
  ]);

  const activeModeMeta = useMemo(
    () => modes.find((m) => m.id === activeMode) || modes[0],
    [modes, activeMode]
  );

  const handleLauncherPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    dragSessionRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      orbStartX: rect.left,
      orbStartY: rect.top,
      elWidth: rect.width,
      elHeight: rect.height,
      moved: false,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;
      const dx = moveEvent.clientX - session.startX;
      const dy = moveEvent.clientY - session.startY;
      if (!session.moved && Math.hypot(dx, dy) > 6) {
        session.moved = true;
      }
      if (session.moved) {
        const clamped = clampFreeCoords(
          session.orbStartX + dx,
          session.orbStartY + dy,
          session.elWidth,
          session.elHeight
        );
        setDragCoords(clamped);
      }
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      const session = dragSessionRef.current;
      dragSessionRef.current = null;
      setDragCoords(null);
      if (!session) return;

      if (session.moved) {
        const dx = upEvent.clientX - session.startX;
        const dy = upEvent.clientY - session.startY;
        const nextFree = clampFreeCoords(
          session.orbStartX + dx,
          session.orbStartY + dy,
          session.elWidth,
          session.elHeight
        );
        setSavedFreeCoords(nextFree);
        try {
          window.localStorage.setItem(
            `${STORAGE_FREE_POS_PREFIX}${getUserScope(uid)}`,
            JSON.stringify(nextFree)
          );
        } catch {
          // ignore storage errors
        }
        const finalCenterX = nextFree.x + session.elWidth / 2;
        const nextSide: DockSide = finalCenterX < window.innerWidth / 2 ? 'left' : 'right';
        setOrbPos({ side: nextSide, y: nextFree.y });
      } else {
        setIsDismissed(false);
        setIsOpen(true);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  useEffect(() => {
    return () => {
      requestAbortRef.current?.abort();
    };
  }, []);

  const cancelInFlightRequest = () => {
    if (requestAbortRef.current) {
      requestAbortRef.current.abort();
      requestAbortRef.current = null;
    }
    setSending(false);
    setStreamingText('');
  };

  const handleStartNewChat = () => {
    cancelInFlightRequest();
    setActiveSessionId(createSessionId());
    setShowHistory(false);
    setConfirmClearAll(false);
    setErrorText(null);
    setRetryPayload(null);
    setInputText('');
    textareaRef.current?.focus();
  };

  const handleOpenSession = (summary: ConversationSummary) => {
    cancelInFlightRequest();
    setActiveSessionId(summary.sessionId);
    setActiveMode(summary.mode);
    setShowHistory(false);
    setErrorText(null);
    setRetryPayload(null);
  };

  const handleDeleteSession = async (sessionId: string) => {
    setAllMessages((prev) => prev.filter((m) => m.sessionId !== sessionId));
    if (activeSessionId === sessionId) {
      cancelInFlightRequest();
      setActiveSessionId(createSessionId());
      setRetryPayload(null);
    }
    if (uid) {
      try {
        await deleteMentorAiSession(uid, sessionId);
      } catch (err) {
        console.warn('Delete Mentor AI session error:', err);
      }
    }
  };

  const handleClearAllHistory = async () => {
    cancelInFlightRequest();
    setAllMessages([]);
    setActiveSessionId(createSessionId());
    setConfirmClearAll(false);
    setShowHistory(false);
    setErrorText(null);
    setRetryPayload(null);
    if (uid) {
      try {
        await clearMentorAiMessages(uid);
      } catch (err) {
        console.warn('Clear Mentor AI history error:', err);
      }
    }
  };

  const handleCopyText = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msgId);
      window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msgId ? null : prev));
      }, 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const executeMentorRequest = async (params: {
    currentUid: string | null;
    thread: Array<{ role: 'user' | 'assistant'; text: string }>;
    subjectHint?: string;
    mode: MentorModeId;
    sessionId: string;
    sessionTitle: string;
  }) => {
    requestAbortRef.current?.abort();
    const controller = new AbortController();
    requestAbortRef.current = controller;

    setSending(true);
    setStreamingText('');
    setErrorText(null);

    try {
      const finalReply = await streamMentorAiApi(
        {
          messages: params.thread,
          language: lang,
          userRole: userRole || 'guest',
          subjectHint: params.subjectHint,
          mode: params.mode,
          studentContext,
          signal: controller.signal,
        },
        (accumulated) => {
          if (activeUidRef.current === params.currentUid && !controller.signal.aborted) {
            setStreamingText(accumulated);
          }
        }
      );

      if (activeUidRef.current !== params.currentUid || controller.signal.aborted) return;

      const aiMsg: LocalChatMessage = {
        id: `local_a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: finalReply,
        subject: params.subjectHint,
        sessionId: params.sessionId,
        sessionTitle: params.sessionTitle,
        mode: params.mode,
        createdAtMs: Date.now(),
      };
      setAllMessages((prev) => [...prev, aiMsg]);
      setStreamingText('');
      setRetryPayload(null);

      if (params.currentUid) {
        saveMentorAiMessage(params.currentUid, {
          role: 'assistant',
          text: finalReply,
          subject: params.subjectHint,
          sessionId: params.sessionId,
          sessionTitle: params.sessionTitle,
          mode: params.mode,
        }).catch((err) => console.warn('Mentor AI assistant message save failed:', err));
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      if (activeUidRef.current !== params.currentUid) return;
      setStreamingText('');
      setRetryPayload({
        thread: params.thread,
        subjectHint: params.subjectHint,
        mode: params.mode,
        sessionId: params.sessionId,
        sessionTitle: params.sessionTitle,
      });
      setErrorText(
        err instanceof Error && err.message
          ? err.message
          : 'Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.'
      );
    } finally {
      if (requestAbortRef.current === controller) {
        requestAbortRef.current = null;
      }
      if (activeUidRef.current === params.currentUid) {
        setSending(false);
      }
    }
  };

  const sendMessage = async (
    overrideText?: string,
    overrideSubject?: string,
    overrideMode?: MentorModeId
  ) => {
    const raw = (overrideText ?? inputText).trim();
    if (!raw || sending) return;

    const currentUid = uid;
    const sessionId = activeSessionId;
    const modeToUse = overrideMode ?? activeMode;
    const subjectHint = (overrideSubject ?? selectedSubject).trim() || undefined;
    const existingSessionTitle = currentMessages.find((m) => m.sessionTitle)?.sessionTitle;
    const sessionTitle = existingSessionTitle || deriveSessionTitle(raw);

    setErrorText(null);
    setRetryPayload(null);
    setShowHistory(false);
    if (!overrideText) {
      setInputText('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.overflowY = 'hidden';
      }
    }

    const userMsg: LocalChatMessage = {
      id: `local_u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: raw,
      subject: subjectHint,
      sessionId,
      sessionTitle,
      mode: modeToUse,
      createdAtMs: Date.now(),
    };

    const updatedSessionThread = [...currentMessages, userMsg];
    setAllMessages((prev) => [...prev, userMsg]);

    if (currentUid) {
      saveMentorAiMessage(currentUid, {
        role: 'user',
        text: raw,
        subject: subjectHint,
        sessionId,
        sessionTitle,
        mode: modeToUse,
      }).catch((err) => console.warn('Mentor AI user message save failed:', err));
    }

    await executeMentorRequest({
      currentUid,
      thread: updatedSessionThread.map((m) => ({ role: m.role, text: m.text })),
      subjectHint,
      mode: modeToUse,
      sessionId,
      sessionTitle,
    });
  };

  const handleRetry = async () => {
    if (!retryPayload || sending) return;
    await executeMentorRequest({
      currentUid: uid,
      ...retryPayload,
    });
  };

  const lastMessage = useMemo(
    () => (currentMessages.length > 0 ? currentMessages[currentMessages.length - 1] : null),
    [currentMessages]
  );

  // 1. Dismissed state: flush minimal tab
  if (!isOpen && isDismissed) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsDismissed(false);
          setIsOpen(true);
        }}
        title={copy.openLabel}
        aria-label={copy.openLabel}
        style={{ top: `${orbPos.y}px` }}
        className={`fixed z-30 inline-flex items-center gap-1.5 py-2.5 px-3 bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[color-mix(in_srgb,var(--accent)_45%,var(--border))] shadow-[var(--shadow-2)] transition-colors text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
          orbPos.side === 'left'
            ? 'left-0 rounded-r-xl border-l-0 pl-2.5'
            : 'right-0 rounded-l-xl border-r-0 pr-3'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        <span>{copy.restoreTab}</span>
      </button>
    );
  }

  // 2. Minimized floating launcher (48px icon circle on mobile, 44px pill on desktop)
  if (!isOpen) {
    const activeCoords = dragCoords || savedFreeCoords;
    const styleObj: React.CSSProperties | undefined = activeCoords
      ? { left: `${activeCoords.x}px`, top: `${activeCoords.y}px` }
      : undefined;

    return (
      <button
        type="button"
        onPointerDown={handleLauncherPointerDown}
        title={copy.openLabel}
        aria-label={copy.openLabel}
        style={styleObj}
        className={`fixed z-30 group w-12 h-12 p-0 sm:w-auto sm:h-11 sm:px-4 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[color-mix(in_srgb,var(--accent)_50%,var(--border))] shadow-[var(--shadow-2)] flex items-center justify-center sm:gap-2.5 touch-none select-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
          activeCoords ? '' : 'right-5 sm:right-6 bottom-5'
        } ${dragCoords ? 'scale-105' : 'transition-transform duration-200 hover:scale-[1.03]'}`}
      >
        <div className="relative w-7 h-7 rounded-full bg-[#F5B916] text-[#07152F] flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4" />
          {newYearMode && (
            <Snowflake
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 w-3 h-3 text-sky-200 drop-shadow"
            />
          )}
        </div>
        <span className="hidden sm:inline font-display text-xs font-semibold tracking-tight whitespace-nowrap pr-0.5">
          {copy.title}
        </span>
      </button>
    );
  }

  // 3. Spacious right-side slide-over Mentor AI Drawer
  const displayFirstName = firstName || (userName ? userName.split(' ')[0] : '');

  return (
    <>
      {/* Translucent click-outside backdrop */}
      <div
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-[var(--backdrop-bg)] backdrop-blur-[2px] transition-opacity duration-200"
      />

      <aside
        role="dialog"
        aria-modal="false"
        aria-label={copy.title}
        className="fixed inset-y-0 right-0 z-50 h-dvh max-h-dvh w-full sm:w-[480px] lg:w-[540px] flex flex-col overflow-x-hidden bg-[var(--bg-elev)] text-[var(--text)] border-l border-[var(--border)] shadow-[var(--shadow-2)] animate-drawer-in"
      >
        {/* Top Tokenized Drawer Header (clean non-overlapping actions & subtle winter motif) */}
        <header
          className={`relative bg-[var(--surface)] text-[var(--text)] px-4 sm:px-5 py-3.5 border-b shrink-0 transition-colors ${
            newYearMode
              ? 'border-[#93C5FD]/35 bg-gradient-to-r from-[var(--surface)] via-[var(--surface)] to-[#0A1E3D]/[0.05]'
              : 'border-[var(--border)]'
          }`}
        >
          {newYearMode && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-sky-300/60 via-[#F5B916]/70 to-sky-300/60"
            />
          )}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                className={`relative w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${
                  newYearMode
                    ? 'bg-gradient-to-br from-[#F5B916] to-[#D99B10] text-[#07152F] shadow-xs ring-1 ring-sky-200/50'
                    : 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {newYearMode && (
                  <Snowflake
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-3 h-3 text-sky-500 dark:text-sky-200 drop-shadow-xs"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h2 className="font-display text-[15px] sm:text-base font-bold tracking-tight truncate">
                    {copy.title}
                  </h2>
                  {newYearMode && (
                    <Snowflake
                      aria-hidden="true"
                      className="w-3.5 h-3.5 text-sky-400 shrink-0 hidden xs:inline-block"
                    />
                  )}
                  <span aria-hidden="true" className="text-[var(--text-muted)] opacity-50 shrink-0">
                    ·
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      isOnline
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-300'
                    }`}
                  >
                    {isOnline ? (
                      <Wifi className="w-3 h-3 shrink-0" />
                    ) : (
                      <WifiOff className="w-3 h-3 shrink-0" />
                    )}
                    <span className="hidden xs:inline">{isOnline ? copy.online : copy.offline}</span>
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate mt-0.5">
                  {displayFirstName
                    ? className
                      ? `${displayFirstName} · ${className} ${copy.gradeLabel}`
                      : `${displayFirstName} · 131-IDUM`
                    : '131-IDUM · Shaxsiy virtual ustoz'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleStartNewChat}
                title={copy.newChat}
                aria-label={copy.newChat}
                className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--bg)] text-[var(--text)] text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="hidden sm:inline">{copy.newChat}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                title={copy.history}
                aria-label={copy.history}
                aria-pressed={showHistory}
                className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-[8px] border text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  showHistory
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent'
                    : 'border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--bg)] text-[var(--text)]'
                }`}
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{copy.history}</span>
                {conversations.length > 0 && (
                  <span className="font-mono-num text-[11px] opacity-85">
                    ({conversations.length})
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={copy.close}
                aria-label={copy.close}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-[8px] border border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] flex items-center justify-center transition-colors shrink-0"
              >
                <PanelRightClose className="w-4 h-4 hidden sm:block" />
                <X className="w-4 h-4 sm:hidden" />
              </button>
            </div>
          </div>
        </header>

        {/* 6 Specialized Mentoring Mode Tabs (horizontal scroll on mobile, clean wrap on desktop) */}
        {!showHistory && (
          <div className="bg-[var(--surface)] border-b border-[var(--border)] shrink-0">
            <div className="px-4 py-2.5 flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar">
              {modes.map((m) => {
                const isActive = activeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setActiveMode(m.id);
                      if (m.id !== 'subjects' && m.id !== 'homework') {
                        setSelectedSubject('');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent shadow-xs'
                        : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]/50'
                    }`}
                  >
                    <ModeIcon mode={m.id} className="w-3.5 h-3.5 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Subject quick filter when in Subject Help, Homework, or Quiz mode */}
            {(activeMode === 'subjects' || activeMode === 'homework' || activeMode === 'quiz') && (
              <div className="px-4 pb-2.5 flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0 whitespace-nowrap mr-0.5">
                  {copy.subjectFocusLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSubject('')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors border whitespace-nowrap shrink-0 ${
                    !selectedSubject
                      ? 'bg-[var(--accent)]/15 text-[var(--text)] border-[var(--accent)]/40'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {copy.allSubjects}
                </button>
                {QUICK_SUBJECTS.map((subj) => {
                  const active = selectedSubject === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setSelectedSubject(active ? '' : subj)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors border whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--accent)]/15 text-[var(--text)] border-[var(--accent)]/40'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Main Body: Either Private Conversation History OR Active Chat Stream */}
        {showHistory ? (
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text)]">
                  {copy.historyTitle}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {copy.historyPrivateNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="px-3 py-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)] whitespace-nowrap shrink-0 transition-colors"
              >
                {copy.backToChat}
              </button>
            </div>

            {conversations.length > 0 && (
              <div className="flex items-center justify-end">
                {!confirmClearAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {copy.clearAllBtn}
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClearAllHistory}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                    >
                      {copy.clearConfirmBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      {copy.cancelBtn}
                    </button>
                  </div>
                )}
              </div>
            )}

            {conversations.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-3">
                <Clock className="w-8 h-8 text-[var(--text-muted)] opacity-50 mx-auto" />
                <p className="text-sm text-[var(--text-muted)]">{copy.historyEmpty}</p>
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  className="px-4 py-2 rounded-[10px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {copy.newChat}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {conversations.map((conv) => {
                  const isCurrent = conv.sessionId === activeSessionId;
                  const modeLabel = modes.find((m) => m.id === conv.mode)?.label || conv.mode;
                  const dateLabel = new Date(conv.updatedAtMs).toLocaleDateString(
                    lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ',
                    { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                  );
                  return (
                    <div
                      key={conv.sessionId}
                      className={`group rounded-xl border p-3.5 transition-colors flex items-start justify-between gap-3 ${
                        isCurrent
                          ? 'bg-[var(--surface-2)] border-[var(--accent)]/60'
                          : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--accent)]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSession(conv)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="text-sm font-semibold text-[var(--text)] truncate">
                          {conv.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate mt-1">
                          {conv.lastText}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-2">
                          <span>{modeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {conv.messageCount} {copy.messagesCount}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{dateLabel}</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(conv.sessionId)}
                        aria-label={copy.close}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-5 py-5 space-y-5"
          >
            {historyLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)] gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
                <span>Yuklanmoqda...</span>
              </div>
            ) : currentMessages.length === 0 ? (
              /* Clean Modern First-Open Welcome Screen */
              <div className="space-y-6 pt-2">
                <div
                  className={`rounded-2xl bg-[var(--surface)] border p-5 space-y-3 ${
                    newYearMode
                      ? 'border-[#93C5FD]/45 shadow-[0_6px_22px_rgba(147,197,253,0.10)]'
                      : 'border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5" />
                      {newYearMode && (
                        <Snowflake
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 w-3.5 h-3.5 text-sky-400"
                        />
                      )}
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[var(--text)]">
                        {displayFirstName
                          ? `${copy.welcomeHi}, ${displayFirstName}!`
                          : copy.welcomeGuest}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        {activeModeMeta.label} · {activeModeMeta.shortDesc}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {copy.welcomeSub}
                  </p>
                  {weakSubjects.length > 0 && (
                    <p className="text-xs text-[var(--text)] pt-1">
                      <span className="font-semibold text-[var(--accent)]">{copy.weakNote}</span>{' '}
                      {weakSubjects.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--text-muted)] px-1">
                    {copy.starterHeading}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {activeModeMeta.starters.map((starter, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={sending}
                        onClick={() => {
                          if (starter.subject) setSelectedSubject(starter.subject);
                          sendMessage(starter.prompt, starter.subject, activeMode);
                        }}
                        className="text-left rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)]/55 disabled:opacity-50 px-4 py-3 transition-colors group"
                      >
                        <p className="text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                          {starter.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                          {starter.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Active Multi-Turn Conversation Stream */
              <>
                {currentMessages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const timeStr = new Date(msg.createdAtMs).toLocaleTimeString(
                    lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ',
                    { hour: '2-digit', minute: '2-digit' }
                  );

                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] px-1">
                          <span>{copy.youLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{timeStr}</span>
                        </div>
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--accent)] text-[var(--accent-contrast)] px-4 py-3 shadow-[var(--shadow-1)]">
                          <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words font-medium">
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex flex-col items-start gap-1.5">
                      <div className="flex items-center justify-between w-full px-1">
                        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <Bot className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span className="font-semibold text-[var(--text)]">
                            {copy.title}
                          </span>
                          {msg.subject && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{msg.subject}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{timeStr}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyText(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                        >
                          {copiedMsgId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-600 dark:text-emerald-400">
                                {copy.copiedBtn}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{copy.copyBtn}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="w-full rounded-2xl rounded-tl-sm bg-[var(--surface)] border border-[var(--border)] px-4 py-3.5">
                        <FormattedMentorText text={msg.text} />
                      </div>
                    </div>
                  );
                })}

                {/* Live Streaming AI Response */}
                {sending && (
                  <div className="flex flex-col items-start gap-1.5">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] px-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                      <span className="font-semibold text-[var(--text)]">
                        {copy.title}
                      </span>
                    </div>
                    <div className="w-full rounded-2xl rounded-tl-sm bg-[var(--surface)] border border-[var(--border)] px-4 py-3.5">
                      {streamingText ? (
                        <FormattedMentorText text={streamingText} />
                      ) : (
                        <p className="text-xs text-[var(--text-muted)]">
                          {copy.thinking}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Adaptive Follow-Up Pedagogical Actions */}
                {!sending && lastMessage?.role === 'assistant' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => sendMessage(copy.simplerPrompt)}
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)]/55 text-xs font-medium text-[var(--text)] transition-colors"
                    >
                      {copy.simplerBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMessage(copy.anotherMethodPrompt)}
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)]/55 text-xs font-medium text-[var(--text)] transition-colors"
                    >
                      {copy.anotherMethodBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMessage(copy.examplePrompt)}
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)]/55 text-xs font-medium text-[var(--text)] transition-colors"
                    >
                      {copy.exampleBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMessage(copy.checkMePrompt)}
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)]/55 text-xs font-medium text-[var(--text)] transition-colors inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                      {copy.checkMeBtn}
                    </button>
                  </div>
                )}
              </>
            )}

            {errorText && (
              <div className="rounded-xl border border-red-300 bg-red-50 dark:border-red-400/30 dark:bg-red-500/10 p-3.5 text-xs text-red-900 dark:text-red-200 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="leading-relaxed">{errorText}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorText(null);
                      setRetryPayload(null);
                    }}
                    aria-label={copy.close}
                    className="text-red-600 dark:text-red-300 shrink-0"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                  </button>
                </div>
                {retryPayload && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={sending}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{copy.retryBtn}</span>
                  </button>
                )}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        )}

        {/* Sticky Bottom Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 bg-[var(--surface)] border-t border-[var(--border)] shrink-0"
        >
          <div className="flex items-end gap-2.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => {
                const el = e.target;
                setInputText(el.value);
                el.style.height = 'auto';
                const nextH = Math.min(el.scrollHeight, 128);
                el.style.height = `${nextH}px`;
                el.style.overflowY = el.scrollHeight > 128 ? 'auto' : 'hidden';
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={copy.placeholder}
              maxLength={3500}
              className="flex-1 min-h-[44px] max-h-32 resize-none overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              aria-label={copy.send}
              aria-busy={sending}
              title={sending ? copy.thinking : copy.send}
              className="w-11 h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--accent-contrast)] flex items-center justify-center shrink-0 transition-colors shadow-[var(--shadow-1)]"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mt-2 px-0.5">
            <span>{copy.composerHint}</span>
            <span className="truncate max-w-[180px]">
              {activeModeMeta.label}
              {selectedSubject ? ` · ${selectedSubject}` : ''}
            </span>
          </div>
        </form>
      </aside>
    </>
  );
};
