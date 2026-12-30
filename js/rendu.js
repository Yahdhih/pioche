// Texte des cours -> HTML. Formules $…$ (KaTeX), `code`, **gras**, *italique*, blocs ```.

export const echap = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const formule = (tex, bloc) => {
  const k = globalThis.katex;
  if (!k) return `<code>${echap(tex)}</code>`;
  return k.renderToString(tex, { displayMode: bloc, throwOnError: false, strict: false, output: 'html' });
};

const colorer = c => {
  const re = /(\/\/[^\n]*|#(?!include|define|pragma|if|endif)[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(int|long|char|void|float|double|unsigned|size_t|struct|const|static|return|if|else|for|while|do|break|continue|let|var|in|end|then|type|function|func|go|chan|defer|range|select|case|default|package|import|from|def|class|True|False|None|nil|true|false|sizeof|NULL|new|atomic|volatile|switch|define|i32|i1|i8|i64|ptr|load|store|add|mul|icmp|br|ret|phi|label)\b|\b(0x[\da-fA-F]+|\d+(?:\.\d+)?)\b/g;
  let r = '', i = 0, m;
  while ((m = re.exec(c))) {
    if (m[0][0] === '#' && /[\w$"']/.test(c[m.index - 1] ?? '')) { re.lastIndex = m.index + 1; continue; }   // un # collé à un mot n'ouvre pas un commentaire
    r += echap(c.slice(i, m.index));
    const cl = m[1] ? 'c-com' : m[2] ? 'c-txt' : m[3] ? 'c-mot' : 'c-num';
    r += `<span class="${cl}">${echap(m[0])}</span>`;
    i = m.index + m[0].length;
  }
  return r + echap(c.slice(i));
};
export const blocCode = c => `<pre class="code"><code>${colorer(c)}</code></pre>`;
export const ligneCode = c => colorer(c);

// Une ligne ou un paragraphe, sans bloc.
export function fil(t, sauts = false) {
  const garde = [];
  const poser = h => `\u0001${garde.push(h) - 1}\u0002`;
  let s = String(t)
    .replace(/`([^`]+)`/g, (_, c) => poser(`<code${c.length <= 16 ? ' class="court"' : ''}>${echap(c)}</code>`))   // un code court ne se coupe pas en fin de ligne
    .replace(/\$\$([^$]+)\$\$/g, (_, f) => poser(formule(f, true)))
    .replace(/\$([^$\n]+)\$/g, (_, f) => poser(`<span class="tex">${formule(f, false)}</span>`));
  s = echap(s)
    .replace(/\*\*(\S(?:[^*]*?\S)?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(«’'\u0001\u0002])\*([^\s*](?:[^*]*?[^\s*])?)\*(?=$|[\s.,;:!?)»…\u0001\u0002])/g, '$1<em>$2</em>')
    .replace(/ ([?!:;»%])/g, '\u202f$1').replace(/« /g, '«\u202f').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f')
    .replace(/[\p{L}]+-t-(?:ils?|elles?|on)(?!\p{L})/gu, '<span class="ins">$&</span>');
  if (sauts) s = s.replace(/\n/g, '<br>');   // avant de remettre les formules : KaTeX met des retours à la ligne dans ses tracés
  while (/\u0001\d+\u0002/.test(s)) s = s.replace(/\u0001(\d+)\u0002/g, (_, i) => garde[i]);
  return s;
}

// Texte complet : paragraphes et blocs de code.
export function rendre(t) {
  return String(t).split(/(^```[^\n]*\n[\s\S]*?^```$)/m).map(m => {
    const c = /^```[^\n]*\n([\s\S]*?)\n?```$/.exec(m);
    if (c) return blocCode(c[1]);
    return m.split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p>${fil(p.trim(), true)}</p>`).join('');
  }).join('');
}

// Texte brut, pour les titres et les lecteurs d'écran.
export const brut = t => String(t).replace(/```[^\n]*\n?/g, '').replace(/[`$*]/g, '');
