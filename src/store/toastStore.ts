import { create } from 'zustand'

export interface ToastAction {
  label: string
  run: () => void
}

export interface Toast {
  id: number
  message: string
  action?: ToastAction
}

interface ToastStore {
  toast: Toast | null
  show: (message: string, action?: ToastAction) => void
  dismiss: () => void
}

let sequence = 0

export const useToastStore = create<ToastStore>()((set) => ({
  toast: null,
  show: (message, action) => set({ toast: { id: ++sequence, message, action } }),
  dismiss: () => set({ toast: null }),
}))
