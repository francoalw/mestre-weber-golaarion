/**
 * MW · Rolagem — toda janela dos módulos Mestre Weber cabe na tela e rola quando não cabe.
 * Mesmo arquivo em todos os módulos MW; só o primeiro carregado se registra.
 * - Janelas MW (id ou classe começando com mw-, mwp-, mwi-, tmw- …) e qualquer diálogo:
 *   ficam dentro da tela (largura, altura e posição) e o conteúdo ganha barra de rolagem
 *   só quando passa do espaço — se couber tudo, a barra some.
 * - Reajusta ao redimensionar a janela do navegador.
 * - Fora do caminho ao fechar/minimizar: o limite de altura com !important impedia a
 *   transição de max-height do Foundry, que então esperava 1 s inteiro pra fechar a janela.
 */
if (!globalThis.__mwRolagem) {
  globalThis.__mwRolagem = true;

  const PREFIXO = /^t?mw[a-z]*(-|$)/;
  const MARGEM = 8;

  const CSS = `
.mw-rolagem:not(.minimizing, .minimized) { max-width: 100vw !important; max-height: 100vh !important; }
.mw-rolagem > .window-content { min-height: 0 !important; overflow: auto !important; }
.mw-rolagem .dialog-content { max-height: calc(100vh - 170px); overflow-y: auto; }
.mw-rolagem[style*="height:"]:not([style*="height: auto"]) .dialog-content { max-height: none; }
`;

  const elementoDe = (app) => {
    const el = app?.element;
    return el instanceof HTMLElement ? el : el?.[0] instanceof HTMLElement ? el[0] : null;
  };

  const ehDialogo = (app, el) =>
    el.classList.contains("dialog") || app instanceof (foundry.applications?.api?.DialogV2 ?? class {}) || (globalThis.Dialog && app instanceof globalThis.Dialog);

  const ehMW = (app, el) => {
    if (PREFIXO.test(app.id ?? "") || PREFIXO.test(el.id ?? "")) return true;
    for (const c of el.classList) if (PREFIXO.test(c)) return true;
    return false;
  };

  /** Encaixa a janela na tela do navegador. */
  const caber = (app) => {
    const el = elementoDe(app);
    if (!el?.isConnected || app.minimized || app._minimized) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const r = el.getBoundingClientRect();
    const pos = {};
    if (r.width > W - MARGEM * 2) pos.width = W - MARGEM * 2;
    if (r.height > H - MARGEM * 2) pos.height = H - MARGEM * 2;
    const larg = pos.width ?? r.width;
    const alt = pos.height ?? r.height;
    if (r.left + larg > W - MARGEM || r.left < 0) pos.left = Math.max(MARGEM, W - MARGEM - larg);
    if (r.top + alt > H - MARGEM || r.top < 0) pos.top = Math.max(MARGEM, H - MARGEM - alt);
    if (Object.keys(pos).length) {
      try {
        app.setPosition(pos);
      } catch (_e) {
        /* janela fechando */
      }
    }
  };

  const preparar = (app) => {
    const el = elementoDe(app);
    if (!el || !(ehMW(app, el) || ehDialogo(app, el))) return;
    el.classList.add("mw-rolagem");
    requestAnimationFrame(() => caber(app));
  };

  const style = document.createElement("style");
  style.id = "mw-rolagem-estilo";
  style.textContent = CSS;
  document.head.append(style);

  Hooks.on("renderApplicationV2", (app) => preparar(app));
  Hooks.on("renderApplication", (app) => preparar(app));

  let espera = null;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      for (const el of document.querySelectorAll(".mw-rolagem")) {
        const app = foundry.applications?.instances?.get(el.id) ?? Object.values(ui.windows ?? {}).find((a) => elementoDe(a) === el);
        if (app) caber(app);
      }
    }, 150);
  });
}
