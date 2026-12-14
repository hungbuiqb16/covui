import type { CSSProperties } from 'react'

/** Viewport height minus the mobile top bar and tab bar (0 on desktop), see AppLayout. */
const VIEW_HEIGHT = 'calc(100svh - var(--app-header-h, 0px) - var(--app-footer-h, 0px))'

/** Page with a board column and a side panel (side by side from xl). Its width is the cqw of the board column. */
export const BOARD_PAGE_CLASS = '@container grid xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]'

/** Board column: exactly one screen tall from xl; below that only as tall as the board needs. */
export const BOARD_COLUMN_CLASS = 'flex min-w-0 p-3 h-(--board-column-h) xl:h-(--view-h)'

/**
 * Heights for BOARD_COLUMN_CLASS. `reserved` is the height used around the board (player bars,
 * labels…), `sideSpace` the width kept beside it (eval bar). Below xl the column is one column
 * wide, so the board is as wide as the page and the column stops right under it.
 */
export function boardColumnStyle(reserved: number, sideSpace = 0): CSSProperties {
  return {
    '--view-h': VIEW_HEIGHT,
    '--board-column-h': `min(${VIEW_HEIGHT}, 100cqw - ${sideSpace}px + ${reserved}px)`,
  } as CSSProperties
}
