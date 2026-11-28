import { AdaptiveAnswerLayout, BalancedAnswerChoices } from '../../AdaptiveStudyGrid.jsx'
import { sourceStemNumber } from '../../politics-answers.js'
import { assetPath } from '../../asset-path.js'
import { Icon } from '../Icon.jsx'
import { answerLetters, answerValues, isFillStem, isMultiStem, isRankingStem, isUnresolvedStem, stemIsCorrect, unique } from '../../lib/study-answers.js'

export function QuestionList({ subject, group, selections, submitted, onSelect, onFill, activeStemIndex }) {
  const rows = <div className="stem-list">{group.stems.map((stem, index) => <StemRow key={`${subject}-${group.id}-${index}`} group={group} stem={stem} index={index} selection={selections[index] || []} submitted={submitted} onSelect={onSelect} onFill={onFill} active={activeStemIndex === index} />)}</div>
  if (group.answerLayout === 'rows' || !group.options.some((option) => option.category) || !group.stems.some((stem) => stem.optionCategory)) return rows
  const sizes = new Map()
  for (const option of group.options) sizes.set(option.category, (sizes.get(option.category) || 0) + 1)
  const minTableWidth = Math.max(480, 328 + Math.max(...sizes.values()) * 35)
  return <AdaptiveAnswerLayout minTableWidth={minTableWidth} table={<CategorizedAnswerTable group={group} selections={selections} submitted={submitted} onSelect={onSelect} activeStemIndex={activeStemIndex} />}>{rows}</AdaptiveAnswerLayout>
}

function CategorizedAnswerTable({ group, selections, submitted, onSelect, activeStemIndex }) {
  const categories = unique(group.stems.map((stem) => stem.optionCategory).filter(Boolean))

  return (
    <div className="categorized-answer-tables">
      {categories.map((category) => {
        const options = group.options.filter((option) => option.category === category)
        const rows = group.stems.map((stem, index) => ({ stem, index })).filter(({ stem }) => stem.optionCategory === category)
        return (
          <section className="answer-table-section" key={category}>
            <div className="answer-table-title"><strong>{category}</strong><span>{rows.length} 个{group.sharedStem ? '小题' : '题干'} · {options.length} 个{group.sharedStem ? '选项' : '共用选项'}</span></div>
            <div className="answer-table-scroll">
              <table className="answer-table">
                <thead>
                  <tr>
                    <th className="answer-table-number">题号</th>
                    <th className="answer-table-stem">题干</th>
                    {options.map((option) => <th key={option.key} className="answer-table-option" title={option.label}>{option.displayKey || option.key}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ stem, index }) => <CategorizedAnswerRow key={index} group={group} stem={stem} index={index} options={options} selection={selections[index] || []} submitted={submitted} onSelect={onSelect} active={activeStemIndex === index} />)}
                </tbody>
              </table>
            </div>
          </section>
        )
      })}
    </div>
  )
}

function CategorizedAnswerRow({ group, stem, index, options, selection, submitted, onSelect, active }) {
  const answer = answerLetters(stem)
  const multi = isMultiStem(group, stem)
  const unresolved = isUnresolvedStem(stem)
  const correct = submitted && !unresolved && stemIsCorrect(selection, stem)
  const missed = submitted && !unresolved && answer.some((item) => !selection.includes(item))
  const answerDisplay = stem.answerDisplay || answer.map((item) => group.options.find((option) => option.key === item)?.displayKey || item).join('、')
  const unresolvedLabel = stem.answerState === '待补答案' ? '待补答案' : (stem.answerState === '暂无参考答案' ? '暂无答案' : '待核对')
  const unresolvedResult = stem.answerState === '待补答案' ? '已保存作答 · 待补答案，不计对错' : (stem.answerState === '暂无参考答案' ? '暂无参考答案：暂不自动判分' : '原题页核对：暂不自动判分')

  return (
    <>
      <tr data-stem-index={index} data-keyboard-active={active} tabIndex={0} aria-label={`小题 ${index + 1}`} className={`answer-table-row ${submitted && !unresolved ? (correct ? 'is-correct' : 'is-wrong') : ''}`}>
        <th scope="row" className="answer-table-number"><span>{String(sourceStemNumber(group, stem, index)).padStart(2, '0')}</span></th>
        <td className="answer-table-stem"><div className="answer-table-stem-copy">{stem.image && <img src={assetPath(stem.image)} alt={stem.imageAlt || '题干图片'} />}{stem.text && <p>{stem.text}</p>}<span className={`answer-mode ${(multi || stem.answerMode === '排序') ? 'is-multi' : ''}`}>{unresolved ? unresolvedLabel : (stem.answerMode === '排序' ? '排序' : (multi ? '多选' : stem.answerMode === '判断' ? '判断' : '单选'))}</span></div></td>
        {options.map((option) => {
          const item = option.key
          const label = option.displayKey || item
          const active = selection.includes(item)
          const isAnswer = submitted && !unresolved && answer.includes(item)
          const isMissed = submitted && isAnswer && !active
          const isWrong = submitted && !unresolved && active && !isAnswer
          const stateLabel = isMissed ? '，漏选' : (isWrong ? '，错选' : '')
          return <td key={item} className="answer-table-cell"><button type="button" data-option-label={label} aria-pressed={active} aria-label={`${String(sourceStemNumber(group, stem, index)).padStart(2, '0')}题，选项 ${label}${stateLabel}`} className={`answer-chip ${active ? 'active' : ''} ${isAnswer ? 'answer' : ''} ${isMissed ? 'missed' : ''} ${isWrong ? 'wrong' : ''}`} onClick={() => onSelect(index, item)} disabled={submitted}>{label}</button></td>
        })}
      </tr>
      {submitted && <tr className={`answer-table-result-row ${unresolved ? 'pending' : (correct ? 'ok' : 'bad')}`}><td colSpan={options.length + 2}><span><Icon name={unresolved ? 'file' : (correct ? 'check' : 'alert')} size={15} />{unresolved ? unresolvedResult : (correct ? '正确' : `${group.answerSourceLabel || '讲义答案'}：${answerDisplay}`)}{missed && <span className="missed-legend">橙色 = 漏选</span>}</span></td></tr>}
      {submitted && (stem.explanation || stem.knowledgeConnections?.length) ? <tr className="answer-table-study-row"><td colSpan={options.length + 2}><QuestionStudyNotes stem={stem} /></td></tr> : null}
    </>
  )
}

