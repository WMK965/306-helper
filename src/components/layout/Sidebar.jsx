import { Icon } from '../Icon.jsx'
import { SUBJECT_OPTIONS, TOPIC_ICONS } from '../../lib/study-constants.js'

export function Sidebar({
  subject,
  subjectConfig,
  subjectMenuOpen,
  setSubjectMenuOpen,
  subjectPickerRef,
  subjectTriggerRef,
  subjectMenuRef,
  longPressKey,
  longPressHandlers,
  onChooseSubject,
  onSubjectTriggerKeyDown,
  onSubjectMenuKeyDown,
  sidebarCollapsed,
  onToggleSidebar,
  chapterTree,
  topic,
  chapterId,
  onSelectTopic,
  onSelectChapter,
  notebookName,
  favoritesOnly,
  onToggleFavoriteNotebook,
  currentFavoriteCount,
  counts,
  favoriteCounts,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-heading">
        <div className={`sidebar-subject-picker ${subjectMenuOpen ? 'is-open' : ''}`} ref={subjectPickerRef}>
          <button
            ref={subjectTriggerRef}
            type="button"
            className={`sidebar-subject-trigger ${longPressKey === 'subject' ? 'is-long-pressing' : ''}`}
            aria-haspopup="listbox"
            aria-expanded={subjectMenuOpen}
            aria-label={`当前科目：${subjectConfig.label}。点击切换科目，长按 1 秒重做本学科题目`}
            title="点击切换科目；长按 1 秒重做本学科题目"
            data-long-press-key="subject"
            data-redo-scope="subject"
            {...longPressHandlers}
            onClick={() => setSubjectMenuOpen((value) => !value)}
            onKeyDown={onSubjectTriggerKeyDown}
          >
            <span>{subjectConfig.label}</span>
            <Icon name="chevron" size={15} />
          </button>
          {subjectMenuOpen && <div ref={subjectMenuRef} className="sidebar-subject-menu" role="listbox" aria-label="选择科目" onKeyDown={onSubjectMenuKeyDown}>
            {SUBJECT_OPTIONS.map(([key, item]) => <button key={key} type="button" role="option" tabIndex={-1} aria-selected={subject === key} className={subject === key ? 'active' : ''} onClick={() => onChooseSubject(key)}><span>{item.label}</span>{subject === key ? <Icon name="check" size={15} /> : null}</button>)}
          </div>}
        </div>
        <button className="sidebar-toggle" onClick={onToggleSidebar} aria-label={sidebarCollapsed ? '展开章节目录' : '收起章节目录'}><Icon name={sidebarCollapsed ? 'right' : 'left'} size={17} /></button>
      </div>
      <nav className="topic-nav">
        <button className={`favorite-notebook-link ${favoritesOnly ? 'active' : ''}`} onClick={onToggleFavoriteNotebook} aria-pressed={favoritesOnly} title={`${notebookName}，共 ${currentFavoriteCount} 个题组`}>
          <span className="topic-icon"><Icon name={favoritesOnly ? 'bookmarkFill' : 'bookmark'} size={21} /></span><span>{notebookName}</span><em>{currentFavoriteCount}</em>
        </button>
        <div className="topic-nav-label">系统 / 讲义章节</div>
        {chapterTree.map(({ topic: system, chapters }) => (
          <div className="topic-tree" key={system}>
            <button className={`topic-link ${topic === system && !chapterId ? 'active' : ''} ${longPressKey === 'topic:' + system ? 'is-long-pressing' : ''}`} title={`${system} · 点击跳转；长按 1 秒重做本系统题目`} data-long-press-key={'topic:' + system} data-redo-scope="topic" data-redo-value={system} {...longPressHandlers} onClick={() => onSelectTopic(system)} aria-expanded={topic === system}>
              <span className="topic-icon"><Icon name={TOPIC_ICONS[system]} size={22} /></span><span>{system}</span><span className="topic-counts"><em>{counts[system] || 0}</em>{favoriteCounts.byTopic[system] ? <small title={`${favoriteCounts.byTopic[system]} 个收藏题组`}><Icon name="bookmarkFill" size={10} />{favoriteCounts.byTopic[system]}</small> : null}</span>
            </button>
            {topic === system && chapters.length > 0 && <div className="chapter-nav" aria-label={`${system}讲义章节`}>
              {chapters.map((chapter) => <button key={chapter.id} className={`chapter-link ${chapterId === chapter.id ? 'active' : ''} ${longPressKey === 'chapter:' + chapter.id ? 'is-long-pressing' : ''}`} data-long-press-key={'chapter:' + chapter.id} data-redo-scope="chapter" data-redo-value={chapter.id} {...longPressHandlers} onClick={() => onSelectChapter(chapter.id)} title={`跳转到${chapter.title}首题；长按 1 秒重做本章节`} aria-label={`跳转到${chapter.title}首题；长按1秒重做本章节`}><span className="chapter-marker" /><span title={chapter.title}>{chapter.title}</span><em>{chapter.stemCount}</em></button>)}
            </div>}
          </div>
        ))}
      </nav>
    </aside>
  )
}
