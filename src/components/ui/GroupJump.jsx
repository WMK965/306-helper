import { useState } from 'react'

export function GroupJump({ current, total, onJump }) {
  const [value, setValue] = useState(String(current))

  function submitJump(event) {
    event.preventDefault()
    const requested = Number.parseInt(value, 10)
    const next = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), total) : current
    setValue(String(next))
    onJump(next - 1)
  }

  return (
    <form className="group-jump" onSubmit={submitJump}>
      <span>跳至</span>
      <input
        type="number"
        inputMode="numeric"
        min="1"
        max={total}
        step="1"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={`跳转到第几组，当前范围共 ${total} 组`}
      />
      <span>/ {total} 组</span>
      <button type="submit">跳转</button>
    </form>
  )
}
