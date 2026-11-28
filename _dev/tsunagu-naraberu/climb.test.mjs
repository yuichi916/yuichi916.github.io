// 長く遊ぶ: 十二段のぼり・毎日の約束
import test from 'node:test';
import assert from 'node:assert/strict';
import { roster, CHAR } from '../../assets/tsunagu-naraberu/characters.js';
import { LEVELS } from '../../assets/tsunagu-naraberu/config.js';
import { climbFloor, newClimb, climbAfter, CLIMB_LIVES, dateKey, dailyTasks, dailyOf, dailyRecord, streakNow, canRevive, climbRevive } from '../../assets/tsunagu-naraberu/climb.js';
import { dojoById } from '../../assets/tsunagu-naraberu/dojo.js';

test('のぼり: 段は上ほど強く、相手は自分以外、最初の 2 段は仕掛けなし。同じ種なら同じ', () => {
  const list = roster(null);
  const fs = Array.from({ length: 12 }, (_, i) => climbFloor(i + 1, 42, list, 'hinata'));
  for (const f of fs) { assert.ok(LEVELS[f.level]); assert.notEqual(f.opp, 'hinata'); assert.equal(CHAR[f.opp].faction, f.oppKind); }
  assert.equal(fs[0].gimmick, 'none'); assert.equal(fs[1].gimmick, 'none'); assert.equal(fs[11].level, 'おに');
  assert.deepEqual(climbFloor(7, 42, list, 'hinata'), fs[6]);
  assert.ok(new Set(Array.from({ length: 40 }, (_, s) => climbFloor(5, s, list, 'rin').gimmick)).size >= 3, '仕掛けがばらける');
});
test('のぼり: 勝てば次の段、12 段で頂上。負けると灯が減り、3 つで終わり', () => {
  let c = newClimb(1); assert.equal(c.lives, CLIMB_LIVES);
  c = climbAfter(c, true); assert.equal(c.floor, 2);
  c = climbAfter(c, false); assert.equal(c.lives, 2); assert.equal(c.floor, 2); assert.equal(c.done, false);
  c = climbAfter(climbAfter(c, false), false); assert.equal(c.done, true); assert.equal(c.top, false);
  let t = { ...newClimb(2), floor: 12 }; t = climbAfter(t, true); assert.equal(t.done, true); assert.equal(t.top, true);
});
test('毎日の約束: 日付で決まる 3 つ（稽古・CPU・数）。同じ日は同じ、違う日はたいてい違う', () => {
  const a = dailyTasks('2026-11-26');
  assert.deepEqual(a.map(x => x.type).slice(0, 2), ['dojo', 'cpu']); assert.ok(['chain', 'offset', 'wins'].includes(a[2].type));
  assert.ok(dojoById(a[0].id)); assert.deepEqual(dailyTasks('2026-11-26'), a);
  const days = Array.from({ length: 10 }, (_, i) => JSON.stringify(dailyTasks(`2026-12-${String(i + 1).padStart(2, '0')}`)));
  assert.ok(new Set(days).size >= 6);
  assert.equal(dateKey(new Date(2026, 0, 5)), '2026-01-05');
});
test('毎日の約束: 果たした印・数の積み上げ・3 つ果たすと続いた日数が増える（とんだら 1 から）', () => {
  const key = '2026-11-26', tasks = dailyTasks(key);
  let more = { v: 1, dojo: {} };
  let r = dailyRecord(more, key, { type: 'dojo', id: tasks[0].id }); more = r.more; assert.equal(dailyOf(more, key).done[0], true); assert.equal(r.fresh, false);
  r = dailyRecord(more, key, { type: 'win', level: 'おに', maxChain: 9, offsets: 9 }); more = r.more;
  if (tasks[2].type === 'wins') { r = dailyRecord(more, key, { type: 'win', level: 'かんたん', maxChain: 1, offsets: 0 }); more = r.more; }
  assert.deepEqual(dailyOf(more, key).done, [true, true, true]); assert.equal(r.fresh, true); assert.equal(more.streak, 1);
  assert.equal(dailyRecord(more, key, { type: 'win', level: 'おに' }).fresh, false, '2 回目は数えない');
  assert.equal(streakNow(more, key), 1); assert.equal(streakNow(more, '2026-11-27'), 1); assert.equal(streakNow(more, '2026-11-29'), 0);
  const next = '2026-11-27', t2 = dailyTasks(next);
  let m2 = more;
  m2 = dailyRecord(m2, next, { type: 'dojo', id: t2[0].id }).more;
  m2 = dailyRecord(m2, next, { type: 'win', level: 'おに', maxChain: 9, offsets: 9 }).more;
  m2 = dailyRecord(m2, next, { type: 'win', level: 'おに', maxChain: 9, offsets: 9 }).more;
  assert.equal(m2.streak, 2);
  assert.deepEqual(dailyOf(m2, '2026-12-25').done, [false, false, false], '別の日は新しい約束');
});

// 2026-11-28 報酬つき広告（一筆花火 2 の「広告を見て続ける」と同じ）: 灯が尽きて終わったら、1 回ののぼりにつき 1 回だけ、灯 1 つで同じ段から続けられる
test('のぼり: 灯が尽きたら 1 回だけ「広告で続ける」。頂上・続けたあとは出さない', () => {
  let c = newClimb(7, 'hinata');
  assert.equal(canRevive(c), false, 'まだ終わっていない');
  for (let i = 0; i < CLIMB_LIVES; i++) c = climbAfter(c, false);
  assert.equal(c.done, true);
  assert.equal(canRevive(c), true);
  const floor = c.floor;
  c = climbRevive(c);
  assert.deepEqual([c.done, c.lives, c.floor, c.revived], [false, 1, floor, true], '灯 1 つで同じ段から');
  c = climbAfter(c, false);
  assert.equal(c.done, true);
  assert.equal(canRevive(c), false, '続けるのは 1 回だけ');
  let top = newClimb(7, 'hinata');
  for (let i = 0; i < 12; i++) top = climbAfter(top, true);
  assert.equal(top.top, true);
  assert.equal(canRevive(top), false, '頂上は出さない');
});
