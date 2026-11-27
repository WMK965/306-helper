import { useEffect, useRef } from 'react'

export function StudySiteNotice({ onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    const node = dialog.current
    if (!node) return undefined
    node.showModal()
    return () => { if (node.open) node.close() }
  }, [])

  return <dialog ref={dialog} className="study-site-dialog study-site-notice" aria-labelledby="study-site-notice-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <h2 id="study-site-notice-title">📢 考前的一点小通知</h2>
    <p>距离考试越来越近啦，想和大家说几件事：</p>
    <p>① <strong>网站之后将不再进行题目纠错，但仍会保持更新。大家有疑问请以讲义为准。易错小结的早年真题，我找不到答案合集，所以答案是由 GPT 编写的，请见谅。</strong>接下来我会把更多精力放在模拟题复习和考试重点的整理上，希望大家理解～</p>
    <p>② <strong>讨论帖和小红书的带动复习笔记也会适当减少。</strong>一方面是因为时间有限，另一方面是重新整理、上传图片确实有些麻烦。如果需要我的复习笔记，可以去小红书查看置顶笔记，我也会尽量持续更新到考试前！</p>
    <p>③ 最后，希望大家都能按照自己的节奏好好复习，不要太焦虑，也不要忘记休息。</p>
    <p><strong>祝大家复习愉快，努力都能有所收获！🌷</strong></p>
    <div className="site-notice-actions"><button type="button" className="primary-button" onClick={onClose}>知道了</button></div>
  </dialog>
}
