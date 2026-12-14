export interface InitialScheduleSeed {
  id: string;
  dayOfWeek: 3 | 4 | 5 | 6; // 3 = Chorshanba, 4 = Payshanba, 5 = Juma, 6 = Shanba
  lessonOrder: number;
  startTime: string;
  endTime: string;
  subject: string;
}

export const CLASS_10B_SCHEDULE_SEED_KEY = '10-B_schedule_wed_sat';

/**
 * 10-B sinfining Chorshanba, Payshanba, Juma va Shanba kunlari uchun dars jadvali.
 * Dushanba (1) va Seshanba (2) kunlariga tegilmaydi.
 */
export const CLASS_10B_WED_SAT_SCHEDULE: InitialScheduleSeed[] = [
  // CHORSHANBA (3)
  { id: 'sch_10b_d3_l1', dayOfWeek: 3, lessonOrder: 1, startTime: '08:00', endTime: '08:45', subject: 'Algebra' },
  { id: 'sch_10b_d3_l2', dayOfWeek: 3, lessonOrder: 2, startTime: '08:50', endTime: '09:35', subject: 'Adabiyot' },
  { id: 'sch_10b_d3_l3', dayOfWeek: 3, lessonOrder: 3, startTime: '09:40', endTime: '10:25', subject: 'Geometriya' },
  { id: 'sch_10b_d3_l4', dayOfWeek: 3, lessonOrder: 4, startTime: '10:40', endTime: '11:25', subject: 'ChOBT' },
  { id: 'sch_10b_d3_l5', dayOfWeek: 3, lessonOrder: 5, startTime: '11:30', endTime: '12:15', subject: 'O‘zbekiston tarixi' },
  { id: 'sch_10b_d3_l6', dayOfWeek: 3, lessonOrder: 6, startTime: '12:20', endTime: '13:05', subject: 'Rus tili' },

  // PAYSHANBA (4)
  { id: 'sch_10b_d4_l1', dayOfWeek: 4, lessonOrder: 1, startTime: '08:00', endTime: '08:45', subject: 'Jismoniy tarbiya' },
  { id: 'sch_10b_d4_l2', dayOfWeek: 4, lessonOrder: 2, startTime: '08:50', endTime: '09:35', subject: 'Fakultativ' },
  { id: 'sch_10b_d4_l3', dayOfWeek: 4, lessonOrder: 3, startTime: '09:40', endTime: '10:25', subject: 'Fakultativ' },
  { id: 'sch_10b_d4_l4', dayOfWeek: 4, lessonOrder: 4, startTime: '10:40', endTime: '11:25', subject: 'Fizika' },
  { id: 'sch_10b_d4_l5', dayOfWeek: 4, lessonOrder: 5, startTime: '11:30', endTime: '12:15', subject: 'Ona tili' },
  { id: 'sch_10b_d4_l6', dayOfWeek: 4, lessonOrder: 6, startTime: '12:20', endTime: '13:05', subject: 'Kimyo' },

  // JUMA (5)
  { id: 'sch_10b_d5_l1', dayOfWeek: 5, lessonOrder: 1, startTime: '08:00', endTime: '08:45', subject: 'Biologiya' },
  { id: 'sch_10b_d5_l2', dayOfWeek: 5, lessonOrder: 2, startTime: '08:50', endTime: '09:35', subject: 'Informatika va AT' },
  { id: 'sch_10b_d5_l3', dayOfWeek: 5, lessonOrder: 3, startTime: '09:40', endTime: '10:25', subject: 'Adabiyot' },
  { id: 'sch_10b_d5_l4', dayOfWeek: 5, lessonOrder: 4, startTime: '10:40', endTime: '11:25', subject: 'Tarbiya' },
  { id: 'sch_10b_d5_l5', dayOfWeek: 5, lessonOrder: 5, startTime: '11:30', endTime: '12:15', subject: 'Rus tili' },
  { id: 'sch_10b_d5_l6', dayOfWeek: 5, lessonOrder: 6, startTime: '12:20', endTime: '13:05', subject: 'Davlat va huquq asoslari' },

  // SHANBA (6)
  { id: 'sch_10b_d6_l1', dayOfWeek: 6, lessonOrder: 1, startTime: '08:00', endTime: '08:45', subject: 'Ingliz tili' },
  { id: 'sch_10b_d6_l2', dayOfWeek: 6, lessonOrder: 2, startTime: '08:50', endTime: '09:35', subject: 'Informatika va AT' },
  { id: 'sch_10b_d6_l3', dayOfWeek: 6, lessonOrder: 3, startTime: '09:40', endTime: '10:25', subject: 'Geografiya' },
  { id: 'sch_10b_d6_l4', dayOfWeek: 6, lessonOrder: 4, startTime: '10:40', endTime: '11:25', subject: 'Geometriya' },
  { id: 'sch_10b_d6_l5', dayOfWeek: 6, lessonOrder: 5, startTime: '11:30', endTime: '12:15', subject: 'Algebra' },
  { id: 'sch_10b_d6_l6', dayOfWeek: 6, lessonOrder: 6, startTime: '12:20', endTime: '13:05', subject: 'Jahon tarixi' },
];
