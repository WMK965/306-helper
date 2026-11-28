export function GlobalSearchPanel({ query, results, loading, error, onSelect }) {
  return <div className="global-search-panel" role="listbox" aria-label="全课程搜索结果">
    <div className="global-search-head"><span>全课程搜索</span><span>{loading ? '正在检索…' : error ? '检索失败' : `${results.length} 条`}</span></div>
    {loading
      ? <p className="global-search-status">正在建立全课程索引…</p>
      : error
        ? <p className="global-search-status">暂时无法检索，请稍后重试。</p>
        : results.length
          ? <div className="global-search-list">{results.map((item) => <button key={item.key} type="button" role="option" className="global-search-result" onMouseDown={(event) => event.preventDefault()} onClick={() => onSelect(item)}><span className="global-search-subject">{item.subjectLabel}</span><strong>{item.title}</strong><span className="global-search-meta">{item.topic}{item.kindLabel ? ` · ${item.kindLabel}` : ''}{item.page ? ` · 第 ${item.page} 页` : ''}</span>{item.snippet ? <small>{item.snippet}</small> : null}</button>)}</div>
          : <p className="global-search-status">没有找到“{query}”相关的题目。</p>}
  </div>
}
