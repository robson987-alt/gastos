# Foto do gasto

Controle de gastos para o celular: fotografe o comprovante ou digite o valor e veja quanto ainda dá para gastar no mês.

No ar em https://robson987-alt.github.io/gastos/

## Como está organizado

| Arquivo | Para que serve |
|---|---|
| `index.html`, `estilo.css`, `app.js` | Telas e toques |
| `calculo.js` | Regras de dinheiro e de datas |
| `dicas.js` | Sugestões do que melhorar |
| `graficos.js` | Gráficos |
| `dados.js` | Guarda no aparelho ou, com o login ligado, na conta da pessoa |
| `config.js` | Liga o login. Vazio, o app funciona sem login |
| `leitor/` | Lê a foto no próprio aparelho |
| `firebase/regras.txt` | Regras de segurança para colar no Firestore |
| `sw.js` | Abre sem internet e atualiza sozinho |

## Publicar uma versão nova

1. Mude o número em `sw.js` (`gasto-15`) e nos `?v=15` do `index.html`.
2. Rode `node testes/regras.js`.
3. Envie para a branch `main`. Os aparelhos se atualizam sozinhos.

## Licenças de terceiros

Tesseract.js e Firebase JS SDK (Apache 2.0), Archivo (OFL 1.1) e ícones Lucide (ISC). Os textos estão em `leitor/`, `nuvem/`, `fonte/` e `icones/`.
