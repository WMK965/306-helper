import { useEffect, useRef, useState } from 'react'
import { Icon } from '../Icon.jsx'
import { assetPath } from '../../asset-path.js'

export function SourceModal({ group, page, pages = [], sourceName, onClose }) {
  const sourcePages = group.sourcePages?.length
    ? group.sourcePages.map((number) => pages.find((item) => item.page === number && item.sourceKey === group.sourceKey)).filter(Boolean)
    : [page]
  const [pageIndex, setPageIndex] = useState(0)
  const current = sourcePages[pageIndex] || page
  return <div className="modal-backdrop" onClick={onClose}><div className="source-modal" role="dialog" aria-label="原题页" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span>原题页</span><h2>{group.topic} · 第 {current.page} 页</h2>{sourcePages.length > 1 ? <label>本题跨页：<select aria-label="切换本题原文页" value={pageIndex} onChange={(event) => setPageIndex(Number(event.target.value))}>{sourcePages.map((item, index) => <option key={item.page} value={index}>第 {item.page} 页</option>)}</select></label> : null}</div><button className="icon-button" onClick={onClose} aria-label="关闭"><Icon name="close" size={20} /></button></div><div className="modal-image-wrap"><img src={assetPath(current.image)} alt={`原题页 ${current.page}`} /></div><div className="modal-footer"><span>图片来自“{sourceName}”</span><button className="primary-button" onClick={onClose}>返回题组 <Icon name="arrow" size={16} /></button></div></div></div>
}

export function LectureEvidenceModal({ evidence: initialEvidence, pages = [], notice, onClose, contextLabel = '本题组对应的讲义原页' }) {
  const evidencePages = initialEvidence && !initialEvidence.image ? [] : (pages.length ? pages : (initialEvidence ? [initialEvidence] : []))
  const [pageIndex, setPageIndex] = useState(() => Math.max(0, evidencePages.findIndex(page => page.image === initialEvidence?.image)))
  const [zoom, setZoom] = useState(1)
  const evidence = evidencePages[pageIndex] || initialEvidence
  const dialogRef = useRef(null)
  const imageWrapRef = useRef(null)
  useEffect(() => {
    setZoom(1)
    imageWrapRef.current?.scrollTo(0, 0)
  }, [pageIndex])
  useEffect(() => {
    const previousFocus = document.activeElement
    dialogRef.current?.focus({ preventScroll: true })
    return () => {
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
    }
  }, [])

  function keepFocusInDialog(event) {
    if (event.key !== 'Tab') return
    const buttons = [...dialogRef.current.querySelectorAll('button:not(:disabled), select:not(:disabled)')]
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (event.shiftKey && [first, dialogRef.current].includes(document.activeElement)) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return <div className="modal-backdrop lecture-modal-backdrop" onClick={onClose}><div ref={dialogRef} tabIndex={-1} className="source-modal" role="dialog" aria-modal="true" aria-label="对应讲义页" onKeyDown={keepFocusInDialog} onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span>{evidence?.sourceFile || '对应讲义页'}</span><h2>{evidence?.title || '暂无对应讲义原页'}</h2>{notice ? <p className="lecture-evidence-notice">{notice}</p> : null}{evidencePages.length > 1 ? <label className="lecture-page-picker">相关讲义（{evidencePages.length}页）：<select aria-label="切换相关讲义页" value={pageIndex} onChange={event => setPageIndex(Number(event.target.value))}>{evidencePages.map((page, index) => <option key={page.image} value={index}>{page.title}</option>)}</select></label> : null}{evidence?.image ? <div className="lecture-image-controls"><button type="button" className="ghost-button" aria-label="缩小讲义图片" disabled={zoom === 1} onClick={() => setZoom(value => Math.max(1, value - 0.5))}>缩小</button><span aria-live="polite">{zoom === 1 ? '适合宽度' : `${Math.round(zoom * 100)}%`}</span><button type="button" className="ghost-button" aria-label="放大讲义图片" disabled={zoom === 5} onClick={() => setZoom(value => Math.min(5, value + 0.5))}>放大</button>{zoom > 1 ? <span className="lecture-zoom-hint">可左右、上下滑动</span> : null}</div> : null}</div><button className="icon-button" onClick={onClose} aria-label="关闭讲义原页"><Icon name="close" size={20} /></button></div><div ref={imageWrapRef} className="modal-image-wrap lecture-modal-image">{evidence?.image ? <img src={assetPath(evidence.image)} alt={`${evidence.title}原页`} style={zoom > 1 ? { width: `${zoom * 100}%`, maxWidth: 'none' } : undefined} /> : <p>本题暂未关联讲义原页。</p>}</div><div className="modal-footer"><span>{contextLabel} · Shift（⇧）开关讲义 / Esc 关闭</span><button className="primary-button" onClick={onClose}>返回题组 <Icon name="arrow" size={16} /></button></div></div></div>
}
