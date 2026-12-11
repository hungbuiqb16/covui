import { FileUp, History } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useGameStore } from '@/features/game'
import { useAnalysisBoard } from '../store/useAnalysisBoard'

type Format = 'pgn' | 'fen'

const PLACEHOLDER: Record<Format, string> = {
  pgn: '[White "..."]\n[Black "..."]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ...',
  fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
}

/** Opens the last game from the Play page, once it is finished. */
function LastGameButton({ onDone }: { onDone: () => void }) {
  const phase = useGameStore((s) => s.phase)
  const count = useGameStore((s) => s.history.length)
  const available = phase === 'over' && count > 0

  const open = () => {
    if (useAnalysisBoard.getState().loadLastPlayed()) onDone()
  }

  return (
    <Button variant="outline" onClick={open} disabled={!available} className="h-auto w-full justify-start gap-3 py-2 text-left">
      <History className="size-5! text-gold" />
      <span className="flex flex-col">
        <span className="text-sm font-semibold">Ván vừa chơi</span>
        <span className="text-xs font-normal text-muted-foreground">
          {available
            ? `${Math.ceil(count / 2)} nước · ván đấu với Stockfish trên trang Play Chess`
            : phase === 'playing'
              ? 'Ván đấu đang diễn ra, hãy kết thúc ván trước'
              : 'Chưa có ván nào kết thúc'}
        </span>
      </span>
    </Button>
  )
}

export function ImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [format, setFormat] = useState<Format>('pgn')
  const [text, setText] = useState({ pgn: '', fen: '' })
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setError(null)
    onOpenChange(false)
  }

  const submit = () => {
    const { loadPgn, loadFen } = useAnalysisBoard.getState()
    const err = format === 'pgn' ? loadPgn(text.pgn) : loadFen(text.fen)
    if (err) setError(err)
    else close()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <DialogContent className="gap-3 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nhập ván cờ</DialogTitle>
          <DialogDescription>Mở ván vừa chơi, dán PGN (kèm các biến phụ; nếu có nhiều ván thì mở ván đầu tiên), hoặc FEN của một thế cờ.</DialogDescription>
        </DialogHeader>

        <LastGameButton onDone={close} />

        <Tabs
          value={format}
          onValueChange={(v) => {
            setFormat(v as Format)
            setError(null)
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="pgn">PGN</TabsTrigger>
            <TabsTrigger value="fen">FEN</TabsTrigger>
          </TabsList>
          {(['pgn', 'fen'] as const).map((f) => (
            <TabsContent key={f} value={f}>
              <textarea
                value={text[f]}
                onChange={(e) => {
                  setText({ ...text, [f]: e.target.value })
                  setError(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
                }}
                placeholder={PLACEHOLDER[f]}
                rows={f === 'pgn' ? 8 : 2}
                spellCheck={false}
                aria-label={f.toUpperCase()}
                className="w-full resize-y rounded-md border bg-inset/40 px-3 py-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              />
            </TabsContent>
          ))}
        </Tabs>

        {error && <p className="text-xs text-destructive">{error}</p>}

        <Button onClick={submit} disabled={!text[format].trim()} className="font-semibold">
          <FileUp /> Mở {format.toUpperCase()}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
