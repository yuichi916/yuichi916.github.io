// Playgama 用の書き出し: index.html の「ゲームを読むまでの画面」に入れる英語の文とアイコンを JSON で出す。
// 使い方: node _dev/tsunagu-naraberu/pg_static.mjs <stage のフォルダ>   （pg_bake_text.mjs のあとに。辞書は焼き直したもの）
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const stage = process.argv[2];
if (!stage) { console.error('usage: node pg_static.mjs <stage>'); process.exit(2); }
const dir = path.join(stage, 'assets', 'tsunagu-naraberu');
const load = async f => import(pathToFileURL(path.join(dir, f)).href);
const en = (await load('text-en.js')).default;
const { ICONS } = await load('icons.js');
process.stdout.write(JSON.stringify({ en, icons: ICONS }));
