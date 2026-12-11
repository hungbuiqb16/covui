import { create } from 'zustand'

/** Message shown above the board when a game given in the URL could not be opened. */
export const useLoadNotice = create<{ text: string | null }>(() => ({ text: null }))

export const showLoadNotice = (text: string | null) => useLoadNotice.setState({ text })
