// Efeitos da página: paralaxe, luz em suspensão, memórias entrando no baú, árvore que se desenha.
// Quem pede menos movimento no celular vê tudo parado e já no lugar.
(() => {
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = matchMedia("(pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (a, b, v) => { const t = limita((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  let vh = innerHeight, vw = innerWidth;

  // Quebra o texto em palavras, para aparecerem ou acenderem uma a uma
  const quebra = (el) => {
    const palavras = el.textContent.trim().split(/\s+/);
    el.innerHTML = palavras.map((p, i) => `<span class="p" style="--i:${i}">${p}</span>`).join(" ");
    return $$(".p", el);
  };
  const acende = $$("[data-acende]").map((el) => ({ el, palavras: [] }));
  const quebraTudo = () => {
    $$("[data-palavras]").forEach(quebra);
    acende.forEach((a) => { a.palavras = quebra(a.el); });
  };

  // O texto chega no idioma escolhido (comum.js); a cada troca, as palavras são quebradas de novo
  quebraTudo();
  document.addEventListener("idioma", quebraTudo);

  // Aparecer ao descer, com um pequeno atraso entre irmãos
  $$(".cabe-lista, .cuidado-lista, .instalar").forEach((lista) =>
    [...lista.children].forEach((filho, i) => filho.style.setProperty("--atraso", `${i * 0.09}s`)));
  const vistos = new IntersectionObserver((itens) => itens.forEach((it) => {
    if (it.isIntersecting) { it.target.classList.add("visivel"); vistos.unobserve(it.target); }
  }), { rootMargin: "0px 0px 8% 0px" });
  $$(".revelar").forEach((el) => vistos.observe(el));

  // Lista de espera: o e-mail vai para o app (app.iara.family), que guarda no banco da Iara, na Europa,
  // e manda um link para confirmar. O campo "website" fica escondido: só robô preenche.
  const espera = $("[data-espera]");
  const abriu = performance.now();
  espera?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const botao = $("button", espera), campo = $("input[name=email]", espera), campoNome = $("input[name=name]", espera);
    const ok = $(".espera-ok", espera), erro = $(".espera-erro:not(.espera-email):not(.espera-nome)", espera);
    const erroEmail = $(".espera-email", espera), erroNome = $(".espera-nome", espera);
    ok.hidden = erro.hidden = erroEmail.hidden = erroNome.hidden = true;
    campo.removeAttribute("aria-invalid");
    campoNome.removeAttribute("aria-invalid");
    const nome = campoNome.value.trim();
    const email = campo.value.trim();
    if (!nome) {
      erroNome.hidden = false;
      campoNome.setAttribute("aria-invalid", "true");
      campoNome.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      erroEmail.hidden = false;
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
      return;
    }
    botao.disabled = true;
    try {
      const res = await fetch(espera.action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: nome,
          email,
          lang: (document.documentElement.lang || "en").slice(0, 2),
          website: $("input[name=website]", espera).value,
          elapsed: Math.round(performance.now() - abriu),
        }),
      });
      if (res.status === 400) {
        const nomeFalta = (await res.json().catch(() => ({}))).error === "name";
        (nomeFalta ? erroNome : erroEmail).hidden = false;
        (nomeFalta ? campoNome : campo).setAttribute("aria-invalid", "true");
        return;
      }
      if (!res.ok) throw new Error(res.status);
      ok.hidden = false;
      espera.classList.add("enviada");
      espera.reset();
    } catch {
      erro.hidden = false;
    } finally {
      botao.disabled = false;
    }
  });

  // Passos do "Como funciona": o celular troca de tela quando o texto do passo chega
  const telas = $$("[data-tela]");
  const passos = $$("[data-passo]");
  let passoAtual = null;
  const trocaPasso = () => {
    const linha = innerHeight * (innerWidth <= 820 ? 0.8 : 0.55);
    let atual = passos[0];
    for (const p of passos) if (p.firstElementChild.getBoundingClientRect().top < linha) atual = p;
    if (atual === passoAtual) return;
    passoAtual = atual;
    passos.forEach((p) => p.classList.toggle("ativo", p === atual));
    telas.forEach((t) => t.classList.toggle("ativa", t.dataset.tela === atual.dataset.passo));
  };
  trocaPasso();
  addEventListener("scroll", trocaPasso, { passive: true });

  if (calmo) return;

  // Partículas de luz em suspensão, raras e lentas, como poeira na água
  const tela = $("[data-plancton]");
  const ctx = tela.getContext("2d");
  let pontos = [], dedo = { x: -999, y: -999 }, aberturaVisivel = true;
  const prepara = () => {
    const r = Math.min(devicePixelRatio || 1, 2);
    tela.width = tela.offsetWidth * r; tela.height = tela.offsetHeight * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = Math.round((tela.offsetWidth * tela.offsetHeight) / 26000);
    pontos = Array.from({ length: n }, () => ({
      x: Math.random() * tela.offsetWidth, y: Math.random() * tela.offsetHeight,
      r: 0.4 + Math.random() * 1.1, v: 0.06 + Math.random() * 0.18, f: Math.random() * 6.28,
      dourado: Math.random() < 0.85, vx: 0, vy: 0,
    }));
  };
  const desenha = (t) => {
    if (aberturaVisivel) {
      const w = tela.offsetWidth, h = tela.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      for (const p of pontos) {
        const dx = p.x - dedo.x, dy = p.y - dedo.y, d2 = dx * dx + dy * dy;
        if (d2 < 14000) { const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * 0.12; p.vy += (dy / d) * 0.12; }
        p.vx *= 0.94; p.vy *= 0.94;
        p.x += p.vx + Math.sin(t / 1600 + p.f) * 0.18;
        p.y += p.vy - p.v;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        const brilho = 0.4 + 0.6 * Math.abs(Math.sin(t / 2400 + p.f));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.28);
        ctx.fillStyle = p.dourado ? `rgba(242,212,141,${brilho * 0.55})` : `rgba(180,240,228,${brilho * 0.35})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(desenha);
  };
  prepara();
  requestAnimationFrame(desenha);
  addEventListener("pointermove", (e) => {
    const r = tela.getBoundingClientRect();
    dedo = { x: e.clientX - r.left, y: e.clientY - r.top };
  }, { passive: true });

  // A luz que segue o mouse nas partes escuras fica no profundo.js (todas as páginas)

  // O celular do "Como funciona" acompanha o mouse bem de leve
  if (fino) {
    const celular = $("[data-celular]");
    $(".como").addEventListener("pointermove", (e) => {
      celular.style.setProperty("--ry", `${(e.clientX / vw - 0.5) * 6}deg`);
      celular.style.setProperty("--rx", `${-(e.clientY / vh - 0.5) * 4}deg`);
    });
  }

  // Tudo o que depende da rolagem, num quadro só
  const topo = $("[data-topo]");
  const mergulho = $("[data-mergulho]");
  const abertura = $(".abertura");
  // No celular (toque), paralaxe e "mergulho" ficam com o CSS (linha do tempo da rolagem): andam junto com o dedo.
  // Movidos pelo código, no iPhone chegavam atrasados e pareciam câmera lenta
  const toque = !fino;
  if (toque && CSS.supports("animation-timeline: view()"))
    $$("[data-paralaxe]").forEach((el) => { el.style.setProperty("--v", el.dataset.paralaxe); el.classList.add("paralaxe-css"); });
  const paralaxe = toque ? [] : $$("[data-paralaxe]").map((el) => ({ el, v: +el.dataset.paralaxe, secao: el.closest("section") }));
  const cenaBau = $("[data-cena-bau]").parentElement;
  const bauCentro = $(".bau-centro");
  const voam = $$("[data-voa]").map((el, i) => {
    const [dx, dy] = el.dataset.voa.split(",").map(Number);
    return { el, dx, dy, i };
  });
  const cenaArvore = $("[data-cena-arvore]");
  const linhas = $$(".arvore-linhas path", cenaArvore);
  const nos = $$(".no, .uniao", cenaArvore);
  // Quatro gerações, uma a cada 27,5% da altura do desenho
  const nivelDo = (el) => Math.round((parseFloat(el.style.getPropertyValue("--y")) - 8.75) / 27.5);
  const chave = $("[data-chave]");
  const temas = $$("[data-tema]");

  // Só trabalha quando a página andou (ou mudou de tamanho). Primeiro lê todas as posições, depois escreve:
  // misturar leitura e escrita obriga o navegador a recalcular a página várias vezes por quadro (no iPhone isso trava)
  let ultimoY = -1, larguras = voam.map((m) => m.el.offsetWidth);
  document.addEventListener("idioma", () => { ultimoY = -1; larguras = voam.map((m) => m.el.offsetWidth); });
  const quadro = () => {
    const y = scrollY;
    if (y === ultimoY) { requestAnimationFrame(quadro); return; }
    ultimoY = y;

    // Leituras
    const sob = temas.findLast((s) => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
    const pa = limita(y / (abertura.offsetHeight * 0.8));
    const rPar = paralaxe.map((p) => p.secao.getBoundingClientRect());
    const rb = cenaBau.getBoundingClientRect();
    const ra = cenaArvore.getBoundingClientRect();
    const rc = chave.getBoundingClientRect();
    const rAc = acende.map((a) => a.el.getBoundingClientRect());

    // Escritas
    topo.classList.toggle("vidro", y > 40);
    topo.classList.toggle("claro-topo", sob?.dataset.tema === "claro");

    // Abertura: o conteúdo afunda e some, como quem mergulha
    aberturaVisivel = pa < 1;
    if (!toque) mergulho.style.transform = `translate3d(0, ${y * 0.38}px, 0) scale(${1 - pa * 0.06})`;
    if (!toque) mergulho.style.opacity = 1 - pa * 1.2;

    paralaxe.forEach((p, i) => {
      const r = rPar[i];
      if (r.bottom < -200 || r.top > vh + 200) return;
      p.el.style.transform = `translate3d(0, ${-r.top * p.v}px, 0)`;
    });

    // Baú: as memórias vêm de longe e entram, uma de cada vez
    const pb = limita(-rb.top / (rb.height - vh));
    const raioY = Math.min(vh * (vw <= 820 ? 0.19 : 0.3), 380);
    let brilho = 0;
    for (const m of voam) {
      const inicio = 0.08 + m.i * 0.13, fim = inicio + 0.42;
      const q = suave(inicio, fim, pb);
      const raioX = Math.min(400, (vw / 2 - larguras[m.i] / 2 - 8) / Math.abs(m.dx));
      const x = m.dx * raioX * (1 - q);
      const yy = m.dy * raioY * (1 - q) - q * 20;
      const escala = 1 - q * 0.7;
      m.el.style.transform = `translate3d(${x}px, ${yy}px, 0) scale(${escala})`;
      m.el.style.opacity = q > 0.92 ? 0 : 1 - suave(0.75, 0.92, q);
      brilho = Math.max(brilho, 1 - Math.abs(q - 0.95) * 6);
    }
    bauCentro.style.setProperty("--brilho", limita(Math.max(brilho, suave(0.85, 1, pb) * 0.7)));

    // Árvore: cada geração se desenha depois da anterior
    const pr = limita((vh * 0.85 - ra.top) / (ra.height * 0.75));
    linhas.forEach((l, i) => l.style.setProperty("--linha", limita(pr * 4.6 - i * 1.05 - 0.25)));
    nos.forEach((n) => {
      const nivel = nivelDo(n);
      n.style.setProperty("--s", suave(0, 1, pr * 4.6 - nivel * 1.05 + (nivel ? 0 : 0.6)));
      if (n.dataset.profundidade) n.style.setProperty("--dy", `${(pr - 0.5) * -50 * n.dataset.profundidade}px`);
    });

    // Chave: gira um pouco conforme a página desce
    chave.style.setProperty("--giro", `${-34 + limita(1 - rc.top / vh) * 40}deg`);

    // Texto da Iara: acende palavra por palavra enquanto é lido
    acende.forEach((a, k) => {
      const r = rAc[k];
      const p = limita((vh * 0.78 - r.top) / (r.height + vh * 0.2));
      const n = Math.round(p * a.palavras.length);
      a.palavras.forEach((w, i) => w.classList.toggle("lida", i < n));
    });

    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);

  addEventListener("resize", () => { vh = innerHeight; vw = innerWidth; prepara(); larguras = voam.map((m) => m.el.offsetWidth); ultimoY = -1; });
})();
