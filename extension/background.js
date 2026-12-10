const HOST = "com.t3code.page_bridge";
const DEFAULTS = {
  project: "~/T3 Web",
  promptTemplate: "Fais moi un résumé du contenu de cette page: {url}",
};

async function sendPage(tab) {
  if (!tab?.url || !/^https?:/.test(tab.url)) {
    return flash(tab?.id, "✗", "#b00020", "Seules les pages http(s) peuvent être envoyées.");
  }
  const { project, promptTemplate } = await chrome.storage.sync.get(DEFAULTS);
  const prompt = promptTemplate.replaceAll("{url}", tab.url);

  flash(tab.id, "…", "#666");
  try {
    const res = await chrome.runtime.sendNativeMessage(HOST, { project, prompt, title: tab.title });
    if (res?.ok) flash(tab.id, "✓", "#1a7f37", "Envoyé à T3 Code");
    else flash(tab.id, "✗", "#b00020", res?.error || "Erreur inconnue");
  } catch (e) {
    flash(tab.id, "✗", "#b00020", `Native host introuvable (lance install.sh) : ${e.message}`);
  }
}

function flash(tabId, text, color, title) {
  if (tabId == null) return;
  chrome.action.setBadgeText({ tabId, text });
  chrome.action.setBadgeBackgroundColor({ tabId, color });
  if (title) chrome.action.setTitle({ tabId, title });
  if (text !== "…") {
    setTimeout(() => {
      chrome.action.setBadgeText({ tabId, text: "" });
      chrome.action.setTitle({ tabId, title: "Résumer cette page avec T3 Code" });
    }, 4000);
  }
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
