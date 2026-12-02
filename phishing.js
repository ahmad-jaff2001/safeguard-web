const urlInput = document.getElementById("urlInput");
const analyzeUrlBtn = document.getElementById("analyzeUrlBtn");
const linkResultBox = document.getElementById("linkResultBox");
const linkVerdictBadge = document.getElementById("linkVerdictBadge");
const linkVerdictTitle = document.getElementById("linkVerdictTitle");
const riskScoreText = document.getElementById("riskScoreText");
const riskProgressBar = document.getElementById("riskProgressBar");
const linkDomainInfo = document.getElementById("linkDomainInfo");
const linkFindingsList = document.getElementById("linkFindingsList");

document.querySelectorAll(".sample-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    urlInput.value = chip.dataset.url;
    runUrlAnalysis();
  });
});

analyzeUrlBtn.addEventListener("click", runUrlAnalysis);
urlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runUrlAnalysis();
});

window.analyzeUrl = function (rawInput) {
  const trimmed = rawInput.trim();
  const hasExplicitHttp = /^http:\/\//i.test(trimmed);
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const fullUrl = normalized.toLowerCase();
  let risk = 0;
  const findings = [];

  const officialDomains = [
    "facebook.com", "instagram.com", "tiktok.com", "snapchat.com",
    "whatsapp.com", "google.com", "youtube.com", "apple.com",
    "microsoft.com", "telegram.org", "x.com", "twitter.com",
    "fib.iq", "qicard.net", "vercel.app", "github.com"
  ];

  const isOfficial = officialDomains.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  );

  if (hasExplicitHttp) {
    risk += 25;
    findings.push({ type: "danger", text: "لینکەکە پرۆتۆکۆڵی ناپارێزراوی HTTP بەکاردەهێنێت و بڕوانامەی SSLـی نییە." });
  } else {
    findings.push({ type: "safe", text: "پەیوەندییەکە پرۆتۆکۆڵی کۆدکراوی HTTPS بەکاردەهێنێت." });
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    risk += 45;
    findings.push({ type: "danger", text: "مەترسیدارە: لەجیاتی ناوی دۆمەینی فەرمی، ژمارەی IP ڕاستەوخۆ بەکارهاتووە." });
  }

  if (host.includes("xn--")) {
    risk += 45;
    findings.push({ type: "danger", text: "پیتی فێڵاوی نێودەوڵەتی (Punycode) تێدایە بۆ لاساییکردنەوەی دۆمەینی فەرمی." });
  }

  if (trimmed.includes("@")) {
    risk += 50;
    findings.push({ type: "danger", text: "بوونی هێمای (@) لەناو لینکدا فێڵێکی باوە بۆ گواستنەوەی بەکارهێنەر بۆ سێرڤەری ساختە." });
  }

  const brandPatterns = [
    /faceb[o0]{2}k/, /fb-/, /instagran/, /instagram/, /tiktok/,
    /snapchat/, /whatsapp/, /google/, /gmail/, /icloud/, /apple/,
    /qicard/, /rafidain/, /fib/, /asiacell/, /korek/, /pubg/, /binance/, /meta-verify/
  ];

  if (isOfficial) {
    findings.push({ type: "safe", text: `دۆمەینی سەرەکی (${host}) سەر بە پلاتفۆرمێکی فەرمی و متمانەپێکراوە.` });
  } else if (brandPatterns.some((rx) => rx.test(fullUrl))) {
    risk += 50;
    findings.push({ type: "danger", text: "لاساییکردنەوەی براند (Phishing): ناوی کۆمپانیای ناسراو بەکارهاتووە بەڵام دۆمەینەکەی فەرمی نییە!" });
  }

  const riskyTlds = [".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".click", ".buzz", ".icu", ".support", ".online"];
  if (riskyTlds.some((tld) => host.endsWith(tld))) {
    risk += 25;
    findings.push({ type: "danger", text: "پاشگری دۆمەینەکە (TLD) لەو جۆرانەیە کە زۆرترین جار بۆ فیشینگ بەکاردەهێنرێت." });
  }

  const baitWords = ["login", "verify", "secure", "account", "suspended", "password", "free", "gift", "prize", "followers", "badge", "bonus"];
  const matchedBaits = baitWords.filter((w) => fullUrl.includes(w));
  if (!isOfficial && matchedBaits.length > 0) {
    risk += 20;
    findings.push({ type: "danger", text: `وشەی فێڵاوی تێدایە (${matchedBaits.join(", ")}) کە بۆ هەڵخەڵەتاندن بەکاردێن.` });
  }

  const shorteners = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "shorturl.at"];
  if (shorteners.includes(host)) {
    risk += 25;
    findings.push({ type: "danger", text: "لینکی کورتکراوەیە (Shortener)؛ ناونیشانە ڕاستەقینەکەی شاردراوەتەوە." });
  }

  if ((host.match(/-/g) || []).length >= 2 || host.split(".").length >= 4) {
    risk += 15;
    findings.push({ type: "danger", text: "زۆریی هێڵی لێکدەر (-) یان سەبدۆمەین نیشانەی شاردنەوەی سەرچاوەی ڕاستەقینەیە." });
  }

  risk = Math.min(100, risk);
  return { host, risk, findings, normalized };
};

