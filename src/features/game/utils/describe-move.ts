import type { Move, PieceSymbol } from '../types'

const PIECE_NAME: Record<PieceSymbol, string> = {
  p: 'tốt',
  n: 'mã',
  b: 'tượng',
  r: 'xe',
  q: 'hậu',
  k: 'vua',
}

const CENTER = new Set(['d4', 'e4', 'd5', 'e5'])
const BACK_RANKS = new Set(['1', '8'])

/** Short, rule-based explanation of why a move is useful (shown in the hint card). */
export function describeMove(move: Move): string {
  const reasons: string[] = []

  if (move.san.endsWith('#')) return 'Chiếu hết! Kết thúc ván đấu ngay lập tức.'

  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    reasons.push('Nhập thành, đưa vua về nơi an toàn và kết nối hai xe')
  } else if (move.isPromotion()) {
    reasons.push(`Phong cấp tốt thành ${PIECE_NAME[move.promotion ?? 'q']}`)
  } else if (move.captured) {
    reasons.push(`Ăn ${PIECE_NAME[move.captured]} ở ${move.to}`)
  } else if (move.piece === 'p' && CENTER.has(move.to)) {
    reasons.push('Kiểm soát trung tâm, mở đường cho các quân tượng và hậu')
  } else if ((move.piece === 'n' || move.piece === 'b') && BACK_RANKS.has(move.from[1])) {
    reasons.push(`Phát triển ${PIECE_NAME[move.piece]} ra vị trí hoạt động hơn`)
  } else {
    reasons.push(`Đưa ${PIECE_NAME[move.piece]} tới ${move.to}`)
  }

  if (move.san.endsWith('+')) reasons.push('đồng thời chiếu vua đối phương')

  return `${reasons.join(', ')}.`
}

/**
 * Level-1 hint: points at the idea (and the piece) without revealing the destination square.
 */
export function describeNudge(move: Move): string {
  const piece = PIECE_NAME[move.piece]
  if (move.san.endsWith('#')) return `Có một nước chiếu hết! Hãy tìm với quân ${piece}.`
  if (move.isKingsideCastle() || move.isQueensideCastle()) return 'Đây là thời điểm tốt để nhập thành.'
  if (move.isPromotion()) return 'Tốt của bạn đã có thể phong cấp.'
  if (move.captured) return `Có cơ hội ăn quân bằng ${piece}.`
  if (move.san.endsWith('+')) return `Hãy cân nhắc chiếu vua đối phương bằng ${piece}.`
  if (move.piece === 'p' && CENTER.has(move.to)) return 'Hãy tranh giành trung tâm bằng một quân tốt.'
  if ((move.piece === 'n' || move.piece === 'b') && BACK_RANKS.has(move.from[1])) {
    return `Hãy phát triển ${piece} ra vị trí hoạt động hơn.`
  }
  return `Hãy chú ý đến quân ${piece} ở ô ${move.from}.`
}
