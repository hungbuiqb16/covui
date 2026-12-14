import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Last Wi-Fi room address typed, offered again next time. */
export const useLanPrefs = create<{ lastAddress: string }>()(persist(() => ({ lastAddress: '' }), { name: 'chessmaster-lan', version: 0 }))
