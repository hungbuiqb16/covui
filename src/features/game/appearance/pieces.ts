import type { Color, PieceSymbol } from '../types'

export type PieceSetId = 'staunty' | 'flat' | 'glossy' | 'cburnett' | 'chessnut' | 'modern'

export const PIECE_SETS: { id: PieceSetId; label: string }[] = [
  { id: 'staunty', label: 'Staunty' },
  { id: 'flat', label: 'Phẳng' },
  { id: 'glossy', label: 'Bóng' },
  { id: 'cburnett', label: 'Cổ điển' },
  { id: 'chessnut', label: 'Chessnut' },
  { id: 'modern', label: 'Hiện đại' },
]

// See src/assets/pieces/README.md for sources and licenses.
const files = import.meta.glob<string>('/src/assets/pieces/*/*.{svg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const images: Record<string, string> = {}
for (const [path, url] of Object.entries(files)) {
  const [, set, name] = /\/pieces\/([^/]+)\/([wb][KQRBNP])\.(?:svg|webp)$/.exec(path) ?? []
  if (set && name) images[`${set}/${name}`] = url
}

export function pieceImage(set: PieceSetId, color: Color, type: PieceSymbol): string {
  return images[`${set}/${color}${type.toUpperCase()}`]
}
