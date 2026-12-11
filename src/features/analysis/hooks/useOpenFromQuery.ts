import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ANALYSIS_QUERY, ANALYZE_LAST_GAME_PARAM } from '@/constants/routes'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { useBoardReview } from '../store/useBoardReview'
import { showLoadNotice } from '../store/useLoadNotice'
import { mainline } from '../tree'

/** Open the last game of the Play page and start the full review. */
function openLastGame() {
  if (!useAnalysisBoard.getState().loadLastPlayed()) {
    showLoadNotice('Không mở được ván vừa chơi: ván ở trang Play Chess chưa kết thúc hoặc đã bắt đầu ván mới.')
    return
  }
  const { tree, startFen } = useAnalysisBoard.getState()
  useBoardReview.getState().analyze(
    mainline(tree).map((n) => n.move!),
    startFen,
  )
}

/** Open a line of moves (from the opening library, or a puzzle with its start FEN). */
function openLine(params: URLSearchParams) {
  const uci = (params.get(ANALYSIS_QUERY.line) ?? '').split(',').filter(Boolean)
  const title = params.get(ANALYSIS_QUERY.title)
  const ok = useAnalysisBoard
    .getState()
    .loadLine(
      uci,
      title ? { Event: title } : {},
      params.get(ANALYSIS_QUERY.side) === 'b' ? 'b' : 'w',
      params.get(ANALYSIS_QUERY.fen) ?? undefined,
    )
  if (!ok) showLoadNotice('Không mở được thế cờ trong đường dẫn: FEN hoặc nước đi không hợp lệ.')
}

/**
 * Load a game given in the URL, then drop the query so a reload keeps the saved board instead:
 * - `?game=last` (game-over screen): last game of the Play page, reviewed right away;
 * - `?line=e2e4,e7e5&title=…&side=b[&fen=…]` (opening library, puzzles): a line of moves.
 */
export function useOpenFromQuery() {
  const { search, pathname, key } = useLocation()
  const navigate = useNavigate()
  const handled = useRef<string | null>(null)

  useEffect(() => {
    if (!search || handled.current === key) return
    handled.current = key
    const params = new URLSearchParams(search)
    showLoadNotice(null)
    if (search.slice(1) === ANALYZE_LAST_GAME_PARAM) openLastGame()
    else if (params.has(ANALYSIS_QUERY.line)) openLine(params)
    navigate(pathname, { replace: true })
  }, [search, pathname, key, navigate])
}
