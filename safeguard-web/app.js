const LOCAL_API_URL = "http://localhost/copyright_api/check_hash.php";
const STORAGE_KEY = "safeguard_hashes_v1";

// گۆڕینی نێوان بەشی وێنە و بەشی پشکنینی لینک
const tabButtons = document.querySelectorAll(".tab-btn");
const toolSections = document.querySelectorAll(".tool-section");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    toolSections.forEach((s) => s.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.target).classList.add("active");
  });
});

// کاریگەریی لاربوونەوەی 3D لەسەر کارتە شووشەییەکان
document.querySelectorAll(".tilt-card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
  });
});

// ================= بەشی یەکەم: pHash Image Shield =================
const imageInput = document.getElementById("imageInput");
const pickImageBtn = document.getElementById("pickImageBtn");
const uploadBox = document.getElementById("uploadBox");
const previewGrid = document.getElementById("previewGrid");
const imagePreview = document.getElementById("imagePreview");
const hashOutput = document.getElementById("hashOutput");
const statusBadge = document.getElementById("statusBadge");
const statusMessage = document.getElementById("statusMessage");
const userIdInput = document.getElementById("userIdInput");
const canvas = document.getElementById("hashCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

pickImageBtn.addEventListener("click", () => imageInput.click());

imageInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) processImageFile(file);
});

uploadBox.addEventListener("dragover", (event) => {
  event.preventDefault();
  uploadBox.classList.add("dragover");
});

uploadBox.addEventListener("dragleave", () => uploadBox.classList.remove("dragover"));

uploadBox.addEventListener("drop", (event) => {
  event.preventDefault();
  uploadBox.classList.remove("dragover");
  const file = event.dataTransfer.files?.[0];
  if (file && file.type.startsWith("image/")) processImageFile(file);
});

function setStatus(type, label, message) {
  statusBadge.className = `status-pill ${type}`;
  statusBadge.textContent = label;
  statusMessage.textContent = message;
}

function computeAverageHashFromImage(imgElement) {
  ctx.clearRect(0, 0, 8, 8);
  ctx.drawImage(imgElement, 0, 0, 8, 8);
  const { data } = ctx.getImageData(0, 0, 8, 8);

  const luminances = [];
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    luminances.push(lum);
    sum += lum;
  }

  const avg = Math.floor(sum / luminances.length);
  return luminances.map((val) => (val >= avg ? "1" : "0")).join("");
}

function getHammingDistance(hash1, hash2) {
  let distance = 0;
  const len = Math.min(hash1.length, hash2.length);
  for (let i = 0; i < len; i++) {
    if (hash1[i] !== hash2[i]) distance++;
  }
  return distance;
}

function checkInBrowserStorage(hash, userId) {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

  for (const item of stored) {
    const dist = getHammingDistance(hash, item.hash);
    if (dist <= 5) {
      return {
        status: "blocked",
        message: `ئاگاداری! ئەم وێنەیە پێشتر تۆمار کراوە یان هاوشێوەیە (مەودای هامینگ: ${dist}).`
      };
    }
  }

  stored.push({ hash, userId, createdAt: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

  return {
    status: "safe",
    message: "وێنەکە پشکنینی بۆ کرا و پەنجەمۆرەکەی بە سەلامەتی لە سیستەمدا تۆمار کرا."
  };
}

async function sendHashToServer(hash) {
  const userId = userIdInput.value.trim() || "123";
  setStatus("neutral", "دەپشکنرێت...", "خەریکی دروستکردن و بەراوردکردنی هاشی وێنەکە.");

  const isLocalHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

  if (isLocalHost) {
    const formData = new URLSearchParams();
    formData.append("image_hash", hash);
    formData.append("user_id", userId);

    try {
      const response = await fetch(LOCAL_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString()
      });
      const result = await response.json();
      if (result.status === "blocked") {
        setStatus("blocked", "قەدەغەکراو / کۆپیرایت", result.message);
        return;
      }
      if (result.status === "safe") {
        setStatus("safe", "سەلامەت و تۆمارکراو", result.message);
        return;
      }
    } catch (_) {
      // گەڕانەوە بۆ دۆخی ناوخۆیی براوسەر
    }
  }

  const localResult = checkInBrowserStorage(hash, userId);
  if (localResult.status === "blocked") {
    setStatus("blocked", "قەدەغەکراو / کۆپیرایت", localResult.message);
  } else {
    setStatus("safe", "سەلامەت و تۆمارکراو", localResult.message);
  }
}

function processImageFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    imagePreview.src = reader.result;
    previewGrid.hidden = false;
    imagePreview.onload = async () => {
      const hash = computeAverageHashFromImage(imagePreview);
      hashOutput.value = hash;
      await sendHashToServer(hash);
    };
  };
  reader.readAsDataURL(file);
}