function runUrlAnalysis() {
  const value = urlInput.value.trim();
  if (!value) return;

  const analysis = window.analyzeUrl(value);
  linkResultBox.hidden = false;

  if (!analysis) {
    linkVerdictBadge.className = "status-pill blocked";
    linkVerdictBadge.textContent = "لینکێکی نادروست";
    linkVerdictTitle.textContent = "شێوازی لینکەکە هەڵەیە و ناخوێندرێتەوە";
    riskScoreText.textContent = "100%";
    riskProgressBar.style.width = "100%";
    riskProgressBar.style.background = "#ff2a5f";
    linkDomainInfo.textContent = "";
    linkFindingsList.innerHTML = `<li class="flag-danger">تکایە لینکەکە بە تەواوی دابنێ.</li>`;
    return;
  }

  linkDomainInfo.textContent = `TARGET DOMAIN: ${analysis.host}`;
  riskScoreText.textContent = `${analysis.risk}%`;
  riskProgressBar.style.width = `${analysis.risk}%`;

  if (analysis.risk >= 50) {
    linkVerdictBadge.className = "status-pill blocked";
    linkVerdictBadge.textContent = "ئاستی مەترسی بەرز • ئەگەری ساختەبوون زۆرە";
    linkVerdictTitle.textContent = "ئاگاداربە! ئەم لینکە مەکەرەوە و زانیاری تێدا مەنووسە";
    riskProgressBar.style.background = "#ff2a5f";
    window.logTerminal("PHISH", `HIGH RISK (${analysis.risk}%) -> ${analysis.host}`, "danger");
  } else if (analysis.risk >= 20) {
    linkVerdictBadge.className = "status-pill warning";
    linkVerdictBadge.textContent = "گوماناوی • پێویستی بە وریاییە";
    linkVerdictTitle.textContent = "چەند نیشانەیەکی گوماناوی لەم لینکەدا هەیە";
    riskProgressBar.style.background = "#ffb800";
    window.logTerminal("WARN", `SUSPICIOUS (${analysis.risk}%) -> ${analysis.host}`, "warn");
  } else {
    linkVerdictBadge.className = "status-pill safe";
    linkVerdictBadge.textContent = "مەترسی نزم • نیشانەی ساختە نەدۆزرایەوە";
    linkVerdictTitle.textContent = "پێکهاتەی لینکەکە سروشتی و پارێزراوە";
    riskProgressBar.style.background = "#00ff88";
    window.logTerminal("SAFE", `CLEAN (${analysis.risk}%) -> ${analysis.host}`, "normal");
  }

  linkFindingsList.innerHTML = analysis.findings
    .map((item) => `<li class="${item.type === "danger" ? "flag-danger" : "flag-safe"}">${item.text}</li>`)
    .join("");
}