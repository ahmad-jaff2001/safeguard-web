const LOCAL_API_URL = "http://localhost/copyright_api/check_hash.php";
const STORAGE_KEY = "safeguard_hashes_v1";

// ================= تێرمیناڵی زیندووی سیستەم =================
const cyberLog = document.getElementById("cyberLog");

function logTerminal(tag, message, type = "normal") {
  if (!cyberLog) return;
  const now = new Date().toTimeString().split(" ")[0];
  const line = document.createElement("div");
  line.className = `log-line ${type}`;
  line.textContent = `[${now}] [${tag}] ${message}`;
  cyberLog.appendChild(line);
  cyberLog.scrollTop = cyberLog.scrollHeight;
}

logTerminal("BOOT", "SafeGuard Cyber Shield v3.0 initialized.", "info");
logTerminal("MATRIX", "Dual-direction code stream active (DOWN + UP).", "normal");

// ================= پاشبنەمای کۆدی جووڵاوی دوو ئاراستە (بۆ خوارەوە و سەرەوە) =================
(function initDualMatrixRain() {
  const matrixCanvas = document.getElementById("matrixCanvas");
  const mCtx = matrixCanvas.getContext("2d");

  const chars = "01アイウエオカキクケコサシスセソタチツテトABCDEF0123456789#$%&*<>/{}[]";
  const fontSize = 15;
  let columns = 0;
  let drops = [];
  let speeds = [];

  function setupMatrix() {
    matrixCanvas.width = window.innerWidth;
    matrixCanvas.height = window.innerHeight;
    columns = Math.ceil(matrixCanvas.width / fontSize);
    const maxRows = Math.ceil(matrixCanvas.height / fontSize);

    drops = [];
    speeds = [];
    for (let i = 0; i < columns; i++) {
      drops[i] = Math.random() * maxRows;
      speeds[i] = 0.45 + Math.random() * 0.55;
    }
  }

  setupMatrix();
  window.addEventListener("resize", setupMatrix);

  function drawFrame() {
    // شاردنەوەی هێواش بۆ دروستکردنی کلکی کۆدەکان لە هەردوو ئاراستەکەدا
    mCtx.fillStyle = "rgba(2, 6, 11, 0.085)";
    mCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);

    mCtx.font = `bold ${fontSize}px Consolas, monospace`;
    const maxRows = Math.ceil(matrixCanvas.height / fontSize);

    for (let i = 0; i < columns; i++) {
      const char = chars[Math.floor(Math.random() * chars.length)];
      const x = i * fontSize;
      const y = drops[i] * fontSize;

      // ستوونە جووتەکان: لە سەرەوە بەرەو خوارەوە (سەوزی نیۆن)
      // ستوونە تاکەکان: لە خوارەوە بەرەو سەرەوە (شینی سایبەری)
      const isGoingDown = i % 2 === 0;

      if (isGoingDown) {
        mCtx.fillStyle = Math.random() > 0.92 ? "#d8ffec" : "#00ff88";
        mCtx.fillText(char, x, y);
        drops[i] += speeds[i];

        if (drops[i] > maxRows && Math.random() > 0.96) {
          drops[i] = 0;
        }
      } else {
        mCtx.fillStyle = Math.random() > 0.92 ? "#e0fbff" : "#00e5ff";
        mCtx.fillText(char, x, y);
        drops[i] -= speeds[i];

        if (drops[i] < 0 && Math.random() > 0.96) {
          drops[i] = maxRows;
        }
      }
    }

    requestAnimationFrame(drawFrame);
  }

  drawFrame();
})();

// ================= گۆڕینی نێوان بەشەکان =================
const tabButtons = document.querySelectorAll(".tab-btn");
const toolSections = document.querySelectorAll(".tool-section");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    toolSections.forEach((s) => s.classList.remove("active"));
    btn.classList.add("active");
    const target = document.getElementById(btn.dataset.target);
    if (target) {
      target.classList.add("active");
      logTerminal("NAV", `Switched active module -> ${btn.dataset.target}`, "info");
    }
  });
});

// کاریگەریی لاربوونەوەی 3D
document.querySelectorAll(".tilt-card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(950px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "perspective(950px) rotateY(0deg) rotateX(0deg)";
  });
});

