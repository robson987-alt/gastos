/* Lê um comprovante no próprio aparelho e tira valor, data, nome e categoria.
   A imagem não é enviada para lugar nenhum. Leitor de texto: Tesseract.js (LICENCA-tesseract.txt). */
const Leitor = (() => {
'use strict';
let pronto = null, avisa = null, faixa = [.3, 1];
const PASTA = new URL('leitor/', document.baseURI).href;

/* ---------- entender o texto ---------- */
const CAT = [
  ['Mercado', /mercado|supermer|atacad|hortifruti|sacol[aã]o|a[cç]ougue|mercearia|hiper|carrefour|assa[ií]\b|p[aã]o de a[cç][uú]car|zaffari|angeloni|giassi|bistek|muffato|condor\b/],
  ['Farmácia e saúde', /farm[aá]cia|farma|drogari|droga|cl[ií]nica|odonto|dent[aá]ri|laborat[oó]rio|hospital|panvel|pague menos|[oó]tica/],
  ['Transporte', /\bposto\b|combust|gasolina|etanol|diesel|\buber|\b99\s?(app|pop|tecnologia)|estacionamento|ped[aá]gio|passagem|ipiranga|petrobras|\bshell\b|[oô]nibus|metr[oô]/],
  ['Alimentação', /restaurante|lanch|pizza|padaria|panific|burg|ifood|a[cç]a[ií]|cafeteria|caf[eé]\b|churrasc|confeitaria|sorvete|pastel|marmit|mc ?donald|subway|cozinha/],
  ['Compras', /shopee|mercado ?livre|amazon|magalu|magazine|americanas|havan|renner|riachuelo|c&a|\bloja|cal[cç]ados|modas|boutique|vestu[aá]rio|shein|aliexpress/],
  ['Casa', /constru[cç]|m[oó]veis|energia|celesc|copel|\benel\b|cemig|cpfl|equatorial|energisa|sabesp|casan|saneamento|\bg[aá]s\b|eletro|ferragens|materiais|utilidades/],
  ['Lazer', /cinema|\bbar\b|ingresso|teatro|netflix|spotify|parque|boteco|choper/]
];
const VAL = /\d{1,3}(?:[.\s]\d{3})+\s?,\s?\d{2}(?!\d)|\d+\s?,\s?\d{2}(?!\d)|\d+\.\d{2}(?![\d.])/g;
const num = s => { s = s.replace(/\s/g, ''); return s.includes(',') ? +s.replace(/\./g, '').replace(',', '.') : +s; };
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const p2 = n => String(n).padStart(2, '0');
const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function acharValor(L) {
  let m = null;
  L.forEach((l, i) => {
    const k = sem(l);
    /* cabeçalho dos itens e linhas que têm dinheiro mas não são o total */
    if (/descri|\bv[l1i]\.? ?(unit|tot)|\bqtd\b.*\bun\b/.test(k)) return;
    if (/troco|tribut|desconto|sub ?total|acresc|itens|juros|multa|saldo|limite|economi|fonte ibpt|aprox/.test(k) && !/total a pagar|valor a pagar|valor total|valor pago/.test(k)) return;
    const p = /total a pagar|valor a pagar|valor pago|valor cobrado|total pago/.test(k) ? 6 : /valor total|total r\$|valor do (pix|documento|boleto)|valor da (compra|transferencia|transacao)/.test(k) ? 5 : /\btota[li1]\b/.test(k) ? 4 : /\bvalor\b|quantia/.test(k) ? 3 : /cartao|credito|debito|dinheiro|\bpix\b/.test(k) ? 2 : /r\$/.test(k) ? 1 : 0;
    if (!p) return;
    let v = l.match(VAL);
    if (!v && p > 2) for (let j = 1; j <= 2 && !v; j++) if (L[i + j] && !/\d{2}[\/:]\d{2}/.test(L[i + j])) v = L[i + j].match(VAL);
    if (!v) return;
    const n = num(v[v.length - 1]);
    if (n > 0 && n < 100000 && (!m || p > m.p || (p === m.p && n > m.n))) m = { p, n };
  });
  return m || { p: 0, n: 0 };
}
function acharData(t, hoje) {
  const ok = (a, b, c) => { const d = `${a}-${p2(b)}-${p2(c)}`, o = new Date(+a, b - 1, +c); return +b >= 1 && +b <= 12 && o.getDate() === +c && d <= hoje && +a >= 2015 ? d : ''; };
  for (const m of t.matchAll(/(\d{1,2})\s?[\/.\-]\s?(\d{1,2})\s?[\/.\-]\s?(\d{4}|\d{2})(?!\d)/g)) { const d = ok(m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]); if (d) return d; }
  for (const m of sem(t).matchAll(/(\d{1,2})\s*(?:de\s+|\/\s*)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?\s*(?:de\s+|\/\s*|,\s*)?(20\d{2})/g)) { const d = ok(m[3], MES.indexOf(m[2]) + 1, m[1]); if (d) return d; }
  return '';
}
const CHATO = /^\W*(rua|r\.|av|avenida|rod|rodovia|travessa|praca)\b|cnpj|cpf|comprovante|cupom|documento|extrato|boleto|nfc-?e|danfe|transfer|\bpix\b|pagamento|\bdata\b|valor|total|consumidor|eletronic|fiscal|\bnota\b|institui|agencia|\bconta\b|autentica|\bid\b|bairro|\bcep\b|telefone|\bfone\b|via (do )?cliente|item|codigo|pedido|entreg|resumo|detalhe|obrigad|\bcielo\b|\bstone\b|getnet|pagseguro|\bvisa\b|mastercard|\belo\b|realizad|descricao|\bqtd|https?|www/;
function acharNome(L) {
  let s = '';
  for (let i = 0; i < L.length && !s; i++) {
    const m = L[i].match(/^\W*(?:para|destino|quem recebeu|recebedor|recebido por|benefici[aá]rio|favorecido|pago (?:a|para)|nome do recebedor|estabelecimento|dados do recebedor)\b\s*:?\s*(.*)$/i);
    if (m) for (const c of [m[1], L[i + 1], L[i + 2]]) { const x = (c || '').replace(/^\W*nome\b\s*:?\s*/i, ''); if (/[a-zà-ú]{3}/i.test(x) && !/^(cpf|cnpj|institui|chave|ag[eê]ncia|banco)/i.test(x)) { s = x; break; } }
  }
  if (!s) s = L.slice(0, 8).find(l => (l.match(/[a-zà-ú]/gi) || []).length >= 5 && !CHATO.test(sem(l))) || '';
  s = s.replace(/[^\p{L}\p{N} .&'-]/gu, ' ').replace(/\b(ltda|eireli|epp|me|mei|s\.?a\.?|cia|com[eé]rcio|filial|loja \d+)\b\.?.*$/i, '').replace(/[\s.&'-]+$/, '').replace(/^[\s.&'-]+/, '').replace(/\s+/g, ' ').trim();
  /* sujeira de uma ou duas letras antes do nome */
  while (/^(\p{N}{1,2}|\p{L}|[Il1íÍ|j]{2}) (?=\p{L}{3})/u.test(s)) s = s.replace(/^\S+ /, '');
  const pl = s.split(' ');
  if (!pl.some(w => /\p{L}{4}/u.test(w)) || pl.filter(w => w.length < 3).length > pl.length / 2) return '';
  const MIN = /^(de|da|do|das|dos|e)$/i;
  const alta = (s.match(/\p{Lu}/gu) || []).length / s.match(/\p{L}/gu).length;
  if (alta > .5 || !alta) s = s.toLowerCase().split(' ').map((w, i) => i && MIN.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return s.slice(0, 40).trim();
}
function interpretar(t, hoje) {
  const L = t.split('\n').map(s => s.trim()).filter(Boolean), b = t.toLowerCase(), k = sem(t), desc = acharNome(L), d = desc.toLowerCase();
  const c = CAT.find(x => x[1].test(d)) || CAT.find(x => x[1].test(b));
  const v = acharValor(L);
  return { valor: v.n, certeza: v.p, data: acharData(t, hoje), desc, cat: c ? c[0] : '', pag: /credito/.test(k) && !/debito|\bpix\b|dinheiro/.test(k) ? 'cartao' : /debito|\bpix\b|dinheiro|transferencia/.test(k) ? 'avista' : '' };
}

/* ---------- preparar a imagem ---------- */
async function abrir(f) {
  const u = URL.createObjectURL(f);
  try { const i = new Image(); i.src = u; await i.decode(); if (!i.naturalWidth) throw 0; return i; }
  catch (e) { throw new Error('imagem'); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
}
function desenhar(img, alvo, amplia) {
  const maior = Math.max(img.naturalWidth, img.naturalHeight), k = maior > alvo ? alvo / maior : amplia ? Math.min(2, alvo / maior) : 1, c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
/* divide cada ponto pela luz média ao redor: tira sombra, vinco e papel desbotado */
function nivelar(img) {
  const c = desenhar(img, 1600, true), x = c.getContext('2d'), W = c.width, H = c.height, D = x.getImageData(0, 0, W, H), d = D.data, n = W * H, g = new Float32Array(n);
  let s = 0;
  for (let i = 0, j = 0; i < n; i++, j += 4) { g[i] = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11; s += g[i]; }
  if (s / n < 105) for (let i = 0; i < n; i++) g[i] = 255 - g[i]; /* print de tela em modo escuro */
  const I = new Float64Array((W + 1) * (H + 1)), r = Math.round(W / 22);
  for (let y = 0; y < H; y++) { let t = 0; for (let q = 0; q < W; q++) { t += g[y * W + q]; I[(y + 1) * (W + 1) + q + 1] = I[y * (W + 1) + q + 1] + t; } }
  const M = (q, y, k) => { const a = Math.max(0, q - k), b = Math.max(0, y - k), e = Math.min(W, q + k + 1), f = Math.min(H, y + k + 1); return (I[f * (W + 1) + e] - I[b * (W + 1) + e] - I[f * (W + 1) + a] + I[b * (W + 1) + a]) / ((e - a) * (f - b)); };
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const o = Math.max(0, Math.min(255, (M(q, y, 1) / (M(q, y, r) || 1) - .55) * 510)), j = (y * W + q) * 4; d[j] = d[j + 1] = d[j + 2] = o; d[j + 3] = 255; }
  x.putImageData(D, 0, 0);
  return c;
}

/* ---------- leitor ---------- */
const script = () => window.Tesseract ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = PASTA + 'tesseract.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('rede')); }; document.head.append(s); });
function preparar() {
  if (!pronto) pronto = (async () => {
    await script();
    const w = await Tesseract.createWorker('por', 1, { workerPath: PASTA + 'worker.min.js', corePath: PASTA.slice(0, -1), langPath: PASTA.slice(0, -1), workerBlobURL: false, logger: m => { if (avisa) m.status === 'recognizing text' ? avisa('Lendo o comprovante…', faixa[0] + m.progress * (faixa[1] - faixa[0])) : avisa('Preparando o leitor…', .05 + (m.progress || 0) * .2); } });
    await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    return w;
  })().catch(e => { pronto = null; throw e && e.message === 'rede' ? e : new Error(navigator.onLine ? 'leitor' : 'rede'); });
  return pronto;
}
/* uma leitura não pode atropelar a outra: o leitor é um só */
let fila = Promise.resolve();
const ler = (f, hoje, aviso) => { const x = fila.then(() => lerUma(f, hoje, aviso)); fila = x.catch(() => {}); return x; };
async function lerUma(f, hoje, aviso) {
  avisa = aviso; faixa = [.3, .75];
  try {
    const img = await abrir(f), w = await preparar();
    const uma = async c => { const d = (await w.recognize(c)).data, a = interpretar(d.text, hoje); a.conf = d.confidence; if (d.confidence < 45) a.desc = ''; return a; };
    let a = await uma(desenhar(img, 1600));
    /* sem certeza do total ou sem data: tenta de novo com a luz corrigida e fica com a leitura mais segura */
    if (a.certeza < 4 || a.conf < 55 || !a.data) {
      faixa = [.75, 1];
      const b = await uma(nivelar(img)), [x, y] = b.certeza > a.certeza || (b.certeza === a.certeza && b.conf > a.conf) ? [b, a] : [a, b];
      a = x; for (const k of ['data', 'desc', 'cat', 'pag']) if (!a[k]) a[k] = y[k];
    }
    return a;
  } finally { avisa = null; }
}
return { ler, interpretar, preparar: () => { preparar().catch(() => {}); } };
})();
