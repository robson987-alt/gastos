/* node testes/regras.js */
const assert = require('assert'), C = require('../calculo.js'), { dicas, CEM_VIRAM } = require('../dicas.js');
let n = 0; const t = (nome, f) => { try { f(); n++; } catch (e) { console.error('FALHOU:', nome, '\n ', e.message); process.exitCode = 1; } };
const liso = s => s.replace(/\u00a0/g, ' ');
const conta = (id, nome, tipo, valor, fim, x) => ({ id, nome, tipo, valor, inicio: '2027-01', fim: fim || '', ...x });
/* cópia feita na versão antiga do app */
const antiga = { versao: 1, gastos: [], contas: [conta('salario', 'Salário', 'entra', 3000), conta('extras', 'Extras (previsão)', 'entra', 800), conta('a', 'Aluguel', 'fixa', 900), conta('l', 'Luz', 'fixa', 150), conta('i', 'Internet', 'fixa', 90), conta('c', 'Celular', 'fixa', 50), conta('s', 'Banco', 'divida', 700.5, '2027-12'), conta('m', 'Família', 'divida', 300), conta('o', 'Dentista', 'divida', 180.25, '2027-12'), conta('n', 'Carnê', 'divida', 110, '2027-06'), conta('f1', 'Fatura 1', 'cartao', 700, '2027-01'), conta('f2', 'Fatura 2', 'cartao', 215.3, '2027-01')] };
const base = () => C.limpar(JSON.parse(JSON.stringify(antiga)));
const g = (id, valor, data, x) => ({ id, desc: 'x', valor, data, tipo: 'sai', cat: 'Mercado', pag: 'avista', criado: 1, ...x });
const HJ = '2027-01-10';

