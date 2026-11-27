// 仕掛けの紹介（2026-11-28 依頼主「ギミックが違うステージの意味がわからない」）: 試合の開始の合図の前に、
// 盤と盤の間の絵の札（絵と一語）と、盤の上の実演で 1 回見せる。札は大事な順に 2 枚まで（設計 28c-1・2）
// 雲が割れる（breakSec）は話の山場なので先に見せない
export const RULE_ORDER = ['coop', 'shield', 'low', 'fill', 'flip', 'slow'];

export function ruleCards(rules) {
  const r = rules || {};
  return RULE_ORDER.filter(k => r[k]).slice(0, 2).map(key => ({ key, label: `rule.${key}` }));
}

// 実演の長さ（秒）: 札 1 枚 1.4 秒、2 枚目は 0.8 秒足す。札が無ければ 0
export function introSec(rules) {
  const n = ruleCards(rules).length;
  return n === 0 ? 0 : n === 1 ? 1.4 : 2.2;
}
