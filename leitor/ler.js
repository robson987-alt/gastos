/* Lê o texto de um comprovante no próprio aparelho e tira valor, data e nome. */
const Leitor=(()=>{
let w=null;
const CAT=[['Mercado',/mercado|supermerc|atacad|hortifruti|sacol[aã]o|a[cç]ougue|mercearia/],['Farmácia e saúde',/farm[aá]cia|drogaria|droga|cl[ií]nica|odonto|laborat[oó]rio/],['Transporte',/posto|combust|gasolina|etanol|uber|99\s?(app|pop|tecnologia)|estacionamento|ped[aá]gio|passagem/],['Alimentação',/restaurante|lanch|pizza|padaria|panific|burger|ifood|a[cç]a[ií]|cafeteria|churrasc/],['Casa',/constru[cç]|m[oó]veis|energia|saneamento|g[aá]s\b|eletro/],['Lazer',/cinema|\bbar\b|ingresso|teatro|netflix|spotify/]];
const VAL=/\d{1,3}(?:[.\s]\d{3})+\s?,\s?\d{2}(?!\d)|\d+\s?,\s?\d{2}(?!\d)|\d+\.\d{2}(?![\d.])/g,num=s=>{s=s.replace(/\s/g,'');return s.includes(',')?+s.replace(/\./g,'').replace(',','.'):+s};
function interpretar(t,hoje){
 const L=t.split('\n').map(s=>s.trim()).filter(Boolean),b=t.toLowerCase();let melhor=null;
 L.forEach((l,i)=>{const k=l.toLowerCase();if(/troco|tribut|desconto|subtotal|sub total|acr[eé]sc|itens|juros|multa|saldo|limite/.test(k)&&!/total a pagar|valor total|valor pago/.test(k))return;
  const p=/total a pagar|valor a pagar|valor pago|valor cobrado/.test(k)?5:/valor total|total r\$|valor do (pix|documento)/.test(k)?4:/\btotal\b/.test(k)?3:/valor|quantia/.test(k)?2:/r\$/.test(k)?1:0;if(!p)return;
  let v=l.match(VAL);if(!v&&p>1&&L[i+1])v=L[i+1].match(VAL);if(!v)return;const n=num(v[v.length-1]);if(n>0&&(!melhor||p>melhor.p||p===melhor.p&&n>melhor.n))melhor={p,n}});
 let data='';for(const m of t.matchAll(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/g)){const a=m[3].length===2?'20'+m[3]:m[3],d=`${a}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`,o=new Date(d+'T12:00');if(!isNaN(o)&&o.getDate()===+m[1]&&d<=hoje&&+a>=2015){data=d;break}}
 if(!data){const M=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],m=b.match(/(\d{1,2})\s*(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?\s*(?:de\s+)?(20\d{2})/);if(m){const d=`${m[3]}-${String(M.indexOf(m[2])+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`;if(+m[1]>0&&+m[1]<32&&d<=hoje)data=d}}
 let desc='';for(let i=0;i<L.length&&!desc;i++){const m=L[i].match(/^(?:para|destino|recebedor|benefici[aá]rio|favorecido|nome do recebedor)\b\s*:?\s*(.*)$/i);if(m){const s=(m[1]||L[i+1]||'').replace(/^nome\s*:?\s*/i,'');if(/[a-zà-ú]{3}/i.test(s))desc=s}}
 if(!desc)desc=L.find(l=>(l.match(/[a-zà-ú]/gi)||[]).length>=5&&!/cnpj|cpf|comprovante|cupom|documento|rua |av\.|avenida|extrato|nfc-?e|danfe|transfer|pix|pagamento|data|valor|total/i.test(l))||'';
 desc=desc.replace(/[^\p{L}\p{N} .&'-]/gu,'').replace(/\s+/g,' ').trim().slice(0,60);
 const cat=(CAT.find(c=>c[1].test(desc.toLowerCase()))||CAT.find(c=>c[1].test(b))||['Outros'])[0];
 return{desc:desc||'Gasto',valor:melhor?melhor.n:0,data,cat,pag:/cr[eé]dito/.test(b)&&!/d[eé]bito|\bpix\b/.test(b)?'cartao':'avista'}}
async function ler(blob,hoje,aviso){
 if(!w){if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='leitor/tesseract.min.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('rede'))};document.head.append(s)});
  const d=new URL('leitor/',location.href).href;w=await Tesseract.createWorker('por',1,{workerPath:d+'worker.min.js',corePath:d.slice(0,-1),langPath:d.slice(0,-1),workerBlobURL:false,logger:m=>Leitor.aviso?.(m.status==='recognizing text'?`Lendo a foto: ${Math.round(m.progress*100)}%`:'Preparando o leitor. A primeira vez demora mais.')});
  await w.setParameters({tessedit_pageseg_mode:'6'})}
 Leitor.aviso=aviso;const r=await w.recognize(blob);return{...interpretar(r.data.text,hoje),texto:r.data.text}}
return{ler,interpretar,aviso:null}})();