// ================= بەشی ١: پاراستنی وێنە (pHash Shield) =================
const imageInput = document.getElementById("imageInput");
const pickImageBtn = document.getElementById("pickImageBtn");
const uploadBox = document.getElementById("uploadBox");
const previewGrid = document.getElementById("previewGrid");
const imagePreview = document.getElementById("imagePreview");
const hashOutput = document.getElementById("hashOutput");
const statusBadge = document.getElementById("statusBadge");
const statusMessage = document.getElementById("statusMessage");
const userIdInput = document.getElementById("userIdInput");
const clearHashesBtn = document.getElementById("clearHashesBtn");
const canvas = document.getElementById("hashCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

pickImageBtn.addEventListener("click", () => imageInput.click());

clearHashesBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  logTerminal("DB", "Local demo hash registry cleared.", "warn");
  setStatus("neutral", "داتابەیس پاککرایەوە", "هەموو هاشە تۆمارکراوەکانی دیمۆ سڕانەوە.");
});

imageInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) {
    processImageFile(file);
    imageInput.value = "";
  }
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
    message: "وێنەکە پشکنینی بۆ کرا و پەنجەمۆرە ٦٤-بتییەکەی بە سەلامەتی تۆمار کرا."
  };
}

async function sendHashToServer(hash) {
  const userId = userIdInput.value.trim() || "123";
  setStatus("neutral", "خەریکی سکان...", "بەراوردکردنی پەنجەمۆری بینراوی وێنە لەناو سیستەمدا.");
  logTerminal("pHash", `Generated 64-bit hash: ${hash.slice(0, 18)}...`, "info");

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
        logTerminal("ALERT", "Duplicate/protected image detected via API!", "danger");
        return;
      }
      if (result.status === "safe") {
        setStatus("safe", "سەلامەت و تۆمارکراو", result.message);
        logTerminal("OK", "Image hash registered cleanly on server.", "normal");
        return;
      }
    } catch (_) {
      logTerminal("NET", "Local XAMPP offline -> switching to Client Vault mode.", "warn");
    }
  }

  const localResult = checkInBrowserStorage(hash, userId);
  if (localResult.status === "blocked") {
    setStatus("blocked", "قەدەغەکراو / کۆپیرایت", localResult.message);
    logTerminal("BLOCK", "Match found in hash vault! Image blocked.", "danger");
  } else {
    setStatus("safe", "سەلامەت و تۆمارکراو", localResult.message);
    logTerminal("SAFE", "No collision found. Hash saved to vault.", "normal");
  }
}

function processImageFile(file) {
  logTerminal("SCAN", `Reading local image: ${file.name}`, "info");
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

// ================= بەشی ٢: پشکنینی لینکی ساختە =================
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
    riskProgressBar.style.background = "#ff2a5f";
    linkDomainInfo.textContent = "";
    linkFindingsList.innerHTML = `<li class="flag-danger">تکایە لینکەکە بە تەواوی دابنێ.</li>`;
    logTerminal("URL", "Invalid URL syntax provided.", "danger");
    return;
  }

  linkDomainInfo.textContent = `TARGET DOMAIN: ${analysis.host}`;
  riskScoreText.textContent = `${analysis.risk}%`;
  riskProgressBar.style.width = `${analysis.risk}%`;

  if (analysis.risk >= 50) {
    linkVerdictBadge.className = "status-pill blocked";
    linkVerdictBadge.textContent = "مەترسیدار • ئەگەری ساختەبوون زۆر بەرزە";
    linkVerdictTitle.textContent = "ئاگاداربە! ئەم لینکە مەکەرەوە و زانیاری تێدا مەنووسە";
    riskProgressBar.style.background = "#ff2a5f";
    logTerminal("PHISH", `HIGH RISK (${analysis.risk}%) -> ${analysis.host}`, "danger");
  } else if (analysis.risk >= 20) {
    linkVerdictBadge.className = "status-pill warning";
    linkVerdictBadge.textContent = "گوماناوی • پێویستی بە وریاییە";
    linkVerdictTitle.textContent = "چەند نیشانەیەکی گوماناوی لەم لینکەدا هەیە";
    riskProgressBar.style.background = "#ffb800";
    logTerminal("WARN", `SUSPICIOUS (${analysis.risk}%) -> ${analysis.host}`, "warn");
  } else {
    linkVerdictBadge.className = "status-pill safe";
    linkVerdictBadge.textContent = "سەلامەت • هیچ نیشانەیەکی ساختە نەدۆزرایەوە";
    linkVerdictTitle.textContent = "پێکهاتەی لینکەکە سروشتی و پارێزراوە";
    riskProgressBar.style.background = "#00ff88";
    logTerminal("SAFE", `CLEAN (${analysis.risk}%) -> ${analysis.host}`, "normal");
  }

  linkFindingsList.innerHTML = analysis.findings
    .map((item) => `<li class="${item.type === "danger" ? "flag-danger" : "flag-safe"}">${item.text}</li>`)
    .join("");
}

