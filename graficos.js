/* Gráficos. Cada função devolve o desenho pronto em texto; os toques são tratados em app.js. */
const Graf = (() => {
'use strict';
const { brl, num } = Calc;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* marcas redondas no eixo: 0, 2.000, 4.000 */
function marcas(max) {
  max = Math.max(max, 1);
  const p = Math.pow(10, Math.floor(Math.log10(max / 3))), passo = p * [1, 2, 2.5, 5, 10].find(k => k * p * 3 >= max - 1e-9), n = Math.ceil(max / passo - 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => i * passo);
}
const tick = v => num(v, v % 1 ? 2 : 0);
/* coluna reta na base e arredondada na ponta */
const coluna = (x, y0, w, h) => { const r = Math.min(4, w / 2, h); return `M${x} ${y0}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`; };
function eixo(T, W, L, y) {
  return T.map(t => `<line class="${t ? 'grade' : 'base'}" x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/><text class="eixo" x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${tick(t)}</text>`).join('');
}
const margem = T => 12 + 6.6 * Math.max(...T.map(t => tick(t).length));

/* colunas lado a lado por mês. itens: [{id, rot, v:[a,b]}], cores: classes css */
function colunas({ id, W, H = 196, itens, sel, cores, nome }) {
  const T = marcas(Math.max(...itens.flatMap(i => i.v))), L = margem(T), y0 = H - 26, y = v => y0 - (y0 - 10) * v / T[T.length - 1];
  const f = (W - L) / itens.length, n = cores.length, b = Math.min(20, (f - 8) / n - 2), cada = Math.ceil(34 / f);
  return `<svg class="graf" id="${id}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(nome)}">${itens.map((it, i) => it.id === sel ? `<rect class="faixa" x="${L + i * f}" y="0" width="${f}" height="${H}" rx="8"/>` : '').join('')}${eixo(T, W, L, y)}${itens.map((it, i) => {
    const x = L + i * f + (f - n * (b + 2) + 2) / 2;
    return `<g class="col" data-col="${esc(it.id)}" tabindex="0" role="button" aria-label="${esc(it.dica)}"${it.id === sel ? ' aria-pressed="true"' : ''}><rect class="alvo" x="${L + i * f}" y="0" width="${f}" height="${H}"/>${it.v.map((v, k) => v > 0 ? `<path class="${cores[k]}" d="${coluna(x + k * (b + 2), y0, b, Math.max(1.5, y0 - y(v)))}"/>` : '').join('')}${i % cada ? '' : `<text class="eixo${it.id === sel ? ' forte' : ''}" x="${L + (i + .5) * f}" y="${H - 8}" text-anchor="middle">${esc(it.rot)}</text>`}</g>`;
  }).join('')}</svg>`;
}

/* gasto acumulado no mês contra o limite. ac: acumulado por dia, até o último dia com valor */
function ritmo({ id, W, H = 196, ac, nd, limite, dia, nome }) {
  const T = marcas(Math.max(limite, ac.length ? ac[ac.length - 1] : 0)), L = margem(T), R = 10, y0 = H - 26, y = v => y0 - (y0 - 10) * v / T[T.length - 1];
  const x = d => L + 6 + (W - L - R - 6) * (d - 1) / (nd - 1), u = ac.length, P = ac.map((v, i) => `${x(i + 1).toFixed(1)} ${y(v).toFixed(1)}`);
  const marc = [1, 5, 10, 15, 20, 25, nd].filter((d, i, a) => d === nd || nd - d > 3);
  return `<svg class="graf" id="${id}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(nome)}" data-l="${L + 6}" data-r="${W - R}" data-nd="${nd}">${eixo(T, W, L, y)}${u ? `<path class="lavado" d="M${x(1)} ${y0}L${P.join('L')}L${x(u)} ${y0}z"/>` : ''}<line class="limite" x1="${x(1)}" y1="${y(limite / nd)}" x2="${x(nd)}" y2="${y(limite)}"/>${u ? `<path class="traco" d="M${P.join('L')}"/>` : ''}${dia ? `<line class="fio" x1="${x(dia)}" x2="${x(dia)}" y1="4" y2="${y0}"/>${dia <= u ? `<circle class="ponto" cx="${x(dia)}" cy="${y(ac[dia - 1])}" r="5"/>` : ''}` : ''}${marc.map(d => `<text class="eixo" x="${x(d)}" y="${H - 8}" text-anchor="middle">${d}</text>`).join('')}<rect class="alvo" x="0" y="0" width="${W}" height="${H}"/></svg>`;
}

/* lista em ordem, do maior para o menor, com barra */
function barras(itens, max) {
  const m = max || Math.max(1, ...itens.map(i => i.v));
  return `<ul class="barras">${itens.map(i => `<li><button${i.ir || ' disabled'}><span class="nome">${esc(i.nome)}</span><b>${brl(i.v)}</b><span class="trilho"><i class="${i.cor || 'c-sai'}" style="${i.tom ? `background:${i.tom};` : ''}width:${Math.max(.6, Math.min(100, i.v / m * 100)).toFixed(1)}%"></i></span>${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</button></li>`).join('')}</ul>`;
}

/* os mesmos números em tabela, para quem prefere ler ou usa leitor de tela */
const tabela = (cab, linhas) => `<details class="numeros"><summary>Ver números</summary><div class="rola"><table><thead><tr>${cab.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

return { esc, colunas, ritmo, barras, tabela, marcas };
})();
