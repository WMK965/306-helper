import { AdaptiveStudyGrid } from '../../AdaptiveStudyGrid.jsx'
import { QuestionList } from '../questions/QuestionContent.jsx'
import { OptionBank } from '../questions/OptionBank.jsx'
import { Icon } from '../Icon.jsx'
import { GroupJump } from '../ui/GroupJump.jsx'
import { StudyProgress } from '../ui/StudyProgress.jsx'
import { TestSourceFilter } from '../ui/TestSourceFilter.jsx'
import { testSourceCategory } from '../../lib/study-data.js'
import { isUnresolvedStem, stemIsCorrect } from '../../lib/study-answers.js'

export function MainPane({
  progress,
  testPaper,
  onExitTest,
  viewMode,
  subject,
  sidebarCollapsed,
  onToggleSidebar,
  testSources,
  mobileEvidence,
  onToggleMobileEvidence,
  list,
  favoritesOnly,
  notebookName,
  onShowAllGroupsInChapter,
  onResetFilters,
  group,
  groupIndex,
  currentChapter,
  groupNotice,
  favorite,
  onToggleFavorite,
  note,
  answers,
  navigation,
}) {
  const total = list.groups.length

  return (
    <main className="main-content">
      <StudyProgress current={progress.current} total={progress.total} />
      {testPaper && <div className="test-paper-bar"><button onClick={onExitTest}>← 全部测试</button><span>{testPaper.title} · {testPaper.stemCount} 个小题</span><span>与原题库共用作答记录</span></div>}
      <div id="study-chapter-controls">
        <div className="mobile-topic-row">
          <button className="text-button directory-button" onClick={onToggleSidebar}><Icon name={sidebarCollapsed ? 'right' : 'left'} size={16} />{sidebarCollapsed ? '章节' : '收起目录'}</button>
          {viewMode === 'tests' && <TestSourceFilter key={subject} categories={testSources.categories} selected={testSources.selected} onChange={testSources.onChange} />}
          <button className="text-button" onClick={onToggleMobileEvidence}>{mobileEvidence ? '隐藏讲义' : '显示讲义'} <Icon name="file" size={16} /></button>
        </div>
      </div>
      {!total && <div className="empty-state"><div className="empty-state-icon"><Icon name={favoritesOnly ? 'bookmark' : 'search'} size={22} /></div><h1>{favoritesOnly ? `${notebookName}暂无题组` : '当前筛选下没有题组'}</h1><p>{favoritesOnly ? '点击题组右上角的“收藏”后，它会自动进入当前科目与章节的收藏本。' : '请尝试清除搜索词、切换章节或选择其他题型。'}</p><button className="primary-button" onClick={favoritesOnly ? onShowAllGroupsInChapter : onResetFilters}>{favoritesOnly ? '返回本章全部题组' : '显示全部题库'} <Icon name="arrow" size={17} /></button></div>}
      {total > 0 && <div className={`study-content ${group.originalMatching ? 'original-matching' : ''}`} data-study-content>
        {favoritesOnly && <div className="favorite-notebook-banner"><span className="favorite-notebook-icon"><Icon name="bookmarkFill" size={18} /></span><div><strong>{notebookName}</strong><small>正在复习已收藏题组 · 共 {total} 组</small></div><button onClick={onShowAllGroupsInChapter}>退出收藏本</button></div>}
        <div className="breadcrumb"><span>{group.topic || '综合'}</span>{currentChapter ? <><Icon name="chevron" size={13} /><span>{currentChapter.title}</span></> : null}<Icon name="chevron" size={13} /><span>{viewMode === 'tests' ? testSourceCategory(group) || '补充练习' : group.questionAuthor ? group.kindLabel : group.supplement ? '教师补充' : group.kindLabel}</span>{group.hideSource ? null : <><Icon name="chevron" size={13} /><strong>原题第 {group.page} 页</strong></>}</div>
        <div className="content-heading">
          <div><h1>{group.title || '题库原题'}</h1>{groupNotice && <p>{groupNotice}</p>}</div>
          <div className="heading-actions">{viewMode === 'tests' && <TestSourceFilter key={subject} categories={testSources.categories} selected={testSources.selected} onChange={testSources.onChange} />}<button className={`ghost-button ${favorite ? 'selected' : ''}`} onClick={onToggleFavorite} aria-pressed={favorite} title={`${favorite ? `从${group.topic}收藏本移除` : `收藏到${group.topic}收藏本`} · Option（⌥）收藏 / 取消收藏`}><Icon name={favorite ? 'bookmarkFill' : 'bookmark'} size={17} />{favorite ? '已收藏' : '收藏'}</button><button className="ghost-button" onClick={note.onToggle}><Icon name="note" size={17} />笔记</button></div>

        </div>

        {note.open && <div className="note-strip"><Icon name="note" size={17} /><input value={note.notes[note.storageId] || ''} onChange={(event) => note.onChange(event.target.value)} placeholder="写下你的易错点或记忆口诀…" /></div>}

        <AdaptiveStudyGrid group={group}>
          {group.options.length > 0 && !group.judgement && !group.showOptionText && <OptionBank group={group} submitted={answers.isSubmitted} selections={answers.selections} />}
          <div className="question-side">
            <section className="question-card" ref={answers.questionCardRef} onClickCapture={answers.onLockStem} onFocusCapture={answers.onLockStem}>
              <div className="question-card-top"><span className="question-type">{group.kindLabel}</span><span>题组 {groupIndex + 1} / {total}</span>{group.hideSource ? null : <span>来源页 {group.page}</span>}</div>
              {group.sharedStem ? <div className="shared-stem-panel"><strong>共用题干</strong><p>{group.sharedStem}</p><span>以下 {group.sharedQuestionCount || group.stems.length} 题共用此题干</span></div> : null}
              {group.promptContext ? <div className="shared-stem-panel question-prompt-context"><p>{group.promptContext}</p></div> : null}
              <QuestionList subject={subject} group={group} selections={answers.selections} submitted={answers.isSubmitted} onSelect={answers.onSelect} onFill={answers.onFill} activeStemIndex={answers.activeStemIndex} />
              <div className="question-card-bottom">
                {answers.isSubmitted ? <div className={`submit-summary ${answers.waitingForAnswers ? 'pending-answer-summary' : ''}`}><Icon name={answers.waitingForAnswers ? 'file' : 'check'} size={18} /><span>{group.selfReview ? '草稿已保存 · 请对照参考要点自评' : answers.waitingForAnswers ? '已保存作答 · 待补答案，暂不计分' : group.stems.every((stem) => stem.answerState === '暂无参考答案') ? '已提交 · 暂无参考答案，本题不计分' : `已提交 · ${group.stems.filter((stem, index) => !isUnresolvedStem(stem) && stemIsCorrect(answers.selections[index] || [], stem)).length} / ${group.stems.filter((stem) => !isUnresolvedStem(stem)).length} 个题干正确${group.stems.some(isUnresolvedStem) ? ` · ${group.stems.filter(isUnresolvedStem).length} 个待原题核对` : ''}`}</span></div> : <span className="hint-text">{group.selfReview ? '先写下思路，保存后展开参考要点；可随时继续修改草稿。' : answers.waitingForAnswers ? '答案待补；可先完成作答并保存，之后继续修改。' : '完成后按 Enter 或点击按钮提交；排序题按点击先后记录，填空题按空格顺序判分。'}</span>}
                <button className={`primary-button ${answers.isSubmitted ? 'redo-button' : ''}`} onClick={answers.isSubmitted ? answers.onRedo : answers.onSubmit}>{group.selfReview ? (answers.isSubmitted ? '继续修改草稿' : '保存并查看参考') : answers.waitingForAnswers ? (answers.isSubmitted ? '修改本组作答' : '保存本组作答') : (answers.isSubmitted ? '重新作答' : '提交本题组')}<Icon name={answers.isSubmitted ? 'right' : 'arrow'} size={17} /></button>
              </div>
            </section>

            <div className="bottom-nav"><button className="pager-button" onClick={navigation.onPrev} title="上一组（← / PageUp）"><Icon name="left" size={18} />上一组</button><GroupJump key={`${subject}-${groupIndex}-${total}`} current={groupIndex + 1} total={total} onJump={navigation.onJump} /><button className="pager-button" onClick={navigation.onNext} title="下一组（→ / PageDown）">下一组<Icon name="right" size={18} /></button></div>
          </div>
        </AdaptiveStudyGrid>
      </div>}
    </main>
  )
}
