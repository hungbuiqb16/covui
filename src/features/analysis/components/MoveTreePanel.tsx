import {
  ArrowUpToLine,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ListTree,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CLASS_META, MoveBadge, MoveSan, type MoveClass } from '@/features/game'
import { cn } from '@/utils/cn'
import { useReviewedPlies } from '../hooks/useReviewedPlies'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'
import { isMainline, moveNumber, type MoveNode, type MoveTree } from '../tree'

type TokenProps = {
  node: MoveNode
  showNumber: boolean
  variation: boolean
  active: boolean
  cls: MoveClass | undefined
  onSelect: (id: string) => void
}

function MoveToken({ node, showNumber, variation, active, cls, onSelect }: TokenProps) {
  const move = node.move!
  const notable = cls && CLASS_META[cls].notable
  return (
    <span className="inline-flex items-center">
      {showNumber && (
        <span className="mr-0.5 text-xs text-muted-foreground tabular-nums">
          {moveNumber(move)}
          {move.color === 'w' ? '.' : '...'}
        </span>
      )}
      <button
        type="button"
        data-node={node.id}
        onClick={() => onSelect(node.id)}
        className={cn(
          'inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-gold/15',
          variation ? 'text-[13px] text-foreground/75' : 'font-medium',
          active && 'bg-gold/30 text-foreground',
        )}
        style={notable ? { color: CLASS_META[cls].color } : undefined}
      >
        {notable && <MoveBadge cls={cls} className="size-3.5" />}
        <MoveSan move={move} />
      </button>
    </span>
  )
}

type LineContext = {
  tree: MoveTree
  currentId: string
  classes: (MoveClass | undefined)[]
  plies: Map<string, number>
  onSelect: (id: string) => void
}

/**
 * Renders a line starting at `firstId`, following main continuations. Alternatives to a move are
 * shown as indented blocks right after it, and are rendered the same way (so they nest).
 */
function renderLine(ctx: LineContext, firstId: string, variation: boolean): ReactNode[] {
  const { tree, currentId, classes, plies, onSelect } = ctx
  const out: ReactNode[] = []
  let forceNumber = true
  for (let id: string | undefined = firstId; id; ) {
    const node: MoveNode = tree.nodes[id]
    const parent = tree.nodes[node.parentId!]
    const ply = plies.get(id)
    out.push(
      <MoveToken
        key={id}
        node={node}
        showNumber={forceNumber || node.move!.color === 'w'}
        variation={variation}
        active={id === currentId}
        cls={ply ? classes[ply - 1] : undefined}
        onSelect={onSelect}
      />,
    )
    forceNumber = false

    // Alternatives to this move (the variations start with a non-first child, so they are skipped here).
    if (parent.children[0] === id && parent.children.length > 1) {
      out.push(
        <div key={`${id}-vars`} className="my-0.5 basis-full space-y-0.5 border-l-2 border-gold/30 pl-2">
          {parent.children.slice(1).map((childId) => (
            <div key={childId} className="flex flex-wrap items-center gap-x-0.5">
              {renderLine(ctx, childId, true)}
            </div>
          ))}
        </div>,
      )
      forceNumber = true
    }
    id = node.children[0]
  }
  return out
}

function GameHeaders() {
  const headers = useAnalysisBoard((s) => s.headers)
  const players = headers.White || headers.Black ? `${headers.White ?? '?'} – ${headers.Black ?? '?'}` : null
  const meta = [headers.Event, headers.Date, headers.Result].filter(Boolean).join(' · ')
  if (!players && !meta) return null
  return (
    <div className="rounded-md bg-panel-2 px-3 py-1.5 text-xs">
      {players && <p className="font-semibold">{players}</p>}
      {meta && <p className="text-muted-foreground">{meta}</p>}
    </div>
  )
}

function TreeNav() {
  const { back, forward, toStart, toEnd, promoteVariation, deleteFrom } = useAnalysisBoard.getState()
  const node = useAnalysisBoard((s) => s.tree.nodes[s.currentId])
  const onMainline = useAnalysisBoard((s) => isMainline(s.tree, s.currentId))
  const atRoot = !node.parentId
  const atEnd = node.children.length === 0

  const buttons: { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean }[] = [
    { icon: ChevronsLeft, label: 'Về đầu (Home)', onClick: toStart, disabled: atRoot },
    { icon: ChevronLeft, label: 'Nước trước (←)', onClick: back, disabled: atRoot },
    { icon: ChevronRight, label: 'Nước sau (→)', onClick: forward, disabled: atEnd },
    { icon: ChevronsRight, label: 'Cuối nhánh (End)', onClick: toEnd, disabled: atEnd },
    {
      icon: ArrowUpToLine,
      label: 'Đưa nhánh này lên làm nhánh chính',
      onClick: () => promoteVariation(node.id),
      disabled: onMainline,
    },
    { icon: Trash2, label: 'Xóa từ nước này trở đi', onClick: () => deleteFrom(node.id), disabled: atRoot },
  ]

  return (
    <div className="grid grid-cols-6 gap-1.5">
      {buttons.map(({ icon: Icon, label, onClick, disabled }) => (
        <Button
          key={label}
          variant="outline"
          title={label}
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          className="h-8 rounded-md bg-card"
        >
          <Icon />
        </Button>
      ))}
    </div>
  )
}

export function MoveTreePanel() {
  const tree = useAnalysisBoard((s) => s.tree)
  const currentId = useAnalysisBoard((s) => s.currentId)
  const goTo = useAnalysisBoard((s) => s.goTo)
  const classes = useBoardReview((s) => s.classes)
  const plies = useReviewedPlies()
  const listRef = useRef<HTMLDivElement>(null)

  // Keep the current move in view.
  useEffect(() => {
    const list = listRef.current
    const item = list?.querySelector<HTMLElement>(`[data-node="${currentId}"]`)
    if (!list || !item) return
    // The list is the item's offset parent (position: relative).
    const top = item.offsetTop
    if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - item.offsetHeight) {
      list.scrollTop = top - list.clientHeight / 2
    }
  }, [currentId])

  const first = tree.nodes[tree.rootId].children[0]

  return (
    <Card className="gap-2.5 rounded-xl p-3 shadow-none">
      <div className="flex items-center gap-2">
        <ListTree className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">Nước đi</h2>
      </div>
      <GameHeaders />
      <div ref={listRef} className="relative max-h-[260px] min-h-16 overflow-y-auto rounded-md bg-inset/40 p-2 text-sm">
        {first ? (
          <div className="flex flex-wrap items-center gap-x-0.5 gap-y-0.5">
            {renderLine({ tree, currentId, classes, plies, onSelect: goTo }, first, false)}
          </div>
        ) : (
          <p className="py-3 text-center text-xs text-muted-foreground">
            Đi quân trên bàn cờ, hoặc bấm <b>Nhập ván</b> để dán PGN / FEN.
          </p>
        )}
      </div>
      <TreeNav />
    </Card>
  )
}
