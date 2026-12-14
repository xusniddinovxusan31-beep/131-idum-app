import React from 'react';
import { GradeRecord, ScheduleEntry, SchoolClass, StudentRoster } from '../types/school';

interface GradeDistributionChartProps {
  grades: GradeRecord[];
  title?: string;
  subtitle?: string;
}

export const GradeDistributionChart: React.FC<GradeDistributionChartProps> = ({
  grades,
  title = 'Baholar taqsimoti (0–5 ball)',
  subtitle = 'Real vaqtdagi barcha baholar statistikasi',
}) => {
  const buckets = [5, 4, 3, 2, 1, 0].map((score) => {
    const count = grades.filter((g) => g.score === score).length;
    const pct = grades.length > 0 ? Math.round((count / grades.length) * 100) : 0;
    return { score, count, pct };
  });

  const maxCount = Math.max(1, ...buckets.map((b) => b.count));

  const barColor = (score: number) => {
    if (score >= 5) return 'bg-emerald-600';
    if (score === 4) return 'bg-blue-600';
    if (score === 3) return 'bg-amber-500';
    if (score >= 1) return 'bg-orange-500';
    return 'bg-red-600';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <span className="font-mono-num text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
          Jami: {grades.length}
        </span>
      </div>

      {grades.length === 0 ? (
        <div className="h-40 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
          Statistika uchun hali baholar kiritilmagan
        </div>
      ) : (
        <div className="space-y-2.5">
          {buckets.map((b) => {
            const widthPct = b.count === 0 ? 0 : Math.max(4, Math.round((b.count / maxCount) * 100));
            return (
              <div key={b.score} className="flex items-center gap-3 text-xs">
                <span className="font-mono-num font-bold text-slate-800 w-14 shrink-0">
                  {b.score} ball
                </span>
                <div className="flex-1 h-5 bg-slate-100 rounded-md overflow-hidden">
                  <div
                    className={`h-full rounded-md transition-all duration-300 ${barColor(b.score)}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-slate-700 w-16 text-right shrink-0">
                  {b.count} ({b.pct}%)
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ClassPopulationChartProps {
  classes: SchoolClass[];
  students: StudentRoster[];
  schedules: ScheduleEntry[];
}

export const ClassPopulationChart: React.FC<ClassPopulationChartProps> = ({
  classes,
  students,
  schedules,
}) => {
  const rows = classes
    .map((cls) => {
      const studentCount = students.filter((s) => s.classId === cls.id).length;
      const lessonCount = schedules.filter((s) => s.classId === cls.id).length;
      return {
        id: cls.id,
        name: cls.name,
        gradeLevel: cls.gradeLevel,
        studentCount,
        lessonCount,
      };
    })
    .sort(
      (a, b) =>
        b.studentCount - a.studentCount ||
        b.lessonCount - a.lessonCount ||
        a.gradeLevel - b.gradeLevel ||
        a.name.localeCompare(b.name)
    )
    .slice(0, 8);

  const maxStudents = Math.max(1, ...rows.map((r) => r.studentCount));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Sinflar kesimida o‘quvchilar va darslar</h3>
          <p className="text-xs text-slate-500 mt-0.5">Faol sinflar bo‘yicha taqsimot</p>
        </div>
        <span className="font-mono-num text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
          {classes.length} ta sinf
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="h-40 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
          Hali sinflar yaratilmagan
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const widthPct =
              r.studentCount === 0 ? 0 : Math.max(6, Math.round((r.studentCount / maxStudents) * 100));
            return (
              <div key={r.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{r.name}</span>
                  <span className="font-mono-num text-slate-600">
                    {r.studentCount} o‘quvchi · {r.lessonCount} dars
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0F2140] rounded-full transition-all duration-300"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SubjectAverageChartProps {
  grades: GradeRecord[];
  title?: string;
}

export const SubjectAverageChart: React.FC<SubjectAverageChartProps> = ({
  grades,
  title = 'Fanlar bo‘yicha o‘rtacha ball',
}) => {
  const bySubject = new Map<string, { sum: number; count: number }>();
  for (const g of grades) {
    const key = g.subject || 'Fan';
    const cur = bySubject.get(key) || { sum: 0, count: 0 };
    cur.sum += g.score;
    cur.count += 1;
    bySubject.set(key, cur);
  }

  const items = Array.from(bySubject.entries())
    .map(([subject, stat]) => ({
      subject,
      avg: Number((stat.sum / stat.count).toFixed(2)),
      count: stat.count,
    }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 7);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">5.0 ballik shkala bo‘yicha o‘rtacha ko‘rsatkich</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="h-40 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
          Fanlar kesimidagi tahlil uchun baholar yo‘q
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const pct = Math.min(100, Math.round((item.avg / 5) * 100));
            return (
              <div key={item.subject} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 truncate pr-2">{item.subject}</span>
                  <span className="font-mono-num text-slate-700 shrink-0">
                    {item.avg.toFixed(1)} / 5 ({item.count} ta)
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.avg >= 4 ? 'bg-emerald-600' : item.avg >= 3 ? 'bg-blue-600' : 'bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
