import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPrompt, MAX_PROMPT } from "../extension/prompt.js";

const URL_ = "https://example.com/a";
const TPL = "Fais moi un résumé du contenu de cette page: {url}";

test("sans contenu : URL seule", () => {
  assert.equal(buildPrompt(TPL, URL_), `Fais moi un résumé du contenu de cette page: ${URL_}`);
  assert.equal(buildPrompt(TPL, URL_, { source: "page", text: "   " }), buildPrompt(TPL, URL_));
});

test("contenu ajouté à la fin si pas de {content}", () => {
  const p = buildPrompt(TPL, URL_, { source: "page", text: "Bonjour\nmonde" });
  assert.ok(p.startsWith(`Fais moi un résumé du contenu de cette page: ${URL_}\n\nContenu extrait`));
  assert.ok(p.endsWith('"""\nBonjour\nmonde\n"""'));
});

test("{content} placé où l'utilisateur veut", () => {
  const p = buildPrompt("Résume {url}\n{content}\nEn 3 points.", URL_, { source: "selection", text: "abc" });
  assert.equal(p, `Résume ${URL_}\nTexte sélectionné sur la page :\n"""\nabc\n"""\nEn 3 points.`);
});

test("{content} retiré quand pas de contenu", () => {
  assert.equal(buildPrompt("Résume {url}\n{content}", URL_), `Résume ${URL_}`);
});

test("les $ du contenu ne sont pas interprétés", () => {
  const p = buildPrompt("{content}", URL_, { source: "page", text: "prix: $& $1 $$" });
  assert.ok(p.includes("prix: $& $1 $$"));
});

test("tronqué à 8000 caractères", () => {
  const p = buildPrompt(TPL, URL_, { source: "page", text: "x".repeat(50_000) });
  assert.equal(p.length, MAX_PROMPT);
  assert.ok(p.includes("[… contenu tronqué]"));
  assert.ok(p.startsWith("Fais moi un résumé"));
  assert.ok(p.endsWith('\n"""'));
});
