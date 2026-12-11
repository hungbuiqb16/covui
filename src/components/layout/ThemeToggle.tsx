import { Moon, Sun } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useTheme, type Theme } from '@/hooks/use-theme'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <ToggleGroup
      type="single"
      value={theme}
      onValueChange={(value) => value && setTheme(value as Theme)}
      className="rounded-md border bg-card p-0"
    >
      <ToggleGroupItem
        value="light"
        aria-label="Giao diện sáng"
        className="size-8 data-[state=on]:bg-foreground/5 data-[state=on]:text-gold [&_svg]:size-4!"
      >
        <Sun />
      </ToggleGroupItem>
      <ToggleGroupItem
        value="dark"
        aria-label="Giao diện tối"
        className="size-8 data-[state=on]:bg-foreground/5 data-[state=on]:text-gold [&_svg]:size-4!"
      >
        <Moon className="fill-current" />
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
