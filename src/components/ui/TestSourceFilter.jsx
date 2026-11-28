import { useEffect, useRef } from 'react'

export function TestSourceFilter({ categories, selected, onChange }) {
  const menuRef = useRef(null)

  useEffect(() => {
    function closeOutside(event) {
      const menu = menuRef.current
      if (menu?.open && !menu.contains(event.target)) menu.open = false
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  function closeOnEscape(event) {
    if (event.key !== 'Escape' || !event.currentTarget.open) return
    event.preventDefault()
    event.currentTarget.open = false
    event.currentTarget.querySelector('summary').focus()
  }

  const label = selected.length ? `已选 ${selected.length} 个来源` : '全部来源'
  return (
    <details className="test-source-filter" ref={menuRef} onKeyDown={closeOnEscape}>
      <summary aria-label={`题目来源，${label}`}>{label}</summary>
      <div className="test-source-options" role="group" aria-label="筛选题目来源">
        <button type="button" aria-pressed={selected.length === 0} onClick={() => onChange([])}>全部来源</button>
        {categories.map(category => (
          <label key={category}>
            <input
              type="checkbox"
              checked={selected.includes(category)}
              onChange={event => onChange(event.target.checked
                ? [...selected, category]
                : selected.filter(source => source !== category))}
            />
            {category}
          </label>
        ))}
      </div>
    </details>
  )
}
