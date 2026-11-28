import { Icon } from '../Icon.jsx'
import { FilterSelect } from '../ui/FilterSelect.jsx'
import { GlobalSearchPanel } from '../ui/GlobalSearchPanel.jsx'
import { TYPE_FILTER_OPTIONS } from '../../lib/study-constants.js'

export function Topbar({
  theme,
  onToggleTheme,
  searchExpanded,
  searchValue,
  isReferenceView,
  onSearchChange,
  onSearchFocus,
  onSearchKeyDown,
  onClearSearch,
  onToggleSearch,
  searchInputRef,
  searchToggleRef,
  topbarSearchRef,
  canGlobalSearch,
  globalSearchOpen,
  globalSearchQuery,
  globalSearchResults,
  globalSearchLoading,
  globalSearchError,
  onGlobalSearchSelect,
  testPaper,
  viewMode,
  isNumericView,
  onToggleReferenceMode,
  typeFilter,
  onTypeFilterChange,
  onModeChange,
}) {
  return (
    <div className="topbar-region">
      <header id="study-topbar" className="topbar">
        <div className={`topbar-lead ${searchExpanded ? 'search-open' : ''}`}>
          <div className="brand-lockup">
            <div className="brand-mark"><Icon name="book" size={23} stroke="white" /></div>
            <div className="brand-copy"><strong>306 临床医学综合能力</strong></div>
          </div>
          <div ref={topbarSearchRef} className={`topbar-search ${searchExpanded ? 'is-open' : ''}`}>
            <label className="search-box" id="study-search"><Icon name="search" size={18} /><input ref={searchInputRef} value={searchValue} onChange={(event) => onSearchChange(event.target.value)} onFocus={onSearchFocus} onKeyDown={onSearchKeyDown} placeholder={isReferenceView ? '搜索口诀 / 数字 / 疾病 / 知识点' : '搜索题目 / 关键词'} aria-label={isReferenceView ? '搜索速记与数字' : '搜索题目'} />{searchValue ? <button className="search-clear" aria-label="清空搜索" type="button" onClick={onClearSearch}>×</button> : <kbd>⌘ K</kbd>}</label>
            <button ref={searchToggleRef} type="button" className="icon-button topbar-search-toggle" aria-label={searchExpanded ? '关闭搜索' : '搜索'} aria-expanded={searchExpanded} aria-controls="study-search" onClick={onToggleSearch}><Icon name={searchExpanded ? 'close' : 'search'} size={18} /></button>
            {canGlobalSearch && globalSearchOpen && globalSearchQuery.length >= 2 && <GlobalSearchPanel query={globalSearchQuery} results={globalSearchResults} loading={globalSearchLoading} error={globalSearchError} onSelect={onGlobalSearchSelect} />}
          </div>
        </div>
        <div className={`top-actions ${searchExpanded ? 'search-hidden' : ''}`}>
          {isReferenceView && <button type="button" className="reference-mode-toggle" title={`切换到${isNumericView ? '口诀' : '数字'}模式`} onClick={onToggleReferenceMode}><span>{isNumericView ? '数字' : '口诀'}</span><Icon name="cycle" size={15} /></button>}
          <FilterSelect className="mode-picker" icon={null} ariaLabel="学习内容" value={testPaper ? 'test-paper' : viewMode} options={testPaper ? [{ value: 'questions', label: '题库' }, { value: 'test-paper', label: '全部测试' }] : [{ value: 'questions', label: '题库' }, { value: 'mnemonics', label: '速记' }, { value: 'numbers', label: '数字填空' }, { value: 'tests', label: '补充测试' }]} onChange={onModeChange} />
          {!isReferenceView && !isNumericView && <FilterSelect key="question-type" className="question-filter" icon="funnel" ariaLabel="筛选题型" value={typeFilter} options={TYPE_FILTER_OPTIONS} onChange={onTypeFilterChange} />}
          <button type="button" className="icon-button theme-toggle" aria-label={`切换为${theme === 'dark' ? '浅色' : '深色'}模式`} title={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'} onClick={onToggleTheme}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} /></button>
        </div>
      </header>
    </div>
  )
}
