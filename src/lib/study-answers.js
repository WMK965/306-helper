export function unique(values) {
  return [...new Set(values)]
}

export function answerLetters(stem) {
  return unique((stem.answer || []).map((item) => String(item)))
}

export function answerValues(stem) {
  return (stem.answer || []).map((item) => String(item))
}

export function isRankingStem(stem) {
  return stem.answerMode === '排序'
}

export function isFillStem(stem) {
  return stem.answerMode === '填空'
}

export function isMultiStem(group, stem) {
  return !isFillStem(stem) && (stem.answerMode === '多选' || isRankingStem(stem))
}

export function normalizeSelection(selection) {
  return unique((selection || []).map((item) => String(item))).sort()
}

export function isUnresolvedStem(stem) {
  return stem.answerState === '待补答案' || stem.answerState === '待原题页核对' || stem.answerMode === '待核对' || answerLetters(stem).length === 0
}

export function sameAnswer(a, b, ordered = false) {
  if (ordered) return JSON.stringify(unique((a || []).map((item) => String(item)))) === JSON.stringify(unique((b || []).map((item) => String(item))))
  return JSON.stringify(normalizeSelection(a)) === JSON.stringify(normalizeSelection(b))
}

export function normalizeFillValue(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[－—–~至]/g, '～')
    .replace(/[，,]/g, '、')
}

export function stemIsCorrect(selection, stem) {
  const candidates = [isFillStem(stem) ? answerValues(stem) : answerLetters(stem), ...(stem.acceptedAnswers || [])]
  if (isFillStem(stem)) {
    const normalize = (value) => stem.ignorePunctuation
      ? normalizeFillValue(value).replace(/[，,、；;。.!！?？“”"'‘’：:《》〈〉（）()]/g, '')
      : normalizeFillValue(value)
    return candidates.some((candidate) => candidate.length === (selection || []).length && candidate.every((value, index) => normalize(value) === normalize(selection[index])))
  }
  return candidates.some((candidate) => sameAnswer(selection, candidate, isRankingStem(stem)))
}
