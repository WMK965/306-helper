import { useEffect, useState } from 'react'
import { Icon } from '../Icon.jsx'
import { assetPath } from '../../asset-path.js'

function PoliticsEvidence({ group, submitted, mobileEvidence, evidenceCollapsed, setEvidenceCollapsed, setMobileEvidence, setShowLectureEvidence }) {
  const [reveal, setReveal] = useState(false)
  useEffect(() => setReveal(false), [group.id])
  if (group.techniqueHomework || group.bookSelftest) return <aside className={`evidence-panel ${mobileEvidence ? 'mobile-visible' : ''} ${evidenceCollapsed ? 'is-collapsed' : ''}`}>
    <div className="evidence-rail"><button className="evidence-toggle" onClick={() => setEvidenceCollapsed(false)} aria-label="展开讲义栏"><Icon name="left" size={17} /></button><span className="evidence-rail-label">作业依据</span></div>
    <div className="evidence-panel-content">
      <div className="evidence-section"><div className="evidence-title"><span className="evidence-icon"><Icon name="file" size={18} /></span><div><h2>{group.bookSelftest ? '自测依据' : '作业依据'}</h2><p>{group.lectureEvidence.pageLabel}</p></div><button className="evidence-toggle desktop-evidence-toggle" onClick={() => setEvidenceCollapsed(true)} aria-label="收起讲义栏"><Icon name="right" size={17} /></button><button className="panel-close mobile-panel-close" onClick={() => setMobileEvidence(false)} aria-label="关闭讲义"><Icon name="close" size={16} /></button></div>
        <div className="politics-source-note"><strong>{group.unit} · {group.kindLabel}</strong><p>{group.studyNotice}</p><p>{group.dailySelftest ? `Day${group.day} · 本组 ${group.stems.length} 个小题 · 参考答案待补` : <>参考《{group.answerDocumentLabel || '技巧班课后作业答案'}》PDF 第 {group.answerPageRange || group.answerPdfPage} 页 · 本组 {group.stems.length} 个小题</>}</p><button className="ghost-button" onClick={() => setReveal(value => !value)}>{reveal ? '收起原题' : group.bookSelftest ? '查看本组自测原题' : '查看本组作业原题'}</button></div>
      </div>
      {reveal ? <div className="evidence-section lecture-proof"><div className="lecture-proof-heading"><strong>{group.lectureEvidence.title}</strong><p>原页题号保留在图片中，点击放大核对。</p></div><button className="lecture-proof-image" onClick={() => setShowLectureEvidence(true)} aria-label={`放大查看${group.lectureEvidence.title}`}><img src={assetPath(group.lectureEvidence.image)} alt={group.lectureEvidence.title} /><span><Icon name="eye" size={16} />放大查看</span></button></div> : null}
    </div>
  </aside>
  return <aside className={`evidence-panel ${mobileEvidence ? 'mobile-visible' : ''} ${evidenceCollapsed ? 'is-collapsed' : ''}`}>
    <div className="evidence-rail"><button className="evidence-toggle" onClick={() => setEvidenceCollapsed(false)} aria-label="展开讲义栏"><Icon name="left" size={17} /></button><span className="evidence-rail-label">手册依据</span></div>
    <div className="evidence-panel-content">
      <div className="evidence-section"><div className="evidence-title"><span className="evidence-icon"><Icon name="file" size={18} /></span><div><h2>手册依据</h2><p>{group.originalMatching ? group.lectureEvidence.pageLabel : '书内第 3—4 页 · PDF 第 7—8 页'}</p></div><button className="evidence-toggle desktop-evidence-toggle" onClick={() => setEvidenceCollapsed(true)} aria-label="收起讲义栏"><Icon name="right" size={17} /></button><button className="panel-close mobile-panel-close" onClick={() => setMobileEvidence(false)} aria-label="关闭讲义"><Icon name="close" size={16} /></button></div>
      <div className="politics-source-note"><strong>{group.originalMatching ? `${group.unit} · ${group.sourceRange}` : '专题一 · 13 项考点'}</strong><p>{group.originalMatching ? (group.pendingAnswers ? '原书连线题的题干与选项已按原顺序录入。A、B…依次对应原①、②…；未填写参考答案，当前只保存选择。' : `A、B…依次对应原①、②…；已按《自测答案》第 ${group.answerPdfPage} 页核对，提交后显示对错和参考选项。`) : '题目由手册表格改编。先独立匹配，提交后核对；每题选项独立，可以重复使用。'}</p><p>{group.originalMatching ? `原第 ${group.sourceQuestion} 大题 · ${group.stems.length} 个小题 · ${group.pendingAnswers ? '待补答案' : '已配参考答案'}` : '正向匹配 → 反向匹配 → 易混辨析'}</p><button className="ghost-button" onClick={() => setReveal((value) => !value)}>{reveal ? '收起原文' : group.originalMatching ? '查看连线原题' : submitted ? '查看原文依据' : '提前查看原文（含答案）'}</button></div></div>
      {reveal ? <div className="evidence-section lecture-proof"><div className="lecture-proof-heading"><strong>{group.lectureEvidence.title}</strong><p>{group.originalMatching ? '仅显示本组连线原题，点击放大核对。' : '仅显示专题一对应内容，点击放大。'}</p></div><button className="lecture-proof-image" onClick={() => setShowLectureEvidence(true)} aria-label={`放大查看${group.lectureEvidence.title}`}><img src={assetPath(group.lectureEvidence.image)} alt={group.lectureEvidence.title} /><span><Icon name="eye" size={16} />放大查看</span></button></div> : null}
    </div>
  </aside>
}

