import { useEffect, useMemo, useState } from 'react'

const AUTO_EXCLUDE_OPTIONS_KEY = 'study-auto-exclude-options-v1'

function readAutoExcludeOptions() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(AUTO_EXCLUDE_OPTIONS_KEY) === 'true'
  } catch {
    return false
  }
}

function unique(values) {
  return [...new Set(values)]
}

export function OptionBank({ group, submitted, selections }) {
  const [crossedOptions, setCrossedOptions] = useState(() => new Set())
  const [autoExclude, setAutoExclude] = useState(readAutoExcludeOptions)
  const autoCrossedKeys = useMemo(() => new Set(
    Object.values(selections || {}).flatMap((value) => Array.isArray(value) ? value.map(String) : []),
  ), [selections])
  const categories = unique(group.options.map((option) => option.category).filter(Boolean))
  const sections = group.optionBankSections?.length
    ? group.optionBankSections.map((section) => ({ title: section.title, options: section.keys.map((key) => group.options.find((option) => option.key === key)).filter(Boolean) }))
    : categories.map((category) => ({ title: category, options: group.options.filter((option) => option.category === category) }))
  const categorized = sections.length > 0

  useEffect(() => {
    setCrossedOptions(new Set())
  }, [group.id, submitted])

  function toggleOption(key) {
    setCrossedOptions((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function toggleAutoExclude(event) {
    const next = event.target.checked
    setAutoExclude(next)
    try {
      window.localStorage.setItem(AUTO_EXCLUDE_OPTIONS_KEY, String(next))
    } catch {
      // The preference still applies to this page when storage is unavailable.
    }
  }

  function renderOption(option) {
    const crossedOut = crossedOptions.has(option.key) || (autoExclude && !submitted && autoCrossedKeys.has(option.key))
    return <button type="button" className={`shared-option ${crossedOut ? 'is-crossed-out' : ''}`} key={option.key} aria-pressed={crossedOut} title={crossedOut ? '取消划掉这个选项' : '划掉这个选项'} onClick={() => toggleOption(option.key)}><b>{option.displayKey || option.key}</b><span>{option.label}</span></button>
  }

  return (
    <aside className={`option-bank option-rail ${categorized ? 'categorized-option-bank' : ''}`}>
      <div className="section-label"><span>{group.sharedStem ? '各题选项' : '共用选项'}</span><span className="option-bank-meta"><label className="auto-exclude-toggle" title="勾选后，选择答案时自动划掉对应选项"><input type="checkbox" checked={autoExclude} onChange={toggleAutoExclude} aria-label="自动排除已选选项" /><span>自动排除</span></label><em>{group.kindLabel}</em></span></div>
      {categorized ? <div className="option-category-list">{sections.map((section) => <section className="option-category" key={section.title}><h3>{section.title}</h3><div className="option-grid">{section.options.map(renderOption)}</div></section>)}</div> : <div className="option-grid">{group.options.map(renderOption)}</div>}
    </aside>
  )
}
