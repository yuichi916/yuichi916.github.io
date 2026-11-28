// Playgama 用 index.html の読み込み係（pg_loader.js）: Bridge の初期化がどうなっても、ゲームの module を 1 回だけ読む
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = readFileSync(new URL('./pg_loader.js', import.meta.url), 'utf8');

// bridge: undefined（Bridge が無い）か { initialize }。待ち時間は 4 秒を 20ms に縮める
async function run(bridge, pre = null, imgs = []) {
  const added = [], head = [], cls = new Set(['noext', 'preboot']);
  const ctx = {
    console: { warn() {} },
    Promise,
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 20)),
    document: {
      createElement: () => ({}), head: { appendChild: l => head.push(l) },
      querySelectorAll: sel => (sel === 'img[data-pgsrc]' ? imgs.filter(i => i.getAttribute('data-pgsrc')) : []),
      body: { appendChild: s => added.push(s), classList: { remove: c => cls.delete(c), contains: c => cls.has(c) } },
    },
  };
  ctx.cls = cls;
  ctx.window = ctx;
  if (pre) ctx.__tnPre = pre;
  if (bridge) ctx.bridge = bridge;
  let threw = null, headAtStart = -1;
  try { vm.runInNewContext(CODE, ctx); headAtStart = head.length; } catch (e) { threw = e; }
  await new Promise(r => setTimeout(r, 80));
  return { added, head, headAtStart, threw, cls };
}

const ok = ({ added, threw }) => {
  assert.equal(threw, null, `読み込み係が例外で止まった: ${threw}`);
  assert.equal(added.length, 1, 'module を 1 回だけ足す');
  assert.equal(added[0].type, 'module');
  assert.equal(added[0].src, 'assets/tsunagu-naraberu/app.js');
};

test('初期化が成功する', async () => ok(await run({ initialize: () => Promise.resolve() })));
test('初期化が失敗する（reject）', async () => ok(await run({ initialize: () => Promise.reject(new Error('x')) })));
test('初期化がその場で例外を出す', async () => ok(await run({ initialize: () => { throw new Error('sync'); } })));
test('初期化が返事をしない（4 秒で始める）', async () => ok(await run({ initialize: () => new Promise(() => {}) })));
test('Bridge が無い', async () => ok(await run(undefined)));

// 2026-11-28 Playgama の決まり「Bridge を先に読み、bridge.initialize() を待ってからゲームのエンジンと素材を読む」（SDK の必須の手順）:
// 先読み（modulepreload・絵の preload）も初期化が終わってから入れる（前は起動前の HTML に入れていた）
test('先読みの指示は、初期化が終わってから入れる（module と絵）', async () => {
  let done;
  const init = new Promise(r => { done = r; });
  const pre = ['assets/tsunagu-naraberu/app.js', 'assets/tsunagu-naraberu/config.js', 'assets/tsunagu-naraberu/chara/hinata/select.webp'];
  const runP = run({ initialize: () => init }, pre);
  await new Promise(r => setTimeout(r, 5));
  done();
  const r = await runP;
  assert.equal(r.headAtStart, 0, '初期化の前には何も入れない');
  assert.deepEqual(r.head.map(l => [l.rel, l.href, l.as || null]), [
    ['modulepreload', pre[0], null], ['modulepreload', pre[1], null], ['preload', pre[2], 'image'],
  ]);
  ok(r);
});

// 2026-11-28 同じ決まり: 起動前の HTML の絵（題名の一枚絵・ロゴなど）も、初期化のあとで読む（組み上げが src を data-pgsrc にしておく）。
// 起動前の印（body.preboot: 背景の絵の層を出さない・端末の字形）も初期化のあとで外す
test('絵の src と起動前の印は、初期化が終わってから', async () => {
  let done;
  const init = new Promise(r => { done = r; });
  const mk = u => { const a = { 'data-pgsrc': u }; return { src: '', getAttribute: k => a[k] ?? null, removeAttribute: k => { delete a[k]; } }; };
  const imgs = [mk('assets/tsunagu-naraberu/kv/rin.webp'), mk('assets/tsunagu-naraberu/brand/logo.webp')];
  const runP = run({ initialize: () => init }, null, imgs);
  await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(imgs.map(i => i.src), ['', ''], '初期化の前は読まない');
  done();
  const r = await runP;
  assert.deepEqual(imgs.map(i => i.src), ['assets/tsunagu-naraberu/kv/rin.webp', 'assets/tsunagu-naraberu/brand/logo.webp']);
  assert.equal(r.cls.has('preboot'), false, '起動前の印を外す');
  assert.equal(r.cls.has('noext'), true);
  ok(r);
});
