// Injectée dans la page via chrome.scripting.executeScript : doit rester autonome
// (aucune variable extérieure). Renvoie le texte sélectionné, sinon le texte principal.
export function extractPageText() {
  const selection = String(window.getSelection?.() ?? "").trim();
  if (selection) return { source: "selection", text: selection };

  const root =
    document.querySelector("article") ||
    document.querySelector("main, [role=main]") ||
    document.body;
  if (!root) return { source: "none", text: "" };

  const clone = root.cloneNode(true);
  clone
    .querySelectorAll(
      "script, style, noscript, template, svg, canvas, iframe, nav, header, footer, aside, form, button, " +
        "[aria-hidden=true], [hidden], [role=navigation], [role=banner], [role=contentinfo], [role=complementary]"
    )
    .forEach((el) => el.remove());

  // Un élément détaché n'a pas de mise en page : on marque les blocs pour garder les retours à la ligne.
  clone
    .querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, pre, blockquote, tr, br, div, section, dt, dd, figcaption")
    .forEach((el) => el.append("\n"));
  clone.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((el) => el.prepend("\n"));

  const text = clone.textContent
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { source: "page", text };
}
