export interface InitialClassStudentSeed {
  uid: string;
  orderNumber: number;
  lastName: string;
  firstName: string;
  notes?: string;
}

export const CLASS_10B_DEFAULT_ID = 'class_10b';
export const CLASS_10B_DEFAULT_NAME = '10-B';

/**
 * 10-B sinfining boshlang'ich ro'yxati.
 * Ism va familiyalar foydalanuvchi taqdim etgan shaklda o'zgartirilmasdan saqlangan.
 * 24- va 25-o'rindagi bir xil ismli yozuvlar (Xusniddinov Xasan) admin tekshirishi uchun
 * alohida yozuv sifatida saqlanadi. (22- va 26-raqamlar dastlabki ro'yxatda keltirilmagan.)
 */
export const CLASS_10B_INITIAL_ROSTER: InitialClassStudentSeed[] = [
  { uid: 'roster_10b_01', orderNumber: 1, lastName: 'Abdusattorova', firstName: 'Munisaxon' },
  { uid: 'roster_10b_02', orderNumber: 2, lastName: 'Anvarov', firstName: "Sa'dulla" },
  { uid: 'roster_10b_03', orderNumber: 3, lastName: 'Baxtiyorov', firstName: 'Sanjarbek' },
  { uid: 'roster_10b_04', orderNumber: 4, lastName: 'Davlatboev', firstName: 'Kenjabek' },
  { uid: 'roster_10b_05', orderNumber: 5, lastName: 'Eshmatova', firstName: 'Solixa' },
  { uid: 'roster_10b_06', orderNumber: 6, lastName: 'Faxriddinov', firstName: 'Asiliddin' },
  { uid: 'roster_10b_07', orderNumber: 7, lastName: 'Ikromjonov', firstName: 'Shoxrux' },
  { uid: 'roster_10b_08', orderNumber: 8, lastName: 'Jalolova', firstName: 'Zamira' },
  { uid: 'roster_10b_09', orderNumber: 9, lastName: 'Karimova', firstName: 'Sabohat' },
  { uid: 'roster_10b_10', orderNumber: 10, lastName: 'Madaminjonov', firstName: 'Diyorbek' },
  { uid: 'roster_10b_11', orderNumber: 11, lastName: 'Miraliev', firstName: 'Saidali' },
  { uid: 'roster_10b_12', orderNumber: 12, lastName: 'Mirmaxmudov', firstName: 'Mirafzal' },
  { uid: 'roster_10b_13', orderNumber: 13, lastName: 'Nuriddinov', firstName: 'Muhammad Yusuf' },
  { uid: 'roster_10b_14', orderNumber: 14, lastName: 'Nuriddinova', firstName: 'Zilolaxon' },
  { uid: 'roster_10b_15', orderNumber: 15, lastName: 'Qosimov', firstName: 'Abdulaziz' },
  { uid: 'roster_10b_16', orderNumber: 16, lastName: 'Raxmatov', firstName: 'Alisher Mirzo' },
  { uid: 'roster_10b_17', orderNumber: 17, lastName: 'Rizkiyev', firstName: 'Elmurod' },
  { uid: 'roster_10b_18', orderNumber: 18, lastName: 'Sagdullayeva', firstName: 'Zilola' },
  { uid: 'roster_10b_19', orderNumber: 19, lastName: 'Saloxiddinov', firstName: 'Xusniddin' },
  { uid: 'roster_10b_20', orderNumber: 20, lastName: 'Saydazimov', firstName: 'Saydazbalxon' },
  { uid: 'roster_10b_21', orderNumber: 21, lastName: 'Sultonbekova', firstName: 'Fotimaxon' },
  { uid: 'roster_10b_23', orderNumber: 23, lastName: 'Xodjibekova', firstName: 'Shoxistabonu' },
  {
    uid: 'roster_10b_24',
    orderNumber: 24,
    lastName: 'Xusniddinov',
    firstName: 'Xasan',
    notes: "25-yozuv bilan bir xil ism-familiya — admin tekshirishi uchun alohida saqlandi",
  },
  {
    uid: 'roster_10b_25',
    orderNumber: 25,
    lastName: 'Xusniddinov',
    firstName: 'Xasan',
    notes: "24-yozuv bilan bir xil ism-familiya — admin tekshirishi uchun alohida saqlandi",
  },
  { uid: 'roster_10b_27', orderNumber: 27, lastName: 'Zikriyxonov', firstName: 'Muxammad Ayubxon' },
  { uid: 'roster_10b_28', orderNumber: 28, lastName: 'G‘aybullaeva', firstName: 'Shaxnoza' },
  { uid: 'roster_10b_29', orderNumber: 29, lastName: 'Shahobiddinov', firstName: 'Biloldiddin' },
];