// ================= بەشی ٣: فلتەری ڤیدیۆی نەشیاو (AI NSFW Shield) =================
const videoInput = document.getElementById("videoInput");
const pickVideoBtn = document.getElementById("pickVideoBtn");
const videoUploadBox = document.getElementById("videoUploadBox");
const videoResultBox = document.getElementById("videoResultBox");
const videoVerdictBadge = document.getElementById("videoVerdictBadge");
const videoVerdictTitle = document.getElementById("videoVerdictTitle");
const videoRiskText = document.getElementById("videoRiskText");
const videoProgressBar = document.getElementById("videoProgressBar");
const videoDetailsText = document.getElementById("videoDetailsText");
const videoCanvas = document.getElementById("videoFrameCanvas");
const videoCtx = videoCanvas.getContext("2d");

let nsfwModelPromise = null;
function getNsfwModel() {
  if (!nsfwModelPromise) {
    logTerminal("AI", "Loading TensorFlow NSFW neural model...", "info");
    nsfwModelPromise = nsfwjs.load();
  }
  return nsfwModelPromise;
}

pickVideoBtn.addEventListener("click", () => videoInput.click());

videoInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) {
    analyzeVideoFile(file);
    videoInput.value = "";
  }
});

videoUploadBox.addEventListener("dragover", (event) => {
  event.preventDefault();
  videoUploadBox.classList.add("dragover");
});

videoUploadBox.addEventListener("dragleave", () => videoUploadBox.classList.remove("dragover"));

videoUploadBox.addEventListener("drop", (event) => {
  event.preventDefault();
  videoUploadBox.classList.remove("dragover");
  const file = event.dataTransfer.files?.[0];
  if (file && file.type.startsWith("video/")) analyzeVideoFile(file);
});

function seekVideoTo(video, seconds) {
  return new Promise((resolve) => {
    if (Math.abs(video.currentTime - seconds) < 0.02) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    }, 2500);

    const onSeeked = () => {
      clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      resolve();
    };
    video.addEventListener("seeked", onSeeked);
    video.currentTime = seconds;
  });
}

