// PWA: registra o service worker (só em http/https) e expõe a instalação.
// window.LCPWA = {
//   canInstall()      → true se o navegador ofereceu a instalação (beforeinstallprompt)
//   promptInstall()   → Promise<'accepted' | 'dismissed' | 'unavailable'>
//   isIOS()           → iPhone/iPad (lá a instalação é manual)
//   isStandalone()    → já está rodando como app instalado
//   needsIOSHint()    → iOS, no navegador, fora do modo app: mostrar a instrução abaixo
//   iosHint           → texto da instrução para iOS
// }
// Eventos em window: 'lc-pwa-installable' (detail: { kind: 'prompt' | 'ios' }) e 'lc-pwa-installed'.
(function () {
  let deferred = null;

  const isIOS = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = () =>
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  const needsIOSHint = () => isIOS() && !isStandalone();

  const fire = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    fire("lc-pwa-installable", { kind: "prompt" });
  });

  window.addEventListener("appinstalled", () => {
    deferred = null;
    fire("lc-pwa-installed", {});
  });

  async function promptInstall() {
    if (!deferred) return "unavailable";
    const ev = deferred;
    deferred = null;
    ev.prompt();
    try {
      const choice = await ev.userChoice;
      return choice && choice.outcome === "accepted" ? "accepted" : "dismissed";
    } catch {
      return "dismissed";
    }
  }

  function showUpdateBar() {
    if (document.querySelector(".update-bar")) return;
    const bar = document.createElement("div");
    bar.className = "update-bar";
    bar.setAttribute("role", "status");
    bar.innerHTML = `<span>Nova versão do app disponível.</span><button type="button" class="small">Atualizar</button>`;
    bar.querySelector("button").onclick = () => location.reload();
    document.body.appendChild(bar);
  }

  window.LCPWA = {
    canInstall: () => !!deferred,
    promptInstall,
    isIOS,
    isStandalone,
    needsIOSHint,
    iosHint: "Para instalar no iPhone/iPad: toque em Compartilhar e depois em “Adicionar à Tela de Início”.",
  };

  window.addEventListener("load", () => {
    if (needsIOSHint()) setTimeout(() => fire("lc-pwa-installable", { kind: "ios" }), 0);
    if ((location.protocol === "http:" || location.protocol === "https:") && "serviceWorker" in navigator) {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker
        .register("sw.js", { scope: "./" })
        .then((reg) => {
          // Aba aberta por muito tempo ou app instalado: procura versão nova ao voltar para ele.
          document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && reg.update().catch(() => {}));
        })
        .catch((err) => console.warn("Service worker não registrado:", err));
      // Versão nova assumiu, mas esta página ainda roda os arquivos antigos: oferece recarregar.
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (hadController) showUpdateBar();
      });
    }
  });
})();
