// Playgama 用の書き出し: stage の text-ja.js・text-en.js に text-pg.js の上書きを重ねて書き直す
// （zip の中にほかのゲームの名前を残さない：Playgama の要件 4.2.3）。サイト用の作業場所のファイルは触らない。
// 使い方: node _dev/tsunagu-naraberu/pg_bake_text.mjs <stage のフォルダ>
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const stage = process.argv[2];
if (!stage) { console.error('usage: node pg_bake_text.mjs <stage>'); process.exit(2); }
const dir = path.join(stage, 'assets', 'tsunagu-naraberu');
const load = async f => (await import(pathToFileURL(path.join(dir, f)).href)).default;

const PG = await load('text-pg.js');
for (const [lang, file] of [['ja', 'text-ja.js'], ['en', 'text-en.js']]) {
  const merged = { ...(await load(file)), ...(PG[lang] || {}) };
  const body = `// Playgama 用に書き出した辞書（text-pg.js の上書きを重ねたもの）。元は作業場所の ${file}\r\nexport default ${JSON.stringify(merged, null, 1)};\r\n`;
  writeFileSync(path.join(dir, file), body, 'utf8');
  console.log(`baked ${file} (${Object.keys(merged).length} keys)`);
}
