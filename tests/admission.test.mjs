import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTERS, isFreeAdmission, normalizeExhibitionFees, prepare, detailHtml } from '../public/common.js';

const paid = [
  '성인 23,000원 / 청소년 18,000원 / 어린이 15,000원 / 36개월 미만 무료',
  '성인 8,000원 / 청소년 6,000원 / 어린이 4,000원 / 만 6세 미만 미취학 아동 및 만 65세 이상 무료',
];
test('only general free admission gets the free label', () => {
  for (const price of ['무료', '무료관람', '관람료: 무료', '0원', '무료 / ※ 경복궁 관람료 별도', '무료 / ※ 경복궁 입장료 3,000원 별도']) assert.equal(isFreeAdmission(price), true, price);
  for (const price of [...paid, '-', '미정', '36개월 미만 무료', '유료 / 어린이 무료', '무료 / 성인 8,000원', '유료 3,000~5,000원']) assert.equal(isFreeAdmission(price), false, price);
});
test('old cached flags are corrected without losing price text', () => {
  const data = { venues: [{ id: 'v', name: '미술관', sigungu: '종로구' }], exhibitions: [...paid, '무료'].map((price, i) => ({ seq: i, price, start: '2026-12-01', end: '2027-03-01', venueId: 'v', isFree: true })) };
  assert.deepEqual(normalizeExhibitionFees(data).exhibitions.map(e => e.isFree), [false, false, true]);
  const { exhibitions } = prepare(data, '2026-12-18');
  const filter = FILTERS.find(f => f.id === 'free');
  assert.deepEqual(exhibitions.filter(filter.test).map(e => e.seq), [2]);
  assert.deepEqual(exhibitions.map(e => e.price), [...paid, '무료']);
  assert.doesNotMatch(detailHtml(exhibitions[0], exhibitions), /관람료는 무료/);
  assert.match(detailHtml(exhibitions[2], exhibitions), /관람료는 무료/);
});
