export type BoardThemeId =
  | 'green'
  | 'purple'
  | 'night'
  | 'coral'
  | 'teal'
  | 'pastel-pink'
  | 'natural-wood'
  | 'modern-blue'
  | 'football'
  | 'medieval'
  | 'burgundy'
  | 'marble'

export type BoardTheme = {
  id: BoardThemeId
  label: string
  light: string
  dark: string
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'green', label: 'Xanh lá', light: '#eeedd5', dark: '#6f9a4f' },
  { id: 'purple', label: 'Tím', light: '#e8e1f2', dark: '#8877b7' },
  { id: 'night', label: 'Đêm', light: '#7d8796', dark: '#465062' },
  { id: 'coral', label: 'San hô', light: '#ffe1d6', dark: '#c75b45' },
  { id: 'teal', label: 'Xanh ngọc', light: '#e6f7f4', dark: '#2f8f87' },
  { id: 'pastel-pink', label: 'Hồng pastel', light: '#fdedeb', dark: '#e8a5b2' },
  { id: 'natural-wood', label: 'Gỗ tự nhiên', light: '#f5e4c3', dark: '#7a4e2d' },
  { id: 'modern-blue', label: 'Xanh dương', light: '#e8eef7', dark: '#4f6fa8' },
  { id: 'football', label: 'Sân bóng', light: '#7fbf4d', dark: '#4f8f2f' },
  { id: 'medieval', label: 'Trung cổ', light: '#e3d3a8', dark: '#6b5a45' },
  { id: 'burgundy', label: 'Đỏ đô', light: '#f2e4dc', dark: '#7b2232' },
  { id: 'marble', label: 'Đá cẩm thạch', light: '#efedea', dark: '#4a4d52' },
]

export const BOARD_THEME_MAP = Object.fromEntries(BOARD_THEMES.map((t) => [t.id, t])) as Record<BoardThemeId, BoardTheme>
