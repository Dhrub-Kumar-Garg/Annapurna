import { useEffect } from 'react'

export interface KeyboardShortcutHandlers {
  onToggleFrost: () => void
  onTogglePostFrost: () => void
  onToggleLanguage: () => void
  onTogglePlay: () => void
  enabled?: boolean
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  return target.isContentEditable
}

export function useKeyboardShortcuts({
  onToggleFrost,
  onTogglePostFrost,
  onToggleLanguage,
  onTogglePlay,
  enabled = true,
}: KeyboardShortcutHandlers): void {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (isEditableElement(event.target)) return

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault()
        onTogglePlay()
        return
      }

      const key = event.key.toLowerCase()
      if (key === 'f') {
        event.preventDefault()
        onToggleFrost()
      } else if (key === 'm') {
        event.preventDefault()
        onTogglePostFrost()
      } else if (key === 'l') {
        event.preventDefault()
        onToggleLanguage()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [
    enabled,
    onToggleFrost,
    onTogglePostFrost,
    onToggleLanguage,
    onTogglePlay,
  ])
}
