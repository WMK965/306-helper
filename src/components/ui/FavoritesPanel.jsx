import { Icon } from '../Icon.jsx'

export function FavoritesPanel({ items, loading, error, total, onSelect, onRetry, onClose }) {
  const unavailable = Math.max(0, total - items.length)

  return (
    <section className="favorites-panel" aria-labelledby="favorites-title">
      <header className="favorites-heading">
        <div>
          <div className="favorites-eyebrow">全学科共享</div>
          <h1 id="favorites-title">收藏夹</h1>
          <p>{loading ? `正在汇总 ${total} 个收藏…` : `共 ${items.length} 个收藏题组${!loading && !error && unavailable ? ` · ${unavailable} 个暂不可用` : ''}`}</p>
        </div>
        <button type="button" className="ghost-button" onClick={onClose}>返回题库</button>
      </header>

      {loading && <p className="favorites-status" role="status">正在加载全学科收藏…</p>}

      {!loading && error && <div className="favorites-status favorites-error">
        <p>收藏夹暂时加载失败。</p>
        <button type="button" className="primary-button" onClick={onRetry}>重试 <Icon name="arrow" size={16} /></button>
      </div>}

      {!loading && !error && !items.length && <div className="empty-state favorites-empty">
        <div className="empty-state-icon"><Icon name="bookmark" size={22} /></div>
        <h1>收藏夹还是空的</h1>
        <p>在题目右上角点击“收藏”，所有学科的收藏都会汇总到这里。</p>
        <button type="button" className="primary-button" onClick={onClose}>返回题库 <Icon name="arrow" size={17} /></button>
      </div>}

      {!loading && !error && items.length > 0 && <div className="favorites-list">
        {items.map((item) => (
          <button type="button" className="favorites-item" key={item.key} onClick={() => onSelect(item)}>
            <span className="favorites-subject">{item.subjectLabel}</span>
            <strong>{item.title}</strong>
            <span className="favorites-meta">
              {[item.topic, item.kindLabel, item.page ? `第 ${item.page} 页` : ''].filter(Boolean).join(' · ')}
            </span>
          </button>
        ))}
      </div>}
    </section>
  )
}
