import { DEFAULT_PROMPTS } from "./classify.js";

const DEFAULTS = { prompts: DEFAULT_PROMPTS, repo: "", provider: "", model: "", includeContent: true };
const MODES = Object.keys(DEFAULT_PROMPTS);
const $ = (id) => document.getElementById(id);

function fill(opts) {
  for (const m of MODES) $(`prompt-${m}`).value = opts.prompts?.[m] || DEFAULT_PROMPTS[m];
  for (const k of ["repo", "provider", "model"]) $(k).value = opts[k] ?? "";
  $("includeContent").checked = opts.includeContent !== false;
}

function flash(msg) {
  $("status").textContent = msg;
  setTimeout(() => ($("status").textContent = ""), 1500);
}

chrome.storage.sync.get(DEFAULTS).then(fill);

$("save").addEventListener("click", async () => {
  const prompts = {};
  for (const m of MODES) prompts[m] = $(`prompt-${m}`).value.trim() || DEFAULT_PROMPTS[m];
  const values = { prompts, includeContent: $("includeContent").checked };
  for (const k of ["repo", "provider", "model"]) values[k] = $(k).value.trim();
  await chrome.storage.sync.set(values);
  flash("Enregistré ✓");
});

$("reset").addEventListener("click", () => {
  for (const m of MODES) $(`prompt-${m}`).value = DEFAULT_PROMPTS[m];
  flash("Prompts réinitialisés (pense à enregistrer)");
});
