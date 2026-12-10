// T3 Code ouvre un nouveau thread via : t3code://new?prompt=…[&repo=…][&provider=…&model=…]
const DEFAULTS = {
  promptTemplate: "Fais moi un résumé du contenu de cette page: {url}",
  repo: "",
  provider: "",
  model: "",
};
const MAX_PROMPT = 8000; // limite imposée par T3 Code

async function sendPage(tab) {
  if (!tab?.url || !/^https?:/.test(tab.url)) return;
  const opts = await chrome.storage.sync.get(DEFAULTS);

  const link = new URL("t3code://new");
  link.searchParams.set("prompt", opts.promptTemplate.replaceAll("{url}", tab.url).slice(0, MAX_PROMPT));
  if (opts.repo) link.searchParams.set("repo", opts.repo);
  if (opts.provider) {
    link.searchParams.set("provider", opts.provider);
    if (opts.model) link.searchParams.set("model", opts.model);
  }

  // Le navigateur passe le lien à T3 Code sans quitter la page courante.
  chrome.tabs.update(tab.id, { url: link.toString() });
}

chrome.action.onClicked.addListener(sendPage);

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "send-to-t3",
    title: "Résumer cette page avec T3 Code",
    contexts: ["page"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "send-to-t3") sendPage(tab);
});