// ================= بەشی دووەم: شیکردنەوەی لینکی ساختە =================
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

function analyzeUrl(rawInput) {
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

  // ١. پشکنینی پرۆتۆکۆڵی HTTP
  if (hasExplicitHttp) {
    risk += 25;
    findings.push({
      type: "danger",
      text: "لینکەکە پرۆتۆکۆڵی ناپارێزراوی HTTP بەکاردەهێنێت و بڕوانامەی SSL (قوفڵ)ـی نییە."
    });
  } else {
    findings.push({
      type: "safe",
      text: "پەیوەندییەکە پرۆتۆکۆڵی کۆدکراوی HTTPS بەکاردەهێنێت."
    });
  }

  // ٢. پشکنینی IP Address لەجیاتی دۆمەین
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    risk += 45;
    findings.push({
      type: "danger",
      text: "مەترسیدارە: لینکەکە لەجیاتی ناوی دۆمەینی فەرمی، ژمارەی IP ڕاستەوخۆ بەکاردەهێنێت."
    });
  }

  // ٣. هێرشەکانی Punycode (xn--)
  if (host.includes("xn--")) {
    risk += 45;
    findings.push({
      type: "danger",
      text: "پیتی فێڵاوی نێودەوڵەتی (Punycode) تێدایە بۆ لاساییکردنەوەی ناوی سایتە فەرمییەکان."
    });
  }

  // ٤. فێڵی هێمای @ لەناو لینکدا
  if (trimmed.includes("@")) {
    risk += 50;
    findings.push({
      type: "danger",
      text: "بوونی هێمای (@) لەناو لینکدا فێڵێکی باوە بۆ بردنی بەکارهێنەر بۆ سێرڤەرێکی ساختە."
    });
  }

  // ٥. لاساییکردنەوەی براندەکان (Typosquatting)
  const brandPatterns = [
    /faceb[o0]{2}k/, /fb-/, /instagran/, /instagram/, /tiktok/,
    /snapchat/, /whatsapp/, /google/, /gmail/, /icloud/, /apple/,
    /qicard/, /rafidain/, /fib/, /asiacell/, /korek/, /pubg/, /binance/, /meta-verify/
  ];

  if (isOfficial) {
    findings.push({
      type: "safe",
      text: `دۆمەینی سەرەکی (${host}) سەر بە پلاتفۆرمێکی فەرمی و ناسراوە.`
    });
  } else if (brandPatterns.some((rx) => rx.test(fullUrl))) {
    risk += 50;
    findings.push({
      type: "danger",
      text: "لاساییکردنەوەی براند (Phishing): ناوی کۆمپانیا یان تۆڕێکی ناسراوی تێدایە بەڵام دۆمەینەکەی فەرمی نییە!"
    });
  }

  // ٦. پاشگرە گوماناوییەکان (Suspicious TLDs)
  const riskyTlds = [".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".click", ".buzz", ".icu", ".support", ".online"];
  if (riskyTlds.some((tld) => host.endsWith(tld))) {
    risk += 25;
    findings.push({
      type: "danger",
      text: "پاشگری دۆمەینەکە (TLD) لەو جۆرانەیە کە زۆرترین جار بۆ دروستکردنی لینکی ساختە بەکاردەهێنرێت."
    });
  }

  // ٧. وشە هاندەر و فێڵاوییەکان
  const baitWords = ["login", "verify", "secure", "account", "suspended", "password", "free", "gift", "prize", "followers", "badge", "bonus"];
  const matchedBaits = baitWords.filter((w) => fullUrl.includes(w));
  if (!isOfficial && matchedBaits.length > 0) {
    risk += 20;
    findings.push({
      type: "danger",
      text: `وشەی فێڵاوی و هاندەری تێدایە (${matchedBaits.join(", ")}) کە بۆ هەڵخەڵەتاندن و دزینی زانیاری بەکاردێن.`
    });
  }

  // ٨. لینکە کورتکراوەکان
  const shorteners = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "shorturl.at"];
  if (shorteners.includes(host)) {
    risk += 25;
    findings.push({
      type: "danger",
      text: "ئەمە لینکێکی کورتکراوەیە (URL Shortener)؛ ناونیشانە ڕاستەقینەکەی شاردراوەتەوە و پێویستە بە وریایی مامەڵەی لەگەڵ بکرێت."
    });
  }

  // ٩. زۆریی هێڵی لێکدەر (-) یان سەبدۆمەین
  if ((host.match(/-/g) || []).length >= 2 || host.split(".").length >= 4) {
    risk += 15;
    findings.push({
      type: "danger",
      text: "پێکهاتەی دۆمەینەکە چەندین بەش و هێڵی لێکدەری (-) تێدایە کە نیشانەی شاردنەوەی سەرچاوەی ڕاستەقینەیە."
    });
  }

  risk = Math.min(100, risk);
  return { host, risk, findings };
}

