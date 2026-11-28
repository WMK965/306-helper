import { useEffect, useRef } from 'react'
import { Icon } from '../Icon.jsx'

export function RedoConfirmDialog({ label, attempted, total, onConfirm, onCancel }) {
  const dialogRef = useRef(null)
  const backdropDown = useRef(false)
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel
  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.querySelector('button')?.focus({ preventScroll: true })
    function keydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        cancelRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const buttons = [...dialogRef.current.querySelectorAll('button:not(:disabled)')]
      const first = buttons[0]
      const last = buttons.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', keydown, true)
    return () => {
      window.removeEventListener('keydown', keydown, true)
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])
  const empty = attempted === 0
  return <div className="modal-backdrop redo-confirm-backdrop" onPointerDown={(event) => { backdropDown.current = event.target === event.currentTarget }} onClick={(event) => { if (backdropDown.current && event.target === event.currentTarget) onCancel() }}>
    <div ref={dialogRef} className="redo-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="redo-confirm-title" aria-describedby="redo-confirm-description" tabIndex={-1}>
      <span className="redo-confirm-icon"><Icon name="alert" size={22} /></span>
      <h2 id="redo-confirm-title">{empty ? '暂无可重做的作答' : `确认重做“${label}”？`}</h2>
      <p id="redo-confirm-description">{empty ? `“${label}”范围内还没有作答记录。` : <>将清空该范围 <strong>{attempted}</strong> 个题组的作答记录（共 {total} 个题组）；收藏与笔记会保留。</>}</p>
      <div className="redo-confirm-actions">
        {empty
          ? <button type="button" className="primary-button" onClick={onCancel}>知道了</button>
          : <><button type="button" className="ghost-button" onClick={onCancel}>取消</button><button type="button" className="primary-button redo-confirm-submit" onClick={onConfirm}>确认重做</button></>}
      </div>
    </div>
  </div>
}
