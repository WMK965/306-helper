import { SUBJECTS } from './study-constants.js'
import { CONTENT_LOADERS, EASY_REVIEW_LOADERS, XUECHENG_37_LOADERS, appendSupplement, loadJson } from './study-data.js'
import { organizeChapterPractice } from '../chapter-practice.js'
import { combineSharedClinicalCases } from '../shared-clinical-cases.js'

let globalSearchIndexPromise = null

async function buildGlobalSearchIndex() {
  const subjects = Object.keys(SUBJECTS)
  const lists = await Promise.all(subjects.map(async (subjectKey) => {
    const [content, chapterGroups, easyReview] = await Promise.all([
      CONTENT_LOADERS[subjectKey](),
      XUECHENG_37_LOADERS[subjectKey] ? loadJson(XUECHENG_37_LOADERS[subjectKey]) : [],
      EASY_REVIEW_LOADERS[subjectKey] ? loadJson(EASY_REVIEW_LOADERS[subjectKey]) : null,
    ])
    const organized = organizeChapterPractice(subjectKey === 'politics' ? content : combineSharedClinicalCases(content), subjectKey)
    const withChapters = chapterGroups.length ? appendSupplement(organized, { groups: chapterGroups, pages: [] }) : organized
    const full = easyReview ? appendSupplement(withChapters, easyReview) : withChapters
    return full.groups
      .filter((group) => !group.supplementOnly)
      .map((group) => {
        const pieces = [
          group.title,
          group.topic,
          group.sourceText,
          group.promptContext,
          ...(group.diseaseTags || []),
          ...(group.options || []).map((item) => item.label),
          ...(group.stems || []).flatMap((stem) => [stem.text, stem.sharedText, stem.sourceTextForSearch]),
        ].filter(Boolean)
        return {
          key: `${subjectKey}:${group.id}`,
          subject: subjectKey,
          subjectLabel: SUBJECTS[subjectKey].label,
          id: group.id,
          topic: group.topic,
          title: group.title || group.stems?.[0]?.text || '题库原题',
          kindLabel: group.kindLabel || '',
          page: group.page || '',
          snippet: [group.topic, group.kindLabel, group.stems?.[0]?.text].filter(Boolean).join(' · ').slice(0, 150),
          searchText: pieces.join(' ').toLowerCase(),
        }
      })
  }))
  return [...new Map(lists.flat().map((item) => [item.key, item])).values()]
}

export function loadGlobalSearchIndex() {
  if (!globalSearchIndexPromise) {
    globalSearchIndexPromise = buildGlobalSearchIndex().catch((error) => {
      globalSearchIndexPromise = null
      throw error
    })
  }
  return globalSearchIndexPromise
}

export function searchGlobalCourse(index, query, limit = 14) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const scored = []
  for (const item of index) {
    if (!terms.every((term) => item.searchText.includes(term))) continue
    const title = item.title.toLowerCase()
    const topic = item.topic.toLowerCase()
    const score = terms.every((term) => title.includes(term)) ? 0
      : terms.every((term) => topic.includes(term)) ? 1 : 2
    scored.push({ item, score })
  }
  scored.sort((a, b) => a.score - b.score)
  return scored.slice(0, limit).map((entry) => entry.item)
}
