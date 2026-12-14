import { PublicClass } from '../types/school';
import { CLASS_10B_DEFAULT_ID, CLASS_10B_DEFAULT_NAME } from './class10BRoster';

export interface StandardClassSpec {
  id: string;
  name: string;
  gradeLevel: number;
  isActive: boolean;
}

const GRADE_LEVELS = [5, 6, 7, 8, 9, 10, 11] as const;
const SECTIONS = ['A', 'B', 'V'] as const;

export const STANDARD_CLASSES_SEED_KEY = 'ALL_STANDARD_CLASSES_5_11';

export const STANDARD_PUBLIC_CLASSES: PublicClass[] = GRADE_LEVELS.flatMap((gradeLevel) =>
  SECTIONS.map((section) => {
    const name = `${gradeLevel}-${section}`;
    const id =
      name === CLASS_10B_DEFAULT_NAME
        ? CLASS_10B_DEFAULT_ID
        : `class_${gradeLevel}${section.toLowerCase()}`;
    return {
      id,
      name,
      gradeLevel,
      isActive: true,
    };
  })
);

export function isStandardClassDocId(classId: string): boolean {
  return /^class_(5|6|7|8|9|10|11)(a|b|v)$/.test(classId);
}

export function mergeWithStandardPublicClasses(fetched: PublicClass[]): PublicClass[] {
  const byName = new Map<string, PublicClass>();
  for (const item of STANDARD_PUBLIC_CLASSES) {
    byName.set(item.name.trim().toLowerCase(), item);
  }
  for (const item of fetched) {
    if (!item.isActive) continue;
    byName.set(item.name.trim().toLowerCase(), item);
  }
  return Array.from(byName.values()).sort(
    (a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name)
  );
}
