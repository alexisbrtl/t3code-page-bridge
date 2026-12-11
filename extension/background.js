// T3 Code ouvre un nouveau thread via : t3code://new?prompt=…[&repo=…][&provider=…&model=…]
import { classify, MODES, DEFAULT_PROMPTS } from "./classify.js";
import { buildPrompt } from "./prompt.js";
import { extractPageText } from "./extract.js";

const DEFAULTS = {
  prompts: DEFAULT_PROMPTS,
  repo: "",
  provider: "",
  model: "",
  includeContent: true,
  showKey: false, // touche dans les pages (optionnelle : l'icône de la barre suffit)
  hiddenSites: [], // hôtes où la touche est masquée
};
const COMMAND = "send-page";

const isWeb = (url) => /^https?:/.test(url || "");
const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};
const getOptions = () => chrome.storage.sync.get(DEFAULTS);

// --- Raccourci clavier --------------------------------------------------------

// Chrome renvoie déjà « ⌥⇧S » sur macOS ; Firefox renvoie « Alt+Shift+S ».
function formatShortcut(s) {
  if (!s || !s.includes("+") || !/Mac/i.test(navigator.userAgent)) return s || "";
  const mac = { Alt: "⌥", Shift: "⇧", Ctrl: "⌃", MacCtrl: "⌃", Command: "⌘" };
  return s.split("+").map((k) => mac[k] ?? k).join("");
}

async function getShortcut() {
  const cmds = await chrome.commands.getAll();
  return formatShortcut(cmds.find((c) => c.name === COMMAND)?.shortcut);
}

// --- État de la touche dans la page ------------------------------------------

async function stateFor(url, opts, shortcut) {
  const mode = classify(url);
  if (!mode) return { visible: false };
  opts ??= await getOptions();
  shortcut ??= await getShortcut();
  const visible = opts.showKey && !opts.hiddenSites.includes(hostOf(url));
  return { visible, mode, ...MODES[mode], shortcut };
}

// --- Icône de la barre d'outils ---------------------------------------------

// tldr / video / review selon la page, icon (neutre) sinon ; sent / failed après un envoi.
const iconPath = (name) => ({ 16: `icons/${name}-16.png`, 32: `icons/${name}-32.png` });
const FEEDBACK_MS = 1500;
const feedback = new Map(); // tabId → minuterie du retour visuel en cours

function updateToolbar(tab, mode = classify(tab.url)) {
  if (feedback.has(tab.id)) return; // le retour d'envoi garde l'icône jusqu'à la fin
  if (mode) {
    chrome.action.enable(tab.id);
    chrome.action.setIcon({ tabId: tab.id, path: iconPath(mode) }).catch(() => {});
    chrome.action.setTitle({ tabId: tab.id, title: MODES[mode].title });
  } else {
    chrome.action.disable(tab.id);
    chrome.action.setIcon({ tabId: tab.id, path: iconPath("icon") }).catch(() => {});
    chrome.action.setTitle({ tabId: tab.id, title: "Page non prise en charge" });
  }
}

function flashToolbar(tabId, ok) {
  clearTimeout(feedback.get(tabId));
  chrome.action.setIcon({ tabId, path: iconPath(ok ? "sent" : "failed") }).catch(() => {});
  chrome.action.setTitle({ tabId, title: ok ? "Envoyé à T3 Code" : "Échec de l'envoi à T3 Code" });
  feedback.set(
    tabId,
    setTimeout(async () => {
      feedback.delete(tabId);
      const tab = await chrome.tabs.get(tabId).catch(() => null);
      if (tab) updateToolbar(tab);
    }, FEEDBACK_MS),
  );
}

async function pushState(tab, opts, shortcut) {
  updateToolbar(tab);
  if (!isWeb(tab.url)) return;
  const state = await stateFor(tab.url, opts, shortcut);
  // Pas d'erreur si la page n'a pas (encore) le content script.
  chrome.tabs.sendMessage(tab.id, { type: "t3:state", state }).catch(() => {});
}

async function refreshAllTabs() {
  const [opts, shortcut, tabs] = await Promise.all([getOptions(), getShortcut(), chrome.tabs.query({})]);
  for (const tab of tabs) pushState(tab, opts, shortcut);
}