t('datas', () => {
  assert.equal(C.somaMes('2027-01', -1), '2026-12'); assert.equal(C.somaMes('2026-12', 1), '2027-01'); assert.equal(C.somaMes('2027-01', 24), '2029-01');
  assert.equal(C.difMes('2028-01', '2027-06'), 7); assert.equal(C.diasNoMes('2028-02'), 29);
  assert.equal(C.nomeMes('2028-01', '2027-03'), 'janeiro de 2028'); assert.equal(C.nomeMes('2027-01', '2027-03'), 'janeiro');
  assert.equal(C.nomeDia('2027-01-10', HJ), 'Hoje'); assert.equal(C.nomeDia('2027-01-09', HJ), 'Ontem'); assert.equal(C.nomeDia('2027-01-08', HJ), 'sexta, 8 de janeiro');
  assert.equal(C.nomeDia('2026-12-31', '2027-01-01'), 'Ontem');
});
t('dinheiro', () => { assert.equal(liso(C.brl(1234.5)), 'R$ 1.234,50'); assert.equal(liso(C.brl(-3)), '− R$ 3,00'); assert.equal(liso(C.brl(-0.001)), 'R$ 0,00'); });
t('dados antigos continuam com o mesmo resultado', () => {
  const r = C.resumo(base(), '2027-01', HJ); assert.equal(r.entra, 3800); assert.equal(r.sai, 3396.05); assert.equal(r.sobra, 403.95); assert.equal(r.dividas, 1290.75); assert.equal(r.cartoes, 915.3);
  assert.equal(C.resumo(base(), '2027-07', HJ).sobra, 1429.25);
});
t('renda que varia não conta duas vezes', () => {
  const D = base(); D.gastos.push(g('e1', 250, '2027-01-08', { tipo: 'entra', cat: 'Trabalho' }));
  assert.equal(C.resumo(D, '2027-01', HJ).entra, 3800);
  D.gastos.push(g('e2', 700, '2027-01-09', { tipo: 'entra', cat: 'Trabalho' })); assert.equal(C.resumo(D, '2027-01', HJ).entra, 3950);
  D.gastos.push(g('e3', 30, '2027-01-09', { tipo: 'entra', cat: 'Venda' })); assert.equal(C.resumo(D, '2027-01', HJ).entra, 3980);
  D.gastos.length = 1; assert.equal(C.resumo(D, '2027-01', '2027-02-03').entra, 3250);
});
t('compra no crédito entra na fatura seguinte', () => {
  const D = base(); D.gastos.push(g('k', 100, '2027-01-08', { pag: 'cartao', parcelas: 3 }));
  assert.equal(C.resumo(D, '2027-01', HJ).sobra, 403.95); assert.deepEqual(['2027-02', '2027-03', '2027-04', '2027-05'].map(m => C.resumo(D, m, HJ).cartoes), [33.34, 33.33, 33.33, 0]);
  assert.equal(C.resumo(D, '2027-01', HJ).credito, 100);
});
t('fatura com valor final já inclui as compras', () => {
  const D = base(); D.gastos.push(g('k', 50, '2026-12-29', { pag: 'cartao' }));
  assert.equal(C.resumo(D, '2027-01', HJ).cartoes, 965.3);
  for (const c of D.contas) if (c.tipo === 'cartao') c.fechadas = ['2027-01'];
  assert.equal(C.resumo(D, '2027-01', HJ).cartoes, 915.3);
});
t('valor diferente só em um mês', () => { const D = base(); D.contas.find(c => c.id === 'l').valores = { '2027-01': 137.3 }; assert.equal(C.resumo(D, '2027-01', HJ).fixas, 1177.3); assert.equal(C.resumo(D, '2027-02', HJ).fixas, 1190); });
t('entrada ruim é descartada', () => {
  const o = C.limpar({ gastos: [null, {}, g('1', -5, '2027-01-01'), g('2', 5, '2027-13-01'), g('3', 5, '2027-01-01', { cat: '<b>', tipo: 'zz' }), g('4', 'abc', '2027-01-01')], contas: [conta('x', 'A', 'nada', 5), conta('y', 'B', 'fixa', 5, '2026-01', { dia: 40, pagos: ['x', '2027-01', '2027-01'], valores: { a: 1, '2027-02': '7.5' } }), 7] });
  assert.equal(o.gastos.length, 1); assert.equal(o.gastos[0].cat, 'Outros'); assert.equal(o.gastos[0].tipo, 'sai'); assert.equal(o.contas.length, 1);
  assert.deepEqual(o.contas[0], { id: 'y', nome: 'B', tipo: 'fixa', valor: 5, inicio: '2027-01', fim: '', pagos: ['2027-01'], valores: { '2027-02': 7.5 } });
  assert.deepEqual(C.limpar(null), { gastos: [], contas: [] }); assert.deepEqual(C.limpar(C.limpar(antiga)), C.limpar(antiga));
});
t('mês que abre primeiro', () => {
  assert.equal(C.mesInicial(base(), '2026-12-28'), '2027-01'); assert.equal(C.mesInicial({ gastos: [], contas: [] }, '2026-12-28'), '2026-12');
  const D = base(); D.gastos.push(g('k', 10, '2026-12-28')); assert.equal(C.mesInicial(D, '2026-12-28'), '2026-12'); assert.equal(C.mesInicial(D, '2027-03-02'), '2027-03');
});
t('repetidos', () => {
  const D = { contas: [], gastos: [g('1', 4.5, '2027-01-02', { desc: 'Ônibus', cat: 'Transporte' }), g('2', 4.8, '2027-01-05', { desc: 'ônibus', cat: 'Transporte' }), g('3', 9, '2027-01-05', { desc: 'Café' })] };
  const f = C.frequentes(D, HJ); assert.equal(f.length, 1); assert.equal(f[0].valor, 4.8);
});
t('parcelas que acabam', () => { const d = C.dividasCom(base(), '2027-01'); assert.deepEqual(d.map(x => [x.c.id, x.faltam, x.total]), [['n', 6, 660], ['s', 12, 8406], ['o', 12, 2163], ['m', 0, 0]]); });

