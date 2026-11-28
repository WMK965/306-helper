import test from 'node:test'
import assert from 'node:assert/strict'
import { chapterDisplayTitle } from '../src/lib/study-navigation.js'

test('chapter titles drop the leading subject name', () => {
  assert.equal(chapterDisplayTitle('生理 泌尿概述'), '泌尿概述')
  assert.equal(chapterDisplayTitle('病理 生理性止血'), '生理性止血')
  assert.equal(chapterDisplayTitle('内科呼吸+外科 肺癌'), '肺癌')
  assert.equal(chapterDisplayTitle('外科 其它外科总论'), '其它外科总论')
  assert.equal(chapterDisplayTitle('生化 糖代谢'), '糖代谢')
  assert.equal(chapterDisplayTitle('未关联讲义'), '未关联讲义')
})
