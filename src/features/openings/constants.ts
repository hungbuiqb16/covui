/** ECO volumes (first letter of the code). */
export const ECO_GROUPS = [
  { value: 'A', label: 'A', title: 'Khai cuộc cánh, 1.d4 không ...d5 (Dutch, Benoni…)' },
  { value: 'B', label: 'B', title: 'Nửa mở: 1.e4 không ...e5 (Sicilian, Caro-Kann…)' },
  { value: 'C', label: 'C', title: 'Mở: 1.e4 e5 và French Defense' },
  { value: 'D', label: 'D', title: 'Đóng: 1.d4 d5 (Queen’s Gambit, Slav…)' },
  { value: 'E', label: 'E', title: 'Indian: 1.d4 Nf6 (King’s Indian, Nimzo…)' },
] as const

/** Filter by White's first move; 'other' covers everything not listed. */
export const FIRST_MOVES = [
  { value: 'e2e4', label: '1.e4' },
  { value: 'd2d4', label: '1.d4' },
  { value: 'c2c4', label: '1.c4' },
  { value: 'g1f3', label: '1.Nf3' },
  { value: 'other', label: 'Khác' },
] as const

export type FirstMoveFilter = (typeof FIRST_MOVES)[number]['value']
