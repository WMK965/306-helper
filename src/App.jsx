import { Icon } from './components/Icon.jsx'
import { MainPane } from './components/layout/MainPane.jsx'
import { Sidebar } from './components/layout/Sidebar.jsx'
import { Topbar } from './components/layout/Topbar.jsx'
import { EvidencePanel, EmptyEvidence } from './components/evidence/EvidencePanel.jsx'
import { LectureEvidenceModal, SourceModal } from './components/evidence/EvidenceModals.jsx'
import { RedoConfirmDialog } from './components/ui/RedoConfirmDialog.jsx'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MNEMONIC_SUBJECTS } from './mnemonic-search.js'
import './mnemonics.css'
import './supplement-tests.css'
import { questionBankUrl, scopeTestContent, studyViewUrl } from './supplement-tests.js'
import { lectureForStem } from './med-lecture-evidence.js'
import { migratePoliticsAnswers } from './politics-answers.js'
import { isMultiStem, isRankingStem, isUnresolvedStem, normalizeSelection, unique } from './lib/study-answers.js'
import { migrateJoinedCaseAnswers, migrateHemolysisLabAnswers } from './joined-case-answers.js'
import { combineSharedClinicalCases, migrateSharedClinicalCases } from './shared-clinical-cases.js'
import { organizeChapterPractice, originalQuestionsFirst } from './chapter-practice.js'
import { matchShortcut, optionShortcut, pageNavigationDirection, shortcutCharacter } from './keyboard-shortcuts.js'
import { fillNavigationTarget } from './fill-navigation.js'
import { useThemePreference } from './theme.js'
import { SUBJECTS } from './lib/study-constants.js'
import { useLongPress } from './hooks/useLongPress.js'
import { ALL_TEST_CATALOG, CONTENT_LOADERS, EASY_REVIEW_LOADERS, EMPTY_CONTENT, TEST_COLLECTIONS, XUECHENG_37_LOADERS, XUECHENG_37_TITLE, appendSupplement, loadJson, testSourceCategory } from './lib/study-data.js'
import { loadGlobalSearchIndex, searchGlobalCourse } from './lib/global-search.js'
import { groupAnswerStorageKey, groupStorageKey, lectureChapterTree, navigationLectureIds, omitStudyRecords, readFavorites, readLocalStorage, topicCounts } from './lib/study-navigation.js'

const NumericMemory = lazy(() => import('./NumericMemory.jsx'))
const MnemonicLibrary = lazy(() => import('./MnemonicLibrary.jsx'))

