import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon.jsx'

export function GroupJump({ current, total, onJump }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const active = menuRef.current?.querySelector('.active')
    active?.scrollIntoView({ block: 'nearest' })

    function closeOnPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOnPointerDown, true)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnPointerDown, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  function choose(index) {
    onJump(index)
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className="group-jump" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="group-jump-trigger"
        aria-label={`当前第 ${current} 组，共 ${total} 组，点击选择题组`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{current}</span>
        <span className="group-jump-separator">/</span>
        <span>{total}</span>
        <Icon name={open ? 'chevronUp' : 'chevron'} size={14} />
      </button>
      {open && <div className="group-jump-menu" ref={menuRef} role="listbox" aria-label="选择题组">
        <div className="group-jump-grid">
          {Array.from({ length: total }, (_, index) => index + 1).map((number) => (
            <button
              key={number}
              type="button"
              role="option"
              aria-selected={number === current}
              className={number === current ? 'active' : ''}
              onClick={() => choose(number - 1)}
            >
              {number}
            </button>
          ))}
        </div>
      </div>}
    </div>
  )
}
