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
};

// --- Bouton : badge et infobulle selon la page --------------------------------

function updateButton(tabId, url) {
  const mode = classify(url);
  if (!mode) {
    chrome.action.setBadgeText({ tabId, text: "" });
    chrome.action.setTitle({ tabId, title: "Page non prise en charge" });
    chrome.action.disable(tabId);
    return;
  }
  const { badge, color, title } = MODES[mode];
  chrome.action.enable(tabId);
  chrome.action.setBadgeText({ tabId, text: badge });
  chrome.action.setBadgeBackgroundColor({ tabId, color });
  chrome.action.setBadgeTextColor?.({ tabId, color: "#ffffff" });
  chrome.action.setTitle({ tabId, title });
}

chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  // change.url couvre aussi les navigations SPA (pushState) de GitHub/GitLab.
  if (change.url || change.status === "complete") updateButton(tabId, tab.url);
});

async function refreshAllTabs() {
  for (const tab of await chrome.tabs.query({})) updateButton(tab.id, tab.url);
}

// --- Icône dessinée à la volée ------------------------------------------------

function drawIcon(size) {
  const c = new OffscreenCanvas(size, size);
  const g = c.getContext("2d");
  const r = size * 0.22;
  g.fillStyle = "#111";
  g.beginPath();
  g.roundRect(0, 0, size, size, r);
  g.fill();
  g.fillStyle = "#fff";
  g.font = `bold ${Math.round(size * 0.5)}px system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("T3", size / 2, size / 2 + size * 0.03);
  return g.getImageData(0, 0, size, size);
}

function setIcon() {
  chrome.action.setIcon({ imageData: { 16: drawIcon(16), 32: drawIcon(32) } });
}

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

async function sendPage(tab) {
  const mode = classify(tab?.url);
  if (!mode) return;
  const opts = await chrome.storage.sync.get(DEFAULTS);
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
  } catch (e) {
    // Repli si le navigateur refuse de naviguer l'onglet vers un protocole externe.
    console.warn("tabs.update a échoué, ouverture dans un nouvel onglet", e);
    await chrome.tabs.create({ url: link.toString(), active: false });
  }
}

chrome.action.onClicked.addListener(sendPage);

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "send-to-t3") sendPage(tab);
});

// --- Initialisation -----------------------------------------------------------

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "send-to-t3",
    title: "Envoyer cette page à T3 Code",
    contexts: ["page"],
  });
  setIcon();
  refreshAllTabs();
});

chrome.runtime.onStartup.addListener(() => {
  setIcon();
  refreshAllTabs();
});
