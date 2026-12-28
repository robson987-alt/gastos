/* Regras de dinheiro e de datas. Não mexe na tela, então dá para testar separado (testes/regras.js). */
(function (raiz) {
'use strict';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/* a chave é o que fica gravado; r é o nome na tela; i é o ícone */
const CATS = {
  'Mercado': { r: 'Mercado', i: 'shopping-cart' },
  'Alimentação': { r: 'Comer fora', i: 'utensils' },
  'Transporte': { r: 'Transporte', i: 'bus' },
  'Farmácia e saúde': { r: 'Saúde', i: 'heart-pulse' },
  'Casa': { r: 'Casa', i: 'house' },
  'Lazer': { r: 'Lazer', i: 'ticket' },
  'Compras': { r: 'Compras', i: 'shopping-bag' },
  'Outros': { r: 'Outros', i: 'shapes' }
};
const CATS_ENTRA = {
  'Trabalho': { r: 'Trabalho', i: 'briefcase' },
  'Venda': { r: 'Venda', i: 'tag' },
  'Reembolso': { r: 'Reembolso', i: 'undo-2' },
  'Outros': { r: 'Outros', i: 'banknote' }
};
const TIPOS = { fixa: 'Conta', divida: 'Parcela', cartao: 'Fatura', entra: 'Entrada' };

const p2 = n => String(n).padStart(2, '0');
const r2 = n => Math.round((+n || 0) * 100) / 100;
const isoDia = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const partes = m => m.split('-').map(Number);
const somaMes = (m, n) => { const [a, b] = partes(m), t = a * 12 + b - 1 + n; return Math.floor(t / 12) + '-' + p2(t % 12 + 1); };
const difMes = (a, b) => { const [x, y] = partes(a), [z, w] = partes(b); return (x - z) * 12 + y - w; };
const diasNoMes = m => { const [a, b] = partes(m); return new Date(a, b, 0).getDate(); };
const mesDe = d => d.slice(0, 7);

/* o ano só aparece quando é diferente do ano de referência */
const nomeMes = (m, ref) => { const [a, b] = partes(m); return MESES[b - 1] + (ref && partes(ref)[0] === a ? '' : ' de ' + a); };
const mesCurto = (m, ref) => { const [a, b] = partes(m); return MESES[b - 1].slice(0, 3) + (ref && partes(ref)[0] === a ? '' : ' ' + a); };
const nomeDia = (d, hj) => {
  const [a, b, c] = partes(d), dt = new Date(a, b - 1, c), [x, y, z] = partes(hj);
  const n = Math.round((new Date(x, y - 1, z) - dt) / 864e5);
  return n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : DIAS[dt.getDay()] + ', ' + c + ' de ' + nomeMes(mesDe(d), mesDe(hj));
};

const num = (n, c) => (+n || 0).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const brl = n => (n < -0.004 ? '− ' : '') + 'R$\u00a0' + num(Math.abs(n), 2);
const brl0 = n => (n < -0.5 ? '− ' : '') + 'R$\u00a0' + num(Math.abs(n), 0);

/* ---------- entrada de dados: só passa o que tem o formato certo ---------- */
const RE_DIA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, RE_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const txt = (x, n) => String(x == null ? '' : x).trim().slice(0, n);
const meses = l => Array.isArray(l) ? [...new Set(l.filter(m => RE_MES.test(m)))].sort() : [];
const VARIA = /previs|extra|comiss|bico|freela|di[aá]ria|gorjeta/i;

function limparGasto(g) {
  if (!g || !g.id || !RE_DIA.test(g.data) || !(r2(g.valor) > 0)) return null;
  const entra = g.tipo === 'entra', desc = txt(g.desc, 80);
  const o = {
    id: txt(g.id, 60), desc, valor: r2(g.valor), data: g.data, tipo: entra ? 'entra' : 'sai',
    cat: entra ? (CATS_ENTRA[g.cat] && g.cat !== 'Outros' ? g.cat : VARIA.test(desc) ? 'Trabalho' : 'Outros') : (CATS[g.cat] ? g.cat : 'Outros'),
    pag: !entra && g.pag === 'cartao' ? 'cartao' : 'avista', criado: +g.criado || 0
  };
  const n = Math.floor(+g.parcelas);
  if (o.pag === 'cartao' && n > 1) o.parcelas = Math.min(n, 48);
  return o;
}
function limparConta(c) {
  if (!c || !c.id || !TIPOS[c.tipo] || !RE_MES.test(c.inicio) || !(r2(c.valor) >= 0) || c.valor === '' || c.valor == null) return null;
  const o = { id: txt(c.id, 60), nome: txt(c.nome, 60) || TIPOS[c.tipo], tipo: c.tipo, valor: r2(c.valor), inicio: c.inicio, fim: RE_MES.test(c.fim) && c.fim >= c.inicio ? c.fim : '' };
  const dia = Math.floor(+c.dia);
  if (dia >= 1 && dia <= 31) o.dia = dia;
  const pagos = meses(c.pagos), fechadas = meses(c.fechadas);
  if (pagos.length) o.pagos = pagos;
  if (fechadas.length) o.fechadas = fechadas;
  if (c.valores && typeof c.valores === 'object') {
    const v = {};
    for (const m of Object.keys(c.valores)) if (RE_MES.test(m) && r2(c.valores[m]) >= 0) v[m] = r2(c.valores[m]);
    if (Object.keys(v).length) o.valores = v;
  }
  if (o.tipo === 'entra') o.previsao = typeof c.previsao === 'boolean' ? c.previsao : VARIA.test(o.nome);
  return o;
}
const limpar = o => ({
  gastos: (Array.isArray(o && o.gastos) ? o.gastos : []).map(limparGasto).filter(Boolean),
  contas: (Array.isArray(o && o.contas) ? o.contas : []).map(limparConta).filter(Boolean)
});

/* ---------- contas do mês ---------- */
const ativa = (c, m) => c.inicio <= m && (!c.fim || m <= c.fim);
const valorEm = (c, m) => c.valores && c.valores[m] != null ? c.valores[m] : c.valor;
const contasDoMes = (D, m) => D.contas.filter(c => ativa(c, m)).map(c => ({
  ...c, c, v: valorEm(c, m), paga: (c.pagos || []).includes(m), fechada: (c.fechadas || []).includes(m)
}));

/* compra parcelada: a primeira parcela leva a diferença dos centavos */
const parcela = (g, k) => { const n = g.parcelas || 1, c = Math.round(g.valor * 100), b = Math.floor(c / n); return (k === 0 ? c - b * (n - 1) : b) / 100; };
/* quanto uma compra no crédito pesa na fatura do mês m (a primeira cai no mês seguinte) */
const naFatura = (g, m) => {
  if (g.tipo !== 'sai' || g.pag !== 'cartao') return 0;
  const k = difMes(m, mesDe(g.data)) - 1;
  return k >= 0 && k < (g.parcelas || 1) ? parcela(g, k) : 0;
};

function resumo(D, m, hj) {
  const cs = contasDoMes(D, m), S = f => r2(cs.filter(f).reduce((s, c) => s + c.v, 0));
  let recebido = 0, outras = 0, compras = 0, avista = 0, credito = 0;
  const cats = {};
  for (const g of D.gastos) {
    const nele = mesDe(g.data) === m;
    if (g.tipo === 'entra') { if (nele) g.cat === 'Trabalho' ? recebido += g.valor : outras += g.valor; continue; }
    if (g.pag === 'cartao') { compras += naFatura(g, m); if (nele) credito += g.valor; continue; }
    if (nele) { avista += g.valor; cats[g.cat] = (cats[g.cat] || 0) + g.valor; }
  }
  /* renda que varia: o que já entrou abate a previsão, para não contar duas vezes */
  const fixo = S(c => c.tipo === 'entra' && !c.previsao), previsto = S(c => c.tipo === 'entra' && c.previsao);
  const variavel = !previsto ? recebido : hj && m < mesDe(hj) && recebido ? recebido : Math.max(previsto, recebido);
  /* fatura com valor final informado já inclui as compras anotadas */
  const faturas = cs.filter(c => c.tipo === 'cartao'), fechadas = faturas.length > 0 && faturas.every(c => c.fechada);
  const somadas = fechadas ? 0 : r2(compras);
  const fixas = S(c => c.tipo === 'fixa'), dividas = S(c => c.tipo === 'divida'), cartoes = r2(S(c => c.tipo === 'cartao') + somadas);
  const entra = r2(fixo + variavel + outras), sai = r2(fixas + dividas + cartoes + avista);
  return {
    m, entra, sai, sobra: r2(entra - sai), fixas, dividas, cartoes, avista: r2(avista), cats, contas: cs,
    compras: r2(compras), somadas, credito: r2(credito), previsto, recebido: r2(recebido), faturas: faturas.length, fechadas
  };
}

/* gastos anotados no mês em que a compra foi feita, no crédito ou à vista */
function porCategoria(D, m, ate) {
  const t = {};
  for (const g of D.gastos) if (g.tipo === 'sai' && mesDe(g.data) === m && (!ate || +g.data.slice(8) <= ate)) t[g.cat] = r2((t[g.cat] || 0) + g.valor);
  return t;
}

/* o mês que abre primeiro: o atual, ou o primeiro planejado se ainda não há nada no atual */
function mesInicial(D, hj) {
  const at = mesDe(hj);
  if (D.contas.some(c => ativa(c, at)) || D.gastos.some(g => mesDe(g.data) === at)) return at;
  const fut = D.contas.map(c => c.inicio).filter(i => i > at).sort()[0];
  return fut || at;
}

/* gastos que se repetem, para lançar com um toque */
function frequentes(D, hj, max) {
  const lim = isoDia(new Date(new Date(hj + 'T12:00').getTime() - 75 * 864e5)), t = new Map();
  for (const g of D.gastos) {
    if (g.tipo !== 'sai' || g.data < lim || g.data > hj || g.parcelas) continue;
    const k = [g.desc ? g.desc.toLowerCase() : '#' + g.valor, g.cat, g.pag].join('|'), a = t.get(k);
    if (!a) t.set(k, { n: 1, g }); else { a.n++; if (g.data + g.criado > a.g.data + a.g.criado) a.g = g; }
  }
  return [...t.values()].filter(a => a.n > 1).sort((a, b) => b.n - a.n || b.g.data.localeCompare(a.g.data)).slice(0, max || 6).map(a => a.g);
}

/* parcelas com data para acabar */
function dividasCom(D, m) {
  return D.contas.filter(c => c.tipo === 'divida' && ativa(c, m)).map(c => {
    if (!c.fim) return { c, fim: '', faltam: 0, total: 0 };
    let total = 0; const n = difMes(c.fim, m) + 1;
    for (let k = 0; k < n; k++) { const x = somaMes(m, k); if (!(c.pagos || []).includes(x)) total += valorEm(c, x); }
    return { c, fim: c.fim, faltam: n, total: r2(total) };
  }).sort((a, b) => (a.fim || '9') < (b.fim || '9') ? -1 : 1);
}

const API = {
  MESES, DIAS, CATS, CATS_ENTRA, TIPOS, p2, r2, isoDia, partes, somaMes, difMes, diasNoMes, mesDe, nomeMes, mesCurto, nomeDia, num, brl, brl0,
  limpar, limparGasto, limparConta, ativa, valorEm, contasDoMes, parcela, naFatura, resumo, porCategoria, mesInicial, frequentes, dividasCom, RE_MES, RE_DIA
};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Calc = API;
})(this);
