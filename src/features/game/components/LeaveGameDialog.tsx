import { Flag } from 'lucide-react'
import { useBlocker } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useGameStore } from '../store/useGameStore'

/**
 * Leaving the Play page during a game asks for confirmation. Confirming abandons the game:
 * the session is cleared, so the next visit starts from a new (idle) game.
 */
export function LeaveGameDialog() {
  const playing = useGameStore((s) => s.phase === 'playing')
  // Only navigation to another page is blocked (query/hash changes on the same page are not).
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => playing && currentLocation.pathname !== nextLocation.pathname,
  )
  const open = blocker.state === 'blocked'

  const leave = () => {
    useGameStore.getState().newGame()
    blocker.proceed?.()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && blocker.reset?.()}>
      <DialogContent className="gap-4 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Bỏ cuộc ván đang chơi?</DialogTitle>
          <DialogDescription>
            Rời trang lúc này sẽ hủy ván cờ hiện tại.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => blocker.reset?.()}>
            Tiếp tục chơi
          </Button>
          <Button variant="destructive" onClick={leave} className="gap-1.5 font-semibold">
            <Flag /> Bỏ cuộc và rời đi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
