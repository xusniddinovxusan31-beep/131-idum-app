import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  Clock,
  FileText,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deleteLessonPlanByTeacher,
  formatFirestoreErrorUz,
  saveLessonPlanByTeacher,
} from '../services/schoolService';
import { LessonPlan, LessonPlanStage, SchoolClass, UserAccount } from '../types/school';
import {
  escapeExportHtml,
  exportWordDocument,
  printOfficialHtmlDocument,
} from '../utils/exportUtils';

interface TeacherLessonPlanBuilderProps {
  teacher: UserAccount;
  classes: SchoolClass[];
  assignedSubjects: string[];
  lessonPlans: LessonPlan[];
  todayIso: string;
  onNotify: (type: 'success' | 'warning', text: string) => void;
}

const LESSON_TYPES = [
  'Yangi bilim beruvchi dars',
  'Mustahkamlash darsi',
  'Amaliy mashg‘ulot',
  'Aralash dars',
  'Laboratoriya darsi',
  'Nazorat va tahlil darsi',
];

const INTERACTIVE_METHODS = [
  'Aqliy hujum',
  'Klaster',
  'Guruhda ishlash',
  'Bumerang',
  'Insert',
  'Venn diagrammasi',
  'Blits-so‘rov',
  'Sinkveyn',
];

function buildDefault6Stages(params: {
  topic: string;
  subject: string;
  lessonType: string;
  methods: string[];
}): LessonPlanStage[] {
  const topicText = params.topic.trim() || 'Mavzu';
  const subjText = params.subject.trim() || 'Fan';
  const m1 = params.methods[0] || 'Blits-so‘rov';
  const m2 = params.methods[1] || params.methods[0] || 'Klaster';
  const m3 = params.methods[2] || params.methods[0] || 'Guruhda ishlash';

  return [
    {
      stageOrder: 1,
      title: '1. Tashkiliy qism',
      durationMinutes: 3,
      teacherActivity:
        'Salomlashish, sinf tozaligi va davomatni tekshirish, o‘quvchilarni darsga psixologik tayyorlash.',
      studentActivity:
        'Navbatchi axboroti, dars qurollarini hozirlash va darsga diqqatni jamlash.',
      methodNote: 'Og‘zaki suhbat',
    },
    {
      stageOrder: 2,
      title: '2. O‘tilgan mavzuni takrorlash va uyga vazifa tahlili',
      durationMinutes: 7,
      teacherActivity: `${subjText} fanidan avvalgi dars yuzasidan tezkor savollar berish, uyga vazifani tekshirish va xatolarni tahlil qilish.`,
      studentActivity:
        'Savollarga tezkor javob berish, uyga vazifa yechimlarini solishtirish va o‘zaro baholash.',
      methodNote: m1,
    },
    {
      stageOrder: 3,
      title: '3. Yangi mavzu bayoni',
      durationMinutes: 15,
      teacherActivity: `"${topicText}" mavzusining asosiy tushunchalari, qoidalari va hayotiy misollarini slayd hamda doska orqali tushuntirish (${params.lessonType}).`,
      studentActivity:
        'Mavzuning asosiy tayanch iboralarini daftarga qayd etish, savollar berish va tahlilda qatnashish.',
      methodNote: m2,
    },
    {
      stageOrder: 4,
      title: '4. Yangi mavzuni mustahkamlash (Amaliy ish)',
      durationMinutes: 10,
      teacherActivity:
        'Kichik guruhlarga amaliy topshiriqlar va muammoli vaziyatlar tarqatish, jarayonni kuzatib yo‘naltirish.',
      studentActivity:
        'Jamoa bo‘lib topshiriqlarni bajarish, taqdimot qilish va bir-birining yechimini himoya qilish.',
      methodNote: m3,
    },
    {
      stageOrder: 5,
      title: '5. Baholash va darsni yakunlash',
      durationMinutes: 6,
      teacherActivity:
        'Faol ishtirok etgan o‘quvchilarni mezonlar asosida baholash, elektron jurnalga ball qo‘yish va qisqa refleksiya o‘tkazish.',
      studentActivity:
        'Darsdan olgan asosiy xulosalarini aytish va o‘z natijalarini tahlil qilish.',
      methodNote: 'Mezonli baholash',
    },
    {
      stageOrder: 6,
      title: '6. Uyga vazifa berish',
      durationMinutes: 4,
      teacherActivity: `"${topicText}" mavzusi yuzasidan darslik mashqlari va qo‘shimcha ijodiy topshiriqni tushuntirish.`,
      studentActivity:
        'Uyga vazifa shartlari va topshirish muddatini kundalikka yozib olish.',
      methodNote: 'Yo‘riqnoma berish',
    },
  ];
}

