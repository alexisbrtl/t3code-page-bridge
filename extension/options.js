const DEFAULTS = {
  project: "~/T3 Web",
  promptTemplate: "Fais moi un résumé du contenu de cette page: {url}",
};
const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(DEFAULTS).then(({ project, promptTemplate }) => {
  $("project").value = project;
  $("prompt").value = promptTemplate;
});

$("save").addEventListener("click", async () => {
  await chrome.storage.sync.set({
    project: $("project").value.trim() || DEFAULTS.project,
    promptTemplate: $("prompt").value.trim() || DEFAULTS.promptTemplate,
  });
  $("status").textContent = "Enregistré ✓";
  setTimeout(() => ($("status").textContent = ""), 1500);
});
