import { DEFAULT_PROMPTS } from "./classify.js";

const DEFAULTS = {
  prompts: DEFAULT_PROMPTS,
  repo: "",
  provider: "",
  model: "",
  includeContent: true,
  showKey: false,
  hiddenSites: [],
};
const MODES = Object.keys(DEFAULT_PROMPTS);
const $ = (id) => document.getElementById(id);

function fill(opts) {
  for (const m of MODES) $(`prompt-${m}`).value = opts.prompts?.[m] || DEFAULT_PROMPTS[m];
  for (const k of ["repo", "provider", "model"]) $(k).value = opts[k] ?? "";
  $("includeContent").checked = opts.includeContent !== false;
  $("showKey").checked = opts.showKey === true;
  $("hiddenSites").value = (opts.hiddenSites ?? []).join("\n");
}

function flash(msg) {
  $("status").textContent = msg;
  setTimeout(() => ($("status").textContent = ""), 1500);
}

chrome.storage.sync.get(DEFAULTS).then(fill);
chrome.commands.getAll().then((cmds) => {
  const s = cmds.find((c) => c.name === "send-page")?.shortcut;
  if (s) $("shortcut").textContent = s;
});

$("save").addEventListener("click", async () => {
  const prompts = {};
  for (const m of MODES) prompts[m] = $(`prompt-${m}`).value.trim() || DEFAULT_PROMPTS[m];
  const hiddenSites = [
    ...new Set(
      $("hiddenSites")
        .value.split(/\s+/)
        .map((h) => h.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase())
        .filter(Boolean)
    ),
  ];
  const values = {
    prompts,
    includeContent: $("includeContent").checked,
    showKey: $("showKey").checked,
    hiddenSites,
  };
  for (const k of ["repo", "provider", "model"]) values[k] = $(k).value.trim();
  await chrome.storage.sync.set(values);
  $("hiddenSites").value = hiddenSites.join("\n");
  flash("Enregistré ✓");
});

$("reset").addEventListener("click", () => {
  for (const m of MODES) $(`prompt-${m}`).value = DEFAULT_PROMPTS[m];
  flash("Prompts réinitialisés (pense à enregistrer)");
});
