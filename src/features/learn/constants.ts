import type { RoutePath } from '@/constants/routes'
import { ROUTES } from '@/constants/routes'
import { BookOpen, ChessKing, ChessKnight, ChessPawn, Target, type LucideIcon } from 'lucide-react'
import { BASICS } from './lessons/basics'
import { ENDGAME } from './lessons/endgame'
import { MIDDLEGAME } from './lessons/middlegame'
import { TACTICS } from './lessons/tactics'
import type { Lesson } from './lessons/types'

export type Course = {
  id: string
  title: string
  /** One line under the title on the learning path. */
  summary: string
  /** One line on the course page. */
  description: string
  icon: LucideIcon
  /** Gradient of the icon tile. */
  tile: string
  lessons: Lesson[]
  /** Existing section this course opens instead of lessons; its row says what it is instead of a progress bar. */
  link?: { path: RoutePath; description: string }
}

/** The learning path, in order. */
export const COURSES: Course[] = [
  {
    id: 'basics',
    title: 'Cơ bản',
    summary: 'Làm quen với bàn cờ, quân cờ và các quy tắc cơ bản.',
    description: 'Luật chơi từ con số 0: cách đi của từng quân, chiếu, chiếu hết và các luật đặc biệt.',
    icon: ChessPawn,
    tile: 'from-[#5fb84a] to-[#2f7d2a]',
    lessons: BASICS,
  },
  {
    id: 'tactics',
    title: 'Chiến thuật',
    summary: 'Học các đòn chiến thuật giúp giành ưu thế và chiếu hết.',
    description: 'Các đòn đánh giúp thắng quân và chiếu hết, kèm câu đố để luyện tập.',
    icon: Target,
    tile: 'from-[#ff7a7a] to-[#c93636]',
    lessons: TACTICS,
  },
  {
    id: 'openings',
    title: 'Khai cuộc',
    summary: 'Nắm vững các nguyên tắc và biến khai cuộc phổ biến.',
    description: 'Thư viện khai cuộc',
    icon: BookOpen,
    tile: 'from-[#4aa3f5] to-[#1c63c2]',
    lessons: [],
    link: { path: ROUTES.OPENINGS, description: 'Thư viện khai cuộc' },
  },
  {
    id: 'middlegame',
    title: 'Trung cuộc',
    summary: 'Luyện kỹ năng triển khai, tấn công và phòng thủ trong trung cuộc.',
    description: 'Lập kế hoạch: trung tâm, cấu trúc tốt, quân hoạt động và tấn công Vua.',
    icon: ChessKnight,
    tile: 'from-[#ffc83d] to-[#d48a0a]',
    lessons: MIDDLEGAME,
  },
  {
    id: 'endgame',
    title: 'Tàn cuộc',
    summary: 'Học các kỹ thuật kết thúc ván cờ hiệu quả.',
    description: 'Kỹ thuật chiếu hết và các thế tàn cuộc mà người chơi nào cũng cần biết.',
    icon: ChessKing,
    tile: 'from-[#f59a4a] to-[#c2551c]',
    lessons: ENDGAME,
  },
]
