/* Sugestões do que melhorar. São regras simples sobre os números da própria pessoa: nada sai do aparelho. */
(function (raiz) {
'use strict';
const C = typeof module !== 'undefined' && module.exports ? require('./calculo.js') : raiz.Calc;
const { brl, brl0, r2, somaMes, nomeMes, mesDe, CATS } = C;

/* Banco Central, estatísticas de crédito: juro médio do rotativo em novembro de 2026 */
const ROTATIVO = { ano: 452.4, quando: 'novembro de 2026' };
const CEM_VIRAM = Math.round(100 * Math.pow(1 + ROTATIVO.ano / 100, 1 / 12));
const maius = s => s.charAt(0).toUpperCase() + s.slice(1);
const pct = x => Math.round(x * 100) + '%';

function dicas(D, m, hj, ocultas) {
  const R = C.resumo(D, m, hj), at = mesDe(hj), hoje = +hj.slice(8), out = [];
  /* o ano só entra no texto quando o mês está longe */
  const nome = x => nomeMes(x, Math.abs(C.difMes(x, m)) <= 6 ? x : ''), nm = nome(m);
  const add = (id, peso, icone, titulo, texto, acao) => out.push({ id, peso, icone, titulo, texto, acao });
  const passado = m < at, atual = m === at, nd = C.diasNoMes(m);
  const prox = somaMes(m, 1), P = C.resumo(D, prox, hj), np = nome(prox);
  const doMes = D.gastos.filter(g => g.tipo === 'sai' && mesDe(g.data) === m);

  /* mês no vermelho */
  if (R.entra > 0 && R.sobra < -0.004) {
    const g = [['as parcelas e empréstimos', R.dividas], ['a fatura do cartão', R.cartoes], ['as contas fixas', R.fixas], ['os gastos do dia a dia', R.avista]].sort((a, b) => b[1] - a[1])[0], um = g[0].startsWith('a ');
    if (passado) add('faltou', 100, 'triangle-alert', `${maius(nm)} fechou faltando ${brl(-R.sobra)}`, `O que mais pesou ${um ? 'foi' : 'foram'} ${g[0]}: ${brl(g[1])}.`, { r: 'Ver contas', t: 'contas' });
    else add('falta', 100, 'triangle-alert', `Faltam ${brl(-R.sobra)} para fechar ${nm}`, `O que mais pesa ${um ? 'é' : 'são'} ${g[0]}: ${brl(g[1])}. Veja o que dá para adiar ou dividir antes do vencimento.`, { r: 'Ver contas', t: 'contas' });
  }

  /* contas vencidas */
  if (atual) {
    const v = R.contas.filter(c => c.tipo !== 'entra' && c.dia && c.dia < hoje && !c.paga);
    if (v.length) add('vencidas', 96, 'calendar-clock', v.length === 1 ? `${v[0].nome} passou do vencimento` : `${v.length} contas passaram do vencimento`, `${v.length === 1 ? 'O valor é' : 'Somam'} ${brl(v.reduce((s, c) => s + c.v, 0))}. Se já pagou, marque como paga.`, { r: 'Ver contas', t: 'contas' });
  }

  /* ritmo do mês */
  let temRitmo = false;
  const aVista = doMes.filter(g => g.pag !== 'cartao');
  if (atual && R.entra > 0 && hoje >= 5 && hoje < nd && aVista.length >= 4) {
    const porDia = R.avista / hoje, fim = r2(R.sobra - porDia * (nd - hoje));
    if (R.sobra > 0 && fim < 0) temRitmo = true, add('ritmo', 92, 'gauge', `Nesse ritmo, ${nm} fecha faltando ${brl0(-fim)}`, `Você gasta ${brl(porDia)} por dia. Para fechar no azul, fique em até ${brl(R.sobra / (nd - hoje + 1))} por dia até o dia ${nd}.`, { r: 'Ver gastos', t: 'extrato' });
  }

  /* próximo mês no vermelho, olhando três meses à frente */
  if (!passado) for (let k = 1; k <= 3; k++) {
    const x = somaMes(m, k), Rx = C.resumo(D, x, hj);
    if (Rx.entra > 0 && Rx.sobra < -0.004) {
      add('prox-falta', 88, 'triangle-alert', `${maius(nome(x))} vai fechar faltando ${brl(-Rx.sobra)}`, R.sobra > 0 ? `Guarde ${brl(Math.min(R.sobra, -Rx.sobra / k))} já em ${nm} para não depender do cartão.` : 'Procure renegociar uma conta antes do vencimento.', { r: 'Ver ' + nome(x), t: 'mes', m: x });
      break;
    }
  }

  /* mês seguinte sem fatura prevista */
  if (!passado && R.cartoes > 0 && P.cartoes === 0 && P.entra > 0 && P.sobra >= 0) {
    const s = r2(P.sobra - R.cartoes);
    add('sem-fatura', 84, 'credit-card', `${maius(np)} ainda está sem a fatura do cartão`, `Se vier igual à de ${nm}, ${s < 0 ? 'vão faltar ' + brl(-s) : 'sobram ' + brl(s)}, e não ${brl(P.sobra)}.`, { r: 'Anotar previsão', t: 'fatura', m: prox });
  }

  /* fatura pesada */
  if (!passado && R.entra > 0 && R.cartoes / R.entra >= 0.2) add('fatura', 80, 'credit-card', `A fatura leva ${pct(R.cartoes / R.entra)} do que entra`, `Pague o valor total. No rotativo, cada R$ 100 que ficam para trás viram cerca de R$ ${CEM_VIRAM} no mês seguinte.`, { r: 'Ver contas', t: 'contas' });

  /* peso das parcelas */
  const peso = R.entra > 0 ? R.dividas / R.entra : 0;
  if (!passado && peso > 0.3) {
    let quando = '';
    for (let k = 1; k <= 36 && !quando; k++) { const x = C.resumo(D, somaMes(m, k), hj); if (x.entra > 0 && x.dividas / x.entra <= 0.3) quando = somaMes(m, k); }
    add('parcelas', 76, 'landmark', `Parcelas e empréstimos levam ${pct(peso)} do que entra`, `A Serasa recomenda ficar em até 30%. ${quando ? `Você volta para esse limite em ${nome(quando)}; até lá, evite assumir parcela nova.` : 'Evite assumir parcela nova e tente renegociar a maior delas.'}`, { r: 'Ver parcelas', t: 'analise', ancora: 'a-dividas' });
  }

  /* categoria que subiu, comparando o mesmo pedaço do mês */
  const ant = somaMes(m, -1), corte = atual ? hoje : 31;
  const cA = C.porCategoria(D, m, corte), cB = C.porCategoria(D, ant, corte);
  const subiu = Object.keys(cA).filter(k => cB[k] >= 20 && cA[k] - cB[k] >= 30 && cA[k] / cB[k] >= 1.2).sort((a, b) => (cA[b] - cB[b]) - (cA[a] - cB[a]))[0];
  if (subiu) add('subiu', 72, 'trending-up', `${CATS[subiu].r} subiu ${brl(cA[subiu] - cB[subiu])}`, `Foram ${brl(cA[subiu])} em ${nm}, contra ${brl(cB[subiu])} ${atual ? 'até o mesmo dia de ' : 'em '}${nome(ant)}.`, { r: 'Ver gastos', t: 'extrato', cat: subiu });

  /* onde cortar primeiro */
  const livre = ['Alimentação', 'Lazer', 'Compras'].filter(k => k !== subiu && (cA[k] || 0) >= Math.max(80, R.entra * 0.03)).sort((a, b) => cA[b] - cA[a])[0];
  if (livre) {
    const eco = cA[livre] / 4, qt = doMes.filter(g => g.cat === livre).length;
    add('cortar', 68, 'piggy-bank', `${CATS[livre].r} já soma ${brl(cA[livre])} em ${nm}`, `${qt >= 4 ? 'Pular uma em cada quatro vezes' : 'Gastar um quarto a menos'} economiza perto de ${brl0(eco)} por mês, ou ${brl0(eco * 12)} em um ano.`, { r: 'Ver gastos', t: 'extrato', cat: livre });
  }

  /* compras pequenas */
  const mini = doMes.filter(g => g.valor <= 20);
  if (mini.length >= 8) { const s = mini.reduce((t, g) => t + g.valor, 0); add('pequenos', 64, 'shopping-bag', `${mini.length} compras pequenas somaram ${brl(s)}`, 'São gastos de até R$ 20, que passam sem a gente perceber.', { r: 'Ver gastos', t: 'extrato' }); }

  /* pouco espaço */
  if (!passado && !temRitmo && R.entra > 0 && R.sobra >= 0 && R.sobra / R.entra < 0.1 && R.fixas + R.dividas + R.cartoes > 0) {
    const n = atual ? nd - hoje + 1 : nd;
    add('apertado', 60, 'gauge', `${pct(1 - R.sobra / R.entra)} do que entra em ${nm} já tem destino`, `Sobram ${brl(R.sobra)}, ou ${brl(R.sobra / n)} por dia, para tudo o que ainda não está anotado.`, null);
  }

  /* parcela que acaba */
  if (!passado) {
    const f = C.dividasCom(D, m).filter(x => x.fim && x.faltam <= 12)[0];
    if (f) {
      const juntas = C.dividasCom(D, m).filter(x => x.fim === f.fim), v = r2(juntas.reduce((s, x) => s + C.valorEm(x.c, x.fim), 0)), dep = somaMes(f.fim, 1);
      add('acaba', 52, 'trending-down', `A partir de ${nome(dep)}, sobram mais ${brl(v)} por mês`, `${juntas.map(x => x.c.nome).join(' e ')} ${juntas.length > 1 ? 'acabam' : 'acaba'} em ${nome(f.fim)}. Direcione esse valor para outra dívida ou para uma reserva.`, { r: 'Ver parcelas', t: 'analise', ancora: 'a-dividas' });
    }
  }

  /* compras no crédito */
  if (atual && R.credito > 0) add('credito', 48, 'credit-card', `${brl(R.credito)} no crédito em ${nm}`, `Esse valor vai para as próximas faturas. A de ${np} já está em ${brl(P.cartoes)}.`, { r: 'Ver ' + np, t: 'mes', m: prox });

  /* fim de semana */
  if (doMes.length >= 10) {
    const tot = doMes.reduce((t, g) => t + g.valor, 0), fds = doMes.filter(g => { const [a, b, c] = C.partes(g.data), w = new Date(a, b - 1, c).getDay(); return w === 0 || w === 6; }).reduce((t, g) => t + g.valor, 0);
    if (fds / tot >= 0.5) add('fds', 44, 'calendar-days', `Sábado e domingo levam ${pct(fds / tot)} dos seus gastos`, 'Separar um valor fixo para o fim de semana ajuda a não estourar o mês.', null);
  }

  /* fechou bem */
  if (passado && R.entra > 0 && R.sobra > 0) add('sobrou', 40, 'piggy-bank', `${maius(nm)} fechou no azul`, `Sobraram ${brl(R.sobra)}. Guarde antes de gastar no mês seguinte.`, null);

  /* cadastro incompleto */
  const sem = R.contas.filter(c => c.tipo !== 'entra' && !c.dia).length;
  if (!passado && sem >= 2) add('vencimentos', 30, 'calendar-days', `${sem} contas estão sem dia de vencimento`, 'Com o dia, o app mostra o que vence primeiro.', { r: 'Completar', t: 'contas' });

  const oc = ocultas || {};
  return out.filter(d => oc[d.id] !== m).sort((a, b) => b.peso - a.peso);
}

const API = { dicas, ROTATIVO, CEM_VIRAM };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Dicas = API;
})(this);
