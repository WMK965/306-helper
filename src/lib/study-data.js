import testCatalog from '../data/supplement-tests-catalog.json'
import foundationMockExamCatalog from '../data/foundation-mock-exam-catalog.json'
import { applyReviewedEvidence } from '../med-lecture-evidence.js'
import { organizePoliticsContent } from '../politics-navigation.js'
import { testCollectionForSubject } from '../supplement-tests.js'
import { unique } from './study-answers.js'

export const ALL_TEST_CATALOG = [...testCatalog, ...foundationMockExamCatalog]
export const TEST_COLLECTIONS = Object.fromEntries([...new Set(ALL_TEST_CATALOG.map(paper => paper.subject))].map(subject => [subject, testCollectionForSubject(ALL_TEST_CATALOG, subject)]))
const TEST_SOURCE_CATEGORIES = new Map(ALL_TEST_CATALOG.flatMap(source => source.groupIds.map(id => [id, source.category])))
export const XUECHENG_37_TITLE = '37不yy老师的学成选择题'
export const XUECHENG_37_LOADERS = {
  med: () => import('../data/med-xuecheng-37-data.json'),
  pathology: () => import('../data/pathology-xuecheng-37-data.json'),
  physiology: () => import('../data/physiology-xuecheng-37-data.json'),
  biochemistry: () => import('../data/biochemistry-xuecheng-37-data.json'),
  surgery: () => import('../data/surgery-xuecheng-37-data.json'),
}
export const EASY_REVIEW_LOADERS = {
  med: () => import('../data/med-easy-review-2027-data.json'),
  pathology: () => import('../data/pathology-easy-review-2027-data.json'),
  surgery: () => import('../data/surgery-easy-review-2027-data.json'),
  physiology: () => import('../data/physiology-easy-review-2027-data.json'),
  biochemistry: () => import('../data/biochemistry-easy-review-2027-data.json'),
}
export const testSourceCategory = group => TEST_SOURCE_CATEGORIES.get(group.id) || (group.questionAuthor ? group.sourceLabel : '')

export const EMPTY_CONTENT = {
  meta: { lectureCount: 0, sourceLabel: '', sourcePages: 0 },
  topics: ['全部'],
  groups: [{ id: 'loading', topic: '全部', kindLabel: '', options: [], stems: [], lectureIds: [] }],
  pages: [],
  lectures: [],
}

export const loadJson = (loader) => loader().then((module) => module.default)

export const appendSupplement = (content, supplement) => ({
  ...content,
  meta: {
    ...content.meta,
    groupCount: content.groups.length + supplement.groups.length,
    stemCount: [...content.groups, ...supplement.groups].reduce((count, group) => count + group.stems.length, 0),
    supplementCount: supplement.groups.length,
    lectureCount: unique([...(content.lectures || []).map(lecture => lecture.id), ...(supplement.lectures || []).map(lecture => lecture.id)]).length,
  },
  topics: unique([...(content.topics || []), ...(supplement.topics || [])]),
  groups: [...content.groups, ...supplement.groups],
  pages: [...content.pages, ...supplement.pages],
  lectures: [...(content.lectures || []), ...(supplement.lectures || []).filter(lecture => !(content.lectures || []).some(existing => existing.id === lecture.id))],
})

const BIOCHEMISTRY_DIRECTORY = {
  糖代谢: [
    '糖无氧氧化与糖有氧氧化',
    '红细胞代谢与高能化合物',
    '磷酸戊糖途径',
    '糖原合成与分解',
    '糖异生',
    '糖代谢关键酶与中间物',
  ],
  生物氧化: [
    '胞浆还原当量穿梭与 ATP',
    '呼吸链组成与 P/O 比值',
    '氧化磷酸化调节与抑制',
  ],
}

export function biochemistryParentForTopic(topic) {
  return Object.entries(BIOCHEMISTRY_DIRECTORY).find(([, topics]) => topics.includes(topic))?.[0] || ''
}

