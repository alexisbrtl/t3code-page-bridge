// Détermine le mode d'une URL : "review" (PR/MR), "video" (site supporté par yt-dlp) ou "tldr".
// Fichier sans dépendance à l'API chrome pour pouvoir être testé avec Node.

// PR / MR, quel que soit l'hôte (cloud ou auto-hébergé) : on se base sur le chemin.
const REVIEW_PATTERNS = [
  /^\/[^/]+\/[^/]+\/pull\/\d+/,                  // GitHub, GitHub Enterprise
  /^\/(?:[^/]+\/)+-\/merge_requests\/\d+/,       // GitLab (groupes et sous-groupes)
  /^\/[^/]+\/[^/]+\/pulls\/\d+/,                 // Gitea, Forgejo, Codeberg
  /^\/(?:projects|users)\/[^/]+\/repos\/[^/]+\/pull-requests\/\d+/, // Bitbucket Server
  /^\/[^/]+\/[^/]+\/pull-requests\/\d+/,         // Bitbucket Cloud
];

// Sous-ensemble des sites les plus courants parmi ceux supportés par yt-dlp.
// Chaque entrée : domaine (sous-domaines inclus) et, si besoin, motif de chemin d'une page vidéo.
const VIDEO_SITES = [
  ["youtube.com", /^\/(watch|shorts\/|live\/|embed\/)/],
  ["youtu.be", /^\/[\w-]{6,}/],
  ["youtube-nocookie.com", /^\/embed\//],
  ["vimeo.com", /^\/(\d+|channels\/[^/]+\/\d+|showcase\/)/],
  ["dailymotion.com", /^\/video\//],
  ["dai.ly", /^\/\w+/],
  ["twitch.tv", /^\/(videos\/\d+|[^/]+\/clip\/|[^/]+\/?$)/],
  ["clips.twitch.tv", null],
  ["tiktok.com", /\/video\/\d+/],
  ["instagram.com", /^\/(reel|reels|tv)\//],
  ["facebook.com", /^\/(watch|reel\/|[^/]+\/videos\/)/],
  ["fb.watch", null],
  ["rumble.com", /^\/v\w+/],
  ["odysee.com", /^\/@[^/]+\/[^/]+/],
  ["bilibili.com", /^\/video\//],
  ["nicovideo.jp", /^\/watch\//],
  ["ted.com", /^\/talks\//],
  ["arte.tv", /\/videos\//],
  ["france.tv", /\.html$/],
  ["vk.com", /^\/(video|clip)/],
  ["streamable.com", /^\/\w+/],
  ["loom.com", /^\/share\//],
  ["kick.com", /^\/[^/]+\/(videos|clips)\//],
  ["soundcloud.com", /^\/[^/]+\/[^/]+/],
  ["podcasts.apple.com", /\?i=\d+|\/id\d+/],
];

function hostMatches(host, domain) {
  return host === domain || host.endsWith("." + domain);
}

export function classify(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  if (REVIEW_PATTERNS.some((re) => re.test(url.pathname))) return "review";

  const host = url.hostname.toLowerCase();
  const pathAndQuery = url.pathname + url.search;
  for (const [domain, pathRe] of VIDEO_SITES) {
    if (hostMatches(host, domain) && (!pathRe || pathRe.test(pathAndQuery))) return "video";
  }
  return "tldr";
}

// Apparence de la touche affichée dans la page, selon le mode.
export const MODES = {
  tldr: { label: "TLDR", accent: "#4c6ef5", icon: "squeeze", title: "Résumer cette page avec T3 Code" },
  video: { label: "TLDR", accent: "#e03131", icon: "squeeze", title: "Résumer cette vidéo avec T3 Code" },
  review: { label: "Review", accent: "#2f9e44", icon: "review", title: "Guide de review de cette PR avec T3 Code" },
};

export const DEFAULT_PROMPTS = {
  tldr: "Fais moi un résumé du contenu de cette page: {url}",
  video:
    "Fais moi un résumé de cette vidéo: {url}\n" +
    "Utilise yt-dlp pour récupérer les sous-titres ou la transcription (--write-auto-subs --skip-download), " +
    "sans télécharger la vidéo. Donne les points clés avec leurs timestamps.",
  review:
    "Lie cette pull request à ce thread, puis écris un guide de review pour elle: {url}",
};
