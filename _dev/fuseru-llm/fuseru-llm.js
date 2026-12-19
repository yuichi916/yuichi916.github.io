/* fuseru-llm.js — 手元のLLM（llama.cpp の llama-server, 127.0.0.1:8083）に人名だけを探させる。
 * 送り先はこのPCの中だけ。ページの Content-Security-Policy も 127.0.0.1:8083 しか許していない。 */
(function () {
  'use strict';
  var URL = 'http://127.0.0.1:8083/v1/chat/completions';
  var HONORIFIC = /(様|さま|さん|氏|先生|殿|くん|君|ちゃん)$/;
  function prompt(text) {
    return '次の文章に出てくる「人の名前」を、文中の書き方のまま、すべて挙げてください。\n' +
      '- 姓だけ、名だけ、フルネーム、ふりがな（ひらがな・カタカナ・ローマ字）も、それぞれ1つとして挙げる\n' +
      '- 会社名・店名・団体名・地名・役職・敬称（様・さん・氏・先生）は含めない\n' +
      '- 人名が1つもなければ空の配列\n\n文章：\n"""\n' + text + '\n"""';
  }
  // key：llama-server を --api-key-file 付きで立てたときの鍵。ページの中だけで使い、保存しない
  function findNames(text, key) {
    var headers = { 'content-type': 'application/json' };
    if (key) headers.authorization = 'Bearer ' + key;
    return fetch(URL, {
      method: 'POST', headers: headers,
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt(text) }], temperature: 0, max_tokens: 2048,
        chat_template_kwargs: { enable_thinking: false }, reasoning_effort: 'low',  // 採点スクリプトと同じ。Qwen3 は考えるモードのままだと、考えるだけで上限（1,024で再現）を使い切り、答えの欄が空になることがある
        response_format: { type: 'json_schema', json_schema: { name: 'names', schema: { type: 'object', properties: { names: { type: 'array', items: { type: 'string' } } }, required: ['names'] } } }
      })
    }).then(function (r) {
      if (r.status === 401) throw new Error('鍵が違います（llama-server の --api-key-file）');
      return r.json();
    }).then(function (j) {
      var names = JSON.parse(j.choices[0].message.content).names || [];
      return Array.from(new Set(names.map(function (n) { return String(n).trim().replace(HONORIFIC, ''); }).filter(Boolean)))
        .sort(function (a, b) { return b.length - a.length; });
    });
  }
  window.FuseruLLM = { findNames: findNames };
})();
