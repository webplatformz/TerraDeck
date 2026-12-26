import { useEffect, useRef, type ReactNode } from 'react'
import { Portal } from './Portal'

export function FullscreenDialog({ className, label, onClose, children }: {
  className: string; label: string; onClose: () => void; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  return <Portal>
    <dialog ref={dialog} className={className} aria-label={label}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}
      onCancel={event => { event.preventDefault(); onClose() }}>
      {children}
    </dialog>
  </Portal>
}
