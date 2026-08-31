# ReputaAI — serviço de renderização do ranking semanal

Serviço HTTP próprio (Node.js + Express + Playwright) que recebe os dados do
ranking de uma empresa e devolve a imagem PNG pronta pra enviar no WhatsApp.
Feito do zero para substituir a solução anterior (que usava um serviço
externo via `data:text/html;base64,...` e travava quando várias empresas
disparavam ao mesmo tempo).

## Por que não trava mais em lote

O serviço mantém **um único navegador aberto** e processa as gerações por
uma fila interna (`RENDER_CONCURRENCY`, padrão 1 de cada vez). Não importa
quantas chamadas o n8n disparar simultaneamente — elas ficam na fila e são
processadas em série, sem disputar CPU/memória da VPS. Pode aumentar
`RENDER_CONCURRENCY` depois, com cautela, se a VPS aguentar.

## Contrato da API

### `POST /render`

Body (JSON):

```json
{
  "empresa": "Auto Peças Bragança",
  "periodo": "Semana de 24 a 30 de agosto",
  "ranking": [
    { "nome": "Ana Souza", "qtd": 14 },
    { "nome": "Bruno Lima", "qtd": 9 },
    { "nome": "Carla Nunes", "qtd": 6 },
    { "nome": "Diego Alves", "qtd": 4 }
  ]
}
```

- `ranking` já deve vir **ordenado do maior para o menor** `qtd`. Os 3
  primeiros viram o pódio; do 4º ao 10º aparecem como lista abaixo (itens
  além do 10º são ignorados — a lista fica ilegível se for muito longa).
- Funciona com 1, 2 ou 3 pessoas só — o pódio se ajusta sozinho (posições
  vazias ficam invisíveis, mantendo o 1º lugar centralizado).
- `empresa` e `ranking` (não vazio) são obrigatórios. Se a empresa não teve
  nenhuma citação na semana, **não chame esse endpoint** — pule ela no
  workflow do n8n.

Resposta: `image/png` binário (1080×1350px), pronta pra mandar como mídia
no Evolution API.

Adicione `?format=base64` na URL (`POST /render?format=base64`) pra receber
`{ "mediaBase64": "...", "mimeType": "image/png" }` em JSON em vez do PNG
binário. Existe porque o Code node do n8n (versão com sandbox/task runner
novo) não tem nenhuma função suportada pra converter o binário retornado
em base64 (`this.helpers.getBinaryDataBuffer` e `$helpers.binaryToBuffer`
falham nesse ambiente) — então o base64 é gerado aqui, uma vez só, sem
precisar de nenhum node extra depois do HTTP Request no n8n.

### `GET /health`

Retorna `{ ok: true, fila: N, ativos: N }` — útil pra healthcheck do Docker
ou pra debugar se a fila está empacada.

## Rodando localmente

```bash
npm install
npx playwright install chromium
npm start
```

## Deploy na VPS (Docker)

```bash
docker compose up -d --build
```

Sobe em `http://SEU_IP_VPS:4000`. Ajuste a porta no `docker-compose.yml` se
já tiver algo usando a 4000 (n8n está na 5678, Evolution API na 8080 —
não deve conflitar).

## Node HTTP Request no n8n

- **Method:** POST
- **URL:** `http://IP_DA_VPS:4000/render?format=base64`
- **Body:** JSON ("Using JSON" com uma expression tipo
  `{{ { empresa: $json.empresa, periodo: $json.periodo, ranking: $json.ranking } }}`)
- **Response Format:** padrão (JSON) — não precisa marcar "File/Binary",
  a resposta já vem como `{ mediaBase64, mimeType }`
- **Retry On Fail:** ative com 2–3 tentativas — mesmo sem concorrência
  travando o serviço, vale ter isso pra falhas de rede pontuais
- **On Error: Continue (using error output)** ou "Continue Regular Output"
  — se a empresa não teve nenhuma citação na semana, o serviço responde
  400 de propósito; isso não deve derrubar as outras empresas do loop
- Processe as empresas com **Loop Over Items (batch size 1)** antes desse
  node, mesmo o serviço já enfileirando internamente — assim o n8n também
  não abre dezenas de conexões HTTP simultâneas à toa.

Implementado e validado assim no workflow "RANKINGS SEMANAIS" (n8n).
