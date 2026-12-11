import { Chess } from 'chess.js'
import { createTree, newNodeId, type MoveNode, type MoveTree } from './tree'

/**
 * First game of a PGN that may hold several (e.g. a Lichess export), and how many there are.
 * A new game starts at a tag line that comes after some movetext.
 */
export function splitFirstGame(pgn: string): { first: string; count: number } {
  const lines = pgn.trim().split(/\r?\n/)
  const starts: number[] = [0]
  let movetext = false
  lines.forEach((raw, i) => {
    const line = raw.trim()
    if (!line) return
    if (line.startsWith('[')) {
      if (movetext) starts.push(i)
      movetext = false
    } else movetext = true
  })
  return { first: lines.slice(0, starts[1] ?? lines.length).join('\n'), count: starts.length }
}

/** Movetext tokens: "(", ")" and moves. Tags, comments, NAGs, move numbers and results are skipped. */
function tokens(pgn: string): string[] {
  const movetext = pgn
    .replace(/^\s*\[[^\]]*\]\s*$/gm, ' ') // tag pairs
    .replace(/\{[^}]*\}/g, ' ') // {comments}
    .replace(/;[^\n]*/g, ' ') // ; comments to end of line
    .replace(/\$\d+/g, ' ') // NAGs
    .replace(/\(/g, ' ( ')
    .replace(/\)/g, ' ) ')
  return movetext
    .split(/\s+/)
    .map((t) => t.replace(/^\d+\.+/, '').replace(/[!?]+$/, '')) // "12.e4", "12...e5", "Nf3!?"
    .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t))
}

/**
 * Builds the move tree of a PGN, variations included (the first move at each point is the main
 * continuation). Throws on an illegal move.
 */
export function pgnTree(pgn: string, startFen: string): MoveTree {
  const tree = createTree(startFen)
  // `node` is the position reached; `before` the one before its move (where a variation branches off).
  let node: MoveNode = tree.nodes[tree.rootId]
  let before: MoveNode | null = null
  const stack: { node: MoveNode; before: MoveNode | null }[] = []

  for (const token of tokens(pgn)) {
    if (token === '(') {
      if (!before) throw new Error('Biến phụ đặt sai chỗ trong PGN')
      stack.push({ node, before })
      node = before
      before = node.parentId ? tree.nodes[node.parentId] : null
    } else if (token === ')') {
      const top = stack.pop()
      if (!top) throw new Error('Dấu ngoặc ")" thừa trong PGN')
      ;({ node, before } = top)
    } else {
      let move
      try {
        move = new Chess(node.fen).move(token)
      } catch {
        throw new Error(`Nước đi không hợp lệ trong PGN: ${token}`)
      }
      const existing = node.children.map((id) => tree.nodes[id]).find((c) => c.move?.lan === move.lan)
      let child = existing
      if (!child) {
        const id = newNodeId()
        child = { id, parentId: node.id, move, fen: move.after, children: [] }
        tree.nodes[id] = child
        node.children.push(id)
      }
      before = node
      node = child
    }
  }
  return tree
}
