// Touche « TLDR » / « Review » affichée en bas à droite des pages.
// Script classique (pas de module) : les content scripts déclarés dans le manifest ne peuvent pas être des modules.
// L'état (mode, libellé, couleur, raccourci, visibilité) vient du service worker.
(() => {
  // Après un rechargement de l'extension, l'ancienne touche reste dans la page : on la remplace.
  document.querySelectorAll("t3code-key").forEach((el) => el.remove());

  // Formes SVG décrites en données : pas d'innerHTML (exigence de relecture addons.mozilla.org).
  const ICONS = {
    squeeze: [
      ["path", { class: "mid", d: "M5 12h14" }],
      ["path", { class: "up", d: "M12 2v6M9 5l3 3 3-3" }],
      ["path", { class: "dn", d: "M12 22v-6M9 19l3-3 3 3" }],
    ],
    review: [
      ["circle", { cx: "10.5", cy: "10.5", r: "6.5" }],
      ["path", { d: "m15.5 15.5 5 5" }],
      ["path", { d: "M8 10.5h5M10.5 8v5" }],
    ],
  };
  const MARKS = [
    ["path", { class: "ck", d: "m6 12.5 4 4L18 8" }],
    ["path", { class: "ko", d: "M8 8l8 8M16 8l-8 8" }],
  ];
  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs = {}, children = [], ns = null) {
    const node = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...children);
    return node;
  }
  const svgShapes = (shapes) => shapes.map(([tag, attrs]) => el(tag, attrs, [], SVG_NS));

  const STYLE = `
    :host { all: initial; }
    .key {
      all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px;
      height: 28px; margin-bottom: 2px; padding: 0 5px 0 4px; border-radius: 7px; cursor: pointer; user-select: none; -webkit-user-select: none;
      font: 600 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: .02em; color: #e9ecef;
      background: #262d35; border: 1px solid #343c46;
      /* Le bord inférieur de la touche est une ombre pleine : l'appui n'anime que transform et box-shadow. */
      box-shadow: 0 2px 0 #11161b, 0 3px 9px rgba(0,0,0,.18); opacity: .94;
      transition: transform .1s ease-out, box-shadow .1s ease-out, opacity .15s;
    }
    .key[hidden] { display: none; }
    .key:hover { opacity: 1; }
    .key:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
    .key:active, .key.is-sending { transform: translateY(2px); box-shadow: 0 0 0 #11161b, 0 1px 3px rgba(0,0,0,.18); }
    .ico { position: relative; width: 20px; height: 20px; border-radius: 5px; flex: none; display: grid; place-items: center; background: var(--acc); transition: background .2s; }
    .ico svg { width: 12px; height: 12px; overflow: visible; }
    .ico svg * { fill: none; stroke: #fff; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round;
                 transition: opacity .15s, transform .25s cubic-bezier(.2,.8,.2,1); transform-box: fill-box; transform-origin: center; }
    .ico .ck, .ico .ko { stroke-dasharray: 24; stroke-dashoffset: 24; transition: stroke-dashoffset .28s .05s ease-out; }
    .is-sending .ico .up { transform: translateY(2.5px); }
    .is-sending .ico .dn { transform: translateY(-2.5px); }
    .is-sending .ico .mid { transform: scaleX(.6); }
    .is-sent .ico .sym, .is-failed .ico .sym { opacity: 0; }
    .is-sent .ico .ck, .is-failed .ico .ko { stroke-dashoffset: 0; }
    .is-failed .ico { background: #868e96; }
    .label { display: inline-block; position: relative; overflow: hidden; height: 15px; line-height: 15px; white-space: nowrap; transition: width .25s cubic-bezier(.2,.8,.2,1); }
    .label > span { display: inline-block; transition: transform .25s cubic-bezier(.2,.8,.2,1), opacity .2s; }
    .label .t-done { position: absolute; left: 0; top: 0; transform: translateY(100%); opacity: 0; }
    .is-sent .t-idle, .is-failed .t-idle { transform: translateY(-100%); opacity: 0; }
    .is-sent .t-done, .is-failed .t-done { transform: none; opacity: 1; }
    .kbd { font: 500 10px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #8f99a3;
           border: 1px solid #3d4651; border-radius: 4px; padding: 2px 4px; transition: opacity .2s; }
    .kbd:empty { display: none; }
    .is-sent .kbd, .is-failed .kbd { opacity: .3; }
    @media (prefers-reduced-motion: reduce) { .key, .key * { transition-duration: .01ms !important; } }
  `;

  const host = document.createElement("t3code-key");
  host.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483646;";
  const root = host.attachShadow({ mode: "closed" });
  const style = el("style");
  style.textContent = STYLE;
  const svg = el("svg", { viewBox: "0 0 24 24" }, [], SVG_NS);
  const idle = el("span", { class: "t-idle" });
  const done = el("span", { class: "t-done" });
  const label = el("span", { class: "label" }, [idle, done]);
  const kbd = el("span", { class: "kbd" });
  const key = el("button", { class: "key", type: "button", hidden: "" }, [el("span", { class: "ico" }, [svg]), label, kbd]);
  root.append(style, key);

  let busy = false;
  let state = null;

  const fit = (el) => (label.style.width = el.offsetWidth + "px");

  function apply(next) {
    state = next;
    if (!next?.visible) {
      key.hidden = true;
      return;
    }
    key.hidden = false;
    key.style.setProperty("--acc", next.accent);
    key.title = next.shortcut ? `${next.title} (${next.shortcut})` : next.title;
    key.setAttribute("aria-label", next.title);
    svg.replaceChildren(el("g", { class: "sym" }, svgShapes(ICONS[next.icon] ?? ICONS.squeeze), SVG_NS), ...svgShapes(MARKS));
    idle.textContent = next.label;
    kbd.textContent = next.shortcut || "";
    if (!busy) fit(idle);
  }

  // Animation : appui, puis ✓ « Envoyé » (ou ✕ « Échec »), puis retour au repos.
  function animate(promise) {
    if (busy) return;
    busy = true;
    key.classList.add("is-sending");
    const minPress = new Promise((r) => setTimeout(r, 220));
    Promise.all([promise, minPress]).then(([ok]) => {
      key.classList.remove("is-sending");
      done.textContent = ok ? "Envoyé" : "Échec";
      key.classList.add(ok ? "is-sent" : "is-failed");
      fit(done);
      setTimeout(() => {
        key.classList.remove("is-sent", "is-failed");
        fit(idle);
        busy = false;
      }, 1800);
    });
  }

  const send = () =>
    chrome.runtime
      .sendMessage({ type: "t3:send" })
      .then((res) => !!res?.ok)
      .catch(() => false);

  key.addEventListener("click", () => animate(send()));

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "t3:state") apply(msg.state);
    // Envoi déclenché ailleurs (raccourci, icône de la barre) : on joue juste l'animation.
    if (msg?.type === "t3:sent" && state?.visible) animate(Promise.resolve(msg.ok));
  });

  // Pas de touche par-dessus une vidéo en plein écran.
  document.addEventListener("fullscreenchange", () => {
    host.style.display = document.fullscreenElement ? "none" : "";
  });

  (document.body || document.documentElement).appendChild(host);
  chrome.runtime
    .sendMessage({ type: "t3:getState" })
    .then(apply)
    .catch(() => {});
})();
