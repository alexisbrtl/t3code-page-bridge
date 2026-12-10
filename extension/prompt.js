// Construction du prompt envoyé à T3 Code (sans dépendance à l'API chrome, testable avec Node).

export const MAX_PROMPT = 8000; // limite imposée par T3 Code sur le paramètre prompt
const TRUNCATED = "\n[… contenu tronqué]";

const HEADERS = {
  selection: "Texte sélectionné sur la page :",
  page: "Contenu extrait de la page (texte brut, peut être incomplet) :",
};

// template : texte avec {url} et éventuellement {content}.
// page : { source: "selection" | "page", text } ou null si le contenu n'est pas envoyé.
export function buildPrompt(template, url, page = null) {
  const base = template.replaceAll("{url}", url);
  const hasSlot = base.includes("{content}");
  const text = page?.text?.trim();

  if (!text) {
    return base.replaceAll("{content}", "").trim().slice(0, MAX_PROMPT);
  }

  const header = HEADERS[page.source] ?? HEADERS.page;
  const shell = (body) => `${header}\n"""\n${body}\n"""`;
  const withContent = (body) =>
    hasSlot
      ? base.replace("{content}", () => shell(body)).replaceAll("{content}", "") // () => : pas d'interprétation de $&
      : `${base}\n\n${shell(body)}`;

  // Place disponible pour le texte une fois le reste du prompt compté.
  const budget = MAX_PROMPT - withContent("").length;
  if (budget <= TRUNCATED.length) return base.replaceAll("{content}", "").trim().slice(0, MAX_PROMPT);

  const body = text.length <= budget ? text : text.slice(0, budget - TRUNCATED.length) + TRUNCATED;
  return withContent(body);
}
