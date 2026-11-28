import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon.jsx'

export function FilterSelect({ ariaLabel, value, options, onChange, icon = 'sliders', className = '' }) {
  const [open, setOpen] = useState(false)
  const pickerRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const entries = options.map((option) => typeof option === 'string' ? { value: option, label: option } : option)
  const selected = entries.find((option) => option.value === value) || entries[0]

  useEffect(() => {
    if (!open) return undefined
    function closeOnPointerDown(event) {
      if (!pickerRef.current?.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    window.addEventListener('pointerdown', closeOnPointerDown, true)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('pointerdown', closeOnPointerDown, true)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    menuRef.current?.querySelector('[aria-selected="true"]')?.focus()
  }, [open])

  function choose(nextValue) {
    onChange(nextValue)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleTriggerKeyDown(event) {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return
    event.preventDefault()
    setOpen(true)
  }

  function handleMenuKeyDown(event) {
    const items = [...event.currentTarget.querySelectorAll('[role="option"]')]
    if (!items.length) return
    const index = items.indexOf(document.activeElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const nextIndex = index < 0 ? 0 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      items[nextIndex].focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1].focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return <div ref={pickerRef} className={`filter-picker ${className} ${open ? 'is-open' : ''}`}>
    <button ref={triggerRef} type="button" className="filter-box filter-trigger" aria-haspopup="listbox" aria-expanded={open} aria-label={`${ariaLabel}：${selected?.label ?? ''}`} title={selected?.label} onClick={() => setOpen((value) => !value)} onKeyDown={handleTriggerKeyDown}>
      {icon ? <Icon name={icon} size={17} /> : null}
      <span className="filter-value">{selected?.label}</span>
      <Icon name="chevron" size={15} />
    </button>
    {open && <div ref={menuRef} className="filter-menu" role="listbox" aria-label={ariaLabel} onKeyDown={handleMenuKeyDown}>
      {entries.map((option) => <button key={option.value} type="button" role="option" tabIndex={-1} aria-selected={option.value === value} className={option.value === value ? 'active' : ''} onClick={() => choose(option.value)}><span>{option.label}</span>{option.value === value ? <Icon name="check" size={15} /> : null}</button>)}
    </div>}
  </div>
}