export function EvidencePanel({ subject, content, group, page, sourceName, submitted, setShowSource, setShowLectureEvidence, mobileEvidence, setMobileEvidence, evidenceCollapsed, setEvidenceCollapsed }) {
  if (subject === 'politics') return <PoliticsEvidence {...{ group, submitted, mobileEvidence, evidenceCollapsed, setEvidenceCollapsed, setMobileEvidence, setShowLectureEvidence }} />
  const lectureItems = group.lectureIds.map((id) => content.lectures.find((lecture) => lecture.id === id)).filter(Boolean)
  const collectionTitle = group.supplementOnly ? group.lectureEvidence?.sourceFile : content.meta.lectureCollectionTitle
  const lectureDescription = collectionTitle ?? (lectureItems.length ? `已关联 ${lectureItems.length} 份讲义` : '按章节关联讲义')
  const supplementDescription = group.questionAuthor
    ? '按考点归入现有章节 · 答案沿用原稿'
    : ['按考点归入讲义', group.supplementNotice ?? '答案尚未逐项复核'].filter(Boolean).join('；')
  const currentEvidence = group.lectureEvidence
  const evidencePages = group.lectureEvidencePages?.length ? group.lectureEvidencePages : (currentEvidence ? [currentEvidence] : [])
  const currentEvidenceLocation = currentEvidence?.pageLabel || (typeof currentEvidence?.page === 'number' ? `对应第 ${currentEvidence.page} 页` : (currentEvidence?.page ? `对应${currentEvidence.page}` : '已关联讲义'))
  return (
    <aside className={`evidence-panel ${mobileEvidence ? 'mobile-visible' : ''} ${evidenceCollapsed ? 'is-collapsed' : ''}`}>
      <div className="evidence-rail">
        <button className="evidence-toggle" onClick={() => setEvidenceCollapsed(false)} aria-label="展开讲义栏" aria-expanded="false" title="展开讲义栏"><Icon name="left" size={17} /></button>
        <span className="evidence-rail-icon"><Icon name="file" size={18} /></span>
        <span className="evidence-rail-label">讲义</span>
      </div>
      <div className="evidence-panel-content">
      <div className="evidence-section evidence-section-top"><div className="evidence-title"><span className="evidence-icon"><Icon name={group.supplement ? 'file' : 'check'} size={18} /></span><div><h2>{group.supplement && !currentEvidence ? '章节定位' : '讲义依据'}</h2><p>{group.supplement ? supplementDescription : lectureDescription}</p></div>{group.supplement ? null : <span className="verified-dot"><Icon name="check" size={13} /></span>}<button className="evidence-toggle desktop-evidence-toggle" onClick={() => setEvidenceCollapsed(true)} aria-label="收起讲义栏" aria-expanded="true" title="收起讲义栏"><Icon name="right" size={17} /></button><button className="panel-close mobile-panel-close" onClick={() => setMobileEvidence(false)} aria-label="关闭讲义"><Icon name="chevron" size={16} /></button></div>
        {lectureItems.slice(0, 4).map((lecture) => {
          const location = currentEvidence?.lectureId === lecture.id ? currentEvidenceLocation : (collectionTitle ? null : `共 ${lecture.pageCount} 页`)
          return <div className="lecture-item" key={lecture.id}><Icon name="file" size={18} /><div><strong>{lecture.title}</strong><span>第 {lecture.number} 讲{location ? ` · ${location}` : ''}</span></div><span className="relevance">对应</span></div>
        })}
        {collectionTitle ? null : <div className="all-lectures">查看全部 {content.meta.lectureCount} 份讲义 <Icon name="right" size={15} /></div>}
      </div>
      {group.lectureEvidenceNotice ? <p className="lecture-evidence-notice">{group.lectureEvidenceNotice}</p> : null}
      {group.lectureSummary?.length ? <div className="evidence-section lecture-summary"><div className="lecture-summary-heading"><span>讲义要点</span><strong>{group.title}</strong></div><ul>{group.lectureSummary.map((item, index) => <li key={index}>{item}</li>)}</ul></div> : null}
      {evidencePages.map((evidence) => <div className="evidence-section lecture-proof" key={evidence.image}><div className="lecture-proof-heading"><span>{evidence.questionNumbers?.length ? `第 ${evidence.questionNumbers.join('、')} 题对应讲义` : '对应讲义页'}{evidence.optionKeys?.length ? ` · 选项 ${evidence.optionKeys.join('、')}` : ''}</span><strong>{evidence.title}</strong><p>{evidence.knowledgePoints?.length ? `${evidence.knowledgePoints.join('；')}。点击图片放大查看。` : '本题组对应的讲义原页，可点击图片放大查看。'}</p></div><button className="lecture-proof-image" onClick={() => setShowLectureEvidence(evidence)} aria-label={`放大查看${evidence.title}`}><img src={assetPath(evidence.image)} alt={`${evidence.title}原页`} loading="lazy" /><span><Icon name="eye" size={16} />点击放大查看讲义原页</span></button></div>)}
      {page?.image ? <div className="source-thumb"><img src={assetPath(page.image)} alt={`题库原题第 ${group.page} 页`} /><button onClick={() => setShowSource(true)}><Icon name="eye" size={16} /></button></div> : null}
      </div>
    </aside>
  )
}

export function EmptyEvidence({ subjectConfig, evidenceCollapsed, setEvidenceCollapsed }) {
  return <aside className={`evidence-panel empty-evidence ${evidenceCollapsed ? 'is-collapsed' : ''}`}><div className="evidence-rail"><button className="evidence-toggle" onClick={() => setEvidenceCollapsed(false)} aria-label="展开讲义栏" aria-expanded="false" title="展开讲义栏"><Icon name="left" size={17} /></button><span className="evidence-rail-icon"><Icon name="file" size={18} /></span><span className="evidence-rail-label">讲义</span></div><div className="evidence-panel-content"><div className="evidence-section"><div className="evidence-title"><span className="evidence-icon"><Icon name="file" size={18} /></span><div><h2>暂无讲义匹配</h2><p>当前筛选没有题组</p></div><button className="evidence-toggle desktop-evidence-toggle" onClick={() => setEvidenceCollapsed(true)} aria-label="收起讲义栏" aria-expanded="true" title="收起讲义栏"><Icon name="right" size={17} /></button></div><div className="empty-evidence-body">切换章节或清除筛选后，这里会显示对应的{subjectConfig.label}讲义依据。</div></div></div></aside>
}