export const TeacherLessonPlanBuilder: React.FC<TeacherLessonPlanBuilderProps> = ({
  teacher,
  classes,
  assignedSubjects,
  lessonPlans,
  todayIso,
  onNotify,
}) => {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [classId, setClassId] = useState<string>(() => classes[0]?.id || '');
  const [subject, setSubject] = useState<string>(() => assignedSubjects[0] || '');
  const [date, setDate] = useState<string>(todayIso);
  const [topic, setTopic] = useState<string>('');
  const [lessonType, setLessonType] = useState<string>(LESSON_TYPES[0]);
  const [selectedMethods, setSelectedMethods] = useState<string[]>([
    'Aqliy hujum',
    'Klaster',
    'Guruhda ishlash',
  ]);
  const [objectives, setObjectives] = useState<string>(
    'Ta’limiy: mavzuning asosiy qonuniyatlarini o‘zlashtirish.\nTarbiyaviy: mustaqil fikrlash va jamoada ishlash madaniyatini shakllantirish.\nRivojlantiruvchi: mantiqiy tahlil va amaliy ko‘nikmalarni oshirish.'
  );
  const [equipment, setEquipment] = useState<string>(
    'Darslik, interaktiv doska, slayd taqdimoti, tarqatma kartochkalar'
  );
  const [stages, setStages] = useState<LessonPlanStage[]>(() =>
    buildDefault6Stages({
      topic: 'Yangi mavzu',
      subject: assignedSubjects[0] || 'Fan',
      lessonType: LESSON_TYPES[0],
      methods: ['Aqliy hujum', 'Klaster', 'Guruhda ishlash'],
    })
  );
  const [busy, setBusy] = useState(false);

  const effectiveClassId = useMemo(
    () => (classes.some((c) => c.id === classId) ? classId : classes[0]?.id || ''),
    [classes, classId]
  );

  const effectiveSubject = useMemo(() => {
    if (assignedSubjects.length === 0) return subject;
    return assignedSubjects.includes(subject) ? subject : assignedSubjects[0];
  }, [assignedSubjects, subject]);

  const totalMinutes = useMemo(
    () => stages.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0),
    [stages]
  );

  const toggleMethod = (method: string) => {
    setSelectedMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method].slice(0, 12)
    );
  };

  const handleGenerateScheduleTable = () => {
    const cleanTopic = topic.trim() || 'Dars mavzusi';
    const nextStages = buildDefault6Stages({
      topic: cleanTopic,
      subject: effectiveSubject || 'Fan',
      lessonType,
      methods: selectedMethods.length > 0 ? selectedMethods : ['Aqliy hujum', 'Klaster'],
    });
    setStages(nextStages);
    onNotify('success', '45 daqiqalik 6 bosqichli rasmiy dars jadvali shakllantirildi.');
  };

  const handleResetNew = () => {
    setEditingId(undefined);
    setTopic('');
    setDate(todayIso);
    setLessonType(LESSON_TYPES[0]);
    setSelectedMethods(['Aqliy hujum', 'Klaster', 'Guruhda ishlash']);
    setStages(
      buildDefault6Stages({
        topic: 'Yangi mavzu',
        subject: effectiveSubject || 'Fan',
        lessonType: LESSON_TYPES[0],
        methods: ['Aqliy hujum', 'Klaster', 'Guruhda ishlash'],
      })
    );
  };

  const handleLoadPlan = (plan: LessonPlan) => {
    setEditingId(plan.id);
    setClassId(plan.classId);
    setSubject(plan.subject);
    setDate(plan.date);
    setTopic(plan.topic);
    setLessonType(plan.lessonType);
    setSelectedMethods(plan.methods || []);
    setObjectives(plan.objectives || '');
    setEquipment(plan.equipment || '');
    setStages(
      plan.stages && plan.stages.length === 6
        ? plan.stages
        : buildDefault6Stages({
            topic: plan.topic,
            subject: plan.subject,
            lessonType: plan.lessonType,
            methods: plan.methods || [],
          })
    );
    onNotify('success', `"${plan.topic}" dars ishlanmasi tahrirlash uchun yuklandi.`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === effectiveClassId);
    if (!cls) {
      onNotify('warning', 'Iltimos, biriktirilgan sinflardan birini tanlang.');
      return;
    }
    if (!effectiveSubject.trim()) {
      onNotify('warning', 'Iltimos, fan nomini tanlang.');
      return;
    }
    if (topic.trim().length < 2) {
      onNotify('warning', 'Dars mavzusini kiriting.');
      return;
    }

    setBusy(true);
    try {
      const savedId = await saveLessonPlanByTeacher({
        teacher,
        existingId: editingId,
        classId: cls.id,
        className: cls.name,
        subject: effectiveSubject,
        date,
        topic: topic.trim(),
        lessonType,
        methods: selectedMethods,
        objectives,
        equipment,
        stages,
      });
      setEditingId(savedId);
      onNotify('success', 'Dars ishlanmasi elektron arxivga muvaffaqiyatli saqlandi.');
    } catch (err) {
      onNotify('warning', formatFirestoreErrorUz(err, 'Dars ishlanmasini saqlashda xatolik yuz berdi.'));
    } finally {
      setBusy(false);
    }
  };

  const buildDocumentBodyHtml = () => {
    const cls = classes.find((c) => c.id === effectiveClassId);
    const className = cls?.name || 'Sinf';
    const teacherName = `${teacher.firstName} ${teacher.lastName}`;
    const methodsText = selectedMethods.length > 0 ? selectedMethods.join(', ') : 'Standart usul';

    const stageRows = stages
      .map(
        (st) => `<tr>
          <td style="text-align:center;font-weight:bold;">${st.stageOrder}</td>
          <td><strong>${escapeExportHtml(st.title)}</strong></td>
          <td style="text-align:center;">${st.durationMinutes} daq</td>
          <td>${escapeExportHtml(st.teacherActivity)}</td>
          <td>${escapeExportHtml(st.studentActivity)}</td>
          <td>${escapeExportHtml(st.methodNote)}</td>
        </tr>`
      )
      .join('');

    return `
      <div class="meta-box">
        <table>
          <tr>
            <td><strong>O‘qituvchi:</strong> ${escapeExportHtml(teacherName)}</td>
            <td><strong>Fan:</strong> ${escapeExportHtml(effectiveSubject)}</td>
            <td><strong>Sinf:</strong> ${escapeExportHtml(className)}</td>
          </tr>
          <tr>
            <td><strong>Sana:</strong> ${escapeExportHtml(date)}</td>
            <td><strong>Dars turi:</strong> ${escapeExportHtml(lessonType)}</td>
            <td><strong>Davomiyligi:</strong> ${totalMinutes} daqiqa</td>
          </tr>
          <tr>
            <td colspan="3"><strong>Mavzu:</strong> ${escapeExportHtml(topic || 'Ko‘rsatilmagan')}</td>
          </tr>
          <tr>
            <td colspan="3"><strong>Interaktiv metodlar:</strong> ${escapeExportHtml(methodsText)}</td>
          </tr>
          <tr>
            <td colspan="3"><strong>Dars maqsadlari:</strong> ${escapeExportHtml(objectives).replace(/\n/g, '<br/>')}</td>
          </tr>
          <tr>
            <td colspan="3"><strong>Jihozlar va resurslar:</strong> ${escapeExportHtml(equipment)}</td>
          </tr>
        </table>
      </div>
      <h2>Darsning texnologik xaritasi (6 bosqichli rasmiy jadval)</h2>
      <table>
        <thead>
          <tr>
            <th style="width:40px;">T/r</th>
            <th style="width:170px;">Dars bosqichlari</th>
            <th style="width:70px;">Vaqt</th>
            <th>O‘qituvchi faoliyati</th>
            <th>O‘quvchi faoliyati</th>
            <th style="width:120px;">Metod</th>
          </tr>
        </thead>
        <tbody>
          ${stageRows}
          <tr>
            <td colspan="2" style="text-align:right;font-weight:bold;">Jami dars vaqti:</td>
            <td style="text-align:center;font-weight:bold;">${totalMinutes} daq</td>
            <td colspan="3">Tasdiqlangan standart dars davomiyligi (45 daqiqa)</td>
          </tr>
        </tbody>
      </table>
      <div style="margin-top:22px;display:flex;justify-content:space-between;font-size:10.5pt;">
        <span>Tuzuvchi: _____________________ (${escapeExportHtml(teacherName)})</span>
        <span>Metodbirlashma rahbari: _____________________</span>
      </div>
    `;
  };

  const handlePrintPdf = () => {
    const cls = classes.find((c) => c.id === effectiveClassId);
    printOfficialHtmlDocument({
      title: `Dars ishlanmasi — ${effectiveSubject || 'Fan'} (${cls?.name || ''})`,
      subtitle: `Mavzu: ${topic || 'Mavzu kiritilmagan'} · Sana: ${date}`,
      bodyHtml: buildDocumentBodyHtml(),
      landscape: true,
    });
  };

  const handleDownloadWord = () => {
    const cls = classes.find((c) => c.id === effectiveClassId);
    const safeSlug = (topic || effectiveSubject || 'dars-ishlanmasi')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    exportWordDocument({
      filename: `131-idum-dars-ishlanmasi-${safeSlug || 'plan'}-${date}.doc`,
      title: `Dars ishlanmasi — ${effectiveSubject || 'Fan'} (${cls?.name || ''})`,
      subtitle: `Mavzu: ${topic || 'Mavzu kiritilmagan'} · Sana: ${date}`,
      bodyHtml: buildDocumentBodyHtml(),
    });
    onNotify('success', 'Word (.doc) hujjat yuklab olindi.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0A1E3D] flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-[#C69214]" />
              Rasmiy Dars ishlanmasi (Texnologik xarita)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Fan, sinf, interaktiv metodlarni tanlang — tizim 45 daqiqalik 6 bosqichli rasmiy jadvalni avtomatik shakllantiradi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50"
            >
              <FileText className="w-4 h-4 text-blue-700" />
              Word (.doc) yuklash
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50"
            >
              <Printer className="w-4 h-4 text-[#C69214]" />
              Chop etish / PDF
            </button>
            {editingId && (
              <button
                type="button"
                onClick={handleResetNew}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                + Yangi ishlanma
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Fan</label>
              <select
                value={effectiveSubject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
              >
                {assignedSubjects.length === 0 ? (
                  <option value={subject || 'Fan'}>{subject || 'Fan belgilanmagan'}</option>
                ) : (
                  assignedSubjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Sinf</label>
              <select
                value={effectiveClassId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Sana</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 font-mono-num focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Dars turi</label>
              <select
                value={lessonType}
                onChange={(e) => setLessonType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
              >
                {LESSON_TYPES.map((lt) => (
                  <option key={lt} value={lt}>
                    {lt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Dars mavzusi</label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                required
                maxLength={220}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Masalan: Kvadrat tenglamalar va Viyet teoremasi"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleGenerateScheduleTable}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-100 border border-amber-300 text-xs font-bold text-[#0A1E3D] hover:bg-amber-200 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-[#C69214]" />
                6 bosqichli jadvalni shakllantirish
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Interaktiv metodlar ({selectedMethods.length} ta tanlandi)
            </label>
            <div className="flex flex-wrap gap-2">
              {INTERACTIVE_METHODS.map((m) => {
                const active = selectedMethods.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMethod(m)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0A1E3D] text-white border-[#0A1E3D]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#F2BA1D]" />}
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Dars maqsadlari (Ta’limiy, tarbiyaviy, rivojlantiruvchi)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Dars jihozlari va texnik vositalar
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>
          </div>

          {/* 45-minute 6-stage official table */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0A1E3D]">
                45 daqiqalik 6 bosqichli rasmiy jadval
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold font-mono-num border ${
                  totalMinutes === 45
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Jami vaqt: {totalMinutes} / 45 daqiqa
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-[#0A1E3D] text-white text-xs">
                    <th className="py-2.5 px-3 w-44">Bosqich nomi</th>
                    <th className="py-2.5 px-2.5 w-24 text-center">Vaqt (daq)</th>
                    <th className="py-2.5 px-3">O‘qituvchi faoliyati</th>
                    <th className="py-2.5 px-3">O‘quvchi faoliyati</th>
                    <th className="py-2.5 px-3 w-36">Metod</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {stages.map((st, idx) => (
                    <tr key={st.stageOrder} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                      <td className="p-2 align-top">
                        <input
                          type="text"
                          value={st.title}
                          maxLength={120}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStages((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold text-[#0A1E3D] bg-white focus:border-[#0A1E3D] focus:outline-none"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <input
                          type="number"
                          min={1}
                          max={45}
                          value={st.durationMinutes}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(45, Number(e.target.value) || 1));
                            setStages((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, durationMinutes: val } : item
                              )
                            );
                          }}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-center font-mono-num font-bold bg-white focus:border-[#0A1E3D] focus:outline-none"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={st.teacherActivity}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStages((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, teacherActivity: val } : item
                              )
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:border-[#0A1E3D] focus:outline-none"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={st.studentActivity}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStages((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, studentActivity: val } : item
                              )
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:border-[#0A1E3D] focus:outline-none"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <input
                          type="text"
                          maxLength={180}
                          value={st.methodNote}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStages((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, methodNote: val } : item
                              )
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:border-[#0A1E3D] focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="submit"
              disabled={busy || classes.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-[#F2BA1D]" />
              {busy ? 'Saqlanmoqda...' : editingId ? 'O‘zgarishlarni saqlash' : 'Dars ishlanmasini saqlash'}
            </button>
          </div>
        </form>
      </div>

      {/* Saved Lesson Plans Archive */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-bold text-[#0A1E3D]">
          Saqlangan dars ishlanmalari ({lessonPlans.length})
        </h3>
        {lessonPlans.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-sm text-slate-500">
            Hali saqlangan dars ishlanmalari yo‘q. Yuqoridagi forma orqali birinchi ishlanmangizni yarating.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {lessonPlans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl border p-4 transition-colors ${
                  editingId === plan.id
                    ? 'border-[#0A1E3D] bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-white font-bold">
                        {plan.className}
                      </span>
                      <span className="font-bold text-[#C69214]">{plan.subject}</span>
                      <span className="font-mono-num text-slate-500">{plan.date}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{plan.topic}</h4>
                    <p className="text-xs text-slate-500">
                      {plan.lessonType} · {(plan.methods || []).slice(0, 3).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadPlan(plan)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-100"
                    >
                      Ochish
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteLessonPlanByTeacher(teacher, plan);
                          if (editingId === plan.id) setEditingId(undefined);
                          onNotify('success', 'Dars ishlanmasi o‘chirildi.');
                        } catch (err) {
                          onNotify('warning', formatFirestoreErrorUz(err, 'O‘chirishda xatolik.'));
                        }
                      }}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      title="O‘chirish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
