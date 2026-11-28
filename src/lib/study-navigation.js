import { unique } from './study-answers.js'
import { chapterLectureIds } from '../chapter-practice.js'

const SUBJECT_TITLE_PREFIX = /^(?:内科|生理|病理|外科|生化|生物化学)(?:[^\s]*)?\s+/

export function chapterDisplayTitle(title) {
  const value = String(title || '')
  return value.replace(SUBJECT_TITLE_PREFIX, '') || value
}

export const MED_LECTURE_TOPIC_RANGES = {
  呼吸: [1, 13],
  消化: [14, 23],
  肾脏: [24, 27],
  血液: [28, 35],
  内分泌: [36, 42],
  风湿: [43, 47],
  中毒: [48, 48],
  循环: [49, 57],
}

export const MED_CHAPTER_OVERRIDES = {
  // 消化系统题组的原始 lectureIds 有多处把 14–19 整段讲义混在一起，
  // 这里按疾病讲义重新归类，避免肝脏题目出现在肠道章节下。
  'p20-g1': ['lecture-14'],
  'p20-g2': ['lecture-14'],
  'p21-g1': ['lecture-14'],
  'p21-g2': ['lecture-14'],
  'p21-g3': ['lecture-14'],
  'p22-g1': ['lecture-15'],
  'p22-g2': ['lecture-15', 'lecture-16'],
  'p23-g1': ['lecture-16'],
  'p23-g2': ['lecture-16'],
  'p23-g3': ['lecture-16'],
  'p24-g1': ['lecture-16'],
  'p24-g2': ['lecture-16'],
  'p25-g1': ['lecture-16'],
  'p25-g2': ['lecture-16'],
  'p25-g3': ['lecture-16'],
  'p26-g1': ['lecture-16'],
  'p27-g1': ['lecture-18'],
  'p27-g2': ['lecture-18'],
  'p28-g1': ['lecture-18'],
  'p28-g2': ['lecture-18'],
  'p28-g3': ['lecture-18'],
  'p29-g1': ['lecture-17', 'lecture-18'],
  'p29-g2': ['lecture-18'],
  'p30-g1': ['lecture-19'],
  'p30-g2': ['lecture-20'],
  'p31-g1': ['lecture-20'],
  'p31-g2': ['lecture-21'],
  'p31-g3': ['lecture-21'],
  'p31-g4': ['lecture-21'],
  'p32-g1': ['lecture-21'],
  'p32-g1b': ['lecture-22'],
  'p32-g1c': ['lecture-22'],
  'p32-g2': ['lecture-22'],
  'p32-g3': ['lecture-22'],
  'p33-g1': ['lecture-22'],
  'p33-g2': ['lecture-17', 'lecture-22'],
  'p33-g3': ['lecture-22'],
  'p34-g1': ['lecture-23'],
  'p34-g2': ['lecture-23'],
  'p34-g3': ['lecture-23'],
  'p36-g1': ['lecture-25'],
  'p36-g2': ['lecture-25'],
  'p36-g3': ['lecture-26'],
  'p42-g1': ['lecture-28'],
  'p42-g2': ['lecture-28'],
  'p42-g3': ['lecture-28'],
  'p43-g1': ['lecture-28'],
  'p45-g1': ['lecture-30'],
  'p45-g2': ['lecture-30'],
  'p45-g3': ['lecture-30'],
  'p45-g4': ['lecture-30'],
  'p47-g1': ['lecture-31'],
  'p47-g2': ['lecture-31'],
  'p50-g1': ['lecture-34'],
  'p54-g1': ['lecture-34'],
  'p54-g2': ['lecture-34'],
  'p56-g1': ['lecture-35'],
  'p57-g1': ['lecture-35'],
  'p59-g1': ['lecture-35'],
  'p60-g1': ['lecture-35'],
  'p71-g1': ['lecture-47'],
  'p71-g2': ['lecture-47'],
}

export function readLocalStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback
  try {
    return JSON.parse(window.localStorage.getItem(key) || JSON.stringify(fallback))
  } catch {
    return fallback
  }
}

export function groupStorageKey(subject, groupId) {
  return subject === 'med' ? groupId : `${subject}:${groupId}`
}

export function groupAnswerStorageKey(subject, group) {
  const key = groupStorageKey(subject, group.id)
  return group.answerRevision ? `${key}:${group.answerRevision}` : key
}

export function omitStudyRecords(records, storageIds) {
  let changed = false
  const next = {}
  for (const [key, value] of Object.entries(records)) {
    if (storageIds.has(key)) {
      changed = true
    } else {
      next[key] = value
    }
  }
  return changed ? next : records
}

export function readFavorites() {
  const stored = readLocalStorage('study-favorites-v1', null)
  const items = stored?.version === 1 && Array.isArray(stored.items)
    ? stored.items
    : readLocalStorage('med-favorites', [])
  return Array.isArray(items) ? unique(items.map((item) => String(item))) : []
}

export function topicCounts(groups) {
  const counts = {}
  for (const group of groups) counts[group.topic] = (counts[group.topic] || 0) + group.stems.length
  return counts
}

export function navigationLectureIds(subject, group) {
  const override = subject === 'med' ? MED_CHAPTER_OVERRIDES[group.id] : null
  const ids = override || (chapterLectureIds(group).length ? chapterLectureIds(group) : (group.lectureEvidence?.lectureId ? [group.lectureEvidence.lectureId] : []))
  if (subject !== 'med') return unique(ids.map((id) => String(id)).filter(Boolean))
  const range = MED_LECTURE_TOPIC_RANGES[group.topic]
  if (!range) return unique(ids.map((id) => String(id)).filter(Boolean))
  return unique(ids.map((id) => String(id)).filter(Boolean)).filter((id) => {
    if (!/^lecture-\d+$/.test(id)) return true
    const number = Number(String(id).replace('lecture-', ''))
    return number >= range[0] && number <= range[1]
  })
}

export function lectureChapterTree(content, subject) {
  const lectures = content.lectures || []
  const lectureMap = new Map(lectures.map((lecture) => [lecture.id, lecture]))
  const topics = unique((content.topics || []).filter((item) => item !== '全部'))
  return topics.map((topic) => {
    const topicGroups = content.groups.filter((group) => group.topic === topic)
    const chapterStats = new Map()
    let unassignedStemCount = 0
    const unassignedGroupIds = []
    for (const group of topicGroups) {
      const lectureIds = navigationLectureIds(subject, group).filter((id) => lectureMap.has(id))
      if (!lectureIds.length) {
        unassignedStemCount += group.stems.length
        unassignedGroupIds.push(group.id)
      }
      for (const lectureId of lectureIds) {
        const previous = chapterStats.get(lectureId) || { groupCount: 0, stemCount: 0, groupIds: [] }
        const assignedStemCount = group.stems.filter((stem) => stem.lectureId === lectureId).length || group.stems.length
        chapterStats.set(lectureId, {
          groupCount: previous.groupCount + 1,
          stemCount: previous.stemCount + assignedStemCount,
          groupIds: previous.groupIds.includes(group.id) ? previous.groupIds : [...previous.groupIds, group.id],
        })
      }
    }
    const chapters = lectures
      .filter((lecture) => chapterStats.has(lecture.id))
      .map((lecture) => ({ ...lecture, ...chapterStats.get(lecture.id), title: chapterDisplayTitle(lecture.title) }))
    if (unassignedStemCount) chapters.push({ id: `unassigned:${topic}`, title: '未关联讲义', groupCount: 0, stemCount: unassignedStemCount, groupIds: unassignedGroupIds, unassigned: true })
    return { topic, chapters }
  })
}