async function analyzeVideoFile(file) {
  videoResultBox.hidden = false;
  videoVerdictBadge.className = "status-pill neutral";
  videoVerdictBadge.textContent = "خەریکی سکانکردنی AI...";
  videoVerdictTitle.textContent = "پشکنینی فرەیمەکانی ڤیدیۆ لەناو براوسەر";
  videoDetailsText.textContent = "تکایە چەند چرکەیەک چاوەڕێ بکە تا فرەیمە سەرەکییەکان شیدەکرێنەوە...";
  videoRiskText.textContent = "0%";
  videoProgressBar.style.width = "12%";
  videoProgressBar.style.background = "#00e5ff";

  logTerminal("VIDEO", `Scanning local video: ${file.name}`, "info");

  const videoUrl = URL.createObjectURL(file);
  const tempVideo = document.createElement("video");
  tempVideo.src = videoUrl;
  tempVideo.muted = true;
  tempVideo.playsInline = true;
  tempVideo.preload = "auto";

  try {
    await new Promise((resolve, reject) => {
      tempVideo.addEventListener("loadedmetadata", resolve, { once: true });
      tempVideo.addEventListener("error", reject, { once: true });
    });

    if (typeof nsfwjs === "undefined") {
      throw new Error("NSFWJS CDN unavailable");
    }

    const model = await getNsfwModel();
    const duration = Math.max(tempVideo.duration || 1, 1);
    const sampleCount = Math.min(8, Math.max(3, Math.floor(duration)));
    let maxUnsafeScore = 0;
    let flaggedFrameTime = null;
    let detectedCategory = "Neutral";

    for (let i = 0; i < sampleCount; i++) {
      const targetTime = (duration / (sampleCount + 1)) * (i + 1);
      await seekVideoTo(tempVideo, targetTime);

      videoCtx.drawImage(tempVideo, 0, 0, 224, 224);
      const predictions = await model.classify(videoCanvas);

      const pornScore = predictions.find((p) => p.className === "Porn")?.probability || 0;
      const hentaiScore = predictions.find((p) => p.className === "Hentai")?.probability || 0;
      const sexyScore = predictions.find((p) => p.className === "Sexy")?.probability || 0;

      const frameRisk = Math.max(pornScore, hentaiScore, sexyScore * 0.75);
      const stepProgress = Math.round(((i + 1) / sampleCount) * 100);
      videoProgressBar.style.width = `${stepProgress}%`;
      logTerminal("FRAME", `Checked frame ${i + 1}/${sampleCount} @ ${targetTime.toFixed(1)}s -> top: ${predictions[0].className}`, "info");

      if (frameRisk > maxUnsafeScore) {
        maxUnsafeScore = frameRisk;
        flaggedFrameTime = targetTime.toFixed(1);
        detectedCategory = predictions[0].className;
      }

      if (pornScore >= 0.6 || hentaiScore >= 0.6 || sexyScore >= 0.8) {
        break;
      }
    }

    const riskPercent = Math.min(100, Math.round(maxUnsafeScore * 100));
    videoRiskText.textContent = `${riskPercent}%`;
    videoProgressBar.style.width = `${riskPercent}%`;

    if (riskPercent >= 55) {
      videoVerdictBadge.className = "status-pill blocked";
      videoVerdictBadge.textContent = "قەدەغەکراو • ناوەرۆکی نەشیاو دۆزرایەوە";
      videoVerdictTitle.textContent = "ئەم ڤیدیۆیە دیمەنی ڕووت یان نەشیاوی تێدایە و بلۆک کرا";
      videoDetailsText.textContent = `لە چرکەی (${flaggedFrameTime}s) ناوەرۆکی نەشیاو (${detectedCategory}) بە ڕێژەی ${riskPercent}% دەستنیشان کرا.`;
      videoProgressBar.style.background = "#ff2a5f";
      logTerminal("BLOCK", `Explicit content detected at ${flaggedFrameTime}s (${riskPercent}%).`, "danger");
    } else {
      videoVerdictBadge.className = "status-pill safe";
      videoVerdictBadge.textContent = "سەلامەت • پشکنینی AIـی تێپەڕاند";
      videoVerdictTitle.textContent = "هیچ دیمەنێکی ڕووت یان نەشیاو نەدۆزرایەوە";
      videoDetailsText.textContent = `${sampleCount} فرەیمی جیاواز لە ڤیدیۆکە پشکنران و ناوەرۆکەکە سەلامەتە.`;
      videoProgressBar.style.background = "#00ff88";
      logTerminal("SAFE", `Video passed AI moderation (${sampleCount} frames clean).`, "normal");
    }
  } catch (err) {
    videoVerdictBadge.className = "status-pill warning";
    videoVerdictBadge.textContent = "هەڵە لە پشکنین";
    videoVerdictTitle.textContent = "نەتوانرا پشکنین بۆ ئەم ڤیدیۆیە بکرێت";
    videoDetailsText.textContent = "دڵنیابە لە بوونی ئینتەرنێت بۆ بارکردنی مۆدێلی AI و فۆرماتی ڤیدیۆکە (MP4/WEBM).";
    logTerminal("ERR", `Video analysis aborted: ${err.message}`, "danger");
  } finally {
    URL.revokeObjectURL(videoUrl);
  }
}
