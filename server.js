const express = require("express");
const { chromium } = require("playwright");
const { buildHtml } = require("./template");

const PORT = process.env.PORT || 4000;
const MAX_CONCURRENCY = Number(process.env.RENDER_CONCURRENCY || 1);
const VIEWPORT = { width: 1080, height: 1350 };

let browser;
let active = 0;
const waiters = [];

function acquireSlot() {
  return new Promise((resolve) => {
    const tryAcquire = () => {
      if (active < MAX_CONCURRENCY) {
        active++;
        resolve();
      } else {
        waiters.push(tryAcquire);
      }
    };
    tryAcquire();
  });
}

function releaseSlot() {
  active--;
  const next = waiters.shift();
  if (next) next();
}

async function getBrowser() {
  if (!browser) {
    browser = await chromium.launch({ args: ["--no-sandbox"] });
  }
  return browser;
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/health", (req, res) => res.json({ ok: true, fila: waiters.length, ativos: active }));

app.post("/render", async (req, res) => {
  const { empresa, periodo, ranking, titulo } = req.body || {};
  if (!empresa || !Array.isArray(ranking) || ranking.length === 0) {
    return res.status(400).json({ error: "empresa e ranking (array não vazio) são obrigatórios" });
  }

  // ?format=base64 devolve { mediaBase64, mimeType } em JSON em vez do PNG binário.
  // Existe porque o Code node do n8n (sandbox novo) não tem nenhuma função suportada
  // pra converter binário em base64 — então geramos o base64 aqui, uma vez só.
  const formatoBase64 = req.query.format === "base64";

  await acquireSlot();
  let page;
  try {
    const b = await getBrowser();
    page = await b.newPage({ viewport: VIEWPORT });
    const html = buildHtml({ empresa, periodo, ranking, titulo });
    await page.setContent(html, { waitUntil: "networkidle", timeout: 15000 });
    const png = await page.locator(".card").screenshot({ type: "png" });
    if (formatoBase64) {
      res.json({ mediaBase64: png.toString("base64"), mimeType: "image/png" });
    } else {
      res.set("Content-Type", "image/png");
      res.send(png);
    }
  } catch (err) {
    console.error("Erro ao renderizar:", err);
    res.status(500).json({ error: "Falha ao gerar imagem", detalhe: String(err.message || err) });
  } finally {
    if (page) await page.close().catch(() => {});
    releaseSlot();
  }
});

app.listen(PORT, () => {
  console.log(`Serviço de renderização ouvindo na porta ${PORT} (concorrência máxima: ${MAX_CONCURRENCY})`);
});

async function encerrar() {
  if (browser) await browser.close();
  process.exit(0);
}
process.on("SIGTERM", encerrar);
process.on("SIGINT", encerrar);
