// Synco Motion — estilos em 3D real (Three.js + bloom). Precisa de vendor/three_bundle.js e land_pts.js carregados antes.
// Cada estilo vira ST['g_*'] e funciona com render(canvas, id, t) como os estilos 2D.
(() => {
  const T = window.THREE; if (!T) return;
  const R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setPixelRatio(1);
  const ENV = new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), 0.04).texture;
  const S3 = {}, CACHE = {};
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const rnd = seed => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const grad = (stops, w = 4, h = 512) => tex(cv(w, h, (g) => { const l = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => l.addColorStop(o, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
  const dot = tex(cv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  const soft = tex(cv(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }));
  const P = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const EO = x => 1 - Math.pow(1 - x, 3), EIO = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, BK = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const proj = (v, cam, W, H) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
  // ---------- 2D por cima ----------
  const F = { in: (w, s) => `${w} ${s}px Inter`, mono: s => `500 ${s}px "JetBrains Mono"`, ser: s => `italic ${s}px "Instrument Serif"` };
  function tx(ctx, s, x, y, font, color, align = 'left', ls = 0) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; try { ctx.letterSpacing = ls + 'px'; } catch (e) {} ctx.fillText(s, x, y); try { ctx.letterSpacing = '0px'; } catch (e) {} }
  function pill(ctx, s, x, y, k, a = 1, bg = 'rgba(255,255,255,0.96)', fg = '#0D2233') { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.font = F.in(600, 22 * k); const w = ctx.measureText(s).width + 34 * k, h = 44 * k; ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 16 * k; ctx.shadowOffsetY = 4 * k; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.shadowColor = 'transparent'; tx(ctx, s, x, y + 8 * k, F.in(600, 22 * k), fg, 'center'); ctx.restore(); }
  function lider(ctx, [x0, y0], x1, y1, a, cor, k) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = 1.6 * k; ctx.beginPath(); ctx.arc(x0, y0, 4 * k, 0, 7); ctx.fill(); const mx = x0 + (x1 - x0) * EO(a); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (x1 - x0) * Math.min(1, a * 1.4) * 0.35, y1); ctx.lineTo(mx, y1); ctx.stroke(); ctx.restore(); }
  // ---------- núcleo ----------
  function compor(s, W, H) {
    const k = W + 'x' + H; s.comps = s.comps || {};
    if (!s.comps[k]) { const rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 }); const c = new T.EffectComposer(R, rt); c.setPixelRatio(1); c.setSize(W, H); c.addPass(new T.RenderPass(s.scene, s.camera));
      if (s.bloom) { c.bp = new T.UnrealBloomPass(new T.Vector2(W, H), s.bloom[0], s.bloom[1], s.bloom[2]); c.addPass(c.bp); } c.addPass(new T.OutputPass()); s.comps[k] = c; }
    return s.comps[k];
  }
  function desenhar(id, ctx, t, L) {
    const { W, H } = L; const s = CACHE[id] || (CACHE[id] = S3[id]());
    const sz = R.getSize(new T.Vector2()); if (sz.x !== W || sz.y !== H) R.setSize(W, H, false);
    s.camera.aspect = W / H; s.update(t, W / H); s.camera.updateProjectionMatrix(); s.camera.updateMatrixWorld();
    R.toneMapping = s.semTom ? T.NoToneMapping : T.ACESFilmicToneMapping; R.toneMappingExposure = s.exposure || 1; R.shadowMap.needsUpdate = true; const c = compor(s, W, H); if (c.bp && s.bloomAt) c.bp.strength = s.bloomAt(t); c.render();
    ctx.drawImage(R.domElement, 0, 0, W, H);
    if (s.overlay) { ctx.save(); s.overlay(ctx, t, W, H, W / 720); ctx.restore(); }
  }
  function cena(bg) { const scene = new T.Scene(); if (bg) scene.background = bg; scene.environment = ENV; return scene; }
  function fundoV(stops) { return grad(stops); }
  // encaixa a câmera para mostrar uma largura w no ponto alvo (útil em vertical)
  function dist(cam, w, aspect) { const hf = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * aspect); return (w / 2) / Math.tan(hf / 2); }
  const registrar = (id, nome, uso, f) => { S3[id] = f; ST[id] = (ctx, t, L) => desenhar(id, ctx, t, L); if (typeof STYLE_LIST !== 'undefined') STYLE_LIST.push([id, nome, uso]); };
  window.ACERVO3D = { S3, CACHE, R };

  // =====================================================================
  // 1. HOLOGRAMA — armazém em holograma azul, caminhões, alerta vermelho
  registrar('g_holo', 'Holograma 3D', 'Estoque, logística e painéis ao vivo', () => {
    const scene = cena(new T.Color('#020713')); scene.fog = new T.FogExp2('#020713', 0.018);
    const camera = new T.PerspectiveCamera(42, 9 / 16, 0.1, 400);
    const grid = new T.GridHelper(80, 80, '#0E5E9A', '#0A2C4C'); grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);
    const glow = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshBasicMaterial({ map: dot, color: '#0A6CC0', transparent: true, opacity: 0.18, blending: T.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.01; scene.add(glow);
    const fill = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const line = (c, o = 0.8) => new T.LineBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false });
    const AZ = '#39B6FF', VM = '#FF2F45';
    const pecas = [];
    function caixa(w, h, d, x, y, z, cor = AZ, atraso = 0, grupo = scene) { const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); const o = new T.Group(); const m = new T.Mesh(g, fill(cor)); const l = new T.LineSegments(new T.EdgesGeometry(g), line(cor)); o.add(m, l); o.position.set(x, y, z); grupo.add(o); pecas.push([o, atraso, m, l]); return o; }
    // galpão principal (com teto em dente de serra) e anexo
    caixa(10, 3.2, 6, 0, 0, 0, AZ, 0.0);
    for (let i = 0; i < 5; i++) { const g = new T.BufferGeometry(); const x0 = -5 + i * 2; const v = new Float32Array([x0, 3.2, -3, x0, 4.3, -3, x0, 4.3, -3, x0 + 2, 3.2, -3, x0, 3.2, 3, x0, 4.3, 3, x0, 4.3, 3, x0 + 2, 3.2, 3, x0, 4.3, -3, x0, 4.3, 3]); g.setAttribute('position', new T.BufferAttribute(v, 3)); const l = new T.LineSegments(g, line(AZ)); scene.add(l); pecas.push([l, 0.15 + i * 0.05, null, l]);
      const roof = new T.Mesh(new T.PlaneGeometry(2.3, 6), fill(AZ)); roof.position.set(x0 + 1, 3.75, 0); roof.rotation.set(Math.PI / 2, -0.5, 0); roof.rotation.order = 'YXZ'; roof.rotation.set(0, 0, 0); const pg = new T.BufferGeometry().setFromPoints([V(x0, 4.3, -3), V(x0 + 2, 3.2, -3), V(x0 + 2, 3.2, 3), V(x0, 4.3, 3)]); pg.setIndex([0, 1, 2, 0, 2, 3]); const pm = new T.Mesh(pg, fill(AZ)); scene.add(pm); pecas.push([pm, 0.15 + i * 0.05, pm, null]); }
    caixa(5, 2.4, 4.5, 8, 0, -0.5, AZ, 0.25);
    // ventiladores no anexo
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) caixa(0.7, 0.35, 0.7, 6.6 + i * 1.4, 2.4, -1.8 + j * 1.6, AZ, 0.5 + (i + j) * 0.04);
    // docas na frente
    for (let i = 0; i < 4; i++) caixa(1.6, 1.8, 0.5, -3.6 + i * 2.4, 0, 3.25, i === 2 ? VM : AZ, 0.35 + i * 0.05);
    // estantes visíveis por dentro
    for (let i = 0; i < 4; i++) caixa(0.5, 2.4, 4.4, -3.8 + i * 2.5, 0, -0.3, AZ, 0.4 + i * 0.05).children.forEach(c => { c.material.opacity *= 0.6; });
    // caminhões
    const camin = [];
    function caminhao(x, z, cor, atraso) { const g = new T.Group(); g.position.set(x, 0, z); scene.add(g); caixa(1.3, 1.5, 3.6, 0, 0.35, 0, cor, atraso, g); caixa(1.3, 1.2, 1.1, 0, 0.3, 2.45, cor, atraso + 0.05, g); for (const zz of [-1.2, 1.0, 2.5]) for (const xx of [-0.68, 0.68]) { const r = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.2, 16), fill(cor)); r.rotation.z = Math.PI / 2; r.position.set(xx, 0.33, zz); g.add(r); const e = new T.LineSegments(new T.EdgesGeometry(r.geometry), line(cor, 0.7)); e.rotation.z = Math.PI / 2; e.position.copy(r.position); g.add(e); } camin.push(g); return g; }
    caminhao(-3.6, 6.6, AZ, 0.55); caminhao(-1.2, 6.6, AZ, 0.6); const tc = caminhao(1.2, 6.6, VM, 0.65); caminhao(5.6, 11, AZ, 0.7);
    // cerca
    const cerca = []; const cx0 = -8, cx1 = 12, cz0 = -5, cz1 = 13; for (let x = cx0; x <= cx1; x += 1) cerca.push(V(x, 0, cz0), V(x, 0.9, cz0), V(x, 0, cz1), V(x, 0.9, cz1)); for (let z = cz0; z <= cz1; z += 1) cerca.push(V(cx0, 0, z), V(cx0, 0.9, z), V(cx1, 0, z), V(cx1, 0.9, z));
    cerca.push(V(cx0, 0.9, cz0), V(cx1, 0.9, cz0), V(cx0, 0.9, cz1), V(cx1, 0.9, cz1), V(cx0, 0.9, cz0), V(cx0, 0.9, cz1), V(cx1, 0.9, cz0), V(cx1, 0.9, cz1));
    const cl = new T.LineSegments(new T.BufferGeometry().setFromPoints(cerca), line(AZ, 0.35)); scene.add(cl); pecas.push([cl, 0.7, null, cl]);
    caixa(1.2, 1.4, 1.2, 9.6, 0, 11.6, AZ, 0.8);
    // plano de varredura
    const scan = new T.Mesh(new T.PlaneGeometry(22, 20), new T.MeshBasicMaterial({ color: '#2AA8FF', transparent: true, opacity: 0.06, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); scan.rotation.x = -Math.PI / 2; scan.position.set(2, 0, 4); scene.add(scan);
    const scanL = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(22, 20)), line('#7FD4FF', 0.6)); scanL.rotation.x = -Math.PI / 2; scanL.position.copy(scan.position); scene.add(scanL);
    // partículas
    const pr = rnd(4); const pts = new Float32Array(600 * 3); for (let i = 0; i < 600; i++) { pts[i * 3] = (pr() - 0.4) * 30; pts[i * 3 + 1] = pr() * 10; pts[i * 3 + 2] = (pr() - 0.4) * 30; } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pts, 3));
    const part = new T.Points(pg, new T.PointsMaterial({ size: 0.12, map: dot, color: '#5CC8FF', transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); scene.add(part);
    const alvo = V(2, 0.5, 4.5);
    return { scene, camera, bloom: [0.4, 0.3, 0.15],
      update(t, asp) {
        pecas.forEach(([o, at, m, l]) => { const p = EO(P(t, at * 0.9, at * 0.9 + 0.55)); o.scale.y = Math.max(0.001, p); o.visible = p > 0.001; });
        const pulse = 0.5 + 0.5 * Math.sin(t * 7); [tc].forEach(g => g.traverse(o => { if (o.material && o.material.color && o.material.color.getHexString() === 'ff2f45') o.material.opacity = o.isLineSegments ? 0.6 + 0.4 * pulse : 0.1 + 0.25 * pulse; }));
        camin[3].position.z = 13 - 4 * EIO(P(t, 0.5, 3.0));
        const y = ((t * 0.9) % 1.6) / 1.6 * 4.6; scan.position.y = y; scanL.position.y = y; scan.material.opacity = 0.07 * (1 - y / 4.6); scanL.material.opacity = 0.6 * (1 - y / 4.6);
        part.rotation.y = t * 0.05;
        const a = 0.7 + t * 0.07, d = dist(camera, 20, asp); camera.position.set(alvo.x + Math.sin(a) * d * 0.7, d * 0.55, alvo.z + Math.cos(a) * d * 0.7); camera.lookAt(alvo);
      },
      overlay(ctx, t, W, H, k) {
        const a = EO(P(t, 0.2, 0.7)); ctx.globalAlpha = a;
        tx(ctx, 'ESTOQUE AO VIVO', W / 2, 120 * k, F.mono(20 * k), '#7FCBFF', 'center', 6 * k);
        const n = Math.round(1248 * EO(P(t, 0.3, 2.0))).toLocaleString('pt-BR'); ctx.font = F.in(600, 92 * k); const w1 = ctx.measureText(n).width; ctx.font = F.in(500, 34 * k); const w2 = ctx.measureText(' itens').width; const x0 = W / 2 - (w1 + w2) / 2;
        ctx.shadowColor = 'rgba(60,170,255,0.7)'; ctx.shadowBlur = 24 * k; tx(ctx, n, x0, 215 * k, F.in(600, 92 * k), '#EAF6FF'); ctx.shadowBlur = 0; tx(ctx, ' itens', x0 + w1, 215 * k, F.in(500, 34 * k), '#9FD6FF');
        ctx.globalAlpha = 1; const pa = EO(P(t, 1.2, 1.7)); const p0 = proj(V(1.2, 2.3, 6.6), camera, W, H); const lx = W * 0.62, ly = Math.min(H * 0.86, p0[1] + 190 * k);
        if (pa > 0) { ctx.save(); ctx.globalAlpha = pa; ctx.strokeStyle = '#FF5A6A'; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p0[0], ly); ctx.lineTo(p0[0] + 26 * k, ly); ctx.stroke(); tx(ctx, 'ALERTA · DOCA 03', p0[0] + 34 * k, ly + 6 * k, F.mono(19 * k), '#FF8A96', 'left', 3 * k); tx(ctx, 'reposição em 02:14', p0[0] + 34 * k, ly + 34 * k, F.mono(17 * k), 'rgba(255,170,180,0.75)', 'left', 1 * k); ctx.restore(); }
        const pb = EO(P(t, 1.6, 2.1)); const p1 = proj(V(-6.5, 3.4, 0), camera, W, H); if (pb > 0) { ctx.save(); ctx.globalAlpha = pb; ctx.strokeStyle = '#7FCBFF'; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p1[0], p1[1] - 70 * k); ctx.lineTo(p1[0] + 24 * k, p1[1] - 70 * k); ctx.stroke(); tx(ctx, 'GALPÃO A · 92%', p1[0] + 32 * k, p1[1] - 64 * k, F.mono(18 * k), '#A8DBFF', 'left', 3 * k); ctx.restore(); }
      } };
  });

  // =====================================================================
  // 2. ROTA NO MAPA 3D — cidade branca, rio, parque, rota azul crescendo
  registrar('g_mapa', 'Rota no mapa 3D', 'Delivery, entregas e logística', () => {
    const scene = cena(new T.Color('#EEF1F5')); scene.environment = null; scene.fog = new T.Fog('#EEF1F5', 45, 95);
    const camera = new T.PerspectiveCamera(38, 9 / 16, 0.1, 300);
    scene.add(new T.HemisphereLight('#FFFFFF', '#9AA6B6', 1.25));
    const sun = new T.DirectionalLight('#FFF7EC', 2.6); sun.position.set(-18, 30, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.radius = 4; scene.add(sun);
    const chao = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ color: '#D3D9E1', roughness: 1 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
    const PT = 4.4, B = 3.2, N = 14, OFF = -(N - 1) / 2 * PT; const C = i => OFF + i * PT; const rio = i => i === 7; const parque = (i, j) => i >= 3 && i <= 4 && j >= 9 && j <= 10;
    const r = rnd(9); const box = new T.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const predios = new T.InstancedMesh(box, new T.MeshStandardMaterial({ color: '#F7F8FA', roughness: 0.9, envMapIntensity: 0.3 }), N * N * 4); predios.castShadow = predios.receiveShadow = true; let np = 0; const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3();
    const calc = new T.InstancedMesh(box, new T.MeshStandardMaterial({ color: '#E9ECF1', roughness: 1, envMapIntensity: 0.3 }), N * N); calc.receiveShadow = true; let nc = 0;
    const altos = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (rio(i)) continue; const x = C(i), z = C(j); m4.compose(ps.set(x, 0, z), q, sc.set(B + 0.5, 0.12, B + 0.5)); calc.setMatrixAt(nc++, m4); if (parque(i, j)) continue;
      const lotes = [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]; const centro = Math.hypot(i - 6, j - 6); lotes.forEach(([dx, dz]) => { if (r() < 0.12) return; const h = 0.5 + r() * r() * (centro < 4 ? 5.5 : 2.6); m4.compose(ps.set(x + dx, 0.12, z + dz), q, sc.set(1.35 + r() * 0.15, h, 1.35 + r() * 0.15)); predios.setMatrixAt(np++, m4); altos.push([x + dx, z + dz, h]); }); }
    predios.count = np; calc.count = nc; scene.add(predios, calc);
    const agua = new T.Mesh(new T.PlaneGeometry(PT - 0.4, 200), new T.MeshStandardMaterial({ color: '#9CCDEF', roughness: 0.25, metalness: 0.1 })); agua.rotation.x = -Math.PI / 2; agua.position.set(C(7), 0.02, 0); agua.receiveShadow = true; scene.add(agua);
    for (const jj of [2, 6, 11]) { const pt = new T.Mesh(new T.BoxGeometry(PT + 0.2, 0.25, 1.1), new T.MeshStandardMaterial({ color: '#CDD3DB', roughness: 0.9 })); pt.position.set(C(7), 0.2, C(jj) + PT / 2); pt.castShadow = pt.receiveShadow = true; scene.add(pt); }
    const grama = new T.Mesh(new T.BoxGeometry(2 * PT - 0.6, 0.16, 2 * PT - 0.6), new T.MeshStandardMaterial({ color: '#BFE3A5', roughness: 1 })); grama.position.set((C(3) + C(4)) / 2, 0.08, (C(9) + C(10)) / 2); grama.receiveShadow = true; scene.add(grama);
    const arv = new T.InstancedMesh(new T.IcosahedronGeometry(0.55, 1), new T.MeshStandardMaterial({ color: '#6CBF5B', roughness: 0.8, flatShading: true }), 40); arv.castShadow = true; let na = 0; for (let k = 0; k < 22; k++) { m4.compose(ps.set(grama.position.x + (r() - 0.5) * 7, 0.7 + r() * 0.2, grama.position.z + (r() - 0.5) * 7), q, sc.setScalar(0.7 + r() * 0.6)); arv.setMatrixAt(na++, m4); } arv.count = na; scene.add(arv);
    // rota pelas ruas (centros das ruas = C(i) + PT/2)
    const S = i => C(i) + PT / 2; const pts = [[S(1), S(12)], [S(1), S(8)], [S(5), S(8)], [S(5), S(5)], [S(8), S(5)], [S(8), S(2)], [S(11), S(2)]];
    const path = new T.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new T.LineCurve3(V(pts[i][0], 0.35, pts[i][1]), V(pts[i + 1][0], 0.35, pts[i + 1][1])));
    // pequenas curvas arredondadas: amostra densa e suaviza
    const amostras = path.getSpacedPoints(600); const suave = new T.CatmullRomCurve3(amostras.filter((_, i) => i % 6 === 0).concat([amostras[amostras.length - 1]]), false, 'centripetal');
    const TS = 500, RS = 10; const tubo = new T.Mesh(new T.TubeGeometry(suave, TS, 0.42, RS, false), new T.MeshBasicMaterial({ color: '#2F6BFF', depthTest: false })); tubo.renderOrder = 10; scene.add(tubo);
    const halo = new T.Mesh(new T.TubeGeometry(suave, TS, 0.9, RS, false), new T.MeshBasicMaterial({ color: '#6E9BFF', transparent: true, opacity: 0.25, depthWrite: false, depthTest: false })); halo.renderOrder = 9; halo.scale.y = 0.2; halo.position.y = 0.25; scene.add(halo);
    const ini = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.2, 32), new T.MeshStandardMaterial({ color: '#FFFFFF' })); ini.position.copy(suave.getPoint(0)); scene.add(ini); const iniN = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.24, 32), new T.MeshBasicMaterial({ color: '#2F6BFF' })); iniN.position.copy(ini.position); scene.add(iniN);
    const moto = new T.Group(); const mb = new T.Mesh(new T.SphereGeometry(0.5, 32, 16), new T.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 })); const mn = new T.Mesh(new T.SphereGeometry(0.34, 32, 16), new T.MeshBasicMaterial({ color: '#2F6BFF' })); mn.position.y = 0.12; moto.add(mb, mn); mb.castShadow = true; scene.add(moto);
    const pin = new T.Group(); const pc = new T.Mesh(new T.SphereGeometry(0.7, 32, 16), new T.MeshStandardMaterial({ color: '#FF3B4E', roughness: 0.35 })); pc.position.y = 2.1; const pp = new T.Mesh(new T.ConeGeometry(0.62, 1.5, 32), pc.material); pp.rotation.x = Math.PI; pp.position.y = 1.35; const pw = new T.Mesh(new T.SphereGeometry(0.28, 24, 12), new T.MeshBasicMaterial({ color: '#FFFFFF' })); pw.position.set(0, 2.15, 0.55); pin.add(pc, pp, pw); pc.castShadow = pp.castShadow = true; const fim = suave.getPoint(1); pin.position.set(fim.x, 0, fim.z); scene.add(pin);
    const onda = new T.Mesh(new T.RingGeometry(0.6, 0.85, 48), new T.MeshBasicMaterial({ color: '#FF3B4E', transparent: true, depthWrite: false })); onda.rotation.x = -Math.PI / 2; onda.position.set(fim.x, 0.2, fim.z); scene.add(onda);
    let prog = 0;
    return { scene, camera, exposure: 0.82,
      update(t, asp) {
        prog = EIO(P(t, 0.3, 2.7)); const n = Math.max(1, Math.floor(prog * TS)) * RS * 6; tubo.geometry.setDrawRange(0, n); halo.geometry.setDrawRange(0, n);
        const h = suave.getPointAt(Math.max(0.001, prog)); moto.position.set(h.x, 0.45, h.z);
        const pe = BK(P(t, 0.15, 0.6)); pin.scale.setScalar(Math.max(0.001, pe)); pin.position.y = Math.abs(Math.sin(t * 3.2)) * 0.35 * (prog > 0.95 ? 1 : 0.4);
        const w = (t * 0.9) % 1; onda.scale.setScalar(1 + w * 2.2); onda.material.opacity = 0.7 * (1 - w);
        const ctr = V(lerp(-2, h.x, 0.55), 0, lerp(2, h.z, 0.55)); const d = dist(camera, 19, asp); const a = -0.5 + t * 0.06; camera.position.set(ctr.x + Math.sin(a) * d * 0.5, d * 0.85, ctr.z + Math.cos(a) * d * 0.5); camera.lookAt(ctr);
      },
      overlay(ctx, t, W, H, k) {
        [['Centro', V(C(6), 4, C(6))], ['Parque', V(grama.position.x, 1.5, grama.position.z)], ['Rio Verde', V(C(7), 0.3, C(4))]].forEach(([s, v], i) => { const [x, y] = proj(v, camera, W, H); const a = EO(P(t, 0.5 + i * 0.15, 0.9 + i * 0.15)); ctx.save(); ctx.globalAlpha = a; ctx.lineWidth = 6 * k; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.font = F.in(600, 20 * k); ctx.textAlign = 'center'; ctx.strokeText(s, x, y); tx(ctx, s, x, y, F.in(600, 20 * k), i === 2 ? '#3D86B8' : '#5A6573', 'center'); ctx.restore(); });
        const ap = EO(P(t, 0.6, 1.0)); const cw = 600 * k, ch = 130 * k, cx = (W - cw) / 2, cy = H - ch - 90 * k + (1 - ap) * 60 * k; ctx.save(); ctx.globalAlpha = ap; ctx.shadowColor = 'rgba(20,30,60,0.18)'; ctx.shadowBlur = 30 * k; ctx.shadowOffsetY = 10 * k; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 26 * k); ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#2F6BFF'; ctx.beginPath(); ctx.arc(cx + 56 * k, cy + 52 * k, 26 * k, 0, 7); ctx.fill(); tx(ctx, '➜', cx + 56 * k, cy + 61 * k, F.in(700, 26 * k), '#FFF', 'center');
        tx(ctx, 'Pedido #2741', cx + 100 * k, cy + 48 * k, F.in(700, 28 * k), '#101828'); const min = Math.max(1, Math.round(9 - prog * 8)); tx(ctx, `a caminho · chega em ${min} min`, cx + 100 * k, cy + 82 * k, F.in(500, 21 * k), '#667085');
        ctx.fillStyle = '#E8ECF3'; ctx.beginPath(); ctx.roundRect(cx + 30 * k, cy + 104 * k, cw - 60 * k, 8 * k, 4 * k); ctx.fill(); ctx.fillStyle = '#2F6BFF'; ctx.beginPath(); ctx.roundRect(cx + 30 * k, cy + 104 * k, (cw - 60 * k) * Math.max(0.03, prog), 8 * k, 4 * k); ctx.fill(); ctx.restore();
      } };
  });

  // =====================================================================
  // 3. SYNTHWAVE — sol listrado, grade em movimento, montanhas em wireframe
  registrar('g_synth', 'Synthwave 3D', 'Festas, música e eventos', () => {
    const scene = cena(fundoV([[0, '#07031C'], [0.45, '#2A0A55'], [0.62, '#C2186E'], [0.66, '#2A0838'], [1, '#090312']]));
    scene.fog = new T.Fog('#1A0630', 30, 130); const camera = new T.PerspectiveCamera(55, 9 / 16, 0.1, 400);
    const solC = cv(512, 512, (g) => { const l = g.createLinearGradient(0, 0, 0, 512); l.addColorStop(0, '#FFE45C'); l.addColorStop(0.45, '#FF7A3D'); l.addColorStop(0.8, '#FF2A8A'); l.addColorStop(1, '#B21EFF'); g.fillStyle = l; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const y = 270 + i * 26; g.fillRect(0, y, 512, 3 + i * 2.4); } });
    const sol = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex(solC), transparent: true, fog: false, toneMapped: false })); sol.scale.set(48, 48, 1); sol.position.set(0, 13, -150); scene.add(sol);
    const chao = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({ color: '#0E0420' })); chao.rotation.x = -Math.PI / 2; chao.position.y = -0.02; scene.add(chao);
    const grade = new T.Group(); const L = []; for (let x = -100; x <= 100; x += 4) L.push(V(x, 0, -160), V(x, 0, 30)); for (let z = -160; z <= 30; z += 4) L.push(V(-100, 0, z), V(100, 0, z));
    const gl = new T.LineSegments(new T.BufferGeometry().setFromPoints(L), new T.LineBasicMaterial({ color: '#FF2FB0', transparent: true, opacity: 0.65, toneMapped: false })); grade.add(gl); scene.add(grade);
    function montanha(lado) { const g = new T.PlaneGeometry(60, 90, 16, 24); g.rotateX(-Math.PI / 2); const p = g.attributes.position; const r = rnd(lado > 0 ? 3 : 5); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const borda = Math.min(1, Math.max(0, (lado > 0 ? x + 30 : 30 - x) / 60)); p.setY(i, Math.pow(borda, 1.6) * (6 + r() * 12) * (0.6 + 0.4 * Math.sin(z * 0.15))); } g.computeVertexNormals();
      const grp = new T.Group(); grp.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: '#12052A', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }))); grp.add(new T.LineSegments(new T.WireframeGeometry(g), new T.LineBasicMaterial({ color: '#8E3BFF', transparent: true, opacity: 0.85, toneMapped: false }))); grp.position.set(lado * 40, 0, -95); return grp; }
    scene.add(montanha(1), montanha(-1));
    const r = rnd(7); const st = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { st[i * 3] = (r() - 0.5) * 500; st[i * 3 + 1] = 20 + r() * 160; st[i * 3 + 2] = -200 - r() * 50; } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(st, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ size: 1.4, map: dot, color: '#FFFFFF', transparent: true, depthWrite: false, fog: false })));
    // palmeiras em silhueta
    function palm(x, z, s) { const g = new T.Group(); const tr = new T.Mesh(new T.CylinderGeometry(0.25, 0.45, 12, 8), new T.MeshBasicMaterial({ color: '#05010C' })); tr.position.y = 6; tr.rotation.z = 0.08 * Math.sign(x); g.add(tr); for (let i = 0; i < 7; i++) { const f = new T.Mesh(new T.ConeGeometry(0.7, 7, 4), tr.material); f.position.set(0, 12, 0); f.rotation.set(0, i / 7 * Math.PI * 2, 1.25); f.translateY(3); g.add(f); } g.position.set(x, 0, z); g.scale.setScalar(s); return g; }
    scene.add(palm(-13, -20, 1.2), palm(15, -28, 1.4), palm(-22, -50, 1.5));
    return { scene, camera, bloom: [0.35, 0.4, 0.55],
      update(t) { grade.position.z = (t * 9) % 4; sol.position.y = 13 - (1 - EO(P(t, 0, 1.4))) * 26; camera.position.set(Math.sin(t * 0.6) * 0.6, 3.2, 14); camera.lookAt(0, 6, -100); },
      overlay(ctx, t, W, H, k) { const p = EO(P(t, 0.7, 1.3)); const s = 128 * k; ctx.save(); ctx.translate(W / 2, H * 0.2); ctx.scale(1.25 - 0.25 * p, 1.25 - 0.25 * p); ctx.globalAlpha = p; const tg = ctx.createLinearGradient(0, -s, 0, s * 0.2); tg.addColorStop(0, '#E8FAFF'); tg.addColorStop(0.5, '#62D8FF'); tg.addColorStop(0.53, '#1D3D94'); tg.addColorStop(1, '#D0F4FF'); ctx.shadowColor = '#2DE2E6'; ctx.shadowBlur = 28 * k; tx(ctx, 'NOITE', 0, -s * 0.95, `italic 900 ${s}px Inter`, tg, 'center'); tx(ctx, 'NEON', 0, 0, `italic 900 ${s}px Inter`, tg, 'center'); ctx.restore();
        ctx.globalAlpha = EO(P(t, 1.4, 1.9)); tx(ctx, 'sexta · 23h · open bar', W / 2, H * 0.2 + 74 * k, F.ser(48 * k), '#FF9FDC', 'center'); ctx.globalAlpha = 1; }
    };
  });
  // =====================================================================
  // 4. OUTDOOR NOTURNO — painel de Black Friday, cidade, rastros de luz e reflexo no asfalto
  registrar('g_outdoor', 'Outdoor noturno 3D', 'Promoções e Black Friday', () => {
    const scene = cena(fundoV([[0, '#03050B'], [0.55, '#0B1222'], [0.7, '#1A1E2E'], [1, '#05060A']])); scene.environment = null; scene.fog = new T.Fog('#0A0F1C', 30, 150);
    const camera = new T.PerspectiveCamera(55, 9 / 16, 0.1, 400);
    const r = rnd(21); const jan = tex(cv(128, 256, (g, w, h) => { g.fillStyle = '#05070D'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 6; y += 12) for (let x = 6; x < w - 6; x += 16) { const v = r(); if (v < 0.42) { g.fillStyle = v < 0.08 ? '#BFD8FF' : v < 0.3 ? '#FFD59A' : '#FFB067'; g.globalAlpha = 0.45 + r() * 0.55; g.fillRect(x, y, 9, 6); g.globalAlpha = 1; } } }));
    const pred = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: '#06080E', emissive: '#FFFFFF', emissiveMap: jan, emissiveIntensity: 0.9, roughness: 0.9 }), 160); const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(); let n = 0;
    for (let i = 0; i < 160; i++) { const z = -45 - r() * 80, x = (r() - 0.5) * 160; if (Math.abs(x) < 9) continue; m4.compose(ps.set(x, 0, z), q, sc.set(4 + r() * 7, 6 + r() * r() * 40, 4 + r() * 6)); pred.setMatrixAt(n++, m4); } pred.count = n; scene.add(pred);
    const asf = new T.Mesh(new T.PlaneGeometry(16, 260), new T.MeshStandardMaterial({ color: '#08090C', roughness: 0.3, metalness: 0.5, transparent: true, opacity: 0.8 })); asf.rotation.x = -Math.PI / 2; asf.position.z = -100; scene.add(asf);
    const lado = new T.Mesh(new T.PlaneGeometry(300, 260), new T.MeshStandardMaterial({ color: '#06070A', roughness: 0.9 })); lado.rotation.x = -Math.PI / 2; lado.position.set(0, -0.02, -100); scene.add(lado);
    const fx = []; for (let z = 10; z > -200; z -= 9) fx.push(new T.Mesh(new T.PlaneGeometry(0.16, 3.4), new T.MeshBasicMaterial({ color: '#8C8F96' }))); fx.forEach((m, i) => { m.rotation.x = -Math.PI / 2; m.position.set(0, 0.01, 10 - i * 9); scene.add(m); });
    // painel
    const bb = cv(1024, 560, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#FF8A00'); l.addColorStop(1, '#FF4A00'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.85)'; g.font = '800 30px Inter'; try { g.letterSpacing = '6px'; } catch (e) {} g.fillText('SUA MARCA', 56, 78); try { g.letterSpacing = '0px'; } catch (e) {}
      g.fillStyle = '#0B0B0B'; g.font = '210px Anton'; g.fillText('BLACK', 50, 300); g.fillText('FRIDAY', 50, 505); g.fillStyle = '#0B0B0B'; g.beginPath(); g.arc(850, 400, 120, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.font = '800 78px Inter'; g.textAlign = 'center'; g.fillText('-70%', 850, 425); g.font = '600 22px Inter'; g.fillText('SÓ HOJE', 850, 465); });
    const bbT = tex(bb); const placa = new T.Group(); const metal = new T.MeshStandardMaterial({ color: '#1A1C22', roughness: 0.5, metalness: 0.8 });
    for (const x of [-2.4, 2.4]) { const p = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 8.5, 12), metal); p.position.set(x, 4.25, -0.2); placa.add(p); }
    const quadro = new T.Mesh(new T.BoxGeometry(10.6, 6.0, 0.4), metal); quadro.position.y = 11.3; placa.add(quadro);
    const painelM = new T.MeshBasicMaterial({ map: bbT, color: new T.Color(1, 1, 1) }); const painel = new T.Mesh(new T.PlaneGeometry(10, 5.47), painelM); painel.position.set(0, 11.3, 0.21); placa.add(painel);
    const passarela = new T.Mesh(new T.BoxGeometry(10.6, 0.12, 0.9), metal); passarela.position.set(0, 8.25, 0.4); placa.add(passarela);
    for (const x of [-3.5, 0, 3.5]) { const lp = new T.Mesh(new T.BoxGeometry(0.5, 0.25, 0.4), new T.MeshBasicMaterial({ color: new T.Color(1.8, 1.7, 1.45) })); lp.position.set(x, 14.6, 0.9); placa.add(lp); const cone = new T.Mesh(new T.ConeGeometry(2.0, 4.2, 24, 1, true), new T.MeshBasicMaterial({ color: '#FFE9C4', transparent: true, opacity: 0.035, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); cone.position.set(x, 12.6, 1.2); cone.rotation.x = -0.35; placa.add(cone); }
    placa.position.set(4.2, 0, -20); placa.rotation.y = -0.32; scene.add(placa); const espelho = placa.clone(); espelho.scale.y = -1; scene.add(espelho);
    // postes
    for (let z = 4; z > -150; z -= 22) for (const x of [-9, 9]) { const p = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 7, 8), metal); p.position.set(x, 3.5, z); scene.add(p); const lu = new T.Mesh(new T.SphereGeometry(0.22, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(2, 1.2, 0.5) })); lu.position.set(x * 0.9, 7, z); scene.add(lu); const lm = lu.clone(); lm.position.y = -7; scene.add(lm); }
    // rastros de luz
    const rastros = []; const rr2 = rnd(33); for (let i = 0; i < 46; i++) { const vai = i % 2 === 0; const cor = vai ? new T.Color(1.6, 0.09, 0.14) : new T.Color(1.3, 1.1, 0.82); const len = 5 + rr2() * 14; const g = new T.BoxGeometry(0.06, 0.06, len); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.45 + rr2() * 0.45 })); const x = vai ? (rr2() < 0.5 ? 1.8 : 4.6) : (rr2() < 0.5 ? -1.8 : -4.6); const y = 0.45 + rr2() * 0.35; m.position.set(x + (rr2() - 0.5) * 0.6, y, 0); const mm = m.clone(); mm.position.y = -y; mm.material = m.material.clone(); mm.material.opacity *= 0.45; scene.add(m, mm); rastros.push([m, mm, vai, rr2() * 220, 26 + rr2() * 26]); }
    return { scene, camera, bloom: [0.4, 0.35, 0.75], exposure: 0.9,
      update(t, asp) { rastros.forEach(([m, mm, vai, o, v]) => { const z = vai ? 12 - ((o + t * v) % 220) : -208 + ((o + t * v) % 220); m.position.z = mm.position.z = z; m.visible = mm.visible = vai || z < -4; });
        const lig = t < 0.35 ? 0.15 : t < 0.42 ? 1 : t < 0.5 ? 0.3 : 1; painelM.color.setScalar(0.95 * lig);
        camera.position.set(-0.8, 1.6 + 0.2 * Math.sin(t * 0.7), 14 - t * 1.4); camera.lookAt(2.6, 7.2, -30); }
    };
  });

  // =====================================================================
  // 5. PRODUTO 360° — caixa de som num prato giratório de estúdio
  registrar('g_produto', 'Produto 360° 3D', 'Lançamento de produto', () => {
    const scene = cena(fundoV([[0, '#1C1C21'], [0.55, '#0E0E11'], [1, '#050506']])); scene.environmentIntensity = 0.45; scene.fog = new T.Fog('#09090B', 16, 34);
    const camera = new T.PerspectiveCamera(26, 9 / 16, 0.1, 200);
    const chao = new T.Mesh(new T.CircleGeometry(40, 64), new T.MeshStandardMaterial({ color: '#08080A', roughness: 0.55, metalness: 0.2, envMapIntensity: 0.2 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
    const prato = new T.Mesh(new T.CylinderGeometry(2.7, 2.75, 0.32, 96), new T.MeshPhysicalMaterial({ color: '#0E0E10', roughness: 0.22, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.15 })); prato.position.y = 0.16; prato.receiveShadow = prato.castShadow = true; scene.add(prato);
    const borda = new T.Mesh(new T.TorusGeometry(2.73, 0.018, 8, 160), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.6, 1.7) })); borda.rotation.x = Math.PI / 2; borda.position.y = 0.32; scene.add(borda);
    const halo = new T.Mesh(new T.CircleGeometry(5, 64), new T.MeshBasicMaterial({ map: dot, color: '#8FA0C0', transparent: true, opacity: 0.18, blending: T.AdditiveBlending, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.01; scene.add(halo);
    const tecido = cv(1024, 512, (g, w, h) => { g.fillStyle = '#2C2D32'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 11) for (let x = (y / 11) % 2 ? 5.5 : 0; x < w; x += 11) { g.fillStyle = '#111215'; g.beginPath(); g.arc(x, y, 3.1, 0, 7); g.fill(); } });
    const tm = tex(tecido); tm.wrapS = T.RepeatWrapping; const bump = new T.CanvasTexture(tecido); bump.wrapS = T.RepeatWrapping;
    const cx = new T.Group(); cx.position.y = 0.32; scene.add(cx);
    const base = new T.Mesh(new T.CylinderGeometry(1.06, 1.1, 0.16, 96), new T.MeshStandardMaterial({ color: '#151518', roughness: 0.7 })); base.position.y = 0.08; cx.add(base);
    const corpo = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, 2.9, 128, 1, true), new T.MeshStandardMaterial({ map: tm, bumpMap: bump, bumpScale: 2.2, roughness: 0.92, side: T.DoubleSide })); corpo.position.y = 1.61; corpo.castShadow = true; cx.add(corpo);
    const aro = m => new T.MeshStandardMaterial({ color: m, roughness: 0.26, metalness: 0.95 });
    const anel1 = new T.Mesh(new T.CylinderGeometry(1.14, 1.14, 0.08, 128), aro('#4A4B52')); anel1.position.y = 0.2; cx.add(anel1);
    const tampa = new T.Mesh(new T.CylinderGeometry(1.1, 1.15, 0.2, 128), aro('#3B3C42')); tampa.position.y = 3.15; cx.add(tampa);
    const topo = new T.Mesh(new T.CylinderGeometry(0.96, 0.96, 0.03, 96), new T.MeshStandardMaterial({ color: '#141416', roughness: 0.35, metalness: 0.3 })); topo.position.y = 3.26; cx.add(topo);
    const luz = new T.Mesh(new T.TorusGeometry(0.8, 0.028, 12, 128), new T.MeshBasicMaterial({ color: new T.Color(0.4, 1.5, 2.4) })); luz.rotation.x = Math.PI / 2; luz.position.y = 3.28; cx.add(luz);
    for (let i = -1; i <= 1; i++) { const b = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.05, 24), aro('#6B6C74')); b.position.set(i * 0.26, 3.29, 0.45); cx.add(b); }
    const tag = new T.Mesh(new T.PlaneGeometry(0.62, 0.15), new T.MeshBasicMaterial({ map: tex(cv(256, 64, (g) => { g.fillStyle = '#C9CAD1'; g.font = '600 40px Inter'; g.textAlign = 'center'; try { g.letterSpacing = '10px'; } catch (e) {} g.fillText('LUMI', 132, 46); })), transparent: true }));
    const tg = new T.Group(); tag.position.set(0, 0.9, 1.125); tg.add(tag); cx.add(tg);
    const key = new T.SpotLight('#FFFFFF', 160, 40, 0.42, 0.9, 1.4); key.position.set(3, 9, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; scene.add(key);
    const rim = new T.DirectionalLight('#9CC4FF', 2.6); rim.position.set(-6, 4, -6); scene.add(rim); const rim2 = new T.DirectionalLight('#FFD2A8', 1.2); rim2.position.set(6, 3, -4); scene.add(rim2); scene.add(new T.AmbientLight('#FFFFFF', 0.08));
    return { scene, camera, bloom: [0.3, 0.35, 0.85],
      update(t, asp) { cx.rotation.y = t * 0.85; prato.rotation.y = t * 0.85; const on = EO(P(t, 0.4, 1.0)); luz.material.color.setRGB(0.25 * on + 0.05, 0.95 * on + 0.05, 1.5 * on + 0.05);
        const d = dist(camera, 5.4, asp) * (1.1 - 0.1 * EO(P(t, 0, 2.6))); const a = -0.15 + t * 0.04; camera.position.set(Math.sin(a) * d, 2.4 + d * 0.06, Math.cos(a) * d); camera.lookAt(0, 1.45, 0); },
      overlay(ctx, t, W, H, k) {
        ctx.globalAlpha = EO(P(t, 0.2, 0.7)); tx(ctx, 'Lumi S1', W / 2, 190 * k, F.in(600, 72 * k), '#F4F4F6', 'center'); tx(ctx, 'som 360° em qualquer lugar', W / 2, 236 * k, F.in(400, 24 * k), '#8D8F98', 'center'); ctx.globalAlpha = 1;
        const it = [[V(1.12, 2.6, 0), 'IP67', 'à prova d’água', 1, 1.0], [V(-0.9, 3.4, 0), '360°', 'som envolvente', -1, 1.35], [V(1.12, 0.9, 0), '40 h', 'de bateria', 1, 1.7]];
        it.forEach(([v, a1, a2, sd, at]) => { const p = EO(P(t, at, at + 0.45)); if (p <= 0) return; const [x, y] = proj(v, camera, W, H); const lx = sd > 0 ? W - 70 * k : 70 * k; ctx.save(); ctx.globalAlpha = p; ctx.strokeStyle = 'rgba(240,240,245,0.75)'; ctx.fillStyle = '#FFF'; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.arc(x, y, 5 * k, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); const ex2 = x + (lx - x) * p; ctx.lineTo(ex2, y); ctx.stroke();
          tx(ctx, a1, lx, y - 14 * k, F.in(600, 34 * k), '#FFFFFF', sd > 0 ? 'right' : 'left'); tx(ctx, a2, lx, y + 22 * k, F.in(400, 20 * k), '#9A9CA6', sd > 0 ? 'right' : 'left'); ctx.restore(); });
      } };
  });

  // =====================================================================
  // 6. WHATSAPP 3D — celular flutuando com conversa ao vivo na tela
  registrar('g_whats', 'WhatsApp 3D', 'Atendimento e prova social', () => {
    const scene = cena(fundoV([[0, '#0F3A2B'], [0.6, '#07221A'], [1, '#030D09']])); const camera = new T.PerspectiveCamera(32, 9 / 16, 0.1, 200);
    const tela = document.createElement('canvas'); tela.width = 600; tela.height = 1290; const telaT = tex(tela);
    const fone = new T.Group(); scene.add(fone);
    const corpo = new T.Mesh(new T.RoundedBoxGeometry(3.12, 6.46, 0.34, 8, 0.48), new T.MeshPhysicalMaterial({ color: '#26272C', metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 })); fone.add(corpo);
    const vidro = new T.Mesh(new T.PlaneGeometry(2.92, 6.26), new T.MeshBasicMaterial({ map: telaT, toneMapped: false })); vidro.position.z = 0.172; fone.add(vidro);
    const sombra = new T.Mesh(new T.PlaneGeometry(6, 2.2), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = -4.4; scene.add(sombra);
    scene.add(new T.AmbientLight('#FFFFFF', 0.3)); const k1 = new T.DirectionalLight('#FFFFFF', 2.2); k1.position.set(4, 6, 6); scene.add(k1); const k2 = new T.DirectionalLight('#5BE38F', 3); k2.position.set(-6, 2, -3); scene.add(k2);
    // cartão flutuante
    const card = cv(560, 170, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); g.fillStyle = '#25D366'; g.beginPath(); g.arc(85, 85, 46, 0, 7); g.fill(); g.fillStyle = '#FFF'; g.font = '700 46px Inter'; g.textAlign = 'center'; g.fillText('✓', 85, 101); g.textAlign = 'left'; g.fillStyle = '#0B1F17'; g.font = '800 50px Inter'; g.fillText('+38', 160, 78); g.fillStyle = '#5B6B63'; g.font = '500 30px Inter'; g.fillText('agendamentos hoje', 160, 122); });
    const cardM = new T.Mesh(new T.PlaneGeometry(2.8, 0.85), new T.MeshBasicMaterial({ map: tex(card), transparent: true, toneMapped: false })); scene.add(cardM);
    const bolha = new T.Group(); const bs = new T.Mesh(new T.SphereGeometry(0.55, 48, 24), new T.MeshPhysicalMaterial({ color: '#25D366', roughness: 0.25, clearcoat: 1 })); const bc = new T.Mesh(new T.ConeGeometry(0.2, 0.4, 24), bs.material); bc.position.set(-0.38, -0.42, 0); bc.rotation.z = -0.9; bolha.add(bs, bc); scene.add(bolha);
    const coracao = new T.Mesh(new T.SphereGeometry(0.32, 32, 16), new T.MeshPhysicalMaterial({ color: '#FF5A7A', roughness: 0.3, clearcoat: 1 })); scene.add(coracao);
    const r = rnd(5); const pt = new Float32Array(160 * 3); for (let i = 0; i < 160; i++) { pt[i * 3] = (r() - 0.5) * 12; pt[i * 3 + 1] = (r() - 0.5) * 16; pt[i * 3 + 2] = -2 - r() * 6; } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pt, 3)); const pts = new T.Points(pg, new T.PointsMaterial({ size: 0.09, map: dot, color: '#7CF0AE', transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending })); scene.add(pts);
    function chat(t) { const g = tela.getContext('2d'), w = 600, h = 1290; g.reset(); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 82); g.clip();
      g.fillStyle = '#EFE7DE'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,100,80,0.06)'; for (let y = 180; y < h; y += 46) for (let x = (y / 46) % 2 ? 23 : 0; x < w; x += 46) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      g.fillStyle = '#008069'; g.fillRect(0, 0, w, 190); g.fillStyle = '#000'; g.beginPath(); g.roundRect(w / 2 - 70, 22, 140, 40, 20); g.fill(); g.fillStyle = '#FFF'; g.font = '600 26px Inter'; g.fillText('9:41', 46, 52);
      g.fillStyle = '#D9F2E8'; g.beginPath(); g.arc(98, 130, 34, 0, 7); g.fill(); g.fillStyle = '#008069'; g.font = '700 30px Inter'; g.textAlign = 'center'; g.fillText('CS', 98, 141); g.textAlign = 'left'; g.fillStyle = '#FFF'; g.font = '700 32px Inter'; g.fillText('Clínica Sorriso', 148, 124); g.font = '400 23px Inter'; g.fillStyle = '#CDEDE3'; g.fillText(t > 1.55 && t < 1.95 ? 'digitando…' : 'online', 148, 156); g.fillStyle = '#FFF'; g.fillText('← ', 22, 140);
      const msgs = [['in', 'Oi! Tem horário amanhã?', 0.25, '10:02'], ['out', 'Temos 10h ou 15h 😊', 0.7, '10:02'], ['in', '15h, por favor!', 1.15, '10:03'], ['out', 'Agendado: amanhã, 15h ✓', 1.95, '10:03']];
      let y = 230; g.font = '500 33px Inter';
      msgs.forEach(([kd, s, at, hr]) => { const p = BK(P(t, at, at + 0.3)); const tw = g.measureText(s).width; const bw = tw + 120, bh = 82; const x = kd === 'in' ? 26 : w - 26 - bw; if (p > 0) { g.save(); g.translate(x + (kd === 'in' ? 0 : bw), y + bh); g.scale(p, p); g.translate(-(kd === 'in' ? 0 : bw), -bh); g.fillStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.roundRect(0, 3, bw, bh, 22); g.fill(); g.fillStyle = kd === 'in' ? '#FFFFFF' : '#D9FDD3'; g.beginPath(); g.roundRect(0, 0, bw, bh, 22); g.fill(); g.fillStyle = '#111B21'; g.font = '500 33px Inter'; g.fillText(s, 22, 50); g.fillStyle = '#667781'; g.font = '400 18px Inter'; g.fillText(hr, bw - (kd === 'in' ? 66 : 92), 64); if (kd === 'out') { g.fillStyle = '#53BDEB'; g.font = '700 20px Inter'; g.fillText('✓✓', bw - 40, 64); } g.restore(); } y += bh + 22; });
      if (t > 1.55 && t < 1.95) { g.fillStyle = '#FFF'; g.beginPath(); g.roundRect(26, y - 98 + 98, 110, 62, 22); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + 0.4 * (Math.floor(t * 9 + i) % 2)})`; g.beginPath(); g.arc(58 + i * 24, y + 31, 7, 0, 7); g.fill(); } }
      const cp = BK(P(t, 2.35, 2.7)); if (cp > 0) { const cy = y + 10; g.save(); g.translate(w / 2, cy + 70); g.scale(cp, cp); g.fillStyle = '#FFF'; g.shadowColor = 'rgba(0,0,0,0.15)'; g.shadowBlur = 20; g.beginPath(); g.roundRect(-250, -70, 500, 140, 28); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#25D366'; g.beginPath(); g.arc(-180, 0, 38, 0, 7); g.fill(); g.fillStyle = '#FFF'; g.font = '700 38px Inter'; g.textAlign = 'center'; g.fillText('✓', -180, 13); g.textAlign = 'left'; g.fillStyle = '#111B21'; g.font = '700 32px Inter'; g.fillText('Consulta confirmada', -122, -6); g.fillStyle = '#667781'; g.font = '400 24px Inter'; g.fillText('lembrete 1h antes', -122, 32); g.restore(); }
      g.fillStyle = '#F0F2F5'; g.fillRect(0, h - 120, w, 120); g.fillStyle = '#FFF'; g.beginPath(); g.roundRect(24, h - 102, w - 130, 66, 33); g.fill(); g.fillStyle = '#8696A0'; g.font = '400 26px Inter'; g.fillText('Mensagem', 60, h - 60); g.fillStyle = '#00A884'; g.beginPath(); g.arc(w - 60, h - 69, 33, 0, 7); g.fill();
      g.restore(); telaT.needsUpdate = true; }
    return { scene, camera, bloom: [0.2, 0.4, 1.0],
      update(t, asp) { chat(t); const e = EO(P(t, 0, 0.8)); fone.position.set(0, -1.5 * (1 - e) + 0.12 * Math.sin(t * 1.6), 0); fone.rotation.set(0.1 + 0.03 * Math.sin(t), -0.38 + 0.12 * Math.sin(t * 0.7) + (1 - e) * 0.5, 0.04);
        const ce = BK(P(t, 2.0, 2.45)); cardM.position.set(1.6, 2.3 + 0.08 * Math.sin(t * 2), 1.6); cardM.scale.setScalar(Math.max(0.001, ce)); cardM.rotation.y = -0.25;
        bolha.position.set(-2.0, -2.2 + 0.15 * Math.sin(t * 1.8 + 1), 1.2); bolha.scale.setScalar(Math.max(0.001, BK(P(t, 0.5, 0.9)))); coracao.position.set(2.1, -1.4 + 0.15 * Math.sin(t * 2.2), 0.8); coracao.scale.setScalar(Math.max(0.001, BK(P(t, 1.2, 1.5))));
        sombra.material.opacity = 0.8; pts.position.y = (t * 0.3) % 2;
        const d = dist(camera, 6.6, asp); camera.position.set(0, 0.6, d); camera.lookAt(0, -0.1, 0); },
      overlay(ctx, t, W, H, k) { ctx.globalAlpha = EO(P(t, 0.1, 0.6)); tx(ctx, 'Atende sozinho,', W / 2, 150 * k, F.in(800, 56 * k), '#FFFFFF', 'center'); tx(ctx, 'até de madrugada.', W / 2, 214 * k, F.ser(62 * k), '#6FF0A4', 'center'); ctx.globalAlpha = 1; }
    };
  });
  // =====================================================================
  // 7. EXPLOSÃO 3D — teclado mecânico desmontado em camadas
  registrar('g_explode', 'Explosão 3D', 'Mostrar o produto por dentro', () => {
    const scene = cena(fundoV([[0, '#17171B'], [0.5, '#0D0D10'], [1, '#060607']])); scene.environmentIntensity = 0.8; const camera = new T.PerspectiveCamera(30, 9 / 16, 0.1, 300);
    const kb = new T.Group(); kb.rotation.y = -0.85; scene.add(kb);
    const COLS = 15, ROWS = 5, U = 1.0; const W0 = COLS * U, D0 = ROWS * U;
    const cam = (y, o) => { const g = new T.Group(); g.position.y = y; g.userData.y0 = y; g.userData.ord = o; kb.add(g); return g; };
    const L0 = cam(0, 0), L1 = cam(0.55, 1), L2 = cam(0.85, 2), L3 = cam(1.05, 3), L4 = cam(1.3, 4), L5 = cam(1.75, 5);
    const caixa = new T.Mesh(new T.RoundedBoxGeometry(W0 + 1.0, 0.8, D0 + 1.0, 4, 0.28), new T.MeshStandardMaterial({ color: '#9A9DA4', metalness: 0.92, roughness: 0.32 })); caixa.position.y = 0.4; L0.add(caixa);
    const fundoI = new T.Mesh(new T.BoxGeometry(W0 + 0.2, 0.05, D0 + 0.2), new T.MeshStandardMaterial({ color: '#4A4C52', metalness: 0.8, roughness: 0.5 })); fundoI.position.y = 0.81; L0.add(fundoI);
    const bat = new T.Mesh(new T.RoundedBoxGeometry(5.2, 0.32, 2.4, 3, 0.1), new T.MeshStandardMaterial({ color: '#2448C9', metalness: 0.3, roughness: 0.35 })); L1.add(bat); const bl = new T.Mesh(new T.PlaneGeometry(2.4, 0.9), new T.MeshBasicMaterial({ map: tex(cv(256, 96, (g) => { g.fillStyle = '#DDE5FF'; g.font = '700 34px Inter'; g.fillText('4000 mAh', 18, 46); g.font = '500 22px Inter'; g.fillText('Li-Po · 3.7V', 18, 78); })), transparent: true })); bl.rotation.x = -Math.PI / 2; bl.position.y = 0.17; L1.add(bl);
    const pcbC = cv(1024, 360, (g, w, h) => { g.fillStyle = '#0E5E36'; g.fillRect(0, 0, w, h); g.strokeStyle = '#C8A64A'; g.lineWidth = 2; const r = rnd(8); for (let i = 0; i < 70; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (r() < 0.5) x += (r() - 0.5) * 220; else y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 75; i++) { g.fillStyle = '#E8D58A'; const x = 34 + (i % 15) * 68, y = 36 + Math.floor(i / 15) * 72; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#0E5E36'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
    const pcb = new T.Mesh(new T.BoxGeometry(W0 + 0.2, 0.1, D0 + 0.2), [0, 0, 1, 0, 0, 0].map(i => i ? new T.MeshStandardMaterial({ map: tex(pcbC), roughness: 0.5, metalness: 0.2 }) : new T.MeshStandardMaterial({ color: '#0A4A2A', roughness: 0.6 }))); L2.add(pcb);
    for (let i = 0; i < 3; i++) { const ch = new T.Mesh(new T.BoxGeometry(0.9, 0.12, 0.9), new T.MeshStandardMaterial({ color: '#111', roughness: 0.4 })); ch.position.set(-5 + i * 4.2, 0.1, 1.9); L2.add(ch); }
    const placa = new T.Mesh(new T.BoxGeometry(W0 + 0.1, 0.08, D0 + 0.1), new T.MeshStandardMaterial({ color: '#2B2D33', metalness: 0.9, roughness: 0.35 })); L3.add(placa);
    const pos = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { if (j === 4 && i > 3 && i < 10) { if (i === 4) pos.push([(-W0 / 2 + U * 7), j, 6]); continue; } pos.push([-W0 / 2 + U * (i + 0.5), j, 1]); }
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3();
    const sw = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.4, 0.62), new T.MeshStandardMaterial({ color: '#1A1A1C', roughness: 0.4 }), pos.length); const st = new T.InstancedMesh(new T.BoxGeometry(0.2, 0.22, 0.2), new T.MeshStandardMaterial({ color: '#E3233B', roughness: 0.4 }), pos.length);
    const kc = new T.InstancedMesh(new T.RoundedBoxGeometry(0.9, 0.45, 0.9, 3, 0.12), new T.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55 }), pos.length); const cA = new T.Color('#ECEAE4'), cB = new T.Color('#8C8F97'), cC = new T.Color('#FF7A1A');
    pos.forEach(([x, j, w], n) => { const z = -D0 / 2 + U * (j + 0.5); m4.compose(ps.set(x, 0.2, z), q, sc.set(1, 1, 1)); sw.setMatrixAt(n, m4); m4.compose(ps.set(x, 0.5, z), q, sc.set(1, 1, 1)); st.setMatrixAt(n, m4); m4.compose(ps.set(x, 0, z), q, sc.set(w === 6 ? 6.6 : 1, 1, 1)); kc.setMatrixAt(n, m4);
      const borda = x < -W0 / 2 + 1.5 || x > W0 / 2 - 1.5 || j === 4; kc.setColorAt(n, (n === 14 || n === 0) ? cC : borda ? cB : cA); });
    L4.add(sw, st); L5.add(kc);
    scene.add(new T.AmbientLight('#FFFFFF', 0.15)); const k1 = new T.DirectionalLight('#FFFFFF', 1.7); k1.position.set(-6, 12, 8); scene.add(k1); const k2 = new T.DirectionalLight('#9EC2FF', 1.4); k2.position.set(8, 4, -8); scene.add(k2);
    const camadas = [L0, L1, L2, L3, L4, L5]; const nomes = ['Base em alumínio', 'Bateria 4000 mAh', 'PCB hot-swap', 'Placa de aço', 'Switches lineares', 'Teclas PBT']; let ex = 0;
    return { scene, camera, bloom: [0.25, 0.3, 0.9], exposure: 0.85,
      update(t, asp) { ex = EIO(P(t, 0.25, 1.5)); camadas.forEach(g => { g.position.y = g.userData.y0 + g.userData.ord * 1.55 * ex; }); kb.rotation.y = -0.85 + t * 0.06;
        const d = dist(camera, 16.5, asp); camera.position.set(-d * 0.18, 4 + d * 0.68, d * 0.72); camera.lookAt(0, 6.2 * ex + 1.8, 0); camera.setViewOffset(900, 900 / asp, 0, -0.07 * 900 / asp, 900, 900 / asp); },
      overlay(ctx, t, W, H, k) {
        ctx.globalAlpha = EO(P(t, 0.1, 0.6)); tx(ctx, 'POR DENTRO DO', W / 2, 140 * k, F.mono(20 * k), '#8E9099', 'center', 6 * k); tx(ctx, 'Teclado K1', W / 2, 205 * k, F.in(600, 58 * k), '#F2F2F4', 'center'); ctx.globalAlpha = 1;
        let yMin = 1e9; [...camadas].reverse().forEach((g, ii) => { const i = 5 - ii; const v = g.localToWorld(V(-W0 / 2 - 0.3, 0.2, D0 / 2)); let [x, y] = proj(v, camera, W, H); y = Math.max(y, ii === 0 ? y : yMin + 46 * k); yMin = y; const a = EO(P(t, 1.1 + i * 0.12, 1.5 + i * 0.12)); if (a <= 0) return; const lx = 46 * k; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(230,230,236,0.6)'; ctx.fillStyle = '#FFF'; ctx.lineWidth = 1.3 * k; ctx.beginPath(); ctx.arc(x, y, 4 * k, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (lx + 250 * k - x) * a, y); ctx.stroke(); ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 10 * k; tx(ctx, nomes[i], lx, y - 10 * k, F.in(600, 23 * k), '#FFFFFF', 'left'); ctx.restore(); });
      } };
  });

  // =====================================================================
  // 8. ICEBERG — ponta acima da água, a maior parte escondida embaixo
  registrar('g_iceberg', 'Iceberg 3D', 'Bastidores e autoridade', () => {
    const scene = cena(fundoV([[0, '#E2EFF8'], [0.6, '#FFFFFF'], [1, '#FFFFFF']])); scene.environmentIntensity = 0.5; const camera = new T.PerspectiveCamera(9, 9 / 16, 1, 1200);
    // volume do oceano: gradiente claro na superfície, azul profundo embaixo
    const fundoMar = new T.Mesh(new T.PlaneGeometry(600, 300), new T.MeshBasicMaterial({ map: grad([[0, '#6DB6E2'], [0.05, '#3F8DCB'], [0.12, '#26679F'], [0.25, '#16477F'], [1, '#0A2A55']], 4, 1024) })); fundoMar.position.set(0, -150, -60); scene.add(fundoMar);
    const tinta = new T.Mesh(new T.PlaneGeometry(600, 200), new T.MeshBasicMaterial({ map: grad([[0, '#7FC0E6'], [0.12, '#3F8DCB'], [1, '#174E8C']]), transparent: true, opacity: 0.5, depthWrite: false })); tinta.position.set(0, -100, 12); tinta.renderOrder = 6; scene.add(tinta);
    // gelo: pico alto e afiado + massa submersa grande
    function gelo(raio, alt, sinal, semente) { const g = new T.IcosahedronGeometry(1, 1); const p = g.attributes.position; const r = rnd(semente); const mapa = {};
      for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!mapa[k]) mapa[k] = [0.82 + r() * 0.3, (r() - 0.5) * 0.25]; const [f, dx] = mapa[k]; let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (sinal > 0) { const h = Math.max(0, (y + 0.15) / 1.15); const afina = Math.pow(1 - h, 1.25); p.setXYZ(i, (x * afina + dx * 0.25 * afina) * raio * f, h * alt, z * afina * raio * f * 0.85); }
        else { const h = Math.min(0, (y - 0.25) / 1.25); const larg = Math.sin(Math.acos(Math.max(-1, Math.min(1, -h * 0.98 - 0.02)))) ; p.setXYZ(i, x * raio * f * (0.55 + 0.45 * larg) + dx, h * alt, z * raio * f * 0.85 * (0.55 + 0.45 * larg)); } }
      g.computeVertexNormals(); return g; }
    const pico = new T.Mesh(gelo(2.6, 6.2, 1, 7), new T.MeshStandardMaterial({ color: '#DCEAF3', roughness: 0.5, flatShading: true })); pico.position.x = 0.6; scene.add(pico);
    const massaG = gelo(7.2, 15, -1, 9); const massa = new T.Mesh(massaG, new T.MeshStandardMaterial({ color: '#D2ECFA', roughness: 0.35, flatShading: true, transparent: true, opacity: 0.94, depthWrite: true, emissive: '#5DA8D8', emissiveIntensity: 0.12 })); scene.add(massa);
    // superfície da água (vista quase de lado), com linha branca brilhante
    const ag = new T.PlaneGeometry(180, 180, 80, 80); ag.rotateX(-Math.PI / 2); const ag0 = ag.attributes.position.array.slice();
    const agua = new T.Mesh(ag, new T.MeshStandardMaterial({ color: '#A9DAF2', transparent: true, opacity: 0.6, roughness: 0.2, side: T.DoubleSide, depthWrite: false })); agua.renderOrder = 5; agua.visible = false; const brilho = new T.Mesh(new T.PlaneGeometry(600, 0.09), new T.MeshBasicMaterial({ color: '#FFFFFF' })); brilho.position.set(0, 0.02, 12.1); brilho.renderOrder = 7; scene.add(brilho);
    scene.add(new T.HemisphereLight('#FFFFFF', '#6FB2E0', 1.25)); const sol = new T.DirectionalLight('#FFFFFF', 1.8); sol.position.set(-10, 16, 12); scene.add(sol);
    // contornos: corte do iceberg em cada profundidade (raycast), + traço tracejado até a borda
    const ray = new T.Raycaster(); massa.updateMatrixWorld(); const mm = new T.Mesh(massaG, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    function contorno(y) { const pts = []; for (let a = 0; a <= 96; a++) { const th = a / 96 * Math.PI * 2; const dir = V(Math.cos(th), 0, Math.sin(th)); ray.set(V(0, y, 0).addScaledVector(dir, 40), dir.clone().negate()); const h = ray.intersectObject(mm); const p = h.length ? h[0].point : V(0, y, 0); pts.push(p.clone().addScaledVector(dir, 0.06)); } return pts; }
    const NIV = [-0.02, -5.2, -10.2]; const linhas = [];
    NIV.forEach((y, i) => { const pts = contorno(y); const l = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, i === 0 ? 0.07 : 0.055, 6, true), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.92 })); scene.add(l); linhas.push(l);
      if (i > 0) { let esq = pts[0]; pts.forEach(p => { if (p.x < esq.x) esq = p; }); const d = new T.Line(new T.BufferGeometry().setFromPoints([V(esq.x, y, esq.z), V(-60, y, esq.z)]), new T.LineDashedMaterial({ color: '#FFFFFF', dashSize: 0.7, gapSize: 0.6, transparent: true, opacity: 0.8 })); d.computeLineDistances(); scene.add(d); linhas.push(d); } });
    const r = rnd(12); const bb = new Float32Array(160 * 3); for (let i = 0; i < 160; i++) { bb[i * 3] = (r() - 0.5) * 30; bb[i * 3 + 1] = -1 - r() * 20; bb[i * 3 + 2] = 4 + r() * 10; } const bgm = new T.BufferGeometry(); bgm.setAttribute('position', new T.BufferAttribute(bb, 3)); const bol = new T.Points(bgm, new T.PointsMaterial({ size: 0.1, map: dot, color: '#FFFFFF', transparent: true, opacity: 0.5, depthWrite: false })); scene.add(bol);
    return { scene, camera, semTom: true, exposure: 1,
      update(t, asp) { const p = agua.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = ag0[i * 3], z = ag0[i * 3 + 2]; p.setY(i, Math.sin(x * 0.3 + t * 1.4) * 0.06 + Math.cos(z * 0.35 + t * 1.1) * 0.05); } p.needsUpdate = true;
        bol.position.y = (t * 0.7) % 4;
        const e = EIO(P(t, 0.15, 2.7)); const ty = lerp(1.5, -8.5, e); const d = dist(camera, lerp(17, 21, e), asp); camera.position.set(0, ty + d * 0.05, d); camera.lookAt(0, ty, 0); },
      overlay(ctx, t, W, H, k) {
        [['O resultado', V(4.2, 4.2, 0), 0.25], ['Tentativas que deram errado', V(0, -2.6, 7), 0.75], ['Madrugadas', V(0, -7.7, 7), 1.35], ['O sistema', V(0, -12.4, 6), 1.9]].forEach(([s, v, at]) => { const [x, y] = proj(v, camera, W, H); if (y < -40 || y > H + 40) return; pill(ctx, s, x, y, k * 1.25, EO(P(t, at, at + 0.4))); });
      } };
  });

  // =====================================================================
  // 9. GLOBO COM ROTAS — pontos dos continentes e arcos saindo de São Paulo
  registrar('g_globo', 'Globo com rotas 3D', 'Exportação, alcance e expansão', () => {
    const scene = cena(new T.Color('#02050C')); const camera = new T.PerspectiveCamera(34, 9 / 16, 0.1, 300); const RG = 5;
    const globo = new T.Group(); globo.rotation.set(0.42, 0, 0); scene.add(globo); const gir = new T.Group(); globo.add(gir);
    const ll = (lat, lon, r = RG) => { const f = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180; return V(-r * Math.sin(f) * Math.cos(th), r * Math.cos(f), r * Math.sin(f) * Math.sin(th)); };
    gir.add(new T.Mesh(new T.SphereGeometry(RG * 0.995, 96, 64), new T.MeshStandardMaterial({ color: '#030913', roughness: 0.9, emissive: '#020814', emissiveIntensity: 0.5 })));
    const lp = typeof LAND_PTS !== 'undefined' ? LAND_PTS : []; const pp = new Float32Array(lp.length / 2 * 3); for (let i = 0; i < lp.length / 2; i++) { const v = ll(lp[i * 2 + 1], lp[i * 2], RG * 1.003); pp[i * 3] = v.x; pp[i * 3 + 1] = v.y; pp[i * 3 + 2] = v.z; } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    gir.add(new T.Points(pg, new T.PointsMaterial({ size: 0.12, map: dot, color: new T.Color(0.7, 1.1, 1.8), transparent: true, opacity: 1, depthWrite: false })));
    const atm = new T.Mesh(new T.SphereGeometry(RG * 1.18, 64, 32), new T.ShaderMaterial({ transparent: true, side: T.BackSide, depthWrite: false, blending: T.AdditiveBlending, uniforms: {}, vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ', fragmentShader: 'varying vec3 n; void main(){ float i = pow(max(0.0, 0.7 + dot(n, vec3(0,0,1.0))), 2.0); gl_FragColor = vec4(0.25,0.55,1.0,1.0)*i*0.6; }' })); scene.add(atm);
    const SP = [-23.5, -46.6]; const dest = [[38.7, -9.1, 'Lisboa'], [25.8, -80.2], [40.7, -74.0, 'Nova York'], [6.5, 3.4], [50.1, 8.7], [19.4, -99.1], [-33.4, -70.6], [-26.2, 28.0], [40.4, -3.7], [25.2, 55.3, 'Dubai'], [4.7, -74.1], [51.5, -0.1]];
    const arcos = dest.map(([la, lo, nome], i) => { const a = ll(SP[0], SP[1]), b = ll(la, lo); const m = a.clone().add(b).multiplyScalar(0.5); const h = 1 + 0.22 * a.distanceTo(b) / RG; m.normalize().multiplyScalar(RG * h); const c = new T.QuadraticBezierCurve3(a, m, b);
      const tu = new T.Mesh(new T.TubeGeometry(c, 80, 0.028, 6, false), new T.MeshBasicMaterial({ color: new T.Color(1.7, 0.75, 0.16) })); gir.add(tu); const pt = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(2, 1.07, 0.33) })); pt.position.copy(b); gir.add(pt);
      const an = new T.Mesh(new T.RingGeometry(0.1, 0.16, 32), new T.MeshBasicMaterial({ color: '#FFB25C', transparent: true, side: T.DoubleSide, depthWrite: false })); an.position.copy(b.clone().multiplyScalar(1.004)); an.lookAt(b.clone().multiplyScalar(2)); gir.add(an); return { tu, pt, an, at: 0.35 + i * 0.13, nome, b }; });
    const sp = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(1.8, 1.8, 1.8) })); sp.position.copy(ll(SP[0], SP[1])); gir.add(sp);
    const r = rnd(2); const st = new Float32Array(700 * 3); for (let i = 0; i < 700; i++) { const v = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(80 + r() * 40); st[i * 3] = v.x; st[i * 3 + 1] = v.y; st[i * 3 + 2] = v.z; } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(st, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ size: 0.35, map: dot, color: '#AFC8FF', transparent: true, opacity: 0.6, depthWrite: false })));
    scene.add(new T.AmbientLight('#FFFFFF', 0.4)); const l = new T.DirectionalLight('#8DB4FF', 1.2); l.position.set(-6, 4, 8); scene.add(l);
    let feitos = 0;
    return { scene, camera, bloom: [0.4, 0.35, 0.6],
      update(t, asp) { gir.rotation.y = -1.25 + t * 0.06; feitos = 0; arcos.forEach(a => { const p = EIO(P(t, a.at, a.at + 0.7)); a.tu.geometry.setDrawRange(0, Math.floor(p * 80) * 6 * 6); a.tu.visible = p > 0; a.pt.visible = p >= 1; const w = ((t - a.at - 0.7) * 1.2) % 1; a.an.visible = p >= 1; if (p >= 1) { a.an.scale.setScalar(1 + w * 2.5); a.an.material.opacity = 1 - w; feitos++; } });
        const d = dist(camera, RG * 2.5, asp); camera.position.set(0, -1.2, d); camera.lookAt(0, -0.6, 0); },
      overlay(ctx, t, W, H, k) { ctx.globalAlpha = EO(P(t, 0.1, 0.5)); tx(ctx, 'PEDIDOS EXPORTADOS', W / 2, 150 * k, F.mono(20 * k), '#8FB0D8', 'center', 6 * k); const n = Math.round(lerp(0, 38, EO(P(t, 0.35, 2.3)))); ctx.font = F.in(600, 104 * k); const w1 = ctx.measureText(String(n)).width; ctx.font = F.in(500, 36 * k); const w2 = ctx.measureText(' países').width; const x0 = W / 2 - (w1 + w2) / 2; tx(ctx, String(n), x0, 262 * k, F.in(600, 104 * k), '#FFFFFF'); tx(ctx, ' países', x0 + w1, 262 * k, F.in(500, 36 * k), '#C9D8EE'); ctx.globalAlpha = 1;
        const s = sp.getWorldPosition(V(0, 0, 0)); const [x, y] = proj(s, camera, W, H); ctx.save(); ctx.globalAlpha = EO(P(t, 0.3, 0.7)); tx(ctx, 'São Paulo', x - 14 * k, y + 8 * k, F.in(600, 22 * k), '#FFFFFF', 'right'); ctx.restore();
        arcos.forEach(a => { if (!a.nome) return; const p = EO(P(t, a.at + 0.7, a.at + 1.0)); if (p <= 0) return; const [x2, y2, z2] = proj(a.pt.getWorldPosition(V(0, 0, 0)), camera, W, H); ctx.save(); ctx.globalAlpha = p; tx(ctx, a.nome, x2 + 12 * k, y2 - 8 * k, F.in(500, 19 * k), '#FFD3A0'); ctx.restore(); }); }
    };
  });

  // =====================================================================
  // 10. MUNDO MÁGICO — cristal brilhante sobre um portal, partículas e planetas
  registrar('g_magico', 'Mundo mágico 3D', 'Lançamentos e público jovem', () => {
    const scene = cena(fundoV([[0, '#12072E'], [0.45, '#3A1477'], [0.75, '#5B1E8F'], [1, '#14062A']])); scene.environmentIntensity = 0.7; const camera = new T.PerspectiveCamera(36, 9 / 16, 0.1, 300);
    const cr = new T.Group(); scene.add(cr);
    const cg = new T.OctahedronGeometry(1, 0); cg.scale(1.35, 2.5, 1.35); const cm = new T.Mesh(cg, new T.MeshPhysicalMaterial({ color: '#FF7FD6', emissive: '#B0189A', emissiveIntensity: 0.3, roughness: 0.12, metalness: 0.15, clearcoat: 1, flatShading: true, iridescence: 1 })); cr.add(cm);
    cr.add(new T.LineSegments(new T.EdgesGeometry(cg), new T.LineBasicMaterial({ color: new T.Color(1.5, 1.0, 1.5), transparent: true, opacity: 0.8 })));
    const nucleo = new T.Mesh(new T.PlaneGeometry(4, 4), new T.MeshBasicMaterial({ map: dot, color: new T.Color(1.2, 0.8, 0.35), transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); cr.add(nucleo);
    const mini = [['#5CF2FF', 2.6, 0], ['#FFD45C', 2.9, 2.1], ['#9C7BFF', 2.4, 4.2]].map(([c, rr, f]) => { const m = new T.Mesh(new T.OctahedronGeometry(0.32, 0), new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.2, flatShading: true })); scene.add(m); return [m, rr, f]; });
    const portal = new T.Group(); portal.position.y = -3.4; scene.add(portal);
    const aro = new T.Mesh(new T.TorusGeometry(2.3, 0.07, 16, 120), new T.MeshBasicMaterial({ color: new T.Color(0.4, 1.5, 2.0) })); aro.rotation.x = Math.PI / 2; portal.add(aro);
    const disco = new T.Mesh(new T.CircleGeometry(2.3, 64), new T.MeshBasicMaterial({ map: dot, color: new T.Color(0.2, 0.65, 1.15), transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); disco.rotation.x = -Math.PI / 2; portal.add(disco);
    const ondas = [0, 1, 2].map(() => { const o = new T.Mesh(new T.TorusGeometry(2.3, 0.025, 8, 120), new T.MeshBasicMaterial({ color: new T.Color(0.33, 1.3, 1.8), transparent: true, depthWrite: false })); o.rotation.x = Math.PI / 2; portal.add(o); return o; });
    const plan = (c1, c2, rr, x, y, z, anel) => { const m = new T.Mesh(new T.SphereGeometry(rr, 48, 24), new T.MeshStandardMaterial({ map: tex(cv(256, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 16, 256, 16); } })), roughness: 0.6, emissive: c1, emissiveIntensity: 0.25 })); m.position.set(x, y, z); scene.add(m); if (anel) { const a = new T.Mesh(new T.TorusGeometry(rr * 1.6, rr * 0.08, 8, 64), new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.8, 0.5) })); a.rotation.x = 1.2; m.add(a); } return m; };
    const p1 = plan('#FF9A3C', '#FFC36B', 0.75, -2.6, 4.2, -3, true), p2 = plan('#2CD3C9', '#5BF0E0', 0.45, 2.7, -1.2, -1.5, false);
    const r = rnd(17); const N = 420; const sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, rr = 1.8 + r() * 6; sp[i * 3] = Math.cos(a) * rr; sp[i * 3 + 1] = (r() - 0.45) * 13; sp[i * 3 + 2] = Math.sin(a) * rr - 2; } const spg = new T.BufferGeometry(); spg.setAttribute('position', new T.BufferAttribute(sp, 3));
    const brilho = new T.Points(spg, new T.PointsMaterial({ size: 0.13, map: dot, color: new T.Color(1.2, 1.0, 1.45), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); scene.add(brilho);
    const k1 = new T.PointLight('#FF9BE8', 18, 20); k1.position.set(3, 3, 4); scene.add(k1); const k2 = new T.PointLight('#5CE8FF', 40, 20); k2.position.set(-3, -3, 3); scene.add(k2); scene.add(new T.AmbientLight('#8A6BFF', 0.5));
    return { scene, camera, bloom: [0.35, 0.4, 0.7], exposure: 0.9,
      update(t, asp) { const e = BK(P(t, 0.1, 0.8)); cr.scale.setScalar(Math.max(0.001, e)); cr.position.y = 0.4 + 0.25 * Math.sin(t * 1.8); cr.rotation.y = t * 0.9; nucleo.lookAt(camera.position);
        mini.forEach(([m, rr, f]) => { const a = f + t * 1.1; m.position.set(Math.cos(a) * rr, 0.4 + Math.sin(a * 1.3) * 0.8, Math.sin(a) * rr); m.rotation.set(t, t * 1.3, 0); m.scale.setScalar(Math.max(0.001, EO(P(t, 0.5, 0.9)))); });
        ondas.forEach((o, i) => { const w = (t * 0.6 + i / 3) % 1; o.position.y = w * 3.5; o.scale.setScalar(1 - w * 0.45); o.material.opacity = (1 - w) * 0.8; });
        brilho.rotation.y = t * 0.15; p1.rotation.y = t * 0.3; p2.rotation.y = -t * 0.4;
        const d = dist(camera, 8.2, asp); camera.position.set(Math.sin(t * 0.12) * 1.5, 0.8, d); camera.lookAt(0, 0.1, 0); },
      overlay(ctx, t, W, H, k) { ctx.globalAlpha = EO(P(t, 0.6, 1.1)); ctx.shadowColor = 'rgba(255,140,230,0.6)'; ctx.shadowBlur = 24 * k; tx(ctx, 'Sua ideia', W / 2, 165 * k, F.ser(70 * k), '#FFE9FB', 'center'); tx(ctx, 'ganha vida', W / 2, 240 * k, F.in(800, 64 * k), '#FFFFFF', 'center'); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
    };
  });
  const lerp = (a, b, x) => a + (b - a) * x;
})();