function StemRow({ group, stem, index, selection, submitted, onSelect, onFill, active: keyboardActive }) {
  const answer = isFillStem(stem) ? answerValues(stem) : answerLetters(stem)
  const multi = isMultiStem(group, stem)
  const ordered = isRankingStem(stem)
  const fill = isFillStem(stem)
  const selfReview = stem.answerMode === '自评'
  const unresolved = isUnresolvedStem(stem)
  const correct = submitted && !unresolved && stemIsCorrect(selection, stem)
  const wrong = submitted && !unresolved && !correct
  const missed = !fill && submitted && !unresolved && answer.some((item) => !selection.includes(item))
  const choiceOptions = group.options.length
    ? group.options.filter((option) => !stem.optionCategory || option.category === stem.optionCategory)
    : answer.map((item) => ({ key: item, displayKey: item }))
  const choiceCategories = unique(choiceOptions.map((option) => option.category).filter(Boolean))
  const fullTextOptions = group.supplementOnly && group.showOptionText
  const compact = !fullTextOptions && !stem.image && !fill && !selfReview && !choiceCategories.length
  const keys = choiceOptions.map((option) => option.key)
  const answerDisplay = stem.answerDisplay || answer.map((item) => group.options.find((option) => option.key === item)?.displayKey || item).join('、')
  const unresolvedLabel = stem.answerState === '待补答案' ? '待补答案' : (stem.answerState === '暂无参考答案' ? '暂无答案' : '待核对')
  const unresolvedResult = stem.answerState === '待补答案' ? '已保存作答 · 待补答案，不计对错' : (stem.answerState === '暂无参考答案' ? '暂无参考答案：暂不自动判分' : '原题页核对：暂不自动判分')
  const renderChoiceButton = (option) => {
    const item = option.key
    const label = option.displayKey || item
    const active = selection.includes(item)
    const isAnswer = submitted && !unresolved && answer.includes(item)
    const isMissed = submitted && isAnswer && !active
    const order = ordered && active ? selection.indexOf(item) + 1 : null
    const isWrong = submitted && !unresolved && active && !isAnswer
    const stateLabel = isMissed ? '，漏选' : (isWrong ? '，错选' : '')
    return <button key={item} data-option-label={label} aria-pressed={active} aria-label={`选项 ${label}${group.judgement || group.showOptionText ? ` ${option.label}` : ''}${stateLabel}`} className={`answer-chip ${group.showOptionText ? 'labeled-option' : ''} ${group.judgement ? 'judgement-chip' : ''} ${active ? 'active' : ''} ${isAnswer ? 'answer' : ''} ${isMissed ? 'missed' : ''} ${isWrong ? 'wrong' : ''}`} onClick={() => onSelect(index, item)} disabled={submitted}>{group.showOptionText ? <><b>{label}</b><span>{option.label}</span></> : group.judgement ? `${label} · ${option.label}` : label}{order && <sup className="rank-order">{order}</sup>}</button>
  }
  return (
    <div data-stem-index={index} data-keyboard-active={keyboardActive} tabIndex={0} aria-label={`小题 ${index + 1}`} className={`stem-row ${fullTextOptions ? 'test-text-stem' : ''} ${compact ? 'compact-stem' : ''} ${fill || selfReview ? 'written-stem' : ''} ${stem.image ? 'image-stem' : ''} ${group.dailySelftest ? 'daily-fill-stem' : ''} ${choiceCategories.length ? 'has-choice-categories' : ''} ${submitted && !unresolved ? (correct ? 'is-correct' : 'is-wrong') : ''}`}>
      <div className="stem-main"><span className="stem-number">{String(sourceStemNumber(group, stem, index)).padStart(2, '0')}</span><div className="stem-copy">{stem.image && <figure className="stem-figure"><img src={assetPath(stem.image)} alt={stem.imageAlt || '心电图题干'} /></figure>}{group.dailySelftest && stem.image ? <details className="daily-prompt-zoom"><summary>放大题干（可左右滑动）</summary><div><img src={assetPath(stem.image)} alt={stem.imageAlt || '填空题原文'} loading="lazy" /></div></details> : null}{stem.sharedText ? <div className="shared-stem-box"><strong>病例资料</strong><p>{stem.sharedText}</p></div> : null}{stem.text ? <div className="stem-heading"><p>{stem.text}</p><span className={`answer-mode ${(multi || fill) ? 'is-multi' : ''}`}>{selfReview ? '自评' : unresolved ? unresolvedLabel : (fill ? '填空' : (ordered ? '排序' : (multi ? '多选' : stem.answerMode === '判断' ? '判断' : '单选')))}</span></div> : <div className="stem-image-heading"><span className={`answer-mode ${(multi || fill) ? 'is-multi' : ''}`}>{selfReview ? '自评' : unresolved ? unresolvedLabel : (fill ? '填空' : (ordered ? '排序' : (multi ? '多选' : stem.answerMode === '判断' ? '判断' : '单选')))}</span></div>}</div></div>
      {selfReview ? <div className="review-draft"><label>我的思路<textarea aria-label={`小题${index + 1}作答草稿`} value={selection[0] || ''} onChange={event => onFill(index, 0, event.target.value)} disabled={submitted} placeholder="先写自己的思路或在纸上画图后记下说明，再保存查看参考要点…" rows={5} /></label><small>草稿自动保存在当前浏览器；本题不自动判分。</small></div> : fill
        ? <div className="fill-answers">{answer.map((_, blankIndex) => <label key={blankIndex}>{group.dailySelftest ? <span>空{blankIndex + 1}</span> : null}<input placeholder={group.dailySelftest ? `第${blankIndex + 1}空` : undefined} value={selection[blankIndex] || ''} onChange={(event) => onFill(index, blankIndex, event.target.value)} disabled={submitted} inputMode={stem.inputMode || 'text'} aria-label={`${stem.text}第${blankIndex + 1}空${stem.blankLabels?.[blankIndex] ? `，${stem.blankLabels[blankIndex]}` : ''}`} /></label>)}</div>
        : (choiceCategories.length
          ? <div className={`answer-choice-category-list ${group.stackedOptionCategories ? 'stacked-choice-categories' : ''} ${group.showOptionText ? 'text-option-categories' : ''}`}>{choiceCategories.map((category) => {
            const options = choiceOptions.filter((option) => option.category === category)
            return <div className={`answer-choice-category ${options.length > 10 ? 'wide-choice-category' : ''}`} style={{ '--category-count': options.length }} key={category}>
              <span>{category}</span>
              {group.showOptionText ? <div className="labeled-category-choices">{options.map(renderChoiceButton)}</div> : <BalancedAnswerChoices count={options.length} className="category-choices">{options.map(renderChoiceButton)}</BalancedAnswerChoices>}
            </div>
          })}</div>
          : fullTextOptions
            ? <div className="test-text-options">{choiceOptions.map(renderChoiceButton)}</div>
            : <BalancedAnswerChoices count={choiceOptions.length} judgement={group.judgement}>{choiceOptions.map(renderChoiceButton)}</BalancedAnswerChoices>)}
      {submitted && <div className={`result-line ${unresolved ? 'pending' : (correct ? 'ok' : 'bad')}`}><Icon name={unresolved ? 'file' : (correct ? 'check' : 'alert')} size={15} />{selfReview ? '草稿已保存 · 对照下方参考要点自评' : unresolved ? unresolvedResult : (correct ? '正确' : `${group.answerSourceLabel || '讲义答案'}：${answerDisplay}`)}{missed && <span className="missed-legend">橙色 = 漏选</span>}</div>}
      {submitted ? <QuestionStudyNotes stem={stem} /> : null}
    </div>
  )
}

function QuestionStudyNotes({ stem }) {
  const connections = stem.knowledgeConnections || []
  const references = stem.explanationReferences || []
  if (!stem.explanation && !connections.length) return null
  return <section className="question-study-notes" aria-label="解析与知识点串联">
    {stem.explanation ? <div className="question-explanation"><h3>{stem.explanationHeading || '解析'}</h3><p>{stem.explanation}</p></div> : null}
    {connections.length ? <div className="question-connections"><h3>知识点串联</h3><ul>{connections.map((connection, index) => <li key={index}>{connection}</li>)}</ul></div> : null}
    {references.length ? <div className="question-connections"><h3>核对依据</h3><ul>{references.map((reference) => <li key={reference.url}><a href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title}</a></li>)}</ul></div> : null}
  </section>
}
