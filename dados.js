/* Onde os dados ficam: só no aparelho ou, com o login ligado em config.js, na conta da pessoa.
   A tela não precisa saber qual dos dois está em uso. */
const Dados = (() => {
'use strict';
const CH = 'foto-do-gasto', LISTAS = ['gastos', 'contas'];
const D = { gastos: [], contas: [], ajustes: {} };
let ev = {}, auth, db, ouvintes = [], usuario = null, chegou = {};
const nuvem = typeof firebaseConfig !== 'undefined' && !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);
const mudou = () => ev.mudou && ev.mudou(D);
const limparAjustes = a => {
  a = a && typeof a === 'object' ? a : {};
  const o = { pag: a.pag === 'cartao' ? 'cartao' : 'avista' };
  if (+a.copiaEm) o.copiaEm = +a.copiaEm;
  if (a.ocultas && typeof a.ocultas === 'object') { o.ocultas = {}; for (const k of Object.keys(a.ocultas).slice(0, 40)) if (Calc.RE_MES.test(a.ocultas[k])) o.ocultas[k] = a.ocultas[k]; }
  return o;
};
const limpo = (l, o) => l === 'gastos' ? Calc.limparGasto(o) : Calc.limparConta(o);

/* ---------- no aparelho ---------- */
function lerLocal() {
  const cru = localStorage.getItem(CH);
  if (!cru) return { gastos: [], contas: [], ajustes: limparAjustes() };
  try { const o = JSON.parse(cru); return { ...Calc.limpar(o), ajustes: limparAjustes(o.ajustes) }; }
  catch (e) { try { localStorage.setItem(CH + '-com-erro', cru); } catch (x) { /* sem espaço */ } throw e; }
}
const salvarLocal = () => localStorage.setItem(CH, JSON.stringify({ versao: 2, gastos: D.gastos, contas: D.contas, ajustes: D.ajustes }));
function trocar(l, id, novo) {
  const a = D[l], i = a.findIndex(x => x.id === id), antes = a.slice();
  if (novo) i < 0 ? a.push(novo) : a[i] = novo; else if (i >= 0) a.splice(i, 1);
  try { salvarLocal(); } catch (e) { D[l] = antes; throw e; }
}

/* ---------- na nuvem ---------- */
const col = l => db.collection('users').doc(usuario.uid).collection(l);
const cru = o => { const { id, ...d } = JSON.parse(JSON.stringify(o)); return d; };
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(Object.assign(new Error('rede'), { code: 'auth/network-request-failed' })); }; document.head.append(s); });
async function emLotes(ops) { for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(f => f(b)); await b.commit(); } }
const enviar = p => { p.catch(() => ev.falha && ev.falha('gravar')); };
function ouvir() {
  chegou = {};
  for (const l of [...LISTAS, 'ajustes']) ouvintes.push(col(l).onSnapshot({ includeMetadataChanges: true }, s => {
    const a = s.docs.map(x => ({ ...x.data(), id: x.id }));
    if (l === 'ajustes') D.ajustes = limparAjustes(a.find(x => x.id === 'geral')); else D[l] = a.map(x => limpo(l, x)).filter(Boolean);
    chegou[l] = s.metadata.fromCache && chegou[l] !== 'servidor' ? 'aparelho' : 'servidor';
    mudou();
  }, () => ev.falha && ev.falha('carregar')));
}
const calar = () => { ouvintes.forEach(f => f()); ouvintes = []; };
const esquecer = async () => { try { await db.terminate(); await db.clearPersistence(); } catch (e) { /* outra aba aberta */ } };
const ERROS = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/invalid-login-credentials': 'E-mail ou senha incorretos.',
  'auth/email-already-in-use': 'Este e-mail já tem conta. Toque em Entrar.', 'auth/invalid-email': 'Confira o e-mail digitado.', 'auth/missing-password': 'Digite sua senha.',
  'auth/weak-password': 'Use uma senha mais forte, com letras e números.', 'auth/password-does-not-meet-requirements': 'Use uma senha mais forte, com letras e números.',
  'auth/too-many-requests': 'Muitas tentativas seguidas. Espere alguns minutos.', 'auth/network-request-failed': 'Sem conexão. Confira a internet e tente de novo.',
  'auth/user-disabled': 'Esta conta foi desativada.', 'auth/operation-not-allowed': 'O login por e-mail ainda não foi ativado no Firebase.', 'auth/configuration-not-found': 'O login por e-mail ainda não foi ativado no Firebase.'
};

