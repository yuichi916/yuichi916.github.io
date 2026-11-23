// Playgama 用 index.html の読み込み係（pg_loader.js）: Bridge の初期化がどうなっても、ゲームの module を 1 回だけ読む
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = readFileSync(new URL('./pg_loader.js', import.meta.url), 'utf8');

// bridge: undefined（Bridge が無い）か { initialize }。待ち時間は 4 秒を 20ms に縮める
async function run(bridge) {
  const added = [];
  const ctx = {
    console: { warn() {} },
    Promise,
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 20)),
    document: { createElement: () => ({}), body: { appendChild: s => added.push(s) } },
  };
  ctx.window = ctx;
  if (bridge) ctx.bridge = bridge;
  let threw = null;
  try { vm.runInNewContext(CODE, ctx); } catch (e) { threw = e; }
  await new Promise(r => setTimeout(r, 80));
  return { added, threw };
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
