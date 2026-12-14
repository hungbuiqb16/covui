import { Flag, Handshake, Lightbulb, Undo2, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MAX_HINTS, MIN_HINT_DEPTH } from '../constants'
import { useAnalysisStore } from '../store/useAnalysisStore'
import { useGameStore } from '../store/useGameStore'

type Control = {
  label: string
  /** Tooltip (also the accessible name when the label is hidden on small screens). */
  title: string
  icon: LucideIcon
  onClick: () => void
  disabled?: boolean
}

export function GameControls() {
  const { undo, resign, offerDraw, requestHint } = useGameStore.getState()
  const hasMoves = useGameStore((s) => s.history.length > 0)
  const playing = useGameStore((s) => s.phase === 'playing')
  // One draw offer per move.
  const drawOffered = useGameStore((s) => s.drawOfferPly === s.history.length)
  const myTurn = useGameStore((s) => s.turn === s.playerColor && !s.aiThinking)
  const vsPerson = useGameStore((s) => s.opponent === 'bluetooth')
  const hint = useGameStore((s) => s.hint)
  const hintsLeft = useGameStore((s) => MAX_HINTS - s.hintsUsed)
  const fen = useGameStore((s) => s.fen)
  const analysisReady = useAnalysisStore((s) => s.fen === fen && s.lines.length > 0 && s.depth >= MIN_HINT_DEPTH)
  const [confirmResign, setConfirmResign] = useState(false)
  // First press highlights the piece to look at (uses a hint), the second one shows its target square (free).
  const canHint = playing && !vsPerson && myTurn && (hint ? hint.level === 1 : hintsLeft > 0 && analysisReady)

  const controls: Control[] = [
    { label: 'Đi lại', title: 'Đi lại nước vừa rồi', icon: Undo2, onClick: undo, disabled: !playing || !hasMoves || vsPerson },
    {
      label: 'Gợi ý',
      title: hint?.level === 1 ? 'Xem nước đi cụ thể' : `Gợi ý của AI (còn ${hintsLeft}/${MAX_HINTS} lượt)`,
      icon: Lightbulb,
      onClick: requestHint,
      disabled: !canHint,
    },
    { label: 'Đầu hàng', title: 'Đầu hàng', icon: Flag, onClick: () => setConfirmResign(true), disabled: !playing },
    {
      label: 'Cầu hòa',
      title: 'Đề nghị hòa',
      icon: Handshake,
      onClick: offerDraw,
      disabled: !playing || !hasMoves || drawOffered || !myTurn,
    },
  ]

  return (
    <>
      <div className="grid grid-cols-4 gap-1.5">
        {controls.map(({ label, title, icon: Icon, onClick, disabled }) => (
          <Button
            key={label}
            variant="outline"
            onClick={onClick}
            disabled={disabled}
            title={title}
            aria-label={title}
            // Icon only (the name is the tooltip / accessible label). Disabled buttons fade further than
            // the default, so they never look clickable. Phones get a taller touch target.
            className="h-11 rounded-md bg-card disabled:opacity-35 sm:h-9 [&_svg]:size-5!"
          >
            <Icon />
          </Button>
        ))}
      </div>

      {/* Closes by itself if the game ends meanwhile (mate, time). */}
      <Dialog open={confirmResign && playing} onOpenChange={setConfirmResign}>
        <DialogContent className="gap-4 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Đầu hàng ván này?</DialogTitle>
            <DialogDescription>{vsPerson ? 'Đối thủ sẽ thắng ván này.' : 'Ván này sẽ được tính là bạn thua.'}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmResign(false)}>
              Tiếp tục chơi
            </Button>
            <Button
              variant="destructive"
              className="gap-1.5 font-semibold"
              onClick={() => {
                setConfirmResign(false)
                resign()
              }}
            >
              <Flag /> Đầu hàng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