chrome.tabs.onUpdated.addListener((_tabId, change, tab) => {
  // change.url couvre aussi les navigations SPA (pushState) de GitHub/GitLab.
  if (change.url) pushState(tab);
  else if (change.status === "complete") updateToolbar(tab);
});

chrome.storage.onChanged.addListener((_, area) => {
  if (area === "sync") refreshAllTabs();
});

// --- Envoi vers T3 Code -------------------------------------------------------

// Texte de la page (ou de la sélection). null si l'injection est impossible
// (pages protégées du navigateur, addons.mozilla.org, Chrome Web Store…).
async function readPage(tabId) {
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId }, func: extractPageText });
    return res?.result ?? null;
  } catch (e) {
    console.warn("Lecture du contenu impossible, envoi de l'URL seule", e);
    return null;
  }
}

// Renvoie true si le lien a été passé au navigateur.
async function sendPage(tab) {
  const mode = classify(tab?.url);
  if (!mode) return false;
  const opts = await getOptions();
  const template = opts.prompts?.[mode] || DEFAULT_PROMPTS[mode];

  // Le contenu n'est utile que pour un TLDR de page : la vidéo passe par yt-dlp,
  // la review par la forge.
  const page = mode === "tldr" && opts.includeContent ? await readPage(tab.id) : null;

  const link = new URL("t3code://new");
  link.searchParams.set("prompt", buildPrompt(template, tab.url, page));
  if (opts.repo) link.searchParams.set("repo", opts.repo);
  if (opts.provider) {
    link.searchParams.set("provider", opts.provider);
    if (opts.model) link.searchParams.set("model", opts.model);
  }

  // Le navigateur passe le lien à T3 Code sans quitter la page courante.
  try {
    await chrome.tabs.update(tab.id, { url: link.toString() });
    return true;
  } catch (e) {
    // Repli si le navigateur refuse de naviguer l'onglet vers un protocole externe.
    console.warn("tabs.update a échoué, ouverture dans un nouvel onglet", e);
    try {
      await chrome.tabs.create({ url: link.toString(), active: false });
      return true;
    } catch {
      return false;
    }
  }
}

// Envoi déclenché hors de la touche (icône, raccourci, menu) : la touche joue l'animation.
async function trigger(tab) {
  if (!tab) return;
  const ok = await sendPage(tab);
  flashToolbar(tab.id, ok);
  chrome.tabs.sendMessage(tab.id, { type: "t3:sent", ok }).catch(() => {});
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const tab = sender.tab;
  if (!tab) return;
  if (msg?.type === "t3:getState") {
    stateFor(tab.url).then(sendResponse);
    return true; // réponse asynchrone
  }
  if (msg?.type === "t3:send") {
    sendPage(tab).then((ok) => {
      flashToolbar(tab.id, ok);
      sendResponse({ ok });
    });
    return true;
  }
});

chrome.action.onClicked.addListener(trigger);

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== COMMAND) return;
  tab ??= (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  trigger(tab);
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "send-to-t3") return trigger(tab);
  if (info.menuItemId === "toggle-site") {
    const host = hostOf(tab?.url);
    if (!host) return;
    const { hiddenSites } = await getOptions();
    const next = hiddenSites.includes(host) ? hiddenSites.filter((h) => h !== host) : [...hiddenSites, host];
    await chrome.storage.sync.set({ hiddenSites: next }); // storage.onChanged rafraîchit les onglets
  }
});

// --- Initialisation -----------------------------------------------------------

chrome.runtime.onInstalled.addListener(async () => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "send-to-t3", title: "Envoyer cette page à T3 Code", contexts: ["page"] });
    chrome.contextMenus.create({ id: "toggle-site", title: "Masquer / afficher la touche sur ce site", contexts: ["action"] });
  });

  // Les onglets déjà ouverts n'ont pas le content script : on l'injecte.
  for (const tab of await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] })) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content/key.js"] }).catch(() => {});
  }
  refreshAllTabs();
});

chrome.runtime.onStartup.addListener(refreshAllTabs);
