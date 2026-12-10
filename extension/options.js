const DEFAULTS = {
  promptTemplate: "Fais moi un résumé du contenu de cette page: {url}",
  repo: "",
  provider: "",
  model: "",
};
const FIELDS = { prompt: "promptTemplate", repo: "repo", provider: "provider", model: "model" };
const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(DEFAULTS).then((opts) => {
  for (const [id, key] of Object.entries(FIELDS)) $(id).value = opts[key];
});

$("save").addEventListener("click", async () => {
  const values = {};
  for (const [id, key] of Object.entries(FIELDS)) values[key] = $(id).value.trim();
  values.promptTemplate ||= DEFAULTS.promptTemplate;
  await chrome.storage.sync.set(values);
  $("status").textContent = "Enregistré ✓";
  setTimeout(() => ($("status").textContent = ""), 1500);
});
