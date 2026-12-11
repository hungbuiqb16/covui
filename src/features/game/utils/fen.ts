import { Chess, validateFen } from 'chess.js'

export type FenCheck = { ok: true; fen: string } | { ok: false; error: string }

/** Castling right letter -> [king square, rook square, piece letter of the king, of the rook]. */
const CASTLING: Record<string, [string, string, string, string]> = {
  K: ['e1', 'h1', 'K', 'R'],
  Q: ['e1', 'a1', 'K', 'R'],
  k: ['e8', 'h8', 'k', 'r'],
  q: ['e8', 'a8', 'k', 'r'],
}

/** Piece letter on each square of a FEN placement field (uppercase = white). */
function placement(board: string) {
  const squares = new Map<string, string>()
  board.split('/').forEach((row, i) => {
    let file = 0
    for (const ch of row) {
      if (/\d/.test(ch)) file += Number(ch)
      else squares.set(`${'abcdefgh'[file++]}${8 - i}`, ch)
    }
  })
  return squares
}

/**
 * Validates a FEN as a legal chess position, beyond what chess.js `validateFen` checks:
 * the side not to move must not be in check (its king could be captured), and castling
 * rights without the king and rook on their home squares are dropped.
 * Returns the (possibly corrected) FEN.
 */
export function checkFen(input: string): FenCheck {
  const fen = input.trim().replace(/\s+/g, ' ')
  const basic = validateFen(fen)
  if (!basic.ok) return { ok: false, error: `FEN không hợp lệ${basic.error ? ` (${basic.error})` : ''}.` }

  const fields = fen.split(' ')
  const squares = placement(fields[0])
  const castling = [...fields[2]].filter((c) => {
    const rule = CASTLING[c]
    return rule && squares.get(rule[0]) === rule[2] && squares.get(rule[1]) === rule[3]
  })
  fields[2] = castling.length ? castling.join('') : '-'

  // Hand the move to the other side: if it is then in check, the side to move could capture the king.
  const flipped = [fields[0], fields[1] === 'w' ? 'b' : 'w', fields[2], '-', ...fields.slice(4)].join(' ')
  if (new Chess(flipped).inCheck()) {
    return { ok: false, error: 'Thế cờ không hợp lệ: bên không đến lượt đi đang bị chiếu.' }
  }
  return { ok: true, fen: fields.join(' ') }
}