return {
  D, nuvem,
  erro: e => ERROS[e && e.code] || (/api-key/.test((e && e.code) || '') ? 'A configuração do Firebase está incorreta.' : 'Não deu certo agora. Tente de novo.'),
  /* evita mostrar tela vazia antes da hora: lista vazia só vale quando o servidor confirmou */
  carregado: () => !nuvem || (!!usuario && LISTAS.every(l => chegou[l]) && (LISTAS.some(l => D[l].length) || LISTAS.every(l => chegou[l] === 'servidor'))),

  async abrir(eventos) {
    ev = eventos;
    if (!nuvem) {
      try { Object.assign(D, lerLocal()); } catch (e) { ev.falha('ler'); }
      addEventListener('storage', e => { if (e.key === CH) try { Object.assign(D, lerLocal()); mudou(); } catch (x) { /* mantém o que está na tela */ } });
      ev.sessao({ email: '' }); mudou(); return;
    }
    await script('nuvem/firebase-app-compat.js'); await script('nuvem/firebase-auth-compat.js'); await script('nuvem/firebase-firestore-compat.js');
    firebase.initializeApp(firebaseConfig); auth = firebase.auth(); auth.languageCode = 'pt-BR'; db = firebase.firestore();
    db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    auth.onAuthStateChanged(u => { calar(); usuario = u; Object.assign(D, { gastos: [], contas: [], ajustes: limparAjustes() }); if (u) ouvir(); ev.sessao(u ? { email: u.email, verificado: u.emailVerified } : null); });
  },

  gravar(l, o) { const x = limpo(l, o); if (!x) throw new Error('dado inválido'); if (nuvem) enviar(col(l).doc(x.id).set(cru(x))); else { trocar(l, x.id, x); mudou(); } },
  tirar(l, id) { if (nuvem) enviar(col(l).doc(id).delete()); else { trocar(l, id, null); mudou(); } },
  ajustar(p) { D.ajustes = limparAjustes({ ...D.ajustes, ...p }); if (nuvem) enviar(col('ajustes').doc('geral').set(cru(D.ajustes))); else try { salvarLocal(); } catch (e) { /* preferência: não impede o uso */ } },
  /* junta uma cópia com o que já existe; o que tiver o mesmo id é substituído */
  async juntar(o) {
    const n = Calc.limpar(o), t = n.gastos.length + n.contas.length;
    if (!t) return 0;
    if (nuvem) await emLotes(LISTAS.flatMap(l => n[l].map(x => b => b.set(col(l).doc(x.id), cru(x)))));
    else { const antes = { ...D }; for (const l of LISTAS) D[l] = [...new Map([...D[l], ...n[l]].map(x => [x.id, x])).values()]; try { salvarLocal(); } catch (e) { Object.assign(D, antes); throw e; } mudou(); }
    return t;
  },
  async apagarTudo() {
    if (nuvem) await emLotes(LISTAS.flatMap(l => D[l].map(x => b => b.delete(col(l).doc(x.id)))));
    else { const antes = { ...D }; D.gastos = []; D.contas = []; try { salvarLocal(); } catch (e) { Object.assign(D, antes); throw e; } mudou(); }
  },
  copia: () => JSON.stringify({ versao: 2, gastos: D.gastos, contas: D.contas }, null, 1),

  /* o que foi lançado neste aparelho antes de existir login */
  doAparelho() { if (!nuvem) return null; try { const o = lerLocal(); return o.gastos.length + o.contas.length ? o : null; } catch (e) { return null; } },
  guardarAparelho() { const c = localStorage.getItem(CH); if (c) { localStorage.setItem(CH + '-antes-do-login', c); localStorage.removeItem(CH); } },

  entrar: (e, s) => auth.signInWithEmailAndPassword(e, s),
  async criar(e, s) { const c = await auth.createUserWithEmailAndPassword(e, s); c.user.sendEmailVerification().catch(() => {}); return c; },
  recuperar: e => auth.sendPasswordResetEmail(e),
  async sair() { const ok = await Promise.race([db.waitForPendingWrites().then(() => true), new Promise(r => setTimeout(() => r(false), 4000))]); if (!ok) return false; calar(); await auth.signOut(); await esquecer(); return true; },
  async apagarConta(senha) {
    const u = auth.currentUser;
    await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, senha));
    const ops = [];
    for (const l of [...LISTAS, 'ajustes']) (await col(l).get({ source: 'server' })).docs.forEach(x => ops.push(b => b.delete(x.ref)));
    await emLotes(ops); calar(); await u.delete(); await esquecer();
  }
};
})();
