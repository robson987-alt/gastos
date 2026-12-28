/* Telas e toques. As contas ficam em calculo.js, as sugestões em dicas.js e os dados em dados.js. */
(() => {
'use strict';
const VERSAO = '2.3';
const { CATS, CATS_ENTRA, TIPOS, brl, brl0, r2, somaMes, difMes, diasNoMes, mesDe, nomeMes, mesCurto, nomeDia, valorEm } = Calc;
const $ = id => document.getElementById(id), esc = Graf.esc, D = Dados.D;
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* cada assunto tem a sua cor; verde, vermelho e o azul do campo continuam só para entra, sai e sobra */
const COR = Object.fromEntries(Object.entries({ '#e8590c': 'shopping-cart landmark dumbbell flame', '#c27803': 'utensils zap fuel', '#1c7ed6': 'bus car droplets smile', '#0a9e8f': 'heart-pulse wifi shield-check', '#e0358b': 'ticket tv baby', '#b5289a': 'shopping-bag credit-card', '#7c4ddb': 'users smartphone paw-print', '#64708f': 'shapes plus' }).flatMap(([c, l]) => l.split(' ').map(i => [i, c])));
const corDe = n => COR[n] || '#4f5bd5', tom = n => ` style="--c:${corDe(n)}"`;
const maius = s => s.charAt(0).toUpperCase() + s.slice(1);
const hoje = () => Calc.isoDia(new Date());
const novoId = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const copiar = o => JSON.parse(JSON.stringify(o));
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/.test(navigator.userAgent);
/* no computador o clique no campo de data não abre o calendário sozinho; no celular abre */
const abrePicker = e => { if (matchMedia('(pointer: fine)').matches) try { e.target.showPicker(); } catch (x) { /* navegador antigo */ } };
const NA_TELA = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const lembra = { le: k => { try { return localStorage.getItem('gasto-' + k); } catch (e) { return null; } }, poe: (k, v) => { try { localStorage.setItem('gasto-' + k, v); } catch (e) { /* só conforto */ } } };

const S = { tela: 'inicio', mes: '', mexeu: false, busca: '', cat: '', sessao: undefined, num: null, col: '', dow: -1, dia: 0, div: '' };

/* ---------- pedaços que se repetem ---------- */
const preco = (v, extra) => {
  const n = Math.round(Math.abs(v) * 100), r = Math.floor(n / 100).toLocaleString('pt-BR');
  return `<span class="preco${r.length > 5 ? ' longo' : ''}${extra ? ' ' + extra : ''}" aria-hidden="true"><i>R$</i>${r}<small>,${Calc.p2(n % 100)}</small></span><span class="so-leitor">${brl(v)}</span>`;
};
const cat = g => (g.tipo === 'entra' ? CATS_ENTRA : CATS)[g.cat] || CATS.Outros;
const nomeGasto = g => g.desc || cat(g).r;
const DESENHOS = [[/cart[aã]o|fatura/, 'credit-card'], [/aluguel|condom|moradia/, 'house'], [/luz|energia/, 'zap'], [/[aá]gua|saneamento/, 'droplets'], [/internet|wi-?fi|fibra/, 'wifi'], [/celular|telefone|\btim\b|vivo|claro/, 'smartphone'], [/escola|faculdade|curso|creche|mensalidade/, 'graduation-cap'], [/academia/, 'dumbbell'], [/stream|netflix|spotify|\btv\b|globoplay|prime|disney/, 'tv'], [/oral|odonto|dent/, 'smile'], [/sa[uú]de|m[eé]dic|farm/, 'heart-pulse'], [/carro|moto|ipva|ve[ií]culo/, 'car'], [/gasolina|combust/, 'fuel'], [/\bpet|cachorr|\bgato|ra[cç][aã]o/, 'paw-print'], [/filh|beb[eê]|pens[aã]o/, 'baby'], [/igreja|d[ií]zimo/, 'church'], [/\bg[aá]s\b/, 'flame'], [/m[aã]e|\bpai\b|irm[aã]|fam[ií]lia|amig/, 'users'], [/empr[eé]st|banco|sicoob|caixa|cred|financ/, 'landmark'], [/sal[aá]rio/, 'banknote'], [/extra|bico|freela|di[aá]ria|comiss/, 'briefcase'], [/aposent|benef|bolsa|inss/, 'hand-coins']];
const icConta = c => { const n = c.nome.toLowerCase(), a = DESENHOS.find(d => d[0].test(n)); return a ? a[1] : { fixa: 'receipt-text', divida: 'landmark', cartao: 'credit-card', entra: 'banknote' }[c.tipo]; };

/* ---------- pintar ---------- */
function pintar() {
  const hj = hoje();
  if (!S.mexeu || !S.mes) S.mes = Calc.mesInicial(D, hj);
  if (!Dados.carregado()) { $('numero').innerHTML = '<p class="rot">Carregando seus dados…</p>'; $('cupom').hidden = true; $('tela').innerHTML = ''; return; }
  const R = Calc.resumo(D, S.mes, hj);
  document.body.dataset.tela = S.tela;
  campo(R, hj);
  if (S.tela !== 'extrato' || !$('x-lista')) $('tela').className = 'miolo ' + (S.tela === 'inicio' || S.tela === 'analise' ? 'duas' : 'uma');
  ({ inicio: telaInicio, contas: telaContas, extrato: telaExtrato, analise: telaAnalise })[S.tela](R, hj);
  document.querySelectorAll('#doca>[data-ir]').forEach(b => b.dataset.ir === S.tela ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
const aPagar = R => R.contas.filter(c => c.tipo !== 'entra').map(c => ({ ...c, d: c.dia ? Math.min(c.dia, diasNoMes(R.m)) : 99 })).sort((a, b) => a.d - b.d || b.v - a.v);
/* compras no crédito que ainda não entraram em nenhuma fatura cadastrada */
const faturaSolta = R => R.somadas > 0 && !R.faturas ? { solta: true, nome: 'Fatura do cartão', tipo: 'cartao', v: R.somadas, d: 99 } : null;

/* mês sem renda: ou o planejamento começa depois, ou falta informar */
const semRenda = (m, para) => {
  const i = D.contas.filter(c => c.tipo === 'entra' && c.inicio > m).map(c => c.inicio).sort()[0];
  return i ? `Seu planejamento começa em ${nomeMes(i, i)}. <button data-ir="${S.tela}" data-mes="${i}">Ver ${nomeMes(i, i)}</button>` : `<button data-acao="renda">Informe quanto você recebe</button> ${para}`;
};
function campo(R, hj) {
  const m = S.mes, at = mesDe(hj), nm = nomeMes(m, m), passado = m < at, atual = m === at, nd = diasNoMes(m), neg = R.entra > 0 && R.sobra < -0.004;
  document.body.classList.toggle('vermelho', neg);
  document.querySelector('meta[name=theme-color]').content = neg ? '#b5211b' : '#1740c9';
  $('m-nome').textContent = maius(nm) + (m.slice(0, 4) === hj.slice(0, 4) ? '' : ' ' + m.slice(0, 4));
  if (document.activeElement !== $('m-escolhe')) $('m-escolhe').value = m;
  let rot, val = 0, sub, forma = preco, extra = '';
  if (S.tela === 'inicio') {
    if (!R.entra) { rot = `Gastos em ${nm}`; val = R.sai; sub = semRenda(m, 'para ver quanto sobra'); }
    else if (neg) { rot = passado ? `Faltou em ${nm}` : `Falta para fechar ${nm}`; val = -R.sobra; sub = 'Os gastos passaram do que entra'; }
    else { rot = passado ? `Sobrou em ${nm}` : `Livre para gastar em ${nm}`; val = R.sobra; sub = passado ? 'Mês encerrado' : atual ? `${brl(R.sobra / (nd - +hj.slice(8) + 1))} por dia até o dia ${nd}` : `${brl(R.sobra / nd)} por dia`; }
  } else if (S.tela === 'contas') {
    const l = aPagar(R), s = faturaSolta(R), pg = l.filter(c => c.paga), tot = l.length + (s ? 1 : 0);
    const falta = r2(l.filter(c => !c.paga).reduce((t, c) => t + c.v, 0) + R.somadas), tudo = tot > 0 && pg.length === tot;
    rot = tudo ? `Tudo pago em ${nm}` : `Falta pagar em ${nm}`; val = tudo ? r2(l.reduce((t, c) => t + c.v, 0)) : falta;
    sub = tot ? `${pg.length} de ${tot} ${tot > 1 ? 'pagas' : 'paga'}` : 'Nenhuma conta cadastrada';
    if (tot) extra = `<div class="medidor"><i style="width:${pg.length / tot * 100}%"></i></div>`;
  } else if (S.tela === 'extrato') {
    const l = D.gastos.filter(g => mesDe(g.data) === m), s = l.filter(g => g.tipo === 'sai'), e = l.filter(g => g.tipo === 'entra').reduce((t, g) => t + g.valor, 0);
    rot = `Gastos anotados em ${nm}`; val = r2(s.reduce((t, g) => t + g.valor, 0));
    sub = (s.length ? `${s.length} ${s.length > 1 ? 'gastos' : 'gasto'}` : 'Nada anotado ainda') + (e ? `, e entraram ${brl(e)}` : '');
  } else {
    if (!R.entra) { rot = `Sua análise de ${nm}`; val = R.sai; sub = semRenda(m, 'para comparar'); }
    else { rot = `Do que entra em ${nm}, já tem destino`; val = Math.round(R.sai / R.entra * 100); forma = v => `<span class="preco">${Math.round(v)}<small>%</small></span>`; sub = `${brl(R.sai)} de ${brl(R.entra)}`; extra = `<div class="medidor"><i style="width:${Math.min(100, val)}%"></i></div>`; }
  }
  const ch = S.tela + m + rot, igual = S.num && S.num.ch === ch, de = igual ? S.num.visto : val;
  if (!igual || S.num.val !== val) { S.num = { ch, val, visto: val }; andando++; if (igual) contar(de, val, forma); }
  $('numero').innerHTML = `<p class="rot">${rot}</p><div id="n-valor">${forma(S.num.visto)}</div><p class="sub">${sub}</p>${extra}`;
  $('numero').classList.toggle('cheio', !!$('numero').querySelector('.longo'));
  const mostra = S.tela === 'inicio' && (R.entra > 0 || R.sai > 0);
  $('cupom').hidden = !mostra;
  document.body.classList.toggle('sem-cupom', !mostra);
  if (mostra) $('papel').innerHTML = [['Entra', R.entra, 'entra', 'contas', 'var(--g-entra)'], ['Contas fixas', R.fixas, 'sai', 'contas', '#4f5bd5'], ['Parcelas e empréstimos', R.dividas, 'sai', 'contas', '#e8590c'], ['Cartões', R.cartoes, 'sai', 'contas', '#b5289a'], ['Dia a dia', R.avista, 'sai', 'extrato', '#0a9e8f']]
    .filter((l, i) => l[1] > 0 || i === 4 || i === 0).map(l => `<button data-ir="${l[3]}"><i style="background:${l[4]}"></i>${l[0]}<b class="v-${l[2]}">${l[2] === 'sai' && l[1] ? '− ' : ''}${brl(l[1])}</b></button>`).join('');
}
/* o número anda até o valor novo quando algo muda */
let andando = 0;
function contar(de, ate, forma) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const vez = andando, n = S.num, t0 = performance.now(); n.visto = de;
  const passo = t => { if (vez !== andando) return; const q = Math.min(1, Math.max(0, t - t0) / 500); n.visto = q < 1 ? de + (ate - de) * (1 - Math.pow(1 - q, 3)) : ate; const el = $('n-valor'); if (el) el.innerHTML = forma(n.visto); if (q < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}

/* ---------- linhas ---------- */
function vence(c, m, hj) {
  if (!c.dia) return ['Sem vencimento', false];
  if (m === mesDe(hj)) { const f = c.d - +hj.slice(8); if (f < 0) return [`Venceu dia ${c.d}`, true]; if (f === 0) return ['Vence hoje', true]; if (f === 1) return ['Vence amanhã', true]; }
  return [`Vence dia ${c.d}`, false];
}
function linhaConta(c, m, hj) {
  const [v, al] = c.paga ? ['Paga', false] : vence(c, m, hj), n = c.fim && c.tipo === 'divida' ? difMes(c.fim, m) + 1 : 0;
  return `<li class="linha${c.paga ? ' paga' : ''}"><button data-conta="${esc(c.id)}"><span class="ic"${tom(icConta(c))}>${ic(icConta(c))}</span><span class="txt"><b>${esc(c.nome)}</b><small${al ? ' class="alerta"' : ''}>${v}${n ? n === 1 ? ', última parcela' : `, faltam ${n}` : ''}</small></span><span class="val">${brl(c.v)}</span></button><button class="pagar" data-pagar="${esc(c.id)}" aria-pressed="${c.paga}" aria-label="${c.paga ? 'Desmarcar' : 'Marcar'} ${esc(c.nome)} como paga"><span>${ic('check')}</span></button></li>`;
}
const linhaSolta = c => `<li class="linha"><button data-ir="extrato" data-mes="${somaMes(S.mes, -1)}"><span class="ic"${tom('credit-card')}>${ic('credit-card')}</span><span class="txt"><b>${c.nome}</b><small>Compras no crédito anotadas</small></span><span class="val">${brl(c.v)}</span></button><button class="pagar" data-pagar="" aria-pressed="false" aria-label="Marcar a fatura como paga"><span>${ic('check')}</span></button></li>`;
function linhaGasto(g) {
  const c = cat(g), sub = [g.desc ? c.r : '', g.pag === 'cartao' ? (g.parcelas ? `${g.parcelas}x no crédito` : 'Crédito') : ''].filter(Boolean).join(', ');
  return `<li class="linha"><button data-gasto="${esc(g.id)}"><span class="ic${g.tipo === 'entra' ? ' entra' : ''}"${tom(c.i)}>${ic(c.i)}</span><span class="txt"><b>${esc(nomeGasto(g))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="val ${g.tipo === 'entra' ? 'v-entra' : 'v-sai'}">${g.tipo === 'entra' ? '+ ' : '− '}${brl(g.valor)}</span></button></li>`;
}
function linhaDica(d, grave) {
  const a = d.acao, at = a ? ` ${a.t === 'fatura' ? 'data-acao="nova-fatura"' : `data-ir="${a.t === 'mes' ? 'inicio' : a.t}"`}${a.m ? ` data-mes="${a.m}"` : ''}${a.cat ? ` data-cat="${esc(a.cat)}"` : ''}${a.ancora ? ` data-ancora="${a.ancora}"` : ''}` : '';
  return `<article class="dica"><span class="ic${grave || d.peso >= 88 ? ' grave' : ''}"${tom(d.icone)}>${ic(d.icone)}</span><h3>${esc(d.titulo)}</h3><button class="tira" data-tira="${d.id}" aria-label="Dispensar esta sugestão">${ic('x')}</button><p>${esc(d.texto)}</p>${a ? `<button class="link"${at}>${esc(a.r)}</button>` : ''}</article>`;
}
const titulo = (t, bot) => `<div class="tit"><h2>${t}</h2>${bot || ''}</div>`;

/* ---------- início ---------- */
function telaInicio(R, hj) {
  const l = aPagar(R).filter(c => !c.paga), s = faturaSolta(R), tem = R.contas.some(c => c.tipo !== 'entra'), dc = Dicas.dicas(D, S.mes, hj, D.ajustes.ocultas), nm = nomeMes(S.mes, S.mes);
  const dica = dc.find(d => d.id !== 'vencidas' && d.id !== 'vencimentos'); /* essas já aparecem na lista de contas */
  const rep = S.mes === mesDe(hj) || !D.contas.length ? Calc.frequentes(D, hj, 6) : [], ult = D.gastos.filter(g => mesDe(g.data) === S.mes).sort(maisNovo).slice(0, 3);
  const velha = !Dados.nuvem && D.gastos.length + D.contas.length >= 15 && Date.now() - (D.ajustes.copiaEm || 0) > 30 * 864e5;
  const prox = [...l, ...(s ? [s] : [])].slice(0, 3);
  $('tela').innerHTML =
    (instalar.mostra() ? `<section class="larga"><article class="dica"><span class="ic"${tom('smartphone')}>${ic('smartphone')}</span><h3>Coloque o app na tela do celular</h3><button class="tira" data-acao="instalar-nao" aria-label="Dispensar">${ic('x')}</button><p>${instalar.texto()}</p>${instalar.pedido ? '<button class="link" data-acao="instalar">Instalar agora</button>' : ''}</article></section>` : '') +
    (rep.length ? `<section class="larga">${titulo('Repetir com um toque')}<div class="repete">${rep.map(g => `<button data-repete="${esc(g.id)}"><span class="ic"${tom(cat(g).i)}>${ic(cat(g).i)}</span><span>${esc(nomeGasto(g))}</span><small>${brl(g.valor)}</small></button>`).join('')}</div></section>` : '') +
    `<section>${titulo('Próximas contas', tem || s ? '<button data-ir="contas">Ver todas</button>' : '')}${prox.length ? `<ul>${prox.map(c => c.solta ? linhaSolta(c) : linhaConta(c, S.mes, hj)).join('')}</ul>` : tem ? `<p class="vazio">Todas as contas de ${nm} estão pagas.</p>` : `<p class="vazio">Cadastre aluguel, luz, parcelas e cartão uma vez só. Elas se repetem todo mês.<button class="link" data-acao="nova-conta">Cadastrar conta</button></p>`}</section>` +
    (dica ? `<section>${titulo('Para melhorar', dc.length > 1 ? `<button data-ir="analise">Ver as ${dc.length}</button>` : '')}${linhaDica(dica)}</section>` : '') +
    `<section>${titulo('Últimos gastos', ult.length ? '<button data-ir="extrato">Ver todos</button>' : '')}${ult.length ? `<ul>${ult.map(linhaGasto).join('')}</ul>` : `<p class="vazio">Nada anotado em ${nm}. Toque em <b>Foto</b> para ler um comprovante ou em <b>Anotar</b> para digitar o valor.</p>`}</section>` +
    (velha ? `<section><article class="dica"><span class="ic"${tom('shield-check')}>${ic('shield-check')}</span><h3>Guarde uma cópia dos seus dados</h3><button class="tira" data-acao="copia-depois" aria-label="Dispensar">${ic('x')}</button><p>Tudo está só neste aparelho. Com uma cópia, você não perde nada se trocar de celular.</p><button class="link" data-acao="guardar">Guardar cópia</button></article></section>` : '');
}
const maisNovo = (a, b) => b.data.localeCompare(a.data) || b.criado - a.criado;

/* ---------- contas ---------- */
function telaContas(R, hj) {
  const l = aPagar(R), ab = l.filter(c => !c.paga), pg = l.filter(c => c.paga), s = faturaSolta(R), en = R.contas.filter(c => c.tipo === 'entra').sort((a, b) => b.v - a.v);
  const abertas = ab.filter(c => c.tipo === 'cartao' && !c.fechada).length;
  $('tela').innerHTML = `<section><button class="botao" data-acao="nova-conta">${ic('plus')}Nova conta</button></section>` +
    (ab.length || s ? `<section>${titulo('A pagar')}<ul>${ab.map(c => linhaConta(c, S.mes, hj)).join('')}${s ? linhaSolta(s) : ''}${R.somadas && !s ? `<li class="linha"><button data-ir="extrato" data-mes="${somaMes(S.mes, -1)}"><span class="ic"${tom('shopping-bag')}>${ic('shopping-bag')}</span><span class="txt"><b>Compras no crédito</b><small>Somam à fatura até você marcar como paga</small></span><span class="val">${brl(R.somadas)}</span></button></li>` : ''}</ul></section>`
      : l.length ? `<section>${titulo('A pagar')}<p class="vazio">Nada pendente em ${nomeMes(S.mes, S.mes)}.</p></section>` : `<section><p class="vazio">Cadastre cada conta uma vez só. Ela aparece todo mês, e você marca como paga com um toque.</p></section>`) +
    (pg.length ? `<section>${titulo('Pagas')}<ul>${pg.map(c => linhaConta(c, S.mes, hj)).join('')}</ul></section>` : '') +
    `<section>${titulo('O que entra', '<button data-acao="nova-entrada">Adicionar</button>')}${en.length ? `<ul>${en.map(c => {
      const sub = c.previsao ? (R.recebido ? `Já entraram ${brl(R.recebido)}` : 'Previsão') : c.dia ? `Cai dia ${Math.min(c.dia, diasNoMes(S.mes))}` : 'Todo mês';
      return `<li class="linha"><button data-conta="${esc(c.id)}"><span class="ic entra">${ic(icConta(c))}</span><span class="txt"><b>${esc(c.nome)}</b><small>${c.fim === c.inicio ? 'Só neste mês' : sub}</small></span><span class="val v-entra">${brl(c.v)}</span></button>${c.previsao ? `<button class="pagar" data-recebi="${esc(c.id)}" aria-label="Anotar valor recebido de ${esc(c.nome)}">${ic('plus')}</button>` : ''}</li>`;
    }).join('')}</ul>` : '<p class="vazio">Informe seu salário para o app calcular quanto sobra.</p>'}</section>`;
}

/* ---------- extrato ---------- */
function telaExtrato(R, hj) {
  if (!$('x-lista')) $('tela').innerHTML = `<section><div class="busca">${ic('search')}<input id="x-busca" type="search" placeholder="Buscar em todos os meses" aria-label="Buscar gasto" autocomplete="off" enterkeyhint="search"></div><div id="x-filtro"></div><div id="x-lista"></div></section>`;
  const b = $('x-busca'); if (document.activeElement !== b) b.value = S.busca;
  const q = S.busca.trim().toLowerCase();
  let l = D.gastos.filter(g => (q ? (g.desc + ' ' + cat(g).r + ' ' + brl(g.valor)).toLowerCase().includes(q) : mesDe(g.data) === S.mes) && (!S.cat || g.cat === S.cat && g.tipo === 'sai')).sort(maisNovo);
  const tot = r2(l.reduce((t, g) => t + (g.tipo === 'sai' ? g.valor : 0), 0)), mais = l.length - 400;
  $('x-filtro').innerHTML = S.cat ? `<button class="filtro" data-acao="sem-filtro">${CATS[S.cat].r}: ${brl(tot)}${ic('x')}</button>` : '';
  l = l.slice(0, 400);
  const dias = []; for (const g of l) { const u = dias[dias.length - 1]; u && u[0] === g.data ? u[1].push(g) : dias.push([g.data, [g]]); }
  $('x-lista').innerHTML = dias.length ? dias.map(([d, gs]) => { const s = gs.reduce((t, g) => t + (g.tipo === 'sai' ? g.valor : 0), 0); return `<h2 class="dia"><span>${maius(nomeDia(d, hj))}</span>${gs.length > 1 && s ? `<span>${brl(s)}</span>` : ''}</h2><ul>${gs.map(linhaGasto).join('')}</ul>`; }).join('') + (mais > 0 ? `<p class="vazio">E mais ${mais}. Use a busca para achar os mais antigos.</p>` : '')
    : `<p class="vazio">${q ? 'Nada encontrado com essa busca.' : S.cat ? `Nenhum gasto de ${CATS[S.cat].r} em ${nomeMes(S.mes, S.mes)}.` : `Nada anotado em ${nomeMes(S.mes, S.mes)}. Toque em <b>Foto</b> para ler um comprovante ou em <b>Anotar</b> para digitar o valor.`}</p>`;
}

/* ---------- análise ---------- */
let desenhos = {};
function telaAnalise(R, hj) {
  const m = S.mes, at = mesDe(hj), nm = nomeMes(m, m), dc = Dicas.dicas(D, m, hj, D.ajustes.ocultas);
  desenhos = {};
  const F = [];
  F.push(`<section>${titulo('O que dá para melhorar')}${dc.length ? dc.slice(0, S.todas ? 99 : 3).map(d => linhaDica(d)).join('') + (dc.length > 3 && !S.todas ? `<button class="link" data-acao="mais-dicas">Ver mais ${dc.length - 3}</button>` : '') : '<p class="vazio">Nenhuma sugestão agora. Elas aparecem conforme você anota gastos e contas.</p>'}</section>`);
  const fig = (id, h) => F.push(`<section id="${id}"><figure>${h}</figure></section>`);

  /* entra e sai */
  const pri = [...D.contas.map(c => c.inicio), ...D.gastos.map(g => mesDe(g.data))].sort()[0] || m;
  let ini = somaMes(m, -2); if (ini < pri) ini = pri > m ? m : pri;
  const ms = Array.from({ length: 6 }, (_, i) => somaMes(ini, i)), rs = ms.map(x => Calc.resumo(D, x, hj));
  if (rs.some(r => r.entra || r.sai)) {
    if (!ms.includes(S.col)) S.col = m;
    desenhos.col = W => { const r = rs[ms.indexOf(S.col)] || rs[0]; return `<div class="leitura" aria-live="polite"><div class="k" style="--k:var(--g-entra)">Entra<b>${brl(r.entra)}</b></div><div class="k" style="--k:var(--g-sai)">Sai<b>${brl(r.sai)}</b></div><div>${r.sobra < 0 ? 'Falta' : 'Sobra'} em ${nomeMes(r.m, r.m)}<b>${brl(Math.abs(r.sobra))}</b></div></div>` + Graf.colunas({ id: 'gc', W, sel: S.col, cores: ['c-entra', 'c-sai'], nome: 'Entra e sai por mês', itens: rs.map(x => ({ id: x.m, rot: mesCurto(x.m, x.m), v: [x.entra, x.sai], dica: `${nomeMes(x.m, x.m)}: entra ${brl(x.entra)}, sai ${brl(x.sai)}` })) }); };
    const verm = rs.filter(r => r.entra && r.sobra < -0.004).length;
    fig('a-mes', `${titulo('Entra e sai por mês')}<p class="achado">${verm ? `${verm} ${verm > 1 ? 'meses fecham' : 'mês fecha'} no vermelho. Toque em um mês para ver.` : rs.some(r => r.m > m && r.entra && !r.cartoes && !r.avista) ? 'Nenhum mês no vermelho por enquanto. Faturas e gastos dos próximos meses ainda vão entrar.' : 'Nenhum mês no vermelho. Toque em um mês para ver.'}</p><div class="desenho" data-g="col"></div>${Graf.tabela(['Mês', 'Entra', 'Sai', 'Sobra'], rs.map(r => [maius(nomeMes(r.m, m)), brl(r.entra), brl(r.sai), brl(r.sobra)]))}`);
  }

  /* para onde vai */
  const gr = [['Contas fixas', R.fixas, 'contas', '#4f5bd5'], ['Parcelas e empréstimos', R.dividas, 'contas', '#e8590c'], ['Cartões', R.cartoes, 'contas', '#b5289a'], ['Dia a dia, à vista', R.avista, 'extrato', '#0a9e8f']].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  if (gr.length) fig('a-grupos', `${titulo('Para onde vai o dinheiro')}<p class="achado">${R.entra ? `${gr[0][0]} ${/s$/.test(gr[0][0].split(',')[0]) ? 'são' : 'é'} o que mais pesa em ${nm}.` : `Total de ${brl(R.sai)} em ${nm}.`}</p>${Graf.barras(gr.map(x => ({ nome: x[0], v: x[1], tom: x[3], ir: ` data-ir="${x[2]}"`, nota: R.entra ? `${Math.round(x[1] / R.entra * 100)}% do que entra` : '' })))}`);

  /* categorias do dia a dia */
  const pc = Object.entries(Calc.porCategoria(D, m)).sort((a, b) => b[1] - a[1]), tc = pc.reduce((t, x) => t + x[1], 0);
  if (pc.length) fig('a-cats', `${titulo('Gastos do dia a dia')}<p class="achado">${CATS[pc[0][0]].r} fica com ${Math.round(pc[0][1] / tc * 100)}% dos ${brl(tc)} anotados.</p>${Graf.barras(pc.map(([k, v]) => ({ nome: CATS[k].r, v, tom: corDe(CATS[k].i), ir: ` data-ir="extrato" data-cat="${esc(k)}"`, nota: '' })))}`);

  /* ritmo */
  const av = D.gastos.filter(g => g.tipo === 'sai' && g.pag !== 'cartao' && mesDe(g.data) === m), lim = r2(R.entra - R.fixas - R.dividas - R.cartoes), nd = diasNoMes(m), ate = m === at ? +hj.slice(8) : m < at ? nd : 0;
  if (av.length && lim > 0 && ate) {
    const ac = []; let s = 0; for (let d = 1; d <= ate; d++) { s = r2(s + av.filter(g => +g.data.slice(8) === d).reduce((t, g) => t + g.valor, 0)); ac.push(s); }
    if (!S.dia || S.dia > nd) S.dia = ate;
    const esp = lim / nd * ate;
    desenhos.ritmo = W => { const d = Math.min(S.dia || ate, nd); return `<div class="leitura" aria-live="polite"><div class="k" style="--k:var(--g-sai)">Gasto até dia ${d}<b>${d <= ate ? brl(ac[d - 1]) : 'ainda não'}</b></div><div class="tr">Limite até dia ${d}<b>${brl(lim / nd * d)}</b></div></div>` + Graf.ritmo({ id: 'gr', W, ac, nd, limite: lim, dia: d, nome: `Gastos acumulados em ${nm}: ${brl(s)} até o dia ${ate}, limite de ${brl(lim)} no mês` }); };
    fig('a-ritmo', `${titulo('Seu ritmo no mês')}<p class="achado">${s > esp ? `Você está ${brl(s - esp)} acima do ritmo que fecha ${nm} no azul.` : `Você está ${brl(esp - s)} abaixo do limite. Continue assim.`}</p><div class="desenho" data-g="ritmo"></div>`);
  } else if (m >= at) fig('a-ritmo', `${titulo('Seu ritmo no mês')}<p class="vazio">Anote seus gastos do dia a dia para ver se está dentro do limite. O gráfico aparece no primeiro gasto à vista de ${nm}.</p>`);

  /* parcelas acabando */
  const dv = Calc.dividasCom(D, m), comFim = dv.filter(x => x.fim);
  if (dv.length) {
    const nM = Math.min(18, Math.max(6, comFim.length ? difMes(comFim[comFim.length - 1].fim, m) + 2 : 6)), l = Array.from({ length: nM }, (_, i) => { const x = somaMes(m, i); return { m: x, v: r2(D.contas.filter(c => c.tipo === 'divida' && Calc.ativa(c, x)).reduce((t, c) => t + valorEm(c, x), 0)) }; });
    if (!l.some(x => x.m === S.div)) S.div = m;
    desenhos.div = W => { const x = l.find(y => y.m === S.div); return `<div class="leitura" aria-live="polite"><div>Parcelas em ${nomeMes(x.m, m)}<b>${brl(x.v)}</b></div></div>` + Graf.colunas({ id: 'gd', W, H: 170, sel: S.div, cores: ['c-sai'], nome: 'Total de parcelas por mês', itens: l.map(y => ({ id: y.m, rot: mesCurto(y.m, y.m), v: [y.v], dica: `${nomeMes(y.m, m)}: ${brl(y.v)}` })) }); };
    const tf = comFim.reduce((t, x) => t + x.total, 0), fim = l[l.length - 1];
    fig('a-dividas', `${titulo('Quando as parcelas acabam')}<p class="achado">${comFim.length ? `Faltam ${brl(tf)} nas que têm data para acabar.${fim.v < l[0].v ? ` Em ${nomeMes(fim.m, m)}, o peso por mês cai de ${brl0(l[0].v)} para ${brl0(fim.v)}.` : ''}` : 'Nenhuma parcela tem data para acabar. Toque nelas em Contas para informar.'}</p><div class="desenho" data-g="div"></div><ul>${dv.map(x => `<li class="linha"><button data-conta="${esc(x.c.id)}"><span class="ic"${tom(icConta(x.c))}>${ic(icConta(x.c))}</span><span class="txt"><b>${esc(x.c.nome)}</b><small>${x.fim ? `${x.faltam === 1 ? 'Última parcela' : `Faltam ${x.faltam}`}, até ${nomeMes(x.fim, m)}` : 'Toque para informar quando acaba'}</small></span><span class="val">${x.fim ? brl(x.total) : brl(valorEm(x.c, m))}<small>${x.fim ? 'no total' : 'por mês'}</small></span></button></li>`).join('')}</ul>`);
  }

  /* dias da semana */
  const lim8 = Calc.isoDia(new Date(Date.now() - 56 * 864e5)), rec = D.gastos.filter(g => g.tipo === 'sai' && g.data >= lim8 && g.data <= hj);
  if (rec.length >= 12) {
    const w = [0, 0, 0, 0, 0, 0, 0]; for (const g of rec) { const [a, b, c] = Calc.partes(g.data); w[new Date(a, b - 1, c).getDay()] += g.valor; }
    const mx = w.indexOf(Math.max(...w)), sem = Math.max(1, Math.min(8, Math.ceil((new Date(hj + 'T12:00') - new Date(rec.map(g => g.data).sort()[0] + 'T12:00')) / 6048e5 + .01))), ord = [1, 2, 3, 4, 5, 6, 0];
    if (S.dow < 0) S.dow = mx;
    desenhos.dow = W => `<div class="leitura" aria-live="polite"><div>Média ${S.dow === 0 || S.dow === 6 ? 'de' : 'de'} ${Calc.DIAS[S.dow]}<b>${brl(w[S.dow] / sem)}</b></div></div>` + Graf.colunas({ id: 'gw', W, H: 170, sel: String(S.dow), cores: ['c-sai'], nome: 'Gasto médio por dia da semana', itens: ord.map(i => ({ id: String(i), rot: Calc.DIAS[i].slice(0, 3), v: [w[i] / sem], dica: `${Calc.DIAS[i]}: ${brl(w[i] / sem)} em média` })) });
    fig('a-dow', `${titulo('Seu dia mais caro')}<p class="achado">${maius(Calc.DIAS[mx])} concentra ${Math.round(w[mx] / w.reduce((a, b) => a + b, 0) * 100)}% do que você gastou nas últimas semanas.</p><div class="desenho" data-g="dow"></div>`);
  }
  $('tela').innerHTML = F.join('');
  desenhar();
}
function desenhar(so) { document.querySelectorAll('.desenho').forEach(el => { if (so && el.dataset.g !== so) return; const W = Math.floor(el.clientWidth), f = desenhos[el.dataset.g]; if (W > 60 && f) el.innerHTML = f(W); }); }

/* ---------- folhas ---------- */
function abrirFolha(id) {
  const d = $(id); d.classList.remove('saindo'); d.style.transform = '';
  if (!d.open) d.showModal();
  d.scrollTop = 0; document.body.classList.add('travado');
  if (document.activeElement && document.activeElement !== d) document.activeElement.blur();
  d.focus({ preventScroll: true });
}
function fecharFolha(d) {
  if (typeof d === 'string') d = $(d);
  if (!d.open || d.classList.contains('saindo')) return;
  d.classList.add('saindo'); d.dispatchEvent(new Event('fechando'));
  setTimeout(() => { d.close(); d.classList.remove('saindo'); d.style.transform = ''; if (!document.querySelector('dialog[open]')) document.body.classList.remove('travado'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
}
document.querySelectorAll('dialog.folha').forEach(d => {
  d.tabIndex = -1;
  d.addEventListener('cancel', e => { e.preventDefault(); fecharFolha(d); });
  d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) fecharFolha(d); } });
  const f = d.querySelector('form'); if (f) f.addEventListener('submit', e => e.preventDefault());
  /* puxar para baixo fecha */
  const a = d.querySelector('.alca'); let y0 = null, dy = 0;
  a.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; d.style.transition = 'none'; a.setPointerCapture(e.pointerId); });
  a.addEventListener('pointermove', e => { if (y0 !== null) { dy = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${dy}px)`; } });
  const solta = () => { if (y0 === null) return; y0 = null; d.style.transition = ''; if (dy > 80) { d.style.transform = ''; fecharFolha(d); } else d.style.transform = ''; };
  a.addEventListener('pointerup', solta); a.addEventListener('pointercancel', solta);
});

/* teclado de valor: entra pelos centavos, como nos apps de banco */
function teclado(el, tocou) {
  el.innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '<'].map(k => `<button type="button" data-k="${k}"${k === '<' ? ' aria-label="Apagar um número"' : ''}>${k === '<' ? ic('delete') : k}</button>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) tocou(b.dataset.k); });
  const d = el.closest('dialog, #guia-renda');
  (d.id === 'guia-renda' ? document : d).addEventListener('keydown', e => {
    if (d.id === 'guia-renda' && (d.hidden || $('guia').hidden || document.querySelector('dialog[open]'))) return;
    if (/^(INPUT|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key)) tocou(e.key); else if (e.key === 'Backspace') { e.preventDefault(); tocou('<'); }
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { const p = [...d.querySelectorAll('.principal')].find(b => b.offsetParent && !b.disabled); if (p) p.click(); }
  });
}
const digitar = (v, k) => { const n = k === '<' ? Math.floor(v.c / 10) : (v.novo ? 0 : v.c) * (k === '00' ? 100 : 10) + +k; return n > 99999999 ? v : { c: n, novo: false }; };
const mostrarValor = (el, c) => { el.innerHTML = preco(c / 100, c ? '' : 'zero'); };
const tremer = el => { el.classList.remove('treme'); void el.offsetWidth; el.classList.add('treme'); };
/* com o teclado de letras aberto, o de números sai do caminho */
document.querySelectorAll('.linha-txt').forEach(i => {
  const d = i.closest('dialog'); let t = 0;
  i.addEventListener('focus', () => { clearTimeout(t); d.classList.add('digitando'); });
  i.addEventListener('blur', () => { t = setTimeout(() => d.classList.remove('digitando'), 260); });
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
});
const opcoes = (l, v) => l.map(([k, r]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(r)}</option>`).join('');

/* aviso curto, com desfazer */
let tTorrada = 0;
function torrada(t, r, f) {
  const e = $('torrada'), b = e.lastElementChild; clearTimeout(tTorrada);
  e.firstElementChild.textContent = t; b.hidden = !f; b.textContent = r || ''; b.onclick = () => { e.hidden = true; f(); };
  e.hidden = true; void e.offsetWidth; e.hidden = false; tTorrada = setTimeout(() => { e.hidden = true; }, f ? 6500 : 3200);
}
/* grava e, se o aparelho recusar, avisa em vez de fingir que salvou */
function tentar(f) { try { f(); return true; } catch (e) { torrada('Não consegui salvar neste aparelho. Libere espaço e tente de novo.'); return false; } }
const gravar = (l, o) => tentar(() => Dados.gravar(l, o));

/* ---------- anotar e editar gasto ---------- */
let g = null, leitura = 0;
const comBotao = () => !!(g.orig || g.foto || g.cat);
function abrirGasto(o) {
  o = o || {};
  const b = o.orig || o;
  g = { id: o.orig ? b.id : novoId(), tipo: b.tipo || 'sai', v: { c: Math.round((b.valor || 0) * 100), novo: true }, cat: b.cat || '', desc: b.desc || '', data: b.data || hoje(), pag: b.pag || D.ajustes.pag || 'avista', parcelas: b.parcelas || 1, orig: o.orig || null, foto: !!o.foto, criado: b.criado || 0, desceu: !!b.desc, alerta: '' };
  $('g-foto').hidden = !g.foto; $('f-gasto').classList.remove('digitando');
  pintarGasto(); abrirFolha('f-gasto');
}
function pintarGasto() {
  const sai = g.tipo === 'sai', C = sai ? CATS : CATS_ENTRA, hj = hoje(), cred = sai && g.pag === 'cartao';
  $('g-titulo').textContent = g.orig ? 'Editar lançamento' : sai ? 'Anotar gasto' : 'Anotar entrada';
  document.querySelectorAll('#f-gasto [data-tipo]').forEach(b => b.setAttribute('aria-checked', b.dataset.tipo === g.tipo));
  mostrarValor($('g-valor'), g.v.c);
  $('g-data').value = g.data; $('g-data').max = '2099-12-31';
  $('g-data-t').textContent = nomeDia(g.data, hj).length < 6 ? nomeDia(g.data, hj) : +g.data.slice(8) + ' ' + mesCurto(mesDe(g.data), mesDe(hj));
  $('g-pag').hidden = !sai; $('g-pag').textContent = cred ? 'Crédito' : 'Pix ou débito'; $('g-pag').classList.toggle('sim', cred);
  $('g-parc-f').hidden = !cred; $('g-parc-t').textContent = g.parcelas + 'x'; $('g-parc').value = g.parcelas;
  $('g-desc-b').hidden = g.desceu; $('g-desc').hidden = !g.desceu; if (document.activeElement !== $('g-desc')) $('g-desc').value = g.desc;
  const fat = nomeMes(somaMes(mesDe(g.data), 1), mesDe(g.data)), nx = g.v.c / 100;
  const aj = g.alerta || (cred ? (g.parcelas > 1 && nx ? `${g.parcelas}x de ${brl(Calc.parcela({ valor: nx, parcelas: g.parcelas }, 1))}, a partir de ${fat}` : `Entra na fatura de ${fat}`) : comBotao() ? '' : g.v.c ? 'Toque na categoria para salvar' : 'Digite o valor e toque na categoria');
  $('g-ajuda').textContent = aj; $('g-ajuda').classList.toggle('alerta', !!g.alerta);
  $('g-cats').innerHTML = Object.keys(C).map(k => `<button type="button" data-cat-g="${esc(k)}" aria-pressed="${g.cat === k}"><span class="ic${sai ? '' : ' entra'}"${tom(C[k].i)}>${ic(C[k].i)}</span>${C[k].r}</button>`).join('');
  $('g-apagar').hidden = !g.orig;
  const s = $('g-salvar'); s.hidden = !comBotao(); s.disabled = !g.v.c || !g.cat;
  s.textContent = !g.v.c ? 'Digite o valor' : !g.cat ? 'Escolha a categoria' : g.orig ? 'Salvar alterações' : `Salvar em ${C[g.cat] ? C[g.cat].r : 'Outros'}`;
}
function salvarGasto() {
  if (!g.v.c) return tremer($('g-valor'));
  const o = { id: g.id, desc: g.desc.trim(), valor: g.v.c / 100, data: g.data, tipo: g.tipo, cat: g.cat || 'Outros', pag: g.tipo === 'sai' ? g.pag : 'avista', criado: g.criado || Date.now() }, orig = g.orig && copiar(g.orig);
  if (o.pag === 'cartao' && g.parcelas > 1) o.parcelas = g.parcelas;
  S.mes = mesDe(o.data); S.mexeu = true;
  if (!gravar('gastos', o)) return;
  if (!orig && o.tipo === 'sai' && D.ajustes.pag !== o.pag) Dados.ajustar({ pag: o.pag });
  fecharFolha('f-gasto'); if (navigator.vibrate) navigator.vibrate(12);
  if (orig) torrada('Alteração salva', 'Desfazer', () => gravar('gastos', orig));
  else torrada(`${brl(o.valor)} em ${nomeGasto(o)}`, 'Desfazer', () => tentar(() => Dados.tirar('gastos', o.id)));
}
teclado($('g-teclado'), k => { g.v = digitar(g.v, k); g.alerta = ''; pintarGasto(); });
$('g-parc').innerHTML = opcoes(Array.from({ length: 24 }, (_, i) => [i + 1, i ? `${i + 1} vezes` : 'Uma vez só']), 1);
$('g-data').onchange = e => { if (Calc.RE_DIA.test(e.target.value)) g.data = e.target.value; pintarGasto(); };
$('g-data').onclick = abrePicker;
$('g-pag').onclick = () => { g.pag = g.pag === 'cartao' ? 'avista' : 'cartao'; pintarGasto(); };
$('g-parc').onchange = e => { g.parcelas = +e.target.value; pintarGasto(); };
$('g-desc-b').onclick = () => { g.desceu = true; pintarGasto(); $('g-desc').focus(); };
$('g-desc').oninput = e => { g.desc = e.target.value; };
$('g-salvar').onclick = salvarGasto;
$('g-apagar').onclick = () => { const o = copiar(g.orig); if (tentar(() => Dados.tirar('gastos', o.id))) { fecharFolha('f-gasto'); torrada('Lançamento apagado', 'Desfazer', () => gravar('gastos', o)); } };
$('f-gasto').addEventListener('click', e => {
  const t = e.target.closest('[data-tipo]'), c = e.target.closest('[data-cat-g]');
  if (t && t.dataset.tipo !== g.tipo) { g.tipo = t.dataset.tipo; g.cat = ''; pintarGasto(); }
  if (c) { const ja = !comBotao() && g.v.c; g.cat = c.dataset.catG; ja ? salvarGasto() : pintarGasto(); if (!g.v.c) tremer($('g-valor')); }
});
$('f-gasto').addEventListener('fechando', () => { leitura++; });

/* ---------- foto ---------- */
$('b-foto').onclick = () => { Leitor.preparar(); $('arq-foto').click(); };
$('arq-foto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) lerFoto(f); };
async function lerFoto(f) {
  abrirGasto({ foto: true });
  const vez = ++leitura, img = $('g-foto').querySelector('img'), bar = $('g-foto').querySelector('.progresso'), diz = t => { $('g-foto-t').textContent = t; };
  if (img.src) URL.revokeObjectURL(img.src);
  img.src = URL.createObjectURL(f); bar.hidden = false; bar.firstElementChild.style.width = '4%'; diz('Lendo o comprovante…');
  let r = null, falha = '';
  try { r = await Leitor.ler(f, hoje(), (t, p) => { if (vez === leitura) { diz(t); bar.firstElementChild.style.width = Math.max(4, p * 100) + '%'; } }); }
  catch (x) { falha = x && x.message === 'imagem' ? 'Não consegui abrir essa imagem. Digite o valor abaixo.' : x && x.message === 'rede' ? 'A primeira leitura precisa de internet. Digite o valor abaixo.' : 'Não consegui ler essa foto. Digite o valor abaixo.'; }
  if (vez !== leitura) return;
  bar.hidden = true;
  if (!r) { diz(falha); return; }
  if (r.valor && !g.v.c) g.v = { c: Math.round(r.valor * 100), novo: true };
  if (r.desc && !g.desc) { g.desc = r.desc; g.desceu = true; }
  if (r.data) g.data = r.data;
  if (r.pag) g.pag = r.pag;
  if (!g.cat) { const ig = r.desc && D.gastos.filter(x => x.tipo === 'sai' && x.desc.toLowerCase() === r.desc.toLowerCase()).sort(maisNovo)[0]; g.cat = ig ? ig.cat : r.cat; }
  diz(r.valor ? 'Confira o valor e a categoria. A foto não sai do seu aparelho.' : 'Não achei o valor total. Digite abaixo ou tente uma foto mais de perto.');
  if (r.valor && D.gastos.some(x => x.data === g.data && Math.abs(x.valor - r.valor) < 0.005)) g.alerta = `Já existe um lançamento de ${brl(r.valor)} nesse dia.`;
  pintarGasto();
}

/* ---------- conta do mês ---------- */
let k = null;
const SUGERE = { fixa: ['Aluguel', 'Luz', 'Água', 'Internet', 'Celular', 'Condomínio', 'Escola', 'Academia', 'Streaming', 'Plano de saúde'], divida: ['Empréstimo', 'Financiamento', 'Carnê', 'Dentista', 'Moto', 'Família'], cartao: ['Cartão de crédito', 'Cartão da loja'], entra: ['Salário', 'Extras', 'Comissão', 'Pensão', 'Aposentadoria'] };
const NOVA = { fixa: 'Nova conta', divida: 'Nova parcela', cartao: 'Nova fatura', entra: 'Nova entrada' };
function abrirConta(o) {
  const b = o.orig || o, m = o.mes || S.mes, base = o.orig && b.inicio > m ? b.inicio : m;
  k = { id: o.orig ? b.id : novoId(), orig: o.orig || null, tipo: b.tipo || 'fixa', nome: b.nome || '', v: { c: Math.round((o.orig ? valorEm(b, base) : b.valor || 0) * 100), novo: true }, dia: b.dia || 0, fim: b.fim || '', previsao: !!b.previsao, base, pronto: o.pronto || null };
  $('f-conta').classList.remove('digitando'); pintarConta(); abrirFolha('f-conta');
}
const unica = c => !!c && c.fim === c.inicio;
function pintarConta() {
  const en = k.tipo === 'entra', nm = nomeMes(k.base, k.base), n = k.fim ? difMes(k.fim, k.base) + 1 : 0, par = k.tipo === 'divida';
  $('k-titulo').textContent = k.orig ? k.orig.nome : NOVA[k.tipo];
  $('k-apagar').hidden = !k.orig;
  $('k-tipos').innerHTML = Object.keys(TIPOS).map(t => `<button type="button" role="radio" data-tipo-k="${t}" aria-checked="${t === k.tipo}">${TIPOS[t]}</button>`).join('');
  mostrarValor($('k-valor'), k.v.c);
  if (document.activeElement !== $('k-nome')) $('k-nome').value = k.nome;
  $('k-sugere').hidden = !!k.nome || !!k.orig; $('k-sugere').innerHTML = SUGERE[k.tipo].map(s => `<button type="button" data-nome="${esc(s)}">${esc(s)}</button>`).join('');
  $('k-dia').innerHTML = opcoes([[0, 'Sem dia definido'], ...Array.from({ length: 31 }, (_, i) => [i + 1, 'Dia ' + (i + 1)])], k.dia);
  $('k-dia-t').textContent = k.dia ? `${en ? 'Cai' : 'Vence'} dia ${k.dia}` : en ? 'Dia que cai' : 'Vencimento'; $('k-dia-f').classList.toggle('sim', !!k.dia);
  const max = Math.max(72, n), L = [['', 'Todo mês, sem data para acabar'], [1, `Só em ${nm}`]];
  for (let i = 2; i <= max; i++) L.push([i, `${par ? `Faltam ${i} parcelas` : `${i} meses`}, até ${nomeMes(somaMes(k.base, i - 1), k.base)}`]);
  $('k-dura').innerHTML = opcoes(L, n || ''); $('k-dura-t').textContent = !n ? 'Todo mês' : n === 1 ? `Só em ${nm}` : par ? `Faltam ${n}` : `Até ${mesCurto(k.fim, k.base)}`;
  $('k-varia').hidden = !en; $('k-varia').setAttribute('aria-pressed', k.previsao);
  const muda = k.orig && !unica(k.orig) && k.fim !== k.base && Math.round(valorEm(k.orig, k.base) * 100) !== k.v.c;
  $('k-ajuda').textContent = k.alerta || (en && k.previsao ? 'É uma previsão: o que você anotar como Trabalho já desconta daqui.' : muda ? 'Esse valor vale para quando?' : par && !n ? 'Informe quantas parcelas faltam para ver quando acaba.' : k.tipo === 'cartao' && !k.orig ? 'As compras no crédito que você anotar somam a esta fatura.' : '');
  $('k-so-este').hidden = !muda; $('k-so-este').textContent = `Só em ${nm}`;
  const s = $('k-salvar'); s.disabled = !k.v.c && !(k.orig && k.tipo !== 'entra'); s.textContent = !k.v.c && !k.orig ? 'Digite o valor' : muda ? (k.base > k.orig.inicio ? 'Daqui para a frente' : 'Todo mês') : 'Salvar';
}
function salvarConta(soEste) {
  const valor = k.v.c / 100, nome = k.nome.trim() || SUGERE[k.tipo][0].replace('Aluguel', 'Conta'), orig = k.orig && copiar(k.orig);
  const o = orig ? copiar(orig) : { id: k.id, valor, inicio: k.base, pagos: [] };
  Object.assign(o, { nome, tipo: k.tipo, fim: k.fim, dia: k.dia, previsao: k.previsao });
  if (orig && Math.round(valorEm(orig, k.base) * 100) !== k.v.c) {
    const v = { ...(o.valores || {}) };
    if (soEste) v[k.base] = valor;
    else { for (let m = orig.inicio; m < k.base; m = somaMes(m, 1)) if (v[m] == null) v[m] = orig.valor; delete v[k.base]; o.valor = valor; }
    o.valores = v;
  }
  if (!gravar('contas', o)) return;
  if (k.base !== S.mes) { S.mes = k.base; S.mexeu = true; }
  const f = k.pronto; fecharFolha('f-conta');
  if (f) return f(o);
  torrada(orig ? 'Alteração salva' : `${nome}: ${brl(valor)}`, 'Desfazer', () => orig ? gravar('contas', orig) : tentar(() => Dados.tirar('contas', o.id)));
}
teclado($('k-teclado'), x => { k.v = digitar(k.v, x); pintarConta(); });
$('k-nome').oninput = e => { k.nome = e.target.value; $('k-sugere').hidden = !!k.nome || !!k.orig; };
$('k-nome').addEventListener('blur', () => { if (k && !k.orig && k.tipo === 'entra') { k.previsao = /extra|comiss|bico|freela|di[aá]ria/i.test(k.nome); pintarConta(); } });
$('k-dia').onchange = e => { k.dia = +e.target.value; pintarConta(); };
$('k-dura').onchange = e => { k.fim = e.target.value ? somaMes(k.base, +e.target.value - 1) : ''; pintarConta(); };
$('k-varia').onclick = () => { k.previsao = !k.previsao; pintarConta(); };
$('k-salvar').onclick = () => salvarConta(false); $('k-so-este').onclick = () => salvarConta(true);
$('k-tipos').onclick = e => { const b = e.target.closest('[data-tipo-k]'); if (b) { k.tipo = b.dataset.tipoK; pintarConta(); } };
$('k-sugere').onclick = e => { const b = e.target.closest('[data-nome]'); if (b) { k.nome = b.dataset.nome; k.previsao = k.tipo === 'entra' && /extra|comiss/i.test(k.nome); pintarConta(); } };
$('k-apagar').onclick = () => {
  const o = copiar(k.orig), m = k.base, tira = () => { if (tentar(() => Dados.tirar('contas', o.id))) { fecharFolha('f-conta'); torrada(`${o.nome} apagada`, 'Desfazer', () => gravar('contas', o)); } };
  if (o.inicio >= m) return tira();
  perguntar({ titulo: `Apagar ${o.nome}?`, texto: 'Encerrando, os meses anteriores continuam com o valor que tiveram.', botoes: [
    { r: `Encerrar a partir de ${nomeMes(m, m)}`, f: () => { if (gravar('contas', { ...copiar(o), fim: somaMes(m, -1) })) { fecharFolha('f-conta'); torrada(`${o.nome} encerrada`, 'Desfazer', () => gravar('contas', o)); } } },
    { r: 'Apagar de todos os meses', c: 'segundo', f: tira }] });
};

/* ---------- pagar ---------- */
let p = null;
function pagar(id) {
  const m = S.mes, R = Calc.resumo(D, m, hoje()), x = id ? R.contas.find(c => c.id === id) : null;
  if (id && !x) return;
  if (!x || (x.tipo === 'cartao' && !x.paga && !x.fechada && R.somadas > 0)) {
    const ab = R.contas.filter(c => c.tipo === 'cartao' && !c.fechada).length;
    p = { x: x && x.c, m, v: { c: Math.round(((x ? x.v : 0) + (ab <= 1 ? R.somadas : 0)) * 100), novo: true } };
    $('p-titulo').textContent = x ? x.nome : `Fatura de ${nomeMes(m, m)}`; $('p-ajuda').textContent = 'Confira o total na fatura e corrija se for diferente. As compras anotadas já entram nele.';
    mostrarValor($('p-valor'), p.v.c); $('p-ok').disabled = !p.v.c; return abrirFolha('f-fatura');
  }
  const a = copiar(x.c), o = copiar(x.c), pg = new Set(o.pagos || []);
  if (x.paga) pg.delete(m); else { pg.add(m); if (x.tipo === 'cartao') o.fechadas = [...(o.fechadas || []), m]; }
  o.pagos = [...pg];
  if (gravar('contas', o)) { if (navigator.vibrate) navigator.vibrate(12); torrada(x.paga ? `${x.nome} voltou para a pagar` : `${x.nome} paga`, 'Desfazer', () => gravar('contas', a)); }
}
teclado($('p-teclado'), t => { p.v = digitar(p.v, t); mostrarValor($('p-valor'), p.v.c); $('p-ok').disabled = !p.v.c; });
$('p-ok').onclick = () => {
  const v = p.v.c / 100, m = p.m, a = p.x && copiar(p.x);
  const o = a ? copiar(a) : { id: novoId(), nome: 'Fatura do cartão', tipo: 'cartao', valor: v, inicio: m, fim: m };
  if (unica(o)) { o.valor = v; delete o.valores; } else o.valores = { ...(o.valores || {}), [m]: v };
  o.pagos = [...(o.pagos || []), m]; o.fechadas = [...(o.fechadas || []), m];
  if (!gravar('contas', o)) return;
  fecharFolha('f-fatura'); torrada(`${o.nome}: ${brl(v)} pagos`, 'Desfazer', () => a ? gravar('contas', a) : tentar(() => Dados.tirar('contas', o.id)));
};

/* ---------- pergunta ---------- */
function perguntar({ titulo: t, texto, senha, botoes }) {
  $('q-titulo').textContent = t; $('q-texto').textContent = texto; $('q-msg').textContent = ''; $('q-senha-f').hidden = !senha; $('q-senha').value = '';
  $('q-botoes').innerHTML = botoes.map((b, i) => `<button type="button" class="${b.c || 'principal'}" data-q="${i}">${esc(b.r)}</button>`).join('') + '<button type="button" class="texto" data-q="x">Cancelar</button>';
  $('q-botoes').onclick = async e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'x') return fecharFolha('f-pergunta');
    const x = botoes[+b.dataset.q];
    if (!senha) { fecharFolha('f-pergunta'); return x.f(); }
    b.disabled = true; $('q-msg').textContent = '';
    try { await x.f($('q-senha').value); fecharFolha('f-pergunta'); } catch (er) { $('q-msg').textContent = Dados.erro(er); } finally { b.disabled = false; }
  };
  abrirFolha('f-pergunta');
}

/* ---------- ajustes ---------- */
function abrirMenu() {
  const op = (a, i, t, s, c) => `<button class="opcao${c ? ' ' + c : ''}" data-acao="${a}">${ic(i)}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`, cp = D.ajustes.copiaEm;
  $('j-corpo').innerHTML =
    (Dados.nuvem && S.sessao ? `<p class="rodape">Você entrou como <b>${esc(S.sessao.email)}</b></p>` : '') +
    (instalar.pode() ? op('instalar', 'smartphone', 'Colocar na tela do celular', instalar.pedido ? 'Abre como os outros aplicativos' : instalar.texto()) : '') +
    op('guardar', 'download', 'Guardar cópia', Dados.nuvem ? 'Baixa um arquivo com seus dados' : cp ? `Última cópia: ${nomeDia(Calc.isoDia(new Date(cp)), hoje()).toLowerCase()}` : 'Nenhuma cópia ainda. Seus dados estão só neste aparelho.') +
    op('trazer', 'upload', 'Restaurar cópia', 'Junta o arquivo com o que já está aqui') +
    (Dados.nuvem ? op('sair', 'log-out', 'Sair', '') : '') +
    op('apagar-tudo', 'trash-2', 'Começar do zero', 'Apaga todos os lançamentos e contas', 'sai') +
    (Dados.nuvem ? op('apagar-conta', 'user', 'Apagar minha conta', '', 'sai') : '') +
    `<p class="rodape">${Dados.nuvem ? 'Seus dados ficam na sua conta. As fotos não saem do aparelho.' : 'Seus dados e suas fotos não saem deste aparelho.'} <a href="privacidade.html">Privacidade</a>. Versão ${VERSAO}.</p>`;
  abrirFolha('f-menu');
}
async function guardar() {
  const nome = `copia-gastos-${hoje()}.json`, blob = new Blob([Dados.copia()], { type: 'application/json' });
  try {
    const f = new File([blob], nome, { type: 'application/json' });
    if (IOS && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
    Dados.ajustar({ copiaEm: Date.now() }); torrada('Cópia pronta. Guarde em um lugar seguro.'); pintar();
  } catch (e) { if (!e || e.name !== 'AbortError') torrada('Não consegui gerar a cópia. Tente de novo.'); }
}
$('arq-copia').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let o; try { o = JSON.parse(await f.text()); } catch (x) { return torrada('Este arquivo não é uma cópia do app.'); }
  const n = Calc.limpar(o); if (!(n.gastos.length + n.contas.length)) return torrada('Este arquivo não tem dados do app.');
  try { const t = await Dados.juntar(n); S.mexeu = false; mostrarApp(); pintar(); torrada(t === 1 ? '1 item restaurado' : `${t} itens restaurados`); } catch (x) { torrada('Não consegui restaurar. Tente de novo.'); }
};

/* ---------- instalar ---------- */
const instalar = {
  pedido: null,
  pode: () => !NA_TELA && (IOS || ANDROID || !!instalar.pedido),
  mostra: () => instalar.pode() && (IOS || ANDROID) && lembra.le('instalar') !== 'nao',
  texto: () => IOS ? 'No Safari, toque em Compartilhar e escolha Adicionar à Tela de Início.' : instalar.pedido ? 'Ele abre como os outros aplicativos, com ícone próprio.' : 'Abra o menu do navegador e toque em Adicionar à tela inicial.'
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar.pedido = e; if (S.mes && S.tela === 'inicio') pintar(); });
addEventListener('appinstalled', () => { lembra.poe('instalar', 'nao'); instalar.pedido = null; torrada('App instalado'); pintar(); });

/* ---------- primeiro uso ---------- */
let renda = { c: 0, novo: true };
const TIPICAS = [['Aluguel', 'fixa'], ['Luz', 'fixa'], ['Água', 'fixa'], ['Internet', 'fixa'], ['Celular', 'fixa'], ['Cartão de crédito', 'cartao'], ['Empréstimo', 'divida'], ['Escola', 'fixa'], ['Carro ou moto', 'divida'], ['Academia', 'fixa'], ['Streaming', 'fixa'], ['Outra', 'fixa']];
const passo = id => { S.guia = id; for (const x of ['instalar', 'renda', 'contas']) $('guia-' + x).hidden = x !== id; $('guia').hidden = !id; $('app').hidden = !!id; $('porta').hidden = true; scrollTo(0, 0); };
function guiaContas() {
  $('c-grade').innerHTML = TIPICAS.map(([n, t]) => { const cs = D.contas.filter(c => n === 'Outra' ? c.tipo !== 'entra' && !TIPICAS.some(x => x[0] === c.nome) : c.nome === n), v = cs.reduce((s, c) => s + c.valor, 0); return `<button data-tipica="${esc(n)}" data-t="${t}"${cs.length ? ' class="tem"' : ''}><span class="ic"${tom(cs.length ? 'check' : n === 'Outra' ? 'plus' : icConta({ nome: n, tipo: t }))}>${ic(cs.length ? 'check' : n === 'Outra' ? 'plus' : icConta({ nome: n, tipo: t }))}</span><span>${esc(n)}</span>${v ? `<small>${brl0(v)}</small>` : ''}</button>`; }).join('');
  $('c-ok').textContent = D.contas.some(c => c.tipo !== 'entra') ? 'Ver meu mês' : 'Fazer isso depois';
}
teclado($('r-teclado'), t => { renda = digitar(renda, t); mostrarValor($('r-valor'), renda.c); $('r-ok').disabled = !renda.c; });
$('r-ok').onclick = () => { const s = D.contas.find(c => c.tipo === 'entra' && c.nome === 'Salário'); if (gravar('contas', { ...(s ? copiar(s) : { id: novoId(), inicio: mesDe(hoje()), fim: '' }), nome: 'Salário', tipo: 'entra', valor: renda.c / 100, previsao: false })) { guiaContas(); passo('contas'); } };
$('r-pular').onclick = () => { guiaContas(); passo('contas'); };
$('r-copia').onclick = () => $('arq-copia').click();
$('c-grade').onclick = e => { const b = e.target.closest('[data-tipica]'); if (!b) return; const n = b.dataset.tipica, ja = n !== 'Outra' && D.contas.find(c => c.nome === n); S.mes = mesDe(hoje()); abrirConta(ja ? { orig: ja, pronto: guiaContas } : { nome: n === 'Outra' ? '' : n, tipo: b.dataset.t, pronto: guiaContas }); };
$('c-ok').onclick = () => { lembra.poe('guia', 'feito'); S.mexeu = false; mostrarApp(); pintar(); };
$('guia-navegador').onclick = () => { lembra.poe('instalar', 'nao'); decidir(); };

/* ---------- entrar ---------- */
{
  let criando = false;
  const diz = (t, bom) => { $('l-msg').textContent = t; $('l-msg').classList.toggle('bom', !!bom); };
  const modo = c => { criando = c; $('l-entrar').setAttribute('aria-selected', !c); $('l-criar').setAttribute('aria-selected', c); $('l-ok').textContent = c ? 'Criar conta' : 'Entrar'; $('l-esqueci').hidden = c; $('l-senha').autocomplete = c ? 'new-password' : 'current-password'; $('l-senha-r').textContent = c ? 'Crie uma senha com 8 ou mais letras e números' : 'Senha'; diz(''); };
  $('l-entrar').onclick = () => modo(false); $('l-criar').onclick = () => modo(true);
  $('l-olho').onclick = () => { const i = $('l-senha'), v = i.type === 'password'; i.type = v ? 'text' : 'password'; $('l-olho').setAttribute('aria-pressed', v); $('l-olho').innerHTML = ic(v ? 'eye-off' : 'eye'); };
  $('l-form').onsubmit = async e => {
    e.preventDefault(); const m = $('l-email').value.trim(), s = $('l-senha').value;
    if (!/^\S+@\S+\.\S+$/.test(m)) return diz('Confira o e-mail digitado.');
    if (!s) return diz('Digite sua senha.');
    if (criando && (s.length < 8 || !/\d/.test(s) || !/[a-z]/i.test(s))) return diz('Use 8 caracteres ou mais, com letras e números.');
    $('l-ok').disabled = true; diz(criando ? 'Criando sua conta…' : 'Entrando…', true);
    try { await (criando ? Dados.criar(m, s) : Dados.entrar(m, s)); $('l-senha').value = ''; diz(''); } catch (x) { diz(Dados.erro(x)); } finally { $('l-ok').disabled = false; }
  };
  $('l-esqueci').onclick = async () => {
    const m = $('l-email').value.trim(); if (!/^\S+@\S+\.\S+$/.test(m)) { diz('Digite seu e-mail acima e toque de novo.'); return $('l-email').focus(); }
    try { await Dados.recuperar(m); } catch (x) { if (!x || x.code !== 'auth/user-not-found') return diz(Dados.erro(x)); }
    diz('Se esse e-mail tiver conta, você vai receber um link para criar outra senha. Veja também o spam.', true);
  };
  S.entrarComo = modo;
}

/* ---------- toques ---------- */
const ACOES = {
  'nova-conta': () => abrirConta({ tipo: 'fixa' }), 'nova-entrada': () => abrirConta({ tipo: 'entra' }), renda: () => abrirConta({ tipo: 'entra', nome: 'Salário' }),
  'nova-fatura': b => abrirConta({ tipo: 'cartao', nome: 'Cartão de crédito', mes: b.dataset.mes, fim: b.dataset.mes, valor: Calc.resumo(D, somaMes(b.dataset.mes, -1), hoje()).cartoes }),
  'mais-dicas': () => { S.todas = true; pintar(); },
  'sem-filtro': () => { S.cat = ''; pintar(); },
  instalar: async () => { const e = instalar.pedido; if (!e) return; instalar.pedido = null; await e.prompt(); fecharFolha('f-menu'); pintar(); },
  'instalar-nao': () => { lembra.poe('instalar', 'nao'); pintar(); }, 'copia-depois': () => { Dados.ajustar({ copiaEm: Date.now() - 23 * 864e5 }); pintar(); },
  guardar, trazer: () => { fecharFolha('f-menu'); $('arq-copia').click(); },
  sair: async b => { b.disabled = true; try { if (await Dados.sair()) location.reload(); else torrada('Há lançamentos ainda não enviados. Conecte à internet antes de sair.'); } catch (e) { torrada('Não consegui sair. Tente de novo.'); } finally { b.disabled = false; } },
  'apagar-tudo': () => { fecharFolha('f-menu'); perguntar({ titulo: 'Apagar todos os lançamentos e contas?', texto: 'Isso não pode ser desfeito. Se tiver dúvida, guarde uma cópia antes.', botoes: [{ r: 'Apagar tudo', c: 'principal perigo', f: async () => { try { await Dados.apagarTudo(); lembra.poe('guia', ''); S.mexeu = false; decidir(); } catch (e) { torrada('Não consegui apagar. Tente de novo.'); } } }, { r: 'Guardar cópia antes', c: 'segundo', f: guardar }] }); },
  'apagar-conta': () => { fecharFolha('f-menu'); perguntar({ titulo: 'Apagar sua conta?', texto: 'Todos os seus dados serão apagados para sempre. Digite sua senha para confirmar.', senha: true, botoes: [{ r: 'Apagar minha conta', c: 'principal perigo', f: async s => { await Dados.apagarConta(s); location.reload(); } }] }); }
};
function ir(t, d) {
  d = d || {};
  if (d.mes) { S.mes = d.mes; S.mexeu = true; }
  S.cat = d.cat || ''; if (t !== S.tela) { S.busca = ''; $('tela').innerHTML = ''; }
  S.tela = t; S.dia = 0; S.todas = false; pintar();
  const a = d.ancora && $(d.ancora); if (a) a.scrollIntoView({ block: 'start' }); else scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-col]'); if (!b) return; const d = b.dataset;
  if (d.fechar !== undefined) return fecharFolha(b.closest('dialog'));
  if (d.acao) return ACOES[d.acao] && ACOES[d.acao](b);
  if (d.pagar !== undefined) return pagar(d.pagar);
  if (d.recebi) return abrirGasto({ tipo: 'entra', cat: 'Trabalho', desc: '' });
  if (d.tira) { Dados.ajustar({ ocultas: { ...(D.ajustes.ocultas || {}), [d.tira]: S.mes } }); pintar(); return torrada('Sugestão dispensada neste mês', 'Desfazer', () => { const o = { ...D.ajustes.ocultas }; delete o[d.tira]; Dados.ajustar({ ocultas: o }); pintar(); }); }
  if (d.gasto) { const o = D.gastos.find(x => x.id === d.gasto); return o && abrirGasto({ orig: o }); }
  if (d.conta) { const o = D.contas.find(x => x.id === d.conta); return o && abrirConta({ orig: o }); }
  if (d.repete) { const o = D.gastos.find(x => x.id === d.repete); if (!o) return; const n = { ...copiar(o), id: novoId(), data: hoje(), criado: Date.now() }; if (gravar('gastos', n)) torrada(`${brl(n.valor)} em ${nomeGasto(n)}`, 'Desfazer', () => tentar(() => Dados.tirar('gastos', n.id))); return; }
  if (d.ir) return ir(d.ir, d);
  if (d.col) { const f = b.closest('.desenho').dataset.g; S[f] = f === 'dow' ? +d.col : d.col; desenhar(f); const n = document.querySelector(`.desenho[data-g="${f}"] [data-col="${d.col}"]`); if (n && e.detail === 0) n.focus(); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('g[data-col]')) { e.preventDefault(); e.target.closest('g[data-col]').dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
/* arrastar o dedo sobre o ritmo mostra cada dia */
const noRitmo = e => { const s = e.target.closest && e.target.closest('#gr'); if (!s || (e.type === 'pointermove' && e.pointerType === 'touch' && !e.isPrimary)) return; const r = s.getBoundingClientRect(), x = e.clientX - r.left, d = Math.round(1 + (x - s.dataset.l) / (s.dataset.r - s.dataset.l) * (s.dataset.nd - 1)), n = Math.min(+s.dataset.nd, Math.max(1, d)); if (n !== S.dia) { S.dia = n; desenhar('ritmo'); } };
document.addEventListener('pointermove', noRitmo); document.addEventListener('pointerdown', noRitmo);
$('tela').addEventListener('input', e => { if (e.target.id === 'x-busca') { S.busca = e.target.value; pintar(); } });
$('b-mais').onclick = () => abrirGasto(); $('b-menu').onclick = abrirMenu;
const mudarMes = n => { S.mes = somaMes(S.mes, n); S.mexeu = true; S.dia = 0; pintar(); };
$('m-ant').onclick = () => mudarMes(-1); $('m-prox').onclick = () => mudarMes(1);
if ($('m-escolhe').type !== 'month') $('m-escolhe').hidden = true;
$('m-escolhe').onclick = abrePicker;
$('m-escolhe').onchange = e => { if (Calc.RE_MES.test(e.target.value)) { S.mes = e.target.value; S.mexeu = true; pintar(); } };
let largura = innerWidth; addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; desenhar(); } });
let diaVisto = hoje(); document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('app').hidden && hoje() !== diaVisto) { diaVisto = hoje(); pintar(); } });

/* ---------- começar ---------- */
function mostrarApp() {
  S.guia = ''; $('guia').hidden = true; $('porta').hidden = true; if (!$('app').hidden) return;
  $('app').hidden = false;
  const f = $('fenda'); f.classList.add('imprime'); f.addEventListener('animationend', () => f.classList.remove('imprime'), { once: true }); setTimeout(() => f.classList.remove('imprime'), 1500);
}
const vazio = () => !D.gastos.length && !D.contas.length;
/* qual é a primeira tela: instalar, montar o mês ou o app */
function decidir() {
  if (Dados.nuvem && !S.sessao) return;
  if (!Dados.carregado()) { mostrarApp(); clearTimeout(S.lento); S.lento = setTimeout(() => { if (!Dados.carregado()) avisar('O servidor não respondeu ainda. Confira a internet.'); }, 9000); return pintar(); }
  if (S.lento) { clearTimeout(S.lento); S.lento = 0; $('aviso').hidden = true; }
  if (vazio() && lembra.le('guia') !== 'feito') {
    if (!Dados.nuvem && IOS && !NA_TELA && lembra.le('instalar') !== 'nao') return passo('instalar');
    renda = { c: 0, novo: true }; mostrarValor($('r-valor'), 0); $('r-ok').disabled = true; return passo('renda');
  }
  mostrarApp(); pintar();
}
let perguntou = false;
function doAparelho() {
  const o = !perguntou && Dados.nuvem && S.sessao && Dados.carregado() && Dados.doAparelho(); if (!o) return;
  perguntou = true; const n = o.gastos.length + o.contas.length;
  perguntar({ titulo: 'Levar o que está neste aparelho para sua conta?', texto: `Encontrei ${n} ${n > 1 ? 'itens lançados' : 'item lançado'} aqui antes de você entrar.`, botoes: [
    { r: 'Levar para minha conta', f: async () => { try { await Dados.juntar(o); Dados.guardarAparelho(); S.mexeu = false; decidir(); torrada(`${n} ${n > 1 ? 'itens' : 'item'} na sua conta`); } catch (e) { perguntou = false; torrada('Não consegui levar. Confira a internet.'); } } },
    { r: 'Não são meus', c: 'segundo', f: () => Dados.guardarAparelho() }] });
}
let naTela = 0;
Dados.abrir({
  mudou: () => {
    if (S.sessao === undefined || (Dados.nuvem && !S.sessao)) return;
    if (S.guia) return S.guia === 'contas' ? guiaContas() : undefined;
    if (!$('app').hidden || Dados.carregado()) { if ($('app').hidden && !vazio()) mostrarApp(); clearTimeout(naTela); naTela = setTimeout(() => { if ($('app').hidden || (Dados.carregado() && vazio())) decidir(); else pintar(); doAparelho(); }, 0); }
  },
  sessao: s => {
    S.sessao = s; document.body.classList.remove('abrindo');
    $('aviso').hidden = true;
    if (!s) { $('app').hidden = true; $('guia').hidden = true; $('porta').hidden = false; S.mexeu = false; if (Dados.doAparelho()) S.entrarComo(true); return; }
    if (Dados.nuvem) $('porta').hidden = true;
    decidir();
    const a = new URLSearchParams(location.search).get('a'); if (a) { history.replaceState(null, '', location.pathname); if (!$('app').hidden) abrirGasto(); }
  },
  falha: q => avisar(q === 'gravar' ? 'Um lançamento não foi aceito pelo servidor. Recarregue o app e confira.' : q === 'ler' ? 'Não consegui abrir os dados deste aparelho. Se tiver uma cópia, restaure em Ajustes.' : 'Não consegui carregar seus dados. Confira a internet.')
}).catch(() => { document.body.classList.remove('abrindo'); $('porta').hidden = false; $('l-msg').textContent = 'Sem conexão. Confira a internet e abra o app de novo.'; });
function avisar(t) { $('aviso').textContent = t; $('aviso').hidden = false; }

/* funciona sem internet e se atualiza sozinho */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const tinha = !!navigator.serviceWorker.controller, aberto = Date.now(); let foi = false;
  navigator.serviceWorker.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinha || foi) return; foi = true;
    if (Date.now() - aberto < 8000 && !document.querySelector('dialog[open]')) location.reload(); else torrada('Versão nova do app pronta', 'Atualizar', () => location.reload());
  });
}
})();