export const CONTENT_LOADERS = {
  politics: async () => {
    // This loader runs in useEffect. Keep its PDF proof images out of the unused SSR bundle.
    if (import.meta.env.SSR) return EMPTY_CONTENT
    const [practice, matching, technique, bookCompletion, techniqueCompletion, dailySelftest] = await Promise.all([
      loadJson(() => import('../data/politics-data.json')),
      loadJson(() => import('../data/politics-selftest-data.json')),
      loadJson(() => import('../data/politics-technique-data.json')),
      loadJson(() => import('../data/politics-selftest-completion.json')),
      loadJson(() => import('../data/politics-technique-completion.json')),
      loadJson(() => import('../data/politics-daily-selftest-data.json')),
    ])
    return organizePoliticsContent(practice, matching, technique, bookCompletion, techniqueCompletion, dailySelftest)
  },
  med: async () => {
    const [content, homework, exam, practitioner, practitionerLower, foundationMockExam, reviewedEvidence, remainingEvidence] = await Promise.all([
      loadJson(() => import('../data/med-data.json')),
      loadJson(() => import('../data/med-teacher-supplement.json')),
      loadJson(() => import('../data/med-stage-exam-data.json')),
      loadJson(() => import('../data/med-practitioner-upper-data.json')),
      loadJson(() => import('../data/med-practitioner-lower-data.json')),
      loadJson(() => import('../data/med-foundation-mock-exam-data.json')),
      loadJson(() => import('../data/med-reviewed-lecture-evidence.json')),
      loadJson(() => import('../data/med-remaining-reviewed-lecture-evidence.json')),
    ])
    return applyReviewedEvidence(appendSupplement(content, {
      groups: [...homework.groups, ...exam.groups, ...practitioner.groups, ...practitionerLower.groups, ...foundationMockExam.groups],
      pages: [...homework.pages, ...exam.pages, ...practitioner.pages, ...practitionerLower.pages, ...foundationMockExam.pages],
      topics: foundationMockExam.topics,
      lectures: foundationMockExam.lectures,
    }), reviewedEvidence, remainingEvidence)
  },
  pathology: async () => {
    const [content, homework, exam, foundationMockExam, reviewedEvidence] = await Promise.all([
      loadJson(() => import('../data/pathology-data.json')),
      loadJson(() => import('../data/pathology-teacher-supplement.json')),
      loadJson(() => import('../data/pathology-stage-exam-data.json')),
      loadJson(() => import('../data/pathology-foundation-mock-exam-data.json')),
      loadJson(() => import('../data/pathology-reviewed-lecture-evidence.json')),
    ])
    return applyReviewedEvidence(appendSupplement({
      ...content,
      topics: unique([...content.topics.filter((topic) => topic !== '综合'), ...exam.topics, '综合']),
    }, {
      groups: [...homework.groups, ...exam.groups, ...foundationMockExam.groups],
      pages: [...homework.pages, ...exam.pages, ...foundationMockExam.pages],
      topics: foundationMockExam.topics,
      lectures: foundationMockExam.lectures,
    }), reviewedEvidence)
  },
  physiology: async () => {
    const [content, supplement, exam, endocrineSummary, foundationMockExam, reviewedEvidence] = await Promise.all([
      loadJson(() => import('../data/physiology-data.json')),
      loadJson(() => import('../data/physiology-teacher-supplement.json')),
      loadJson(() => import('../data/physiology-stage-exam-data.json')),
      loadJson(() => import('../data/physiology-endocrine-summary-data.json')),
      loadJson(() => import('../data/physiology-foundation-mock-exam-data.json')),
      loadJson(() => import('../data/physiology-reviewed-lecture-evidence.json')),
    ])
    return applyReviewedEvidence(appendSupplement(content, {
      groups: [...supplement.groups, ...exam.groups, ...endocrineSummary.groups, ...foundationMockExam.groups],
      pages: [...supplement.pages, ...exam.pages, ...endocrineSummary.pages, ...foundationMockExam.pages],
      topics: foundationMockExam.topics,
      lectures: foundationMockExam.lectures,
    }), reviewedEvidence)
  },
  surgery: async () => {
    const [surgeryContent, surgeryFractureContent, surgeryDeformityContent, surgeryChronicInjuryContent, surgeryOrthoMixedContent, surgeryOrthoInfectionContent, surgeryNonpurulentArthritisContent, surgeryBoneTumorContent, surgeryTrunkSpineContent, surgeryDegenerativeSpineContent, surgeryLimbFractureContent, surgeryGeneralContent, surgeryGeneralCoreContent, surgeryGeneralLateContent, surgeryTeacherContent, surgeryExamContent, surgeryPractitionerContent, surgeryPractitionerLowerContent, foundationMockExam, updatedEvidence] = await Promise.all([
      loadJson(() => import('../data/surgery-data.json')),
      loadJson(() => import('../data/surgery-fracture-data.json')),
      loadJson(() => import('../data/surgery-deformity-data.json')),
      loadJson(() => import('../data/surgery-chronic-injury-data.json')),
      loadJson(() => import('../data/surgery-ortho-mixed-data.json')),
      loadJson(() => import('../data/surgery-ortho-infection-data.json')),
      loadJson(() => import('../data/surgery-nonpurulent-arthritis-data.json')),
      loadJson(() => import('../data/surgery-bone-tumor-data.json')),
      loadJson(() => import('../data/surgery-trunk-spine-data.json')),
      loadJson(() => import('../data/surgery-degenerative-spine-data.json')),
      loadJson(() => import('../data/surgery-limb-fracture-data.json')),
      loadJson(() => import('../data/surgery-general-data.json')),
      import('../data/surgery-general-core-data.js').then((module) => module.default),
      import('../data/surgery-general-late-data.js'),
      loadJson(() => import('../data/surgery-teacher-supplement.json')),
      loadJson(() => import('../data/surgery-stage-exam-data.json')),
      loadJson(() => import('../data/surgery-practitioner-upper-data.json')),
      loadJson(() => import('../data/surgery-practitioner-lower-data.json')),
      loadJson(() => import('../data/surgery-foundation-mock-exam-data.json')),
      loadJson(() => import('../data/surgery-updated-lecture-evidence.json')),
    ])
    return applyReviewedEvidence(appendSupplement({
      ...surgeryContent,
      meta: { ...surgeryContent.meta, lectureCount: surgeryContent.meta.lectureCount + surgeryTeacherContent.lectures.length + surgeryExamContent.lectures.length + surgeryPractitionerContent.lectures.length },
      lectures: [...surgeryContent.lectures, ...surgeryTeacherContent.lectures, ...surgeryExamContent.lectures, ...surgeryPractitionerContent.lectures, ...surgeryPractitionerLowerContent.lectures],
      topics: [...surgeryContent.topics.filter((topic) => topic !== '综合'), '骨科', '外科总论', '综合'],
      groups: [...surgeryContent.groups, ...surgeryFractureContent.groups, ...surgeryDeformityContent.groups, ...surgeryChronicInjuryContent.groups, ...surgeryOrthoMixedContent.groups, ...surgeryOrthoInfectionContent.groups, ...surgeryNonpurulentArthritisContent.groups, ...surgeryBoneTumorContent.groups, ...surgeryTrunkSpineContent.groups, ...surgeryDegenerativeSpineContent.groups, ...surgeryLimbFractureContent.groups, ...surgeryGeneralCoreContent.groups, ...surgeryGeneralLateContent.surgeryGeneralInfectionGroups, ...surgeryGeneralContent.groups, ...surgeryGeneralLateContent.surgeryGeneralLaterGroups],
    }, {
      groups: [...surgeryTeacherContent.groups, ...surgeryExamContent.groups, ...surgeryPractitionerContent.groups, ...surgeryPractitionerLowerContent.groups, ...foundationMockExam.groups],
      pages: [...surgeryTeacherContent.pages, ...surgeryExamContent.pages, ...surgeryPractitionerContent.pages, ...surgeryPractitionerLowerContent.pages, ...foundationMockExam.pages],
      topics: foundationMockExam.topics,
      lectures: foundationMockExam.lectures,
    }), updatedEvidence)
  },
  biochemistry: async () => {
    const [biochemistryContent, biochemistryLecture2Content, biochemistryLecture3Content, biochemistryLecture4Content, biochemistryLecture5Content, biochemistryLecture6Content, biochemistryLecture7Content, biochemistryLecture8Content, biochemistryLecture9Content, biochemistryLecture10Content, biochemistryLecture11Content, biochemistryLecture12Content, biochemistryLecture13Content, biochemistryLecture14Content, biochemistryLecture15Content, biochemistryLecture16Content, biochemistryLecture17Content, biochemistryLecture18Content, biochemistryLecture19Content, biochemistryLecture20Content, biochemistryTeacherContent, biochemistryExamContent, foundationMockExam, metabolismSites, reviewedEvidence] = await Promise.all([
      loadJson(() => import('../data/biochemistry-data.json')),
      loadJson(() => import('../data/biochemistry-lecture2-data.json')),
      loadJson(() => import('../data/biochemistry-lecture3-data.json')),
      loadJson(() => import('../data/biochemistry-lecture4-data.json')),
      loadJson(() => import('../data/biochemistry-lecture5-data.json')),
      loadJson(() => import('../data/biochemistry-lecture6-data.json')),
      loadJson(() => import('../data/biochemistry-lecture7-data.json')),
      loadJson(() => import('../data/biochemistry-lecture8-data.json')),
      loadJson(() => import('../data/biochemistry-lecture9-data.json')),
      loadJson(() => import('../data/biochemistry-lecture10-data.json')),
      loadJson(() => import('../data/biochemistry-lecture11-data.json')),
      loadJson(() => import('../data/biochemistry-lecture12-data.json')),
      loadJson(() => import('../data/biochemistry-lecture13-data.json')),
      loadJson(() => import('../data/biochemistry-lecture14-data.json')),
      loadJson(() => import('../data/biochemistry-lecture15-data.json')),
      loadJson(() => import('../data/biochemistry-lecture16-data.json')),
      loadJson(() => import('../data/biochemistry-lecture17-data.json')),
      loadJson(() => import('../data/biochemistry-lecture18-data.json')),
      loadJson(() => import('../data/biochemistry-lecture19-data.json')),
      loadJson(() => import('../data/biochemistry-lecture20-data.json')),
      loadJson(() => import('../data/biochemistry-teacher-supplement.json')),
      loadJson(() => import('../data/biochemistry-stage-exam-data.json')),
      loadJson(() => import('../data/biochemistry-foundation-mock-exam-data.json')),
      loadJson(() => import('../data/biochemistry-metabolism-sites-data.json')),
      loadJson(() => import('../data/biochemistry-reviewed-lecture-evidence.json')),
    ])
    const allContents = [biochemistryContent, biochemistryLecture2Content, biochemistryLecture3Content, biochemistryLecture4Content, biochemistryLecture5Content, biochemistryLecture6Content, biochemistryLecture7Content, biochemistryLecture8Content, biochemistryLecture9Content, biochemistryLecture10Content, biochemistryLecture11Content, biochemistryLecture12Content, biochemistryLecture13Content, biochemistryLecture14Content, biochemistryLecture15Content, biochemistryLecture16Content, biochemistryLecture17Content, biochemistryLecture18Content, biochemistryLecture19Content, biochemistryLecture20Content]
    const groups = [...allContents.flatMap((content) => content.groups), ...metabolismSites].map((group) => ({
      ...group,
      topic: biochemistryParentForTopic(group.topic) || group.topic,
    }))
    return applyReviewedEvidence(appendSupplement({
      ...biochemistryContent,
      meta: {
        ...biochemistryContent.meta,
        title: '生物化学题库',
        lectureCollectionTitle: reviewedEvidence.sourceFile.replace(/\.pdf$/i, ''),
        lectureCount: 20,
        groupCount: groups.length,
        stemCount: groups.reduce((sum, group) => sum + group.stems.length, 0),
        answerNote: `已收录第01～20讲题组、分章课后巩固及阶段考试；${biochemistryExamContent.meta.answerNote}`,
      },
      topics: ['糖代谢', '生物氧化', '脂代谢', '氨基酸与蛋白质', '核苷酸代谢', '胆色素代谢与生物转化', '酶', '维生素', '小基因', '核酸'],
      groups,
      pages: allContents.flatMap((content) => content.pages),
      lectures: allContents.flatMap((content) => content.lectures),
    }, {
      groups: [...biochemistryTeacherContent.groups, ...biochemistryExamContent.groups, ...foundationMockExam.groups],
      pages: [...biochemistryTeacherContent.pages, ...biochemistryExamContent.pages, ...foundationMockExam.pages],
      topics: foundationMockExam.topics,
      lectures: foundationMockExam.lectures,
    }), reviewedEvidence)
  },
}

// Each subject fetches its sprint-paper questions alongside the existing bank.
const SPRINT_LOADERS = {
  med: () => import('../data/med-sprint-exam-data.json'),
  pathology: () => import('../data/pathology-sprint-exam-data.json'),
  physiology: () => import('../data/physiology-sprint-exam-data.json'),
  surgery: () => import('../data/surgery-sprint-exam-data.json'),
  biochemistry: () => import('../data/biochemistry-sprint-exam-data.json'),
}
for (const [subject, loadSprint] of Object.entries(SPRINT_LOADERS)) {
  const loadExisting = CONTENT_LOADERS[subject]
  CONTENT_LOADERS[subject] = async () => {
    const [content, sprint] = await Promise.all([loadExisting(), loadJson(loadSprint)])
    return {
      ...appendSupplement(content, sprint),
      topics: unique([...content.topics, ...sprint.topics]),
      lectures: [...content.lectures, ...sprint.lectures],
    }
  }
}
