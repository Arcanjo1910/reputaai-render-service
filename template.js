function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function initials(nome) {
  const primeira = String(nome).trim().split(/\s+/)[0] || "?";
  return primeira[0].toUpperCase();
}

function citacoesLabel(qtd) {
  return qtd === 1 ? "citação" : "citações";
}

function slotHtml(pessoa, posicao) {
  if (!pessoa) {
    return `<div class="slot slot--${posicao} slot--empty"><div class="avatar"></div><div class="name"></div><div class="count"></div><div class="riser"></div></div>`;
  }
  return `
    <div class="slot slot--${posicao}">
      <div class="avatar">${escapeHtml(initials(pessoa.nome))}</div>
      <div class="name">${escapeHtml(pessoa.nome)}</div>
      <div class="count"><b>${pessoa.qtd}</b> ${citacoesLabel(pessoa.qtd)}</div>
      <div class="riser"><span class="rank">${posicao}</span></div>
    </div>`;
}

function buildHtml({ empresa, periodo, ranking }) {
  const lista = Array.isArray(ranking) ? ranking : [];
  const top3 = lista.slice(0, 3);
  const resto = lista.slice(3, 10);
  const [first, second, third] = [top3[0], top3[1], top3[2]];

  const restoHtml = resto.length
    ? `<div class="rest">${resto
        .map(
          (p, i) => `
        <div class="row">
          <span class="pos">${i + 4}º</span>
          <span class="who">${escapeHtml(p.nome)}</span>
          <span class="n"><b>${p.qtd}</b> ${citacoesLabel(p.qtd)}</span>
        </div>`
        )
        .join("")}</div>`
    : "";

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
  *{ box-sizing: border-box; margin:0; padding:0; }
  html,body{ background:#101A30; }
  body{ font-family:"Manrope", ui-sans-serif, system-ui, sans-serif; }

  .card{
    width:1080px;
    height:1350px;
    background:
      radial-gradient(120% 90% at 50% -10%, #1B2745 0%, #101A30 55%),
      #101A30;
    color:#F3EFE4;
    padding:96px 90px 72px;
    display:flex;
    flex-direction:column;
    position:relative;
    overflow:hidden;
  }

  .brand{ display:flex; align-items:center; justify-content:center; }
  .brand img{ height:84px; width:auto; display:block; }

  .headline{ text-align:center; margin-top:34px; }
  .headline h2{ font-family:"Fraunces", Georgia, serif; font-weight:600; font-size:56px; text-wrap:balance; }
  .headline .company{ margin-top:20px; font-size:30px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#9C8CE8; }
  .headline .period{ margin-top:18px; font-size:24px; color:#93A0BE; }

  .content{ flex:1; display:flex; flex-direction:column; justify-content:center; gap:44px; }

  .podium{ display:grid; grid-template-columns:1fr 1fr 1fr; align-items:end; gap:24px; }
  .slot{ display:flex; flex-direction:column; align-items:center; gap:16px; }
  .slot--empty{ visibility:hidden; }
  .avatar{ width:112px; height:112px; border-radius:50%; display:grid; place-items:center; font-family:"Fraunces", Georgia, serif; font-weight:600; font-size:40px; border:3px solid rgba(243,239,228,0.18); }
  .slot--1 .avatar{ width:134px; height:134px; font-size:48px; background:#E8B23D; color:#3A2A06; border-color:#E8B23D; }
  .slot--2 .avatar{ background:#B9C2D0; color:#23282F; border-color:#B9C2D0; }
  .slot--3 .avatar{ background:#C97A4A; color:#2E1607; border-color:#C97A4A; }

  .slot .name{ font-size:30px; font-weight:700; text-align:center; line-height:1.15; max-width:280px; }
  .slot--1 .name{ font-size:34px; }
  .slot .count{ font-size:24px; color:#93A0BE; font-variant-numeric:tabular-nums; }
  .slot .count b{ color:#F3EFE4; font-weight:800; }

  .riser{ width:100%; border-radius:16px 16px 0 0; display:flex; align-items:flex-start; justify-content:center; padding-top:14px; font-family:"Fraunces", Georgia, serif; font-weight:700; }
  .riser .rank{ font-size:48px; }
  .slot--1 .riser{ height:190px; background:linear-gradient(180deg,#E8B23D,#C6912A); color:#3A2A06; }
  .slot--2 .riser{ height:130px; background:linear-gradient(180deg,#B9C2D0,#96A1B3); color:#23282F; }
  .slot--3 .riser{ height:92px; background:linear-gradient(180deg,#C97A4A,#A85F35); color:#2E1607; }

  .rest{ display:flex; flex-direction:column; gap:20px; padding-top:36px; border-top:2px solid rgba(243,239,228,0.12); }
  .rest .row{ display:flex; align-items:center; gap:18px; font-size:28px; }
  .rest .row .pos{ width:44px; color:#93A0BE; font-variant-numeric:tabular-nums; font-weight:700; }
  .rest .row .who{ flex:1; font-weight:600; }
  .rest .row .n{ color:#93A0BE; font-variant-numeric:tabular-nums; }
  .rest .row .n b{ color:#F3EFE4; font-weight:800; }

  .footer{ text-align:center; font-size:22px; color:#93A0BE; letter-spacing:0.5px; }
</style>
</head>
<body>
  <div class="card">
    <div class="brand"><img src="https://www.reputaai.com.br/logo.png" alt="ReputaAI"></div>
    <div class="headline">
      <h2>Ranking semanal de avaliações</h2>
      <div class="company">${escapeHtml(empresa || "")}</div>
      <div class="period">${escapeHtml(periodo || "")}</div>
    </div>
    <div class="content">
      <div class="podium">
        ${slotHtml(second, 2)}
        ${slotHtml(first, 1)}
        ${slotHtml(third, 3)}
      </div>
      ${restoHtml}
    </div>
    <div class="footer">Gerado automaticamente • ReputaAI</div>
  </div>
</body>
</html>`;
}

module.exports = { buildHtml };