function App({ testPaper = null, onExitTest, onReturnToQuestions, initialView = 'questions' } = {}) {
  const [subject, setSubject] = useState(testPaper?.subject || 'med')
  const subjectConfig = SUBJECTS[subject] || SUBJECTS.med
  const [loadedContent, setLoadedContent] = useState(null)
  const loadedSubjectRef = useRef(null)
  const [loadError, setLoadError] = useState(null)
  const [storageReady, setStorageReady] = useState(false)
  const [viewMode, setViewMode] = useState(initialView)
  const [memoryKind, setMemoryKind] = useState('mnemonics')
  const [numericTargetId, setNumericTargetId] = useState('')
  const isReferenceView = viewMode === 'mnemonics' || viewMode === 'numbers'
  const isNumericView = viewMode === 'numbers' || (viewMode === 'mnemonics' && memoryKind === 'numbers')
  const content = useMemo(() => loadedContent && loadedSubjectRef.current === subject ? scopeTestContent(loadedContent, viewMode === 'tests' ? TEST_COLLECTIONS[subject] : testPaper) : EMPTY_CONTENT, [loadedContent, testPaper, subject, viewMode])
  const isLoadingContent = loadedContent === null || loadedSubjectRef.current !== subject
  const counts = useMemo(() => topicCounts(content.groups), [content])
  const chapterTree = useMemo(() => lectureChapterTree(content, subject), [content, subject])
  const [topic, setTopic] = useState(testPaper ? '全部' : SUBJECTS.med.defaultTopic)
  const [chapterId, setChapterId] = useState('')
  const [search, setSearch] = useState('')
  const navigationByView = useRef({})
  const [mnemonicSearch, setMnemonicSearch] = useState('')
  const [mnemonicSubject, setMnemonicSubject] = useState('all')
  const [mnemonicChapter, setMnemonicChapter] = useState('')
  const [mnemonicData, setMnemonicData] = useState(null)
  const [mnemonicLoadError, setMnemonicLoadError] = useState(false)
  const [mnemonicLoadAttempt, setMnemonicLoadAttempt] = useState(0)
  const [mnemonicFavorites, setMnemonicFavorites] = useState([])
  const searchInputRef = useRef(null)
  const searchToggleRef = useRef(null)
  const topbarSearchRef = useRef(null)
  const [globalSearchIndex, setGlobalSearchIndex] = useState(null)
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false)
  const [globalSearchError, setGlobalSearchError] = useState(false)
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const [typeFilter, setTypeFilter] = useState('全部题型')
  const [selectedTestSources, setSelectedTestSources] = useState([])
  const testSourceCategories = useMemo(() => {
    const categories = ALL_TEST_CATALOG.filter(source => source.subject === subject).map(source => source.category)
    if (XUECHENG_37_LOADERS[subject]) categories.push(XUECHENG_37_TITLE)
    return unique(categories)
  }, [subject])
  const [groupIndex, setGroupIndex] = useState(0)
  const [jumpGroupId, setJumpGroupId] = useState('')
  const [selections, setSelections] = useState({})
  const [submitted, setSubmitted] = useState({})
  const [favorites, setFavorites] = useState([])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [notes, setNotes] = useState({})
  const [showSource, setShowSource] = useState(false)
  const [showLectureEvidence, setShowLectureEvidence] = useState(false)
  const [showNote, setShowNote] = useState(false)
  const [mobileEvidence, setMobileEvidence] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [evidenceCollapsed, setEvidenceCollapsed] = useState(false)
  const [searchExpanded, setSearchExpanded] = useState(false)
  const [keyboardStem, setKeyboardStem] = useState(null)
  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false)
  const [longPressKey, setLongPressKey] = useState(null)
  const [redoDialog, setRedoDialog] = useState(null)
  const { theme, toggleTheme } = useThemePreference()
  const subjectPickerRef = useRef(null)
  const subjectTriggerRef = useRef(null)
  const subjectMenuRef = useRef(null)
  const questionCardRef = useRef(null)
  const pendingOptionRef = useRef(null)
  const longPressHandlers = useLongPress({
    onStart: (element) => setLongPressKey(element.dataset.longPressKey),
    onCancel: () => setLongPressKey(null),
    onLongPress: handleLongPress,
  })
  const flushPendingOption = useCallback(() => {
    const button = pendingOptionRef.current
    pendingOptionRef.current = null
    if (button?.isConnected && !button.disabled) button.click()
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requestedView = params.get('view') || initialView
    if (!testPaper && params.get('memory') === 'numbers') setMemoryKind('numbers')
    if (!testPaper && ['numbers', 'mnemonics'].includes(requestedView)) setMnemonicSearch(params.get('q') || '')
    if (!testPaper && requestedView === 'numbers') setViewMode('numbers')
    if (!testPaper && requestedView === 'tests') setViewMode('tests')
    if (!testPaper && params.get('view') === 'mnemonics') {
      setViewMode('mnemonics')
      setMnemonicSearch(params.get('q') || '')
      if (MNEMONIC_SUBJECTS[params.get('mnemonicSubject')]) setMnemonicSubject(params.get('mnemonicSubject'))
    }
    const savedMnemonics = readLocalStorage('study-mnemonic-favorites-v1', [])
    setMnemonicFavorites(Array.isArray(savedMnemonics) ? savedMnemonics.filter(id => typeof id === 'string') : [])
    const requestedPaper = ALL_TEST_CATALOG.find(paper => paper.id === params.get('paper'))
    const requestedSubject = params.get('subject') || requestedPaper?.subject
    if (!testPaper && requestedView === 'tests' && requestedPaper && requestedPaper.subject === requestedSubject) setSelectedTestSources([requestedPaper.category])
    const storedSubject = SUBJECTS[requestedSubject] ? requestedSubject : readLocalStorage('study-subject', 'med')
    const nextSubject = testPaper?.subject || (SUBJECTS[storedSubject] ? storedSubject : 'med')
    setSubject(nextSubject)
    setTopic(testPaper || requestedView === 'tests' ? '全部' : SUBJECTS[nextSubject].defaultTopic)
    setSelections(readLocalStorage('med-selections', {}))
    setSubmitted(readLocalStorage('med-submitted', {}))
    setFavorites(readFavorites())
    setNotes(readLocalStorage('med-notes', {}))
    setSidebarCollapsed(window.innerWidth <= 720 ? true : readLocalStorage('med-sidebar-collapsed', false))
    setEvidenceCollapsed(readLocalStorage('med-evidence-collapsed', false))
    setStorageReady(true)
  }, [])

  useEffect(() => {
    if (!subjectMenuOpen) return undefined
    function closeOnPointerDown(event) {
      if (!subjectPickerRef.current?.contains(event.target)) setSubjectMenuOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setSubjectMenuOpen(false)
      subjectTriggerRef.current?.focus()
    }
    window.addEventListener('pointerdown', closeOnPointerDown, true)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('pointerdown', closeOnPointerDown, true)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [subjectMenuOpen])

  useEffect(() => {
    if (!subjectMenuOpen) return
    subjectMenuRef.current?.querySelector('[aria-selected="true"]')?.focus()
  }, [subjectMenuOpen])

  function toggleSearchExpanded() {
    if (searchExpanded) {
      setSearchExpanded(false)
      window.requestAnimationFrame(() => {
        const toggle = searchToggleRef.current
        if (toggle && window.getComputedStyle(toggle).display !== 'none') toggle.focus()
        else searchInputRef.current?.blur()
      })
      return
    }
    setSearchExpanded(true)
    if (!isReferenceView && !testPaper && viewMode === 'questions' && search.trim().length >= 2) setGlobalSearchOpen(true)
    window.requestAnimationFrame(() => searchInputRef.current?.focus())
  }

  useEffect(() => {
    if (testPaper) return undefined
    const onPopState = () => {
      const requested = new URLSearchParams(window.location.search).get('view')
      const next = ['tests', 'mnemonics', 'numbers'].includes(requested) ? requested : 'questions'
      setMnemonicSearch(new URLSearchParams(window.location.search).get('q') || '')
      setMemoryKind(new URLSearchParams(window.location.search).get('memory') === 'numbers' ? 'numbers' : 'mnemonics')
      selectView(next, false)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [testPaper, viewMode, subject, topic, chapterId, search, typeFilter, selectedTestSources, groupIndex, jumpGroupId, favoritesOnly, keyboardStem, sidebarCollapsed, evidenceCollapsed])

  useEffect(() => {
    if (viewMode !== 'mnemonics' || memoryKind !== 'mnemonics' || mnemonicData || import.meta.env.SSR) return undefined
    let cancelled = false
    setMnemonicLoadError(false)
    import('./data/mnemonics-data.json').then(module => {
      if (!cancelled) setMnemonicData(module.default)
    }).catch(() => { if (!cancelled) setMnemonicLoadError(true) })
    return () => { cancelled = true }
  }, [viewMode, memoryKind, mnemonicData, mnemonicLoadAttempt])

  useEffect(() => {
    if (storageReady) window.localStorage.setItem('study-mnemonic-favorites-v1', JSON.stringify(mnemonicFavorites))
  }, [mnemonicFavorites, storageReady])

  useEffect(() => {
    function focusSearch(event) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.isComposing && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchExpanded(true)
        window.requestAnimationFrame(() => { searchInputRef.current?.focus(); searchInputRef.current?.select() })
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])



  useEffect(() => {
    if (!isReferenceView) return
    const url = new URL(window.location.href)
    if (mnemonicSearch.trim()) url.searchParams.set('q', mnemonicSearch)
    else url.searchParams.delete('q')
    window.history.replaceState(null, '', url)
  }, [isReferenceView, mnemonicSearch, viewMode])

  const toggleMnemonicFavorite = useCallback((id, alternateIds = []) => {
    const ids = new Set([id, ...alternateIds])
    setMnemonicFavorites(previous => previous.some(item => ids.has(item)) ? previous.filter(item => !ids.has(item)) : [...previous, id])
  }, [])

  function selectMemoryKind(kind) {
    setMemoryKind(kind)
    const url = new URL(window.location.href)
    if (kind === 'numbers') url.searchParams.set('memory', 'numbers')
    else url.searchParams.delete('memory')
    window.history.replaceState(null, '', url)
  }

  function toggleReferenceMode() {
    if (isNumericView) {
      setMemoryKind('mnemonics')
      if (viewMode === 'numbers') selectView('mnemonics')
      const url = new URL(window.location.href)
      url.searchParams.delete('memory')
      window.history.replaceState(null, '', url)
      return
    }
    selectMemoryKind('numbers')
  }

  function selectView(nextView, updateUrl = true) {
    let nextSubject = subject
    if (nextView !== viewMode) {
      navigationByView.current[viewMode] = { subject, topic, chapterId, search, typeFilter, selectedTestSources, groupIndex, jumpGroupId, favoritesOnly, keyboardStem, sidebarCollapsed, evidenceCollapsed }
      if (nextView !== 'mnemonics') {
        const saved = navigationByView.current[nextView]
        nextSubject = saved?.subject || subject
        if (nextSubject !== subject) { setSubject(nextSubject); setLoadedContent(null) }
        setTopic(saved?.topic || (nextView === 'tests' ? '全部' : SUBJECTS[nextSubject].defaultTopic))
        setChapterId(saved?.chapterId || '')
        setSearch(saved?.search || '')
        setTypeFilter(saved?.typeFilter || '全部题型')
        setSelectedTestSources(saved?.selectedTestSources || [])
        setGroupIndex(saved?.groupIndex || 0)
        setJumpGroupId(saved?.jumpGroupId || '')
        setFavoritesOnly(saved?.favoritesOnly || false)
        setKeyboardStem(saved?.keyboardStem || null)
        if (saved) {
          setSidebarCollapsed(saved.sidebarCollapsed)
          setEvidenceCollapsed(saved.evidenceCollapsed)
        }
      }
    }
    setViewMode(nextView)
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
    setMobileEvidence(false)
    setSearchExpanded(false)
    pendingOptionRef.current = null
    if (updateUrl) {
      const base = nextView === 'questions' ? questionBankUrl(window.location.href) : window.location.href
      const url = new URL(studyViewUrl(base, nextView))
      url.searchParams.set('subject', nextSubject)
      if (nextView === 'tests' || viewMode === 'tests') window.history.pushState(null, '', url)
      else window.history.replaceState(null, '', url)
    }
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    if (!storageReady || isReferenceView || (loadedSubjectRef.current === subject && loadedContent)) return undefined
    let cancelled = false
    setLoadedContent(null)
    setLoadError(null)
    const slow = setTimeout(() => {
      if (!cancelled) setLoadError('连接较慢，可以刷新重试或切换其他科目。')
    }, 15_000)
    const loadXuecheng = XUECHENG_37_LOADERS[subject]
    const loadEasyReview = EASY_REVIEW_LOADERS[subject]
    Promise.all([
      CONTENT_LOADERS[subject](),
      loadXuecheng ? loadJson(loadXuecheng) : [],
      loadEasyReview ? loadJson(loadEasyReview) : null,
    ]).then(([nextContent, groups, easyReview]) => {
      clearTimeout(slow)
      if (cancelled) return
      const organized = organizeChapterPractice(subject === 'politics' ? nextContent : combineSharedClinicalCases(nextContent), subject)
      // Append after chapter sorting so each existing practice sequence keeps its order.
      const newContent = groups.length ? appendSupplement(organized, { groups, pages: [] }) : organized
      loadedSubjectRef.current = subject
      setLoadedContent(easyReview ? appendSupplement(newContent, easyReview) : newContent)
    }).catch(() => {
      clearTimeout(slow)
      if (!cancelled) setLoadError('题库数据暂时加载失败，请检查网络后重试。')
    })
    return () => { cancelled = true; clearTimeout(slow) }
  }, [subject, storageReady, viewMode])

  useEffect(() => {
    if (!loadedContent || !storageReady) return
    const migrate = subject === 'politics' ? migratePoliticsAnswers : migrateJoinedCaseAnswers
    const previous = migrate(selections, submitted, loadedContent.groups)
    const indexed = subject === 'med' ? migrateHemolysisLabAnswers(previous.selections, previous.submitted, loadedContent.groups) : previous
    const migrated = subject === 'politics' ? indexed : migrateSharedClinicalCases(subject, indexed.selections, indexed.submitted, favorites, notes, loadedContent.groups)
    if (migrated.selections !== selections) setSelections(migrated.selections)
    if (migrated.submitted !== submitted) setSubmitted(migrated.submitted)
    if (migrated.favorites && migrated.favorites !== favorites) setFavorites(migrated.favorites)
    if (migrated.notes && migrated.notes !== notes) setNotes(migrated.notes)
  }, [subject, loadedContent, storageReady])

  useEffect(() => {
    if (!chapterId || !loadedContent || typeof window === 'undefined') return undefined
    const frame = window.requestAnimationFrame(() => {
      document.querySelector('[data-study-content]')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [chapterId, loadedContent])

  useEffect(() => { if (storageReady && !testPaper && viewMode !== 'tests') window.localStorage.setItem('study-subject', JSON.stringify(subject)) }, [storageReady, subject])
  useEffect(() => { if (storageReady) window.localStorage.setItem('med-selections', JSON.stringify(selections)) }, [selections, storageReady])
  useEffect(() => { if (storageReady) window.localStorage.setItem('med-submitted', JSON.stringify(submitted)) }, [storageReady, submitted])
  useEffect(() => {
    if (!storageReady) return
    window.localStorage.setItem('study-favorites-v1', JSON.stringify({ version: 1, items: favorites }))
    window.localStorage.setItem('med-favorites', JSON.stringify(favorites))
  }, [favorites, storageReady])
  useEffect(() => { if (storageReady) window.localStorage.setItem('med-notes', JSON.stringify(notes)) }, [notes, storageReady])
  useEffect(() => { if (storageReady && !testPaper && viewMode !== 'tests') window.localStorage.setItem('med-sidebar-collapsed', JSON.stringify(sidebarCollapsed)) }, [sidebarCollapsed, storageReady])
  useEffect(() => { if (storageReady && !testPaper && viewMode !== 'tests') window.localStorage.setItem('med-evidence-collapsed', JSON.stringify(evidenceCollapsed)) }, [evidenceCollapsed, storageReady])

  const favoriteCounts = useMemo(() => {
    const byTopic = {}
    for (const group of content.groups) {
      if (!favorites.includes(groupStorageKey(subject, group.id))) continue
      byTopic[group.topic] = (byTopic[group.topic] || 0) + 1
    }
    return { byTopic }
  }, [content, favorites, subject])
  const currentChapter = chapterTree.flatMap((item) => item.chapters).find((chapter) => chapter.id === chapterId)
  const currentFavoriteCount = favorites.length

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase()
    const chapterGroupIds = currentChapter?.groupIds || []
    const groups = content.groups.filter((group) => {
      if (chapterId) {
        if (chapterGroupIds.length) {
          if (!chapterGroupIds.includes(group.id)) return false
        } else {
          const groupLectureIds = navigationLectureIds(subject, group)
          if (chapterId.startsWith('unassigned:')) {
            if (groupLectureIds.length) return false
          } else if (!groupLectureIds.includes(chapterId)) return false
        }
      } else if (topic !== '全部' && group.topic !== topic) {
        return false
      }
      if (favoritesOnly && !favorites.includes(groupStorageKey(subject, group.id))) return false
      if (typeFilter !== '全部题型' && group.kindLabel !== typeFilter) return false
      if (viewMode === 'tests' && selectedTestSources.length > 0 && !selectedTestSources.includes(testSourceCategory(group))) return false
      if (!query) return true
      const sourceTerms = viewMode === 'tests' || group.questionAuthor ? [testSourceCategory(group), group.sourceLabel, group.sourceName, group.sourceSection] : []
      const haystack = [group.title, group.topic, group.sourceText, group.promptContext, ...sourceTerms, ...(group.diseaseTags || []), ...group.options.map((item) => item.label), ...group.stems.flatMap((stem) => [stem.text, stem.sharedText, stem.sourceTextForSearch])].join(' ').toLowerCase()
      return haystack.includes(query)
    })
    return chapterId ? originalQuestionsFirst(groups) : groups
  }, [chapterId, content, currentChapter, favorites, favoritesOnly, search, subject, topic, typeFilter, selectedTestSources, viewMode])

  useEffect(() => {
    if (!isLoadingContent && groupIndex >= filteredGroups.length) setGroupIndex(0)
  }, [filteredGroups.length, groupIndex, isLoadingContent])

  const group = (jumpGroupId && filteredGroups.find((item) => item.id === jumpGroupId)) || filteredGroups[groupIndex] || content.groups[0]
  const groupNotice = group.questionAuthor
    ? `${group.sourceSection} · 原稿第 ${group.sourceQuestion} 题`
    : group.studyNotice || (group.supplement
    ? `${group.sourceLabel || '教师课后巩固'} · ${group.sourceSection} · 第 ${group.sourceQuestion} 题 · ${group.supplementNotice || '原资料答案，尚未按讲义逐项复核'}${group.reviewIssues?.length ? `；${group.reviewIssues.join('；')}` : ''}`
    : '')
  const groupStorageId = groupStorageKey(subject, group.id)
  const answerStorageId = groupAnswerStorageKey(subject, group)
  const currentSelections = selections[answerStorageId] || {}
  const isSubmitted = Boolean(submitted[answerStorageId])
  const waitingForAnswers = Boolean(group.pendingAnswers && group.stems.every(isUnresolvedStem))
  const activeStemIndex = keyboardStem?.groupId === answerStorageId
    ? Math.min(keyboardStem.index, Math.max(0, group.stems.length - 1)) : 0
  const currentPage = content.pages.find((item) => item.page === group.page && item.sourceKey === group.sourceKey)
  const favorite = favorites.includes(groupStorageId)
  const progressTotal = filteredGroups.length
  const progressCurrent = progressTotal ? Math.min(groupIndex + 1, progressTotal) : 0
  const globalSearchQuery = search.trim()
  const canGlobalSearch = !isReferenceView && !testPaper && viewMode === 'questions'
  const globalSearchResults = useMemo(
    () => globalSearchIndex && globalSearchQuery.length >= 2 ? searchGlobalCourse(globalSearchIndex, globalSearchQuery) : [],
    [globalSearchIndex, globalSearchQuery],
  )
  const favoriteItems = useMemo(() => {
    if (!globalSearchIndex || !favorites.length) return []
    const byKey = new Map(globalSearchIndex.map((item) => [item.subject === 'med' ? item.id : `${item.subject}:${item.id}`, item]))
    return favorites.map((key) => byKey.get(key)).filter(Boolean).reverse()
  }, [favorites, globalSearchIndex])

  useEffect(() => {
    if (globalSearchQuery.length < 2) setGlobalSearchOpen(false)
  }, [globalSearchQuery])

  useEffect(() => {
    if (!globalSearchOpen) return undefined
    function closeOnPointerDown(event) {
      if (!topbarSearchRef.current?.contains(event.target)) setGlobalSearchOpen(false)
    }
    window.addEventListener('pointerdown', closeOnPointerDown, true)
    return () => window.removeEventListener('pointerdown', closeOnPointerDown, true)
  }, [globalSearchOpen])

  useEffect(() => {
    if (!canGlobalSearch || globalSearchQuery.length < 2 || globalSearchIndex) return undefined
    let cancelled = false
    setGlobalSearchLoading(true)
    setGlobalSearchError(false)
    loadGlobalSearchIndex()
      .then((index) => {
        if (cancelled) return
        setGlobalSearchIndex(index)
        setGlobalSearchLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setGlobalSearchError(true)
        setGlobalSearchLoading(false)
      })
    return () => { cancelled = true }
  }, [canGlobalSearch, globalSearchIndex, globalSearchQuery])

  useEffect(() => {
    if (!favoritesOnly || !favorites.length || globalSearchIndex || globalSearchError) return undefined
    let cancelled = false
    setGlobalSearchLoading(true)
    setGlobalSearchError(false)
    loadGlobalSearchIndex()
      .then((index) => {
        if (cancelled) return
        setGlobalSearchIndex(index)
        setGlobalSearchLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setGlobalSearchError(true)
        setGlobalSearchLoading(false)
      })
    return () => { cancelled = true }
  }, [favoritesOnly, favorites.length, globalSearchIndex, globalSearchError])

  function updateSelection(stemIndex, key) {
    if (isSubmitted) return
    const stem = group.stems[stemIndex]
    setSelections((previous) => {
      const nextGroup = { ...(previous[answerStorageId] || {}) }
      const ordered = isRankingStem(stem)
      const current = ordered ? unique((nextGroup[stemIndex] || []).map((item) => String(item))) : normalizeSelection(nextGroup[stemIndex])
      const multi = isMultiStem(group, stem)
      if (multi) {
        nextGroup[stemIndex] = current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
      } else {
        nextGroup[stemIndex] = current.includes(key) ? [] : [key]
      }
      return { ...previous, [answerStorageId]: nextGroup }
    })
  }

  function updateFillSelection(stemIndex, blankIndex, value) {
    if (isSubmitted) return
    setSelections((previous) => {
      const nextGroup = { ...(previous[answerStorageId] || {}) }
      const current = [...(nextGroup[stemIndex] || [])]
      current[blankIndex] = value
      nextGroup[stemIndex] = current
      return { ...previous, [answerStorageId]: nextGroup }
    })
  }

  const submitGroup = useCallback(() => {
    setSubmitted((previous) => ({ ...previous, [answerStorageId]: true }))
  }, [answerStorageId])

  const redoGroup = useCallback(() => {
    setSubmitted((previous) => {
      const next = { ...previous }
      delete next[answerStorageId]
      return next
    })
    if (waitingForAnswers || group.selfReview) return
    setSelections((previous) => {
      const next = { ...previous }
      delete next[answerStorageId]
      return next
    })
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
  }, [answerStorageId, waitingForAnswers, group.selfReview])

  function redoPracticeScope(label, groups, afterClear) {
    const storageIds = new Set(groups.map((item) => groupAnswerStorageKey(subject, item)))
    if (!storageIds.size) return
    const attempted = [...storageIds].filter((id) => selections[id] || submitted[id]).length
    setRedoDialog({ label, attempted, total: storageIds.size, storageIds, afterClear })
  }

  function closeRedoDialog() {
    setRedoDialog(null)
    setLongPressKey(null)
  }

  function confirmRedoDialog() {
    if (!redoDialog) return
    const { storageIds, afterClear } = redoDialog
    setSelections((previous) => omitStudyRecords(previous, storageIds))
    setSubmitted((previous) => omitStudyRecords(previous, storageIds))
    setKeyboardStem(null)
    setMobileEvidence(false)
    setRedoDialog(null)
    setLongPressKey(null)
    afterClear()
  }

  function redoSubjectScope() {
    setSubjectMenuOpen(false)
    redoPracticeScope(subjectConfig.label, content.groups, () => selectTopic('全部'))
  }

  function redoTopicScope(nextTopic) {
    if (!nextTopic || nextTopic === '全部') return
    redoPracticeScope(nextTopic, content.groups.filter((item) => item.topic === nextTopic), () => selectTopic(nextTopic))
  }

  function redoChapterScope(nextChapterId) {
    const chapter = chapterTree.flatMap((item) => item.chapters).find((item) => item.id === nextChapterId)
    if (!chapter) return
    const groupIds = new Set(chapter.groupIds || [])
    redoPracticeScope(chapter.title, content.groups.filter((item) => groupIds.has(item.id)), () => selectChapter(chapter.id))
  }

  function handleLongPress(element) {
    const scope = element.dataset.redoScope
    if (scope === 'subject') redoSubjectScope()
    else if (scope === 'topic') redoTopicScope(element.dataset.redoValue)
    else if (scope === 'chapter') redoChapterScope(element.dataset.redoValue)
  }

  function chooseSubject(nextSubject) {
    switchSubject(nextSubject)
    setSubjectMenuOpen(false)
    subjectTriggerRef.current?.focus()
  }

  function handleSubjectTriggerKeyDown(event) {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return
    event.preventDefault()
    setSubjectMenuOpen(true)
  }

  function handleSubjectMenuKeyDown(event) {
    const items = [...event.currentTarget.querySelectorAll('[role="option"]')]
    if (!items.length) return
    const index = items.indexOf(document.activeElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const nextIndex = index < 0 ? 0 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      items[nextIndex].focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1].focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setSubjectMenuOpen(false)
      subjectTriggerRef.current?.focus()
    } else if (event.key === 'Tab') {
      setSubjectMenuOpen(false)
    }
  }

  const goTo = useCallback((offset) => {
    if (!filteredGroups.length) return
    setKeyboardStem(null)
    setJumpGroupId('')
    setGroupIndex((previous) => (previous + offset + filteredGroups.length) % filteredGroups.length)
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
  }, [filteredGroups.length])

  function lockStem(event) {
    const row = event.target.closest('[data-stem-index]')
    if (row) {
      flushPendingOption()
      setKeyboardStem({ groupId: answerStorageId, index: Number(row.dataset.stemIndex) })
    }
  }

  useEffect(() => {
    let shiftTap = null

    function canUseLectureShortcut(event) {
      if (isReferenceView || favoritesOnly) return false
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229
        || event.altKey || event.ctrlKey || event.metaKey) return false
      const target = event.target instanceof Element ? event.target : null
      const editable = target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]')
      if (!showLectureEvidence && editable && !editable.matches('.fill-answers input')) return false
      return !isLoadingContent && filteredGroups.length > 0 && !showSource
    }

    function toggleLecture(event) {
      event.preventDefault()
      event.stopPropagation()
      if (showLectureEvidence) {
        setShowLectureEvidence(false)
        return
      }
      const evidence = lectureForStem(group, activeStemIndex)
      setShowLectureEvidence(evidence || { title: '暂无对应讲义原页' })
    }

    function cancelShiftTap() {
      shiftTap = null
    }

    function handleLectureKeyDown(event) {
      if (event.key === 'Shift') {
        if (event.repeat) return
        // Wait for release so Shift+letter, Shift+Tab and other combinations remain normal.
        shiftTap = !shiftTap && canUseLectureShortcut(event) ? (event.code || 'Shift') : null
        return
      }
      cancelShiftTap()
      if (event.key === 'Escape' && showLectureEvidence && canUseLectureShortcut(event)) {
        if (!event.repeat) toggleLecture(event)
      }
    }

    function handleLectureKeyUp(event) {
      const singleShift = event.key === 'Shift' && shiftTap
        && (shiftTap === 'Shift' || event.code === shiftTap)
      cancelShiftTap()
      if (singleShift && canUseLectureShortcut(event)) toggleLecture(event)
    }

    window.addEventListener('keydown', handleLectureKeyDown, true)
    window.addEventListener('keyup', handleLectureKeyUp, true)
    window.addEventListener('blur', cancelShiftTap)
    window.addEventListener('pointerdown', cancelShiftTap, true)
    return () => {
      window.removeEventListener('keydown', handleLectureKeyDown, true)
      window.removeEventListener('keyup', handleLectureKeyUp, true)
      window.removeEventListener('blur', cancelShiftTap)
      window.removeEventListener('pointerdown', cancelShiftTap, true)
    }
  }, [activeStemIndex, favoritesOnly, filteredGroups.length, group, isLoadingContent, showLectureEvidence, showSource, viewMode])

  useEffect(() => {
    if (isReferenceView || favoritesOnly || isLoadingContent || !filteredGroups.length || showSource || showLectureEvidence || mobileEvidence) return undefined
    let sequence = ''
    let timer

    function clearSequence() {
      window.clearTimeout(timer)
      sequence = ''
      pendingOptionRef.current = null
    }

    function handleStudyKey(event) {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) {
        clearSequence()
        return
      }
      const target = event.target instanceof Element ? event.target : null
      const editable = target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]')
      const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
      const fillInput = editable?.matches('.fill-answers input') ? editable : null
      const pageDirection = pageNavigationDirection(event)
      const pageKey = pageDirection !== 0
      const control = target?.closest('button, a, summary, [role="button"]')
      if (control && !control.matches('.answer-chip, .question-card-bottom .primary-button, .pager-button')) return

      if (plain && ['a', 'd', 'w', 'e'].includes(event.key) && (!editable || fillInput)) {
        const row = fillInput?.closest('[data-stem-index]') || questionCardRef.current.querySelector(`[data-stem-index="${activeStemIndex}"]`)
        const rowInputs = [...(row?.querySelectorAll('.fill-answers input:not(:disabled)') || [])]
        if (fillInput || rowInputs.length) {
          flushPendingOption()
          clearSequence()
          event.preventDefault()
          if (event.repeat) return
          const rows = [...questionCardRef.current.querySelectorAll('[data-stem-index]')]
            .map(item => ({ row: item, inputs: [...item.querySelectorAll('.fill-answers input:not(:disabled)')] }))
            .filter(item => item.inputs.length)
          const next = fillNavigationTarget(rows.map(item => item.inputs), rows.findIndex(item => item.row === row), fillInput, event.key)
          if (next && next !== fillInput) {
            next.focus({ preventScroll: true })
            next.select()
            next.scrollIntoView({ block: 'nearest', inline: 'nearest' })
          }
          return
        }
      }
      if (editable && !(plain && fillInput && (event.key === 'Enter' || pageKey))) {
        clearSequence()
        return
      }

      if (plain && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Enter'].includes(event.key)) {
        flushPendingOption()
        clearSequence()
        event.preventDefault()
        if (event.repeat) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || pageKey) {
          goTo(pageKey ? pageDirection : (event.key === 'ArrowRight' ? 1 : -1))
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          const rows = [...questionCardRef.current.querySelectorAll('[data-stem-index]')]
          const index = Math.min(Math.max(activeStemIndex + (event.key === 'ArrowDown' ? 1 : -1), 0), rows.length - 1)
          if (index < 0) return
          setKeyboardStem({ groupId: answerStorageId, index })
          const next = rows[index].querySelector('.fill-answers input:not(:disabled)') || rows[index]
          next.focus({ preventScroll: true })
          if (next.matches('.fill-answers input')) next.select()
          rows[index].scrollIntoView({ block: 'nearest', inline: 'nearest' })
        } else {
          if (isSubmitted) redoGroup()
          else submitGroup()
        }
        return
      }
      if (isSubmitted) return
      const character = shortcutCharacter(event)
      if (!character) {
        clearSequence()
        return
      }
      const row = questionCardRef.current.querySelector(`[data-stem-index="${activeStemIndex}"]`)
      const choices = [...(row?.querySelectorAll('.answer-chip:not(:disabled)') || [])]
        .map(button => ({ button, shortcut: optionShortcut(button.dataset.optionLabel) }))
        .filter(choice => choice.shortcut)
      let nextSequence = sequence + character
      let match = matchShortcut(choices, nextSequence)
      if (!match.matches) {
        flushPendingOption()
        nextSequence = character
        match = matchShortcut(choices, nextSequence)
      }
      if (!match.matches) {
        clearSequence()
        return
      }
      event.preventDefault()
      if (event.repeat) return
      clearSequence()
      if (match.exact && !match.hasLonger) {
        match.exact.button.click()
      } else {
        sequence = nextSequence
        pendingOptionRef.current = match.exact?.button || null
        // Wait briefly only for ambiguous labels such as ① / ⑩ or A / AA.
        timer = window.setTimeout(() => {
          clearSequence()
          match.exact?.button.click()
        }, 500)
      }
    }

    window.addEventListener('keydown', handleStudyKey)
    window.addEventListener('blur', clearSequence)
    return () => {
      window.removeEventListener('keydown', handleStudyKey)
      window.removeEventListener('blur', clearSequence)
      clearSequence()
    }
  }, [activeStemIndex, answerStorageId, favoritesOnly, filteredGroups.length, flushPendingOption, goTo, isLoadingContent, isSubmitted, mobileEvidence, redoGroup, showLectureEvidence, showSource, submitGroup, viewMode])

  function jumpTo(index) {
    if (!filteredGroups.length) return
    setJumpGroupId('')
    setGroupIndex(Math.min(Math.max(index, 0), filteredGroups.length - 1))
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
  }

  function toggleFavorite() {
    setFavorites((previous) => previous.includes(groupStorageId) ? previous.filter((id) => id !== groupStorageId) : [...previous, groupStorageId])
  }

  useEffect(() => {
    let optionTap = null
    const cancel = () => { optionTap = null }
    function allowed(event) {
      const target = event.target instanceof Element ? event.target : null
      return !isReferenceView && !favoritesOnly && !isLoadingContent && filteredGroups.length > 0
        && !showSource && !showLectureEvidence
        && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229
        && !event.ctrlKey && !event.metaKey && !event.shiftKey
        && !event.getModifierState?.('AltGraph')
        && !target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="dialog"]')
    }
    function down(event) {
      if (event.key !== 'Alt') { cancel(); return }
      if (event.repeat) return
      // Commit only on release; Option combinations and Option-click stay normal.
      optionTap = !optionTap && allowed(event) ? (event.code || 'Alt') : null
    }
    function up(event) {
      const single = event.key === 'Alt' && optionTap && (optionTap === 'Alt' || event.code === optionTap)
      cancel()
      if (!single || !allowed(event)) return
      event.preventDefault()
      event.stopPropagation()
      toggleFavorite()
    }
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up, true)
    window.addEventListener('blur', cancel)
    window.addEventListener('pointerdown', cancel, true)
    return () => {
      window.removeEventListener('keydown', down, true)
      window.removeEventListener('keyup', up, true)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('pointerdown', cancel, true)
    }
  }, [favoritesOnly, filteredGroups.length, groupStorageId, isLoadingContent, showLectureEvidence, showSource, viewMode])

  function toggleFavoriteNotebook() {
    const next = !favoritesOnly
    setFavoritesOnly(next)
    if (next) setChapterId('')
    setJumpGroupId('')
    setGroupIndex(0)
    setGlobalSearchOpen(false)
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
  }

  function resetStudyFilters() {
    setTopic('全部')
    setChapterId('')
    setJumpGroupId('')
    setSearch('')
    setTypeFilter('全部题型')
    setSelectedTestSources([])
    setGroupIndex(0)
  }

  function selectTopic(nextTopic) {
    setTopic(nextTopic)
    setChapterId('')
    setJumpGroupId('')
    setSearch('')
    setTypeFilter('全部题型')
    setFavoritesOnly(false)
    setGroupIndex(0)
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
    if (typeof window !== 'undefined') window.requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }))
  }

  function selectChapter(nextChapterId) {
    const chapter = chapterTree.flatMap((item) => item.chapters).find((item) => item.id === nextChapterId)
    if (!chapter) return
    setChapterId(nextChapterId)
    setJumpGroupId(chapter.groupIds?.[0] || '')
    if (!chapter.unassigned) {
      const parent = chapterTree.find((item) => item.chapters.some((item) => item.id === nextChapterId))
      if (parent) {
        setTopic(parent.topic)
      }
    }
    setSearch('')
    setTypeFilter('全部题型')
    setFavoritesOnly(false)
    setGroupIndex(0)
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
    setMobileEvidence(false)
    if (typeof window !== 'undefined') {
      if (window.innerWidth <= 720) setSidebarCollapsed(true)
      else setSidebarCollapsed(false)
    }
  }

  function changeTestSources(nextSources) {
    setSelectedTestSources(nextSources)
    const url = new URL(window.location.href)
    if (url.searchParams.has('paper')) {
      url.searchParams.delete('paper')
      url.searchParams.set('subject', subject)
      window.history.replaceState(null, '', url)
    }
    setJumpGroupId('')
    setGroupIndex(0)
  }

  function switchSubject(nextSubject) {
    if (nextSubject === subject) return
    const nextConfig = SUBJECTS[nextSubject]
    setSubject(nextSubject)
    setSelectedTestSources([])
    const url = new URL(window.location.href)
    url.searchParams.set('subject', nextSubject)
    url.searchParams.delete('paper')
    window.history.replaceState(null, '', url)
    setTopic(viewMode === 'tests' ? '全部' : nextConfig.defaultTopic)
    setChapterId('')
    setJumpGroupId('')
    setSearch('')
    setTypeFilter('全部题型')
    setGroupIndex(0)
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
    setMobileEvidence(false)
    if (typeof window !== 'undefined' && window.innerWidth > 720) setSidebarCollapsed(false)
  }

  function handleTopbarSearchChange(value) {
    if (isReferenceView) {
      setMnemonicSearch(value)
      return
    }
    setSearch(value)
    setJumpGroupId('')
    setGroupIndex(0)
    setGlobalSearchOpen(canGlobalSearch && value.trim().length >= 2)
  }

  function handleTopbarSearchFocus() {
    if (canGlobalSearch && search.trim().length >= 2) setGlobalSearchOpen(true)
  }

  function handleTopbarSearchKeyDown(event) {
    if (event.key !== 'Escape') return
    if (globalSearchOpen) {
      event.preventDefault()
      setGlobalSearchOpen(false)
    } else if (searchExpanded) {
      event.preventDefault()
      toggleSearchExpanded()
    }
  }

  function handleTopbarClear() {
    if (isReferenceView) setMnemonicSearch('')
    else {
      setSearch('')
      setGroupIndex(0)
      setGlobalSearchOpen(false)
    }
    searchInputRef.current?.focus()
  }

  function handleTypeFilterChange(next) {
    setTypeFilter(next)
    setJumpGroupId('')
    setGroupIndex(0)
  }

  function handleModeChange(next) {
    if (testPaper) {
      if (next === 'questions') onReturnToQuestions?.()
      else if (next === 'test-paper') onExitTest?.()
      return
    }
    selectView(next)
  }

  function openGlobalSearchResult(result) {
    if (!result) return
    setGlobalSearchOpen(false)
    setSearchExpanded(false)
    setSearch('')
    if (result.subject !== subject) switchSubject(result.subject)
    const url = new URL(questionBankUrl(window.location.href))
    url.searchParams.set('subject', result.subject)
    window.history.replaceState(null, '', url)
    setSubject(result.subject)
    setViewMode('questions')
    setTopic(result.topic)
    setChapterId('')
    setJumpGroupId(result.id)
    setGroupIndex(0)
    setFavoritesOnly(false)
    setTypeFilter('全部题型')
    setSelectedTestSources([])
    setShowSource(false)
    setShowLectureEvidence(false)
    setShowNote(false)
    setMobileEvidence(false)
    setKeyboardStem(null)
    window.scrollTo({ top: 0 })
  }

  function openFavorite(item) {
    if (!item) return
    setFavoritesOnly(false)
    openGlobalSearchResult(item)
  }

  function retryFavorites() {
    setGlobalSearchError(false)
    setGlobalSearchLoading(false)
    setGlobalSearchIndex(null)
  }

  if (isLoadingContent && !isReferenceView) {
    return (
      <main className="app-loading" aria-live="polite">
        <div className="app-loading-mark"><Icon name="book" size={26} stroke="white" /></div>
        <strong>{loadError || `正在加载${subjectConfig.label}题库`}</strong>
        <span>{loadError ? '已加载的学习记录不会丢失。' : '首次进入只下载当前科目，切换其他科目时再加载。'}</span>
        {loadError && <button className="primary-button app-loading-retry" onClick={() => {
          const url = new URL(window.location.href)
          url.searchParams.set('subject', subject)
          window.history.replaceState(null, '', url)
          window.location.reload()
        }}>刷新重试 <Icon name="right" size={16} /></button>}


      </main>
    )
  }

  return (
    <div className={`app-shell ${isReferenceView ? 'mnemonic-mode' : ''}`}>
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        searchExpanded={searchExpanded}
        searchValue={isReferenceView ? mnemonicSearch : search}
        isReferenceView={isReferenceView}
        onSearchChange={handleTopbarSearchChange}
        onSearchFocus={handleTopbarSearchFocus}
        onSearchKeyDown={handleTopbarSearchKeyDown}
        onClearSearch={handleTopbarClear}
        onToggleSearch={toggleSearchExpanded}
        searchInputRef={searchInputRef}
        searchToggleRef={searchToggleRef}
        topbarSearchRef={topbarSearchRef}
        canGlobalSearch={canGlobalSearch}
        globalSearchOpen={globalSearchOpen}
        globalSearchQuery={globalSearchQuery}
        globalSearchResults={globalSearchResults}
        globalSearchLoading={globalSearchLoading}
        globalSearchError={globalSearchError}
        onGlobalSearchSelect={openGlobalSearchResult}
        testPaper={testPaper}
        viewMode={viewMode}
        isNumericView={isNumericView}
        onToggleReferenceMode={toggleReferenceMode}
        typeFilter={typeFilter}
        onTypeFilterChange={handleTypeFilterChange}
        onModeChange={handleModeChange}
      />

      {isNumericView ? <Suspense fallback={<main className="mnemonic-library" role="status">正在加载讲义数字…</main>}><NumericMemory query={mnemonicSearch} onQueryChange={setMnemonicSearch} key={viewMode} mode={viewMode === 'numbers' ? 'practice' : 'read'} targetId={numericTargetId} onPractice={id => { setNumericTargetId(id || ''); selectView('numbers') }} onRead={id => { setNumericTargetId(id || ''); setMemoryKind('numbers'); selectView('mnemonics'); const url = new URL(window.location.href); url.searchParams.set('memory', 'numbers'); window.history.replaceState(null, '', url) }} /></Suspense> : viewMode === 'mnemonics' ? <Suspense fallback={<main className="mnemonic-library"><p role="status">正在加载口诀库…</p></main>}><MnemonicLibrary data={mnemonicData} query={mnemonicSearch} subject={mnemonicSubject} chapter={mnemonicChapter} favorites={mnemonicFavorites} onFavorite={toggleMnemonicFavorite} onNavigate={(nextSubject, nextChapter) => { setMnemonicSubject(nextSubject); setMnemonicChapter(nextChapter); setMnemonicSearch(''); window.scrollTo({ top: 0 }) }} onClear={() => { setMnemonicSearch(''); setMnemonicSubject('all'); setMnemonicChapter('') }} error={mnemonicLoadError} onRetry={() => setMnemonicLoadAttempt(value => value + 1)} /></Suspense> : <div className={`workspace ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${!favoritesOnly && evidenceCollapsed ? 'evidence-collapsed' : ''} ${favoritesOnly ? 'favorites-view' : ''}`}>
        <Sidebar
          subject={subject}
          subjectConfig={subjectConfig}
          subjectMenuOpen={subjectMenuOpen}
          setSubjectMenuOpen={setSubjectMenuOpen}
          subjectPickerRef={subjectPickerRef}
          subjectTriggerRef={subjectTriggerRef}
          subjectMenuRef={subjectMenuRef}
          longPressKey={longPressKey}
          longPressHandlers={longPressHandlers}
          onChooseSubject={chooseSubject}
          onSubjectTriggerKeyDown={handleSubjectTriggerKeyDown}
          onSubjectMenuKeyDown={handleSubjectMenuKeyDown}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
          chapterTree={chapterTree}
          topic={topic}
          chapterId={chapterId}
          onSelectTopic={selectTopic}
          onSelectChapter={selectChapter}
          favoritesOnly={favoritesOnly}
          onToggleFavoriteNotebook={toggleFavoriteNotebook}
          currentFavoriteCount={currentFavoriteCount}
          counts={counts}
          favoriteCounts={favoriteCounts}
        />

        <MainPane
          progress={{ current: progressCurrent, total: progressTotal }}
          testPaper={testPaper}
          onExitTest={onExitTest}
          viewMode={viewMode}
          subject={subject}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
          testSources={{ categories: testSourceCategories, selected: selectedTestSources, onChange: changeTestSources }}
          mobileEvidence={mobileEvidence}
          onToggleMobileEvidence={() => setMobileEvidence((value) => !value)}
          list={{ groups: filteredGroups, index: groupIndex }}
          favorites={{ open: favoritesOnly, items: favoriteItems, loading: favoritesOnly && favorites.length > 0 && !globalSearchIndex && globalSearchLoading, error: favoritesOnly && globalSearchError, total: favorites.length, onSelect: openFavorite, onRetry: retryFavorites, onClose: () => setFavoritesOnly(false) }}
          onResetFilters={resetStudyFilters}
          group={group}
          groupIndex={groupIndex}
          currentChapter={currentChapter}
          groupNotice={groupNotice}
          favorite={favorite}
          onToggleFavorite={toggleFavorite}
          note={{ open: showNote, onToggle: () => setShowNote((value) => !value), notes, onChange: (value) => setNotes((previous) => ({ ...previous, [groupStorageId]: value })), storageId: groupStorageId }}
          answers={{ isSubmitted, waitingForAnswers, selections: currentSelections, activeStemIndex, questionCardRef, onLockStem: lockStem, onSelect: updateSelection, onFill: updateFillSelection, onSubmit: submitGroup, onRedo: redoGroup }}
          navigation={{ onPrev: () => goTo(-1), onNext: () => goTo(1), onJump: jumpTo }}
        />

        {!favoritesOnly && (filteredGroups.length ? <EvidencePanel subject={subject} content={content} group={group} page={currentPage} sourceName={group.sourceName || subjectConfig.sourceName} submitted={isSubmitted} setShowSource={setShowSource} setShowLectureEvidence={setShowLectureEvidence} mobileEvidence={mobileEvidence} setMobileEvidence={setMobileEvidence} evidenceCollapsed={evidenceCollapsed} setEvidenceCollapsed={setEvidenceCollapsed} /> : <EmptyEvidence subjectConfig={subjectConfig} evidenceCollapsed={evidenceCollapsed} setEvidenceCollapsed={setEvidenceCollapsed} />)}
      </div>}

      {showSource && currentPage && <SourceModal group={group} page={currentPage} pages={content.pages} sourceName={group.sourceName || subjectConfig.sourceName} onClose={() => setShowSource(false)} />}
      {showLectureEvidence && <LectureEvidenceModal notice={group.lectureEvidenceNotice} pages={group.lectureEvidencePages} evidence={typeof showLectureEvidence === 'object' ? showLectureEvidence : group.lectureEvidence} onClose={() => setShowLectureEvidence(false)} />} 
      {redoDialog && <RedoConfirmDialog label={redoDialog.label} attempted={redoDialog.attempted} total={redoDialog.total} onCancel={closeRedoDialog} onConfirm={confirmRedoDialog} />}
    </div>
  )
}

export default App
