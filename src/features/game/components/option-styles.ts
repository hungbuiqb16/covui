/**
 * Shared look of selectable options on the Play page (side, review toggles, board appearance…):
 * a dark tile with a faint border; the selected one gets a gold border and a warm gold gradient.
 */
export const OPTION_IDLE = 'border-foreground/15 bg-transparent text-muted-foreground dark:border-foreground/15 hover:text-foreground dark:bg-transparent'

export const OPTION_ACTIVE =
  'border-gold/85 bg-gradient-to-b from-gold/25 to-gold/10 font-semibold dark:border-gold/85 text-foreground hover:text-foreground dark:bg-transparent [&_svg]:text-foreground'

/** Same as OPTION_ACTIVE, for Radix items that expose their state as data-state="on". */
export const OPTION_ACTIVE_ON =
  'data-[state=on]:border-gold/85 data-[state=on]:bg-gradient-to-b data-[state=on]:from-gold/25 data-[state=on]:to-gold/10 data-[state=on]:font-semibold data-[state=on]:text-foreground'
