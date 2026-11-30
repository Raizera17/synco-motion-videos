// SyncoHub — "10 estilos de vídeos animados" v4 (estilos 3D, identidade SyncoHub: cinza claro + magenta) (9:16, loop, sem música). Layout editorial: lista à esquerda, prévia em moldura à direita.
(() => {
  const OURO = '#990066', CREME = '#141218', DIM = 'rgba(20,18,24,0.26)', ROSA = '#CC0099';
  const LISTA = [
    ['g_holo', 'HOLOGRAMA', 'estoque e logística ao vivo'],
    ['g_mapa', 'ROTA 3D', 'delivery e entregas'],
    ['g_globo', 'GLOBO 3D', 'exportação e alcance'],
    ['g_outdoor', 'OUTDOOR NEON', 'promoções e Black Friday'],
    ['g_produto', 'PRODUTO 360°', 'lançamento de produto'],
    ['g_whats', 'WHATSAPP 3D', 'atendimento e prova social'],
    ['g_explode', 'EXPLOSÃO 3D', 'mostrar o produto por dentro'],
    ['g_iceberg', 'ICEBERG', 'bastidores e autoridade'],
    ['g_synth', 'SYNTHWAVE', 'festas, música e eventos'],
    ['g_magico', 'MUNDO MÁGICO', 'lançamentos e público jovem'],
  ];
  const MOS = ['g_iceberg', 'g_globo', 'g_whats', 'g_explode', 'g_mapa', 'g_produto'];
  const T_CAPA = 2.2, T_IN = 0.6, PASSO = 1.7, T_SHOW = T_CAPA + T_IN, T_FIM = T_SHOW + LISTA.length * PASSO, T_OUT = 0.6, DUR = T_FIM + T_OUT + 1.6;
  const big = document.createElement('canvas'); big.width = 720; big.height = 1280;
  const mini = MOS.map(() => { const c = document.createElement('canvas'); c.width = 450; c.height = 800; return c; });
  const SER = s => `italic ${s}px "Instrument Serif"`, CAPS = (w, s) => `${w} ${s}px Inter`, MON = s => `500 ${s}px "JetBrains Mono"`;
  function sp(ctx, v) { try { ctx.letterSpacing = v + 'px'; } catch (e) {} }
  function fundo(ctx, W, H) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.38, 0, W * 0.5, H * 0.45, H * 0.75); g.addColorStop(0, '#F6F6F7'); g.addColorStop(0.55, '#E6E7E9'); g.addColorStop(1, '#D6D7DA'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const l = ctx.createLinearGradient(0, 0, W, H); l.addColorStop(0, 'rgba(204,0,153,0.05)'); l.addColorStop(0.5, 'rgba(204,0,153,0)'); l.addColorStop(1, 'rgba(153,0,102,0.06)'); ctx.fillStyle = l; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(grainLayer(W, H, '#8A8B90', 0.05, 13), 0, 0);
  }
  function tile(ctx, src, x, y, w, h, a = 1) { ctx.save(); ctx.globalAlpha *= a; shadow(ctx, 'rgba(20,18,24,0.22)', 30, 0, 12); ctx.fillStyle = '#000'; ctx.fillRect(x, y, w, h); noShadow(ctx); ctx.drawImage(src, x, y, w, h); ctx.strokeStyle = 'rgba(20,18,24,0.10)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h); ctx.restore(); }
  // ---------- capa (e fecho, idêntico, para o loop emendar) ----------
  function capa(ctx, t, W, H, a = 1, abre = 0) {
    ctx.save(); ctx.globalAlpha *= a;
    const tw = 318, th = 565, gap = 22, x0 = (W - 3 * tw - 2 * gap) / 2;
    MOS.forEach((id, k) => { const col = k % 3, row = Math.floor(k / 3); render(mini[k], id, 0.9 + ((t + k * 0.43) % 2.2)); const dy = (row === 0 ? -1 : 1) * abre * (260 + col * 60);
      tile(ctx, mini[k], x0 + col * (tw + gap), (row === 0 ? 70 : 1210) + dy, tw, th, 1 - abre); });
    ctx.globalAlpha *= 1 - clamp(abre * 2.2);
    sp(ctx, 14); txt(ctx, 'COMENTE', W / 2, 800, CAPS(700, 50), CREME, 'center'); sp(ctx, 0);
    const s = 1 + 0.02 * Math.sin(t * Math.PI); ctx.save(); ctx.translate(W / 2, 985); ctx.scale(s, s); sp(ctx, -4); const fz = fitSize(ctx, 'ANIMAR', z => `900 ${z}px Inter`, 230, 880);
    txt(ctx, 'ANIMAR', 10, 10, `900 ${fz}px Inter`, CREME, 'center'); txt(ctx, 'ANIMAR', 0, 0, `900 ${fz}px Inter`, OURO, 'center'); sp(ctx, 0); ctx.restore();
    ctx.font = CAPS(700, 38); sp(ctx, 7); const a1 = 'E RECEBA ', w1 = ctx.measureText(a1).width; sp(ctx, 0); ctx.font = SER(66); const a2 = 'todos os prompts', w2 = ctx.measureText(a2).width; const xr = W / 2 - (w1 + w2) / 2;
    sp(ctx, 7); txt(ctx, a1, xr, 1098, CAPS(700, 38), CREME); sp(ctx, 0); ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = OURO; ctx.font = SER(66); ctx.textAlign = 'left'; ctx.strokeText(a2, xr + w1, 1100); ctx.restore(); txt(ctx, a2, xr + w1, 1100, SER(66), OURO);
    ctx.restore();
  }
  // ---------- tela da lista ----------
  function titulo(ctx, W, a) { ctx.save(); ctx.globalAlpha *= a; sp(ctx, 10); txt(ctx, '10 ESTILOS DE', 80, 180, CAPS(800, 40), CREME); sp(ctx, 0);
    { const fz = fitSize(ctx, 'Vídeos animados', SER, 180, 930); ctx.save(); ctx.lineWidth = fz * 0.022; ctx.strokeStyle = OURO; ctx.font = SER(fz); ctx.textAlign = 'left'; ctx.strokeText('Vídeos animados', 72, 330); ctx.restore(); txt(ctx, 'Vídeos animados', 72, 330, SER(fz), OURO); } sp(ctx, 9); txt(ctx, 'QUE PRENDEM ATENÇÃO', W - 80, 410, CAPS(700, 36), CREME, 'right'); sp(ctx, 0); ctx.restore(); }
  function lista(ctx, k, loc, a) {
    ctx.save(); ctx.globalAlpha *= a; const x = 74, y0 = 640, st = 92;
    LISTA.forEach(([, nome], i) => { const y = y0 + i * st; const cur = i === k, past = i < k;
      sp(ctx, 4); txt(ctx, String(i + 1).padStart(2, '0'), x, y, MON(34), cur ? OURO : past ? 'rgba(20,18,24,0.5)' : DIM); sp(ctx, 0);
      if (past || cur) { const n = cur ? Math.floor(nome.length * clamp(loc / 0.35)) : nome.length; const s2 = nome.slice(0, n); sp(ctx, 5); txt(ctx, s2, x + 76, y, CAPS(cur ? 700 : 500, 30), cur ? CREME : 'rgba(20,18,24,0.55)');
        if (cur && n < nome.length) { ctx.font = CAPS(700, 30); const w = ctx.measureText(s2).width; ctx.fillStyle = OURO; ctx.fillRect(x + 80 + w, y - 26, 3, 32); } sp(ctx, 0); }
      if (cur) { ctx.fillStyle = OURO; ctx.fillRect(x - 30, y - 22, 6, 24); } });
    ctx.restore();
  }
  function moldura(ctx, x, y, w, h, a) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = 'rgba(20,18,24,0.7)'; ctx.lineWidth = 3; const o = 18, l = 44;
    [[x - o, y - o, 1, 1], [x + w + o, y - o, -1, 1], [x - o, y + h + o, 1, -1], [x + w + o, y + h + o, -1, -1]].forEach(([cx, cy, sx, sy]) => { ctx.beginPath(); ctx.moveTo(cx + sx * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * l); ctx.stroke(); }); ctx.restore(); }
  const CX = 478, CY = 520, CW = 528, CH = 939;
  function previa(ctx, k, loc, a = 1) {
    render(big, LISTA[k][0], 0.4 + loc * 1.3);
    const pop = k === 0 ? 1 : 0.94 + 0.06 * eo(pr(loc, 0, 0.18)); ctx.save(); ctx.globalAlpha *= a; ctx.translate(CX + CW / 2, CY + CH / 2); ctx.scale(pop, pop);
    shadow(ctx, 'rgba(20,18,24,0.28)', 50, 0, 22); ctx.fillStyle = '#000'; ctx.fillRect(-CW / 2, -CH / 2, CW, CH); noShadow(ctx); ctx.drawImage(big, -CW / 2, -CH / 2, CW, CH);
    const fl = 1 - eo(pr(loc, 0, 0.14)); if (k > 0 && fl > 0) { ctx.fillStyle = `rgba(244,233,220,${0.55 * fl})`; ctx.fillRect(-CW / 2, -CH / 2, CW, CH); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= a * eo(pr(loc, 0.2, 0.5)); { const u = LISTA[k][2]; ctx.font = CAPS(800, 24); sp(ctx, 5); const p1 = 'IDEAL PARA ', w1 = ctx.measureText(p1).width; sp(ctx, 0); const fz = fitSize(ctx, u, SER, 52, 600 - w1); ctx.font = SER(fz); const w2 = ctx.measureText(u).width; const x0 = CX + CW / 2 - (w1 + w2) / 2; const y = CY + CH + 92;
      sp(ctx, 5); txt(ctx, p1, x0, y - 4, CAPS(800, 24), CREME); sp(ctx, 0); ctx.lineWidth = fz * 0.022; ctx.strokeStyle = OURO; ctx.font = SER(fz); ctx.textAlign = 'left'; ctx.strokeText(u, x0 + w1, y); txt(ctx, u, x0 + w1, y, SER(fz), OURO); } ctx.restore();
  }
  window.VIDEO = {
    async preparar() {},
    quadro(ctx, t, W, H) {
      fundo(ctx, W, H);
      if (t < T_CAPA) { capa(ctx, t, W, H); return; }
      if (t < T_SHOW) { const p = eio((t - T_CAPA) / T_IN); capa(ctx, t, W, H, 1, p); const q = eo(pr(p, 0.45, 1)); titulo(ctx, W, q); lista(ctx, 0, 0, q); moldura(ctx, CX, CY, CW, CH, q); previa(ctx, 0, 0, q); return; }
      if (t < T_FIM) { const lt = t - T_SHOW, k = Math.min(LISTA.length - 1, Math.floor(lt / PASSO)), loc = lt - k * PASSO;
        titulo(ctx, W, 1); lista(ctx, k, loc, 1); moldura(ctx, CX, CY, CW, CH, 1); previa(ctx, k, loc); return; }
      const p = eio(pr(t, T_FIM, T_FIM + T_OUT)); const k = LISTA.length - 1;
      if (p < 1) { titulo(ctx, W, 1 - p); lista(ctx, k, PASSO, 1 - p); moldura(ctx, CX, CY, CW, CH, 1 - p); previa(ctx, k, PASSO, 1 - p); }
      capa(ctx, t, W, H, p, 1 - p);
    },
  };
})();
