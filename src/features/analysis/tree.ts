import type { Move } from '@/features/game'

/** One position of the analysis tree, reached by `move` from its parent. */
export type MoveNode = {
  id: string
  parentId: string | null
  /** Move leading to this position (null at the root). */
  move: Move | null
  /** Position after the move. */
  fen: string
  /** First child = main continuation, the others are variations. */
  children: string[]
}

export type MoveTree = { rootId: string; nodes: Record<string, MoveNode> }

export const ROOT_ID = 'root'

let seq = 0
export const newNodeId = () => `n${++seq}`

export function createTree(startFen: string): MoveTree {
  return { rootId: ROOT_ID, nodes: { [ROOT_ID]: { id: ROOT_ID, parentId: null, move: null, fen: startFen, children: [] } } }
}

/** Nodes from the first move down to `id` (the root is excluded). */
export function pathTo(tree: MoveTree, id: string): MoveNode[] {
  const path: MoveNode[] = []
  for (let node: MoveNode | undefined = tree.nodes[id]; node?.parentId; node = tree.nodes[node.parentId]) path.push(node)
  return path.reverse()
}

/** Follows the main continuation from `id` to the end of its line. */
export function endOfLine(tree: MoveTree, id: string): string {
  let node = tree.nodes[id]
  while (node.children.length) node = tree.nodes[node.children[0]]
  return node.id
}

/** Moves of the main line, from the start. */
export function mainline(tree: MoveTree): MoveNode[] {
  return pathTo(tree, endOfLine(tree, tree.rootId))
}

/** True if every step from the root to `id` is a main continuation. */
export function isMainline(tree: MoveTree, id: string): boolean {
  for (let node = tree.nodes[id]; node.parentId; node = tree.nodes[node.parentId]) {
    if (tree.nodes[node.parentId].children[0] !== node.id) return false
  }
  return true
}

/** Ids of the nodes that follow `moves` (UCI) from the root, as far as the tree has them. */
export function followMoves(tree: MoveTree, moves: string[]): string[] {
  const ids: string[] = []
  let node = tree.nodes[tree.rootId]
  for (const lan of moves) {
    const next = node.children.map((id) => tree.nodes[id]).find((child) => child.move?.lan === lan)
    if (!next) break
    ids.push(next.id)
    node = next
  }
  return ids
}

/** Full-move number of the move (from the position before it). */
export function moveNumber(move: Move): number {
  return Number(move.before.split(' ')[5]) || 1
}
