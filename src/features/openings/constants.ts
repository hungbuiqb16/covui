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

/**
 * Curated openings of the list screen. `name` is the exact name in the opening book; `vi` the
 * Vietnamese name shown as the title.
 */
export type FeaturedOpening = { name: string; vi: string }

const RUY_LOPEZ = { name: 'Ruy Lopez', vi: 'Khai cuộc Tây Ban Nha' }
const ITALIAN = { name: 'Italian Game', vi: 'Khai cuộc Ý' }
const SICILIAN = { name: 'Sicilian Defense', vi: 'Phòng thủ Sicilia' }
const FRENCH = { name: 'French Defense', vi: 'Phòng thủ Pháp' }
const CARO_KANN = { name: 'Caro-Kann Defense', vi: 'Phòng thủ Caro-Kann' }
const QUEENS_GAMBIT = { name: "Queen's Gambit", vi: 'Gambit Hậu' }
const KINGS_INDIAN = { name: "King's Indian Defense", vi: 'Phòng thủ Ấn Độ cổ Vua' }
const ENGLISH = { name: 'English Opening', vi: 'Khai cuộc Anh' }
const LONDON = { name: "Queen's Pawn Game: London System", vi: 'Hệ thống London' }
const SCANDINAVIAN = { name: 'Scandinavian Defense', vi: 'Phòng thủ Scandinavia' }

export const FEATURED_TABS = [
  {
    id: 'popular',
    label: 'Phổ biến',
    side: 'w',
    openings: [RUY_LOPEZ, ITALIAN, SICILIAN, FRENCH, CARO_KANN, QUEENS_GAMBIT, KINGS_INDIAN, ENGLISH, LONDON, SCANDINAVIAN],
  },
  {
    id: 'white',
    label: 'Cho Trắng',
    side: 'w',
    openings: [
      RUY_LOPEZ,
      ITALIAN,
      { name: 'Scotch Game', vi: 'Khai cuộc Scotland' },
      QUEENS_GAMBIT,
      LONDON,
      ENGLISH,
      { name: 'Catalan Opening', vi: 'Khai cuộc Catalan' },
      { name: "King's Gambit", vi: 'Gambit Vua' },
      { name: 'Vienna Game', vi: 'Khai cuộc Vienna' },
      { name: 'Italian Game: Evans Gambit', vi: 'Gambit Evans' },
      { name: 'Réti Opening', vi: 'Khai cuộc Réti' },
      { name: "Bishop's Opening", vi: 'Khai cuộc Tượng' },
    ],
  },
  {
    id: 'black',
    label: 'Cho Đen',
    side: 'b',
    openings: [
      SICILIAN,
      FRENCH,
      CARO_KANN,
      SCANDINAVIAN,
      { name: "Petrov's Defense", vi: 'Phòng thủ Petrov' },
      { name: 'Pirc Defense', vi: 'Phòng thủ Pirc' },
      { name: 'Alekhine Defense', vi: 'Phòng thủ Alekhine' },
      { name: "Queen's Gambit Declined", vi: 'Gambit Hậu từ chối' },
      { name: 'Slav Defense', vi: 'Phòng thủ Slav' },
      KINGS_INDIAN,
      { name: 'Nimzo-Indian Defense', vi: 'Phòng thủ Nimzo-Ấn' },
      { name: 'Grünfeld Defense', vi: 'Phòng thủ Grünfeld' },
      { name: 'Dutch Defense', vi: 'Phòng thủ Hà Lan' },
      { name: 'Benoni Defense', vi: 'Phòng thủ Benoni' },
    ],
  },
] as const satisfies readonly { id: string; label: string; side: 'w' | 'b'; openings: readonly FeaturedOpening[] }[]

export type FeaturedTabId = (typeof FEATURED_TABS)[number]['id']
