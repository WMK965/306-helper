export function StudyProgress({ current = 0, total = 0 }) {
  const percent = total ? Math.min(100, Math.round((current / total) * 100)) : 0
  return <div className="progress-strip main-progress" aria-label="本轮进度">
    <span>本轮进度</span>
    <strong>{total ? `${current} / ${total} 组` : '暂无匹配题组'}</strong>
    <div className="progress-bar"><i style={{ width: `${percent}%` }} /></div>
    <span className="main-progress-percent">{percent}%</span>
  </div>
}