const ids = (D, m, hj, oc) => dicas(D, m, hj, oc).map(d => d.id), acha = (D, m, hj, id) => dicas(D, m, hj).find(d => d.id === id);
t('sugestões de um mês planejado', () => {
  const D = base(); D.contas.find(c => c.id === 'a').valor = 1000; assert.deepEqual(ids(D, '2027-01', '2026-12-28'), ['sem-fatura', 'fatura', 'parcelas', 'apertado', 'acaba', 'vencimentos']);
  const L = dicas(D, '2027-01', '2026-12-28').map(d => liso(d.titulo + ' | ' + d.texto)); console.log(L.join('\n'));
  assert(L[0].includes('sobram R$ 303,95, e não R$ 1.219,25')); assert(L[1].includes('24%')); assert(L[2].includes('34%') && L[2].includes('janeiro de 2028')); assert(L[4].includes('sobram mais R$ 110,00'));
  assert(!ids(D, '2027-01', '2026-12-28', { fatura: '2027-01' }).includes('fatura')); assert.equal(CEM_VIRAM, 115);
});
t('sugestões: vermelho, ritmo, vencidas', () => {
  const D = base(); D.gastos.push(g('z', 500, '2027-01-04')); let d = acha(D, '2027-01', HJ, 'falta'); assert(liso(d.titulo).includes('R$ 96,05')); assert(liso(d.texto).includes('são as parcelas'));
  assert(liso(acha(D, '2027-01', '2027-02-10', 'faltou') ? 'ok' : 'x') === 'ok');
  const E = base(); for (let i = 1; i <= 6; i++) E.gastos.push(g('r' + i, 40, '2027-01-0' + i)); d = acha(E, '2027-01', HJ, 'ritmo'); assert(d); console.log(liso(d.titulo + ' | ' + d.texto));
  E.contas.find(c => c.id === 'n').dia = 5; assert(liso(acha(E, '2027-01', HJ, 'vencidas').titulo).startsWith('Carnê')); E.contas.find(c => c.id === 'n').pagos = ['2027-01']; assert(!acha(E, '2027-01', HJ, 'vencidas'));
});
t('sugestões: categoria, corte, pequenos, crédito, fim de semana', () => {
  const D = base(), a = (id, v, d, c, x) => D.gastos.push(g(id, v, d, { cat: c, ...x }));
  a('1', 60, '2026-12-05', 'Alimentação'); a('2', 60, '2027-01-02', 'Alimentação'); a('3', 80, '2027-01-03', 'Alimentação'); a('4', 200, '2027-01-09', 'Lazer', { pag: 'cartao' });
  for (let i = 0; i < 8; i++) a('p' + i, 5, '2027-01-0' + (i + 1), 'Outros');
  const L = dicas(D, '2027-01', HJ); for (const d of L) console.log('  ' + d.id + ': ' + liso(d.titulo + ' | ' + d.texto));
  assert(liso(L.find(d => d.id === 'subiu').titulo) === 'Comer fora subiu R$ 80,00'); assert(liso(L.find(d => d.id === 'cortar').titulo).startsWith('Lazer')); assert(L.some(d => d.id === 'pequenos')); assert(L.some(d => d.id === 'credito')); assert(L.some(d => d.id === 'fds'));
});
t('sem dados não quebra', () => { for (const m of ['2026-11', '2026-12', '2027-05']) assert.deepEqual(ids({ gastos: [], contas: [] }, m, '2026-12-28'), []); });
t('nenhuma sugestão mostra texto quebrado', () => {
  const r = s => { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
  for (let s = 1; s < 400; s++) {
    const R = r(s), D = { gastos: [], contas: [] }, tp = ['fixa', 'divida', 'cartao', 'entra'], ct = Object.keys(C.CATS);
    for (let i = 0; i < R() * 9; i++) D.contas.push(conta('c' + i, 'Conta ' + i, tp[Math.floor(R() * 4)], Math.round(R() * 2e5) / 100, R() < .4 ? C.somaMes('2027-01', Math.floor(R() * 14)) : '', { dia: R() < .5 ? 1 + Math.floor(R() * 31) : null, inicio: C.somaMes('2027-01', Math.floor(R() * 5) - 3) }));
    for (let i = 0; i < R() * 40; i++) D.gastos.push(g('g' + i, 1 + Math.round(R() * 9e3) / 100, C.somaMes('2027-01', Math.floor(R() * 3) - 1) + '-' + C.p2(1 + Math.floor(R() * 28)), { cat: ct[Math.floor(R() * 8)], tipo: R() < .1 ? 'entra' : 'sai', pag: R() < .3 ? 'cartao' : 'avista', parcelas: R() < .2 ? 3 : 0 }));
    const L = C.limpar(D);
    for (const m of ['2026-12', '2027-01', '2027-02']) for (const d of dicas(L, m, '2027-01-' + C.p2(1 + s % 31))) { const x = d.titulo + d.texto; assert(!/undefined|NaN|null|Infinity|\[object/.test(x), x); assert(!/R\$\u00a0-/.test(x), x); }
  }
});
console.log(n + ' testes passaram');
