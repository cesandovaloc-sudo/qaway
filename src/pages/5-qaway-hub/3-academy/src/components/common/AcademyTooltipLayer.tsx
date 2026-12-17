import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface TooltipState {
  text: string
  top: number
  left: number
  placeBelow: boolean
}

export default function AcademyTooltipLayer() {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const activeElRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const showForTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return
      const el = target.closest('[data-tooltip]')
      if (!(el instanceof HTMLElement)) {
        if (activeElRef.current) {
          activeElRef.current = null
          setTooltip(null)
        }
        return
      }
      if (!el.closest('.academy-app-root')) return
      const text = (el.getAttribute('data-tooltip') || '').trim()
      if (!text) {
        activeElRef.current = null
        setTooltip(null)
        return
      }
      activeElRef.current = el
      const rect = el.getBoundingClientRect()
      const placeBelow = rect.top < 42
      const left = Math.min(Math.max(rect.left + rect.width / 2, 16), window.innerWidth - 16)
      const top = placeBelow ? rect.bottom + 8 : rect.top - 8
      setTooltip({ text, top, left, placeBelow })
    }

    const handleMouseOver = (e: MouseEvent) => showForTarget(e.target)
    const handleFocusIn = (e: FocusEvent) => showForTarget(e.target)
    const hide = () => {
      if (activeElRef.current) {
        activeElRef.current = null
        setTooltip(null)
      }
    }
    const handleMouseOut = (e: MouseEvent) => {
      if (!activeElRef.current) return
      const related = e.relatedTarget
      if (related instanceof Element && related.closest('[data-tooltip]') === activeElRef.current) return
      hide()
    }

    document.addEventListener('mouseover', handleMouseOver)
    document.addEventListener('mouseout', handleMouseOut)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('focusout', hide)
    document.addEventListener('mousedown', hide)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('mouseover', handleMouseOver)
      document.removeEventListener('mouseout', handleMouseOut)
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('focusout', hide)
      document.removeEventListener('mousedown', hide)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [])

  if (!tooltip) return null

  return createPortal(
    <div
      role="tooltip"
      style={{
        position: 'fixed',
        top: tooltip.top,
        left: tooltip.left,
        transform: tooltip.placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
      }}
      className="academy-app-root pointer-events-none z-[95] max-w-[260px] rounded-lg border border-surface-200 !bg-white px-2.5 py-1.5 text-center text-xs font-medium text-surface-700 shadow-md whitespace-nowrap"
    >
      {tooltip.text}
    </div>,
    document.body
  )
}