function runUrlAnalysis() {
  const value = urlInput.value.trim();
  if (!value) return;

  const analysis = analyzeUrl(value);
  linkResultBox.hidden = false;

  if (!analysis) {
    linkVerdictBadge.className = "status-pill blocked";
    linkVerdictBadge.textContent = "لینکێکی نادروست";
    linkVerdictTitle.textContent = "شێوازی لینکەکە هەڵەیە و ناخوێندرێتەوە";
    riskScoreText.textContent = "100%";
    riskProgressBar.style.width = "100%";
    riskProgressBar.style.background = "#ef4444";
    linkDomainInfo.textContent = "";
    linkFindingsList.innerHTML = `<li class="flag-danger">تکایە دڵنیابەرەوە لەوەی لینکەکەت بە تەواوی کۆپی کردووە.</li>`;
    return;
  }

  linkDomainInfo.textContent = `Domain: ${analysis.host}`;
  riskScoreText.textContent = `${analysis.risk}%`;
  riskProgressBar.style.width = `${analysis.risk}%`;

  if (analysis.risk >= 50) {
    linkVerdictBadge.className = "status-pill blocked";
    linkVerdictBadge.textContent = "مەترسیدار • ئەگەری ساختەبوون زۆر بەرزە";
    linkVerdictTitle.textContent = "ئاگاداربە! ئەم لینکە مەکەرەوە و زانیاری تێدا مەنووسە";
    riskProgressBar.style.background = "#ef4444";
  } else if (analysis.risk >= 20) {
    linkVerdictBadge.className = "status-pill warning";
    linkVerdictBadge.textContent = "گوماناوی • پێویستی بە وریاییە";
    linkVerdictTitle.textContent = "هەندێک نیشانەی گوماناوی لەم لینکەدا هەیە";
    riskProgressBar.style.background = "#f59e0b";
  } else {
    linkVerdictBadge.className = "status-pill safe";
    linkVerdictBadge.textContent = "سەلامەت • هیچ نیشانەیەکی ساختە نەدۆزرایەوە";
    linkVerdictTitle.textContent = "پێکهاتەی لینکەکە سروشتی و پارێزراوە";
    riskProgressBar.style.background = "#10b981";
  }

  linkFindingsList.innerHTML = analysis.findings
    .map(
      (item) =>
        `<li class="${item.type === "danger" ? "flag-danger" : "flag-safe"}">${item.text}</li>`
    )
    .join("");
}