// ================= ڕێکخستنی Firebase Cloud Firestore =================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "safeguard-495b8.firebaseapp.com",
  projectId: "safeguard-495b8",
  storageBucket: "safeguard-495b8.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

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

logTerminal("BOOT", "SafeGuard Cyber Shield v4.0 initialized.", "info");
logTerminal("MATRIX", "Dual-direction code stream active (DOWN + UP).", "normal");

let firestoreDb = null;
if (typeof firebase !== "undefined" && firebaseConfig.apiKey !== "YOUR_API_KEY") {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    firestoreDb = firebase.firestore();
    logTerminal("CLOUD", `Connected to Firebase Firestore (${firebaseConfig.projectId}).`, "normal");
  } catch (err) {
    logTerminal("CLOUD-ERR", `Firebase init failed: ${err.message}`, "danger");
  }
} else {
  logTerminal("CLOUD-WARN", "Firebase config pending -> running in Local Hash Vault mode.", "warn");
}

// ================= پاشبنەمای کۆدی جووڵاوی دوو ئاراستە =================
(function initDualMatrixRain() {
  const matrixCanvas = document.getElementById("matrixCanvas");
  if (!matrixCanvas) return;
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
    mCtx.fillStyle = "rgba(2, 6, 11, 0.085)";
    mCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);

    mCtx.font = `bold ${fontSize}px Consolas, monospace`;
    const maxRows = Math.ceil(matrixCanvas.height / fontSize);

    for (let i = 0; i < columns; i++) {
      const char = chars[Math.floor(Math.random() * chars.length)];
      const x = i * fontSize;
      const y = drops[i] * fontSize;
      const isGoingDown = i % 2 === 0;

      if (isGoingDown) {
        mCtx.fillStyle = Math.random() > 0.92 ? "#d8ffec" : "#00ff88";
        mCtx.fillText(char, x, y);
        drops[i] += speeds[i];
        if (drops[i] > maxRows && Math.random() > 0.96) drops[i] = 0;
      } else {
        mCtx.fillStyle = Math.random() > 0.92 ? "#e0fbff" : "#00e5ff";
        mCtx.fillText(char, x, y);
        drops[i] -= speeds[i];
        if (drops[i] < 0 && Math.random() > 0.96) drops[i] = maxRows;
      }
    }

    requestAnimationFrame(drawFrame);
  }

  drawFrame();
})();

// ================= گۆڕینی نێوان بەشەکان و کاریگەریی 3D =================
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

// ================= فەنکشنە هاوبەشەکانی pHash و پشکنینی تۆماری پاراستن =================
const canvas = document.getElementById("hashCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });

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

// پشکنینی بێ تۆمارکردن (تەنها بۆ هاوشێوەسازی پێش ناردن لە سۆشیال میدیا)
async function queryProtectedHashOnly(hash) {
  if (firestoreDb) {
    try {
      const snapshot = await firestoreDb.collection("protected_hashes").get();
      for (const doc of snapshot.docs) {
        const data = doc.data();
        if (!data.hash) continue;
        const dist = getHammingDistance(hash, data.hash);
        if (dist <= 5) {
          return {
            matched: true,
            source: "Firebase Cloud Firestore",
            ownerId: data.ownerId || "123",
            distance: dist
          };
        }
      }
    } catch (_) {
      // گەڕانەوە بۆ پشکنینی ناوخۆیی
    }
  }

  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  for (const item of stored) {
    const dist = getHammingDistance(hash, item.hash);
    if (dist <= 5) {
      return {
        matched: true,
        source: "Local Hash Vault",
        ownerId: item.ownerId || "123",
        distance: dist
      };
    }
  }

  return { matched: false };
}

// ================= بەشی ١: پاراستنی وێنە (pHash + Firestore) =================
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

pickImageBtn.addEventListener("click", () => imageInput.click());

clearHashesBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  logTerminal("VAULT", "Local browser hash cache cleared.", "warn");
  setStatus(
    "neutral",
    "تۆماری ناوخۆیی پاککرایەوە",
    "تۆماری ناوخۆیی براوسەر سڕایەوە (تۆمارەکانی داتابەیسی Firestore بە پارێزراوی دەمێننەوە)."
  );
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

function checkInBrowserStorage(hash, ownerId) {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

  for (const item of stored) {
    const dist = getHammingDistance(hash, item.hash);
    if (dist <= 5) {
      return {
        status: "blocked",
        message: `ئاگاداری! ئەم وێنەیە پێشتر بە ناسنامەی (${item.ownerId || "123"}) تۆمار کراوە یان هاوشێوەیە (مەودای هامینگ: ${dist}).`
      };
    }
  }

  stored.push({ hash, ownerId, createdAt: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

  return {
    status: "safe",
    message: `وێنەکە پشکنینی بۆ کرا و پەنجەمۆرە ٦٤-بتییەکەی بە ناسنامەی (${ownerId}) تۆمار کرا. ئێستا دەتوانیت لە بەشی [04] تاقی بکەیتەوە!`
  };
}

async function checkInFirebaseFirestore(hash, ownerId) {
  const snapshot = await firestoreDb.collection("protected_hashes").get();

  for (const doc of snapshot.docs) {
    const data = doc.data();
    if (!data.hash) continue;

    const dist = getHammingDistance(hash, data.hash);
    if (dist <= 5) {
      return {
        status: "blocked",
        message: `قەدەغەکراو! ئەم وێنەیە پێشتر بە ناوی خاوەن ناسنامەی (${data.ownerId || "نەناسراو"}) لە داتابەیسی ئۆنلاین تۆمار کراوە (جیاوازی هامینگ: ${dist}).`
      };
    }
  }

  await firestoreDb.collection("protected_hashes").add({
    hash: hash,
    ownerId: ownerId,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  return {
    status: "safe",
    message: `وێنەکە پشکنینی بۆ کرا و پەنجەمۆرەکەی بە ناوی خاوەن ناسنامەی (${ownerId}) لە Firestore تۆمار کرا. ئێستا لە بەشی [04] بلۆک دەکرێت!`
  };
}

async function sendHashToServer(hash) {
  const ownerId = userIdInput.value.trim() || "123";
  setStatus("neutral", "خەریکی سکان...", "بەراوردکردنی پەنجەمۆری بینراوی وێنە لە تۆماری پاراستندا.");
  logTerminal("pHash", `Generated 64-bit hash: ${hash.slice(0, 18)}...`, "info");

  if (firestoreDb) {
    try {
      logTerminal("FIREBASE", "Querying Firestore protected_hashes collection...", "info");
      const cloudResult = await checkInFirebaseFirestore(hash, ownerId);

      if (cloudResult.status === "blocked") {
        setStatus("blocked", "قەدەغەکراو / مافی پارێزراو", cloudResult.message);
        logTerminal("BLOCK", "Copyright match found in Firestore!", "danger");
      } else {
        setStatus("safe", "سەلامەت و تۆمارکراو (Online DB)", cloudResult.message);
        logTerminal("CLOUD-OK", "Hash registered in Firestore successfully.", "normal");
      }
      return;
    } catch (err) {
      logTerminal("FB-ERR", `Firestore error (${err.message}) -> switching to local vault.`, "warn");
    }
  }

  const isLocalHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

  if (isLocalHost) {
    const formData = new URLSearchParams();
    formData.append("image_hash", hash);
    formData.append("user_id", ownerId);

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
      // گەڕانەوە بۆ یادگەی ناوخۆیی
    }
  }

  const localResult = checkInBrowserStorage(hash, ownerId);
  if (localResult.status === "blocked") {
    setStatus("blocked", "قەدەغەکراو / کۆپیرایت (Local Vault)", localResult.message);
    logTerminal("BLOCK", "Match found in local vault! Image blocked.", "danger");
  } else {
    setStatus("safe", "سەلامەت و تۆمارکراو (Local Vault)", localResult.message);
    logTerminal("SAFE", "No collision found. Hash saved to local vault.", "normal");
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

// ================= بەشی ٢: هەڵسەنگێنەری مەترسیی لینکی ساختە =================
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
    logTerminal("PHISH", `HIGH RISK (${analysis.risk}%) -> ${analysis.host}`, "danger");
  } else if (analysis.risk >= 20) {
    linkVerdictBadge.className = "status-pill warning";
    linkVerdictBadge.textContent = "گوماناوی • پێویستی بە وریاییە";
    linkVerdictTitle.textContent = "چەند نیشانەیەکی گوماناوی لەم لینکەدا هەیە";
    riskProgressBar.style.background = "#ffb800";
    logTerminal("WARN", `SUSPICIOUS (${analysis.risk}%) -> ${analysis.host}`, "warn");
  } else {
    linkVerdictBadge.className = "status-pill safe";
    linkVerdictBadge.textContent = "مەترسی نزم • نیشانەی ساختە نەدۆزرایەوە";
    linkVerdictTitle.textContent = "پێکهاتەی لینکەکە سروشتی و پارێزراوە";
    riskProgressBar.style.background = "#00ff88";
    logTerminal("SAFE", `CLEAN (${analysis.risk}%) -> ${analysis.host}`, "normal");
  }

  linkFindingsList.innerHTML = analysis.findings
    .map((item) => `<li class="${item.type === "danger" ? "flag-danger" : "flag-safe"}">${item.text}</li>`)
    .join("");
}

// ================= فەنکشنی هاوبەشی پشکنینی ڤیدیۆ (AI + Local Skin Engine) =================
const videoCanvas = document.getElementById("videoFrameCanvas");
const videoCtx = videoCanvas.getContext("2d", { willReadFrequently: true });

let cachedNsfwModel = null;

async function loadNsfwModelSafe() {
  if (cachedNsfwModel) return cachedNsfwModel;
  if (typeof nsfwjs === "undefined") return null;

  try {
    if (typeof tf !== "undefined" && tf.getBackend() !== "cpu") {
      await tf.ready();
    }
    cachedNsfwModel = await nsfwjs.load();
    return cachedNsfwModel;
  } catch (_) {
    cachedNsfwModel = null;
    return null;
  }
}

function evaluateFrameSkinExposure(context2d, width, height) {
  const { data } = context2d.getImageData(0, 0, width, height);
  let skinPixels = 0;
  let centerSkinPixels = 0;
  let totalPixels = 0;
  let centerTotal = 0;

  const minX = Math.floor(width * 0.2);
  const maxX = Math.floor(width * 0.8);
  const minY = Math.floor(height * 0.15);
  const maxY = Math.floor(height * 0.85);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      const isRgbSkin = r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15;
      const isYccSkin = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;
      const isSkin = isRgbSkin && isYccSkin;

      totalPixels++;
      if (isSkin) skinPixels++;

      if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
        centerTotal++;
        if (isSkin) centerSkinPixels++;
      }
    }
  }

  const overallRatio = skinPixels / Math.max(totalPixels, 1);
  const centerRatio = centerSkinPixels / Math.max(centerTotal, 1);
  return Math.min(1, Math.max(overallRatio * 1.35, centerRatio * 1.25));
}

function seekVideoTo(video, seconds) {
  return new Promise((resolve) => {
    const target = Math.min(Math.max(seconds, 0.1), Math.max((video.duration || 1) - 0.1, 0.1));
    if (Math.abs(video.currentTime - target) < 0.03) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    }, 3000);

    const onSeeked = () => {
      clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      resolve();
    };

    video.addEventListener("seeked", onSeeked);
    video.currentTime = target;
  });
}

async function inspectVideoRisk(file, onProgress) {
  const videoUrl = URL.createObjectURL(file);
  const tempVideo = document.createElement("video");
  tempVideo.src = videoUrl;
  tempVideo.muted = true;
  tempVideo.playsInline = true;
  tempVideo.preload = "auto";
  tempVideo.crossOrigin = "anonymous";

  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("کاتی کردنەوەی ڤیدیۆ تەواو بوو")), 10000);
      tempVideo.addEventListener("loadeddata", () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
      tempVideo.addEventListener("error", () => {
        clearTimeout(timeout);
        reject(new Error("فۆرمات یان کۆدێکی ئەم ڤیدیۆیە لەلایەن براوسەرەوە پشتگیری ناکرێت"));
      }, { once: true });
      tempVideo.load();
    });

    const model = await loadNsfwModelSafe();
    const duration = Math.max(tempVideo.duration || 2, 1);
    const sampleCount = Math.min(7, Math.max(4, Math.floor(duration)));

    let maxUnsafeScore = 0;
    let flaggedFrameTime = "0.0";
    let detectedCategory = "Neutral";

    for (let i = 0; i < sampleCount; i++) {
      const targetTime = (duration / (sampleCount + 1)) * (i + 1);
      await seekVideoTo(tempVideo, targetTime);

      videoCtx.clearRect(0, 0, 224, 224);
      videoCtx.drawImage(tempVideo, 0, 0, 224, 224);

      let frameRisk = 0;
      let topLabel = "Neutral";

      if (model) {
        const predictions = await model.classify(videoCanvas);
        const pornScore = predictions.find((p) => p.className === "Porn")?.probability || 0;
        const hentaiScore = predictions.find((p) => p.className === "Hentai")?.probability || 0;
        const sexyScore = predictions.find((p) => p.className === "Sexy")?.probability || 0;

        frameRisk = Math.max(pornScore, hentaiScore, sexyScore * 0.85);
        topLabel = predictions[0]?.className || "Neutral";
      } else {
        frameRisk = evaluateFrameSkinExposure(videoCtx, 224, 224);
        topLabel = frameRisk >= 0.55 ? "Explicit/Skin-Exposure" : "Safe";
      }

      if (onProgress) {
        onProgress(Math.round(((i + 1) / sampleCount) * 100));
      }

      if (frameRisk > maxUnsafeScore) {
        maxUnsafeScore = frameRisk;
        flaggedFrameTime = targetTime.toFixed(1);
        detectedCategory = topLabel;
      }

      if (frameRisk >= 0.65) break;
    }

    const riskPercent = Math.min(100, Math.round(maxUnsafeScore * 100));
    return {
      isUnsafe: riskPercent >= 50,
      riskPercent,
      flaggedFrameTime,
      detectedCategory,
      sampleCount
    };
  } finally {
    URL.revokeObjectURL(videoUrl);
  }
}

// ================= بەشی ٣: فلتەری ڤیدیۆی سەربەخۆ =================
const videoInput = document.getElementById("videoInput");
const pickVideoBtn = document.getElementById("pickVideoBtn");
const videoUploadBox = document.getElementById("videoUploadBox");
const videoResultBox = document.getElementById("videoResultBox");
const videoVerdictBadge = document.getElementById("videoVerdictBadge");
const videoVerdictTitle = document.getElementById("videoVerdictTitle");
const videoRiskText = document.getElementById("videoRiskText");
const videoProgressBar = document.getElementById("videoProgressBar");
const videoDetailsText = document.getElementById("videoDetailsText");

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

async function analyzeVideoFile(file) {
  videoResultBox.hidden = false;
  videoVerdictBadge.className = "status-pill neutral";
  videoVerdictBadge.textContent = "خەریکی سکانکردن...";
  videoVerdictTitle.textContent = "شیکردنەوەی فرەیمەکانی ڤیدیۆ لەناو براوسەر";
  videoDetailsText.textContent = "تکایە چەند چرکەیەک چاوەڕێ بکە تا فرەیمەکان دەپشکنرێن...";
  videoRiskText.textContent = "0%";
  videoProgressBar.style.width = "12%";
  videoProgressBar.style.background = "#00e5ff";

  try {
    const res = await inspectVideoRisk(file, (pct) => {
      videoProgressBar.style.width = `${pct}%`;
    });

    videoRiskText.textContent = `${res.riskPercent}%`;
    videoProgressBar.style.width = `${res.riskPercent}%`;

    if (res.isUnsafe) {
      videoVerdictBadge.className = "status-pill blocked";
      videoVerdictBadge.textContent = "قەدەغەکراو • ناوەرۆکی نەشیاو دۆزرایەوە";
      videoVerdictTitle.textContent = "ئەم ڤیدیۆیە دیمەنی ڕووت یان نەشیاوی تێدایە و بلۆک کرا";
      videoDetailsText.textContent = `لە چرکەی (${res.flaggedFrameTime}s) ناوەرۆکی نەشیاو (${res.detectedCategory}) بە ڕێژەی ${res.riskPercent}% دەستنیشان کرا.`;
      videoProgressBar.style.background = "#ff2a5f";
      logTerminal("BLOCK", `Explicit video detected (${res.riskPercent}%).`, "danger");
    } else {
      videoVerdictBadge.className = "status-pill safe";
      videoVerdictBadge.textContent = "سەلامەت • پشکنینەکەی تێپەڕاند";
      videoVerdictTitle.textContent = "هیچ دیمەنێکی ڕووت یان نەشیاو نەدۆزرایەوە";
      videoDetailsText.textContent = `${res.sampleCount} فرەیمی جیاواز لە ڤیدیۆکە پشکنران و ناوەرۆکەکە سەلامەتە.`;
      videoProgressBar.style.background = "#00ff88";
      logTerminal("SAFE", "Video passed AI moderation cleanly.", "normal");
    }
  } catch (err) {
    videoVerdictBadge.className = "status-pill warning";
    videoVerdictBadge.textContent = "هەڵە لە خوێندنەوەی ڤیدیۆ";
    videoVerdictTitle.textContent = "نەتوانرا ئەم ڤیدیۆیە بکرێتەوە";
    videoDetailsText.textContent = `هۆکار: ${err.message}`;
    videoProgressBar.style.width = "100%";
    videoProgressBar.style.background = "#ffb800";
  }
}

// ================= بەشی ٤: هاوشێوەسازی سۆشیال میدیا و مەسنجەر (SDK Simulator) =================
const modePills = document.querySelectorAll(".mode-pill");
const simHeaderTitle = document.getElementById("simHeaderTitle");
const simSendBtn = document.getElementById("simSendBtn");
const simAttachBtn = document.getElementById("simAttachBtn");
const simMediaInput = document.getElementById("simMediaInput");
const simTextInput = document.getElementById("simTextInput");
const simFeed = document.getElementById("simFeed");
const simStaging = document.getElementById("simStaging");
const simThumbImg = document.getElementById("simThumbImg");
const simThumbVid = document.getElementById("simThumbVid");
const simFileName = document.getElementById("simFileName");
const simSdkScanState = document.getElementById("simSdkScanState");
const simCancelMediaBtn = document.getElementById("simCancelMediaBtn");
const simBlockBanner = document.getElementById("simBlockBanner");
const simBlockReason = document.getElementById("simBlockReason");

const stepIntercept = document.getElementById("stepIntercept");
const stepInspect = document.getElementById("stepInspect");
const stepVault = document.getElementById("stepVault");
const stepDecision = document.getElementById("stepDecision");
const stepInspectDetail = document.getElementById("stepInspectDetail");
const stepVaultDetail = document.getElementById("stepVaultDetail");
const stepDecisionDetail = document.getElementById("stepDecisionDetail");

let simMode = "chat";
let stagedMedia = null; // { approved: boolean, dataUrl: string|null, isVideo: boolean, name: string }

modePills.forEach((pill) => {
  pill.addEventListener("click", () => {
    modePills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    simMode = pill.dataset.mode;

    if (simMode === "chat") {
      simHeaderTitle.textContent = "گفتوگۆی تایبەت (Messenger Simulation)";
      simSendBtn.textContent = "ناردن ➤";
      simTextInput.placeholder = "نامەیەک بنووسە یان فایلێک هاوپێچ بکە...";
    } else {
      simHeaderTitle.textContent = "بڵاوکردنەوەی پۆستی گشتی (Social Post Simulation)";
      simSendBtn.textContent = "بڵاوکردنەوە (Post)";
      simTextInput.placeholder = "شتێک بنووسە بۆ پۆستکردن لەگەڵ وێنە یان ڤیدیۆ...";
    }
  });
});

function resetPipelineSteps() {
  [stepIntercept, stepInspect, stepVault, stepDecision].forEach((el) => {
    el.classList.remove("active-ok", "active-block");
  });
  stepInspectDetail.textContent = "0 KB دەنێردرێت بۆ سێرڤەر؛ پشکنین تەنها لەناو ئامێردا دەکرێت.";
  stepVaultDetail.textContent = "پشکنینی مەودای هامینگ لە داتابەیسی هاشە پارێزراوەکان.";
  stepDecisionDetail.textContent = "چاوەڕوانی هەڵبژاردنی فایل...";
}

function clearStagedMedia() {
  stagedMedia = null;
  simStaging.hidden = true;
  simBlockBanner.hidden = true;
  simThumbImg.hidden = true;
  simThumbVid.hidden = true;
  simSendBtn.disabled = false;
  resetPipelineSteps();
}

simCancelMediaBtn.addEventListener("click", clearStagedMedia);
simAttachBtn.addEventListener("click", () => simMediaInput.click());

simMediaInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  simMediaInput.value = "";

  resetPipelineSteps();
  simBlockBanner.hidden = true;
  simStaging.hidden = false;
  simFileName.textContent = file.name;
  simSdkScanState.className = "scan-state scanning";
  simSdkScanState.textContent = "SDK خەریکی پشکنینە پێش ناردن...";

  // قۆناغی ١: قفڵکردنی دوگمەی ناردن
  simSendBtn.disabled = true;
  stepIntercept.classList.add("active-ok");
  logTerminal("SDK-HOOK", `Intercepted file "${file.name}" before upload.`, "info");

  if (file.type.startsWith("image/")) {
    simThumbVid.hidden = true;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      simThumbImg.src = dataUrl;
      simThumbImg.hidden = false;

      simThumbImg.onload = async () => {
        const hash = computeAverageHashFromImage(simThumbImg);
        stepInspect.classList.add("active-ok");
        stepInspectDetail.textContent = `پەنجەمۆری pHash دروستکرا (${hash.slice(0, 16)}...) بەبێ ناردنی وێنەکە.`;

        const match = await queryProtectedHashOnly(hash);
        if (match.matched) {
          stepVault.classList.add("active-block");
          stepVaultDetail.textContent = `هاوشێوەی وێنەی تۆمارکراوی خاوەن ناسنامەی (${match.ownerId}) لە ${match.source}!`;
          stepDecision.classList.add("active-block");
          stepDecisionDetail.textContent = "بلۆک کرا! دوگمەی ناردن قفڵ کرا تا وێنەکە نەچێتە سەر سێرڤەر.";

          simSdkScanState.className = "scan-state blocked";
          simSdkScanState.textContent = "بلۆک کرا • مافی پارێزراوە";
          simBlockReason.textContent = `ئەم وێنەیە پێشتر وەک مافی پارێزراو بە ناسنامەی (${match.ownerId}) تۆمار کراوە (جیاوازی هامینگ: ${match.distance}). ناردنی لە چات و پۆستدا قەدەغەیە!`;
          simBlockBanner.hidden = false;
          simSendBtn.disabled = true;
          stagedMedia = { approved: false, dataUrl, isVideo: false, name: file.name };
          logTerminal("SDK-BLOCK", `Blocked protected image in ${simMode} mode!`, "danger");
        } else {
          stepVault.classList.add("active-ok");
          stepVaultDetail.textContent = "هیچ هاشێکی هاوشێوە لە تۆماری پاراستندا نەدۆزرایەوە.";
          stepDecision.classList.add("active-ok");
          stepDecisionDetail.textContent = "ڕێگەپێدراوە • دوگمەی ناردن چالاک کرایەوە.";

          simSdkScanState.className = "scan-state ok";
          simSdkScanState.textContent = "سەلامەتە • ئامادەیە بۆ ناردن";
          simSendBtn.disabled = false;
          stagedMedia = { approved: true, dataUrl, isVideo: false, name: file.name };
          logTerminal("SDK-PASS", `Approved clean image for ${simMode}.`, "normal");
        }
      };
    };
    reader.readAsDataURL(file);
  } else if (file.type.startsWith("video/")) {
    simThumbImg.hidden = true;
    simThumbVid.hidden = false;

    try {
      const res = await inspectVideoRisk(file, (pct) => {
        stepInspectDetail.textContent = `سکانکردنی فرەیمەکانی ڤیدیۆ بە AI (${pct}%)...`;
      });

      stepInspect.classList.add("active-ok");
      if (res.isUnsafe) {
        stepVault.classList.add("active-block");
        stepVaultDetail.textContent = `ناوەرۆکی نەشیاو (${res.detectedCategory}) بە ڕێژەی ${res.riskPercent}% دۆزرایەوە.`;
        stepDecision.classList.add("active-block");
        stepDecisionDetail.textContent = "بلۆک کرا! ڕێگە نەدرا ڤیدیۆ نەشیاوەکە بنێردرێت.";

        simSdkScanState.className = "scan-state blocked";
        simSdkScanState.textContent = "بلۆک کرا • ڤیدیۆی نەشیاو";
        simBlockReason.textContent = `فلتەری AI لە چرکەی (${res.flaggedFrameTime}s) دیمەنی نەشیاوی بە ڕێژەی ${res.riskPercent}% دۆزییەوە. ناردنی ڕاگیرا!`;
        simBlockBanner.hidden = false;
        simSendBtn.disabled = true;
        stagedMedia = { approved: false, dataUrl: null, isVideo: true, name: file.name };
        logTerminal("SDK-BLOCK", `Blocked NSFW video (${res.riskPercent}%) before upload!`, "danger");
      } else {
        stepVault.classList.add("active-ok");
        stepVaultDetail.textContent = `${res.sampleCount} فرەیم پشکنران و هیچ دیمەنێکی نەشیاو نەبوو.`;
        stepDecision.classList.add("active-ok");
        stepDecisionDetail.textContent = "ڕێگەپێدراوە • دوگمەی ناردن چالاک کرایەوە.";

        simSdkScanState.className = "scan-state ok";
        simSdkScanState.textContent = "سەلامەتە • ئامادەیە بۆ ناردن";
        simSendBtn.disabled = false;
        stagedMedia = { approved: true, dataUrl: null, isVideo: true, name: file.name };
        logTerminal("SDK-PASS", `Approved clean video for ${simMode}.`, "normal");
      }
    } catch (err) {
      simSdkScanState.className = "scan-state blocked";
      simSdkScanState.textContent = "نەتوانرا بپشکنرێت";
      simBlockReason.textContent = err.message;
      simBlockBanner.hidden = false;
      simSendBtn.disabled = true;
    }
  }
});

function handleSimSend() {
  if (stagedMedia && !stagedMedia.approved) return;
  const text = simTextInput.value.trim();
  if (!text && !stagedMedia) return;

  const bubble = document.createElement("div");
  bubble.className = "sim-msg outgoing";

  if (stagedMedia && stagedMedia.approved) {
    if (stagedMedia.isVideo) {
      const tag = document.createElement("div");
      tag.className = "vid-badge";
      tag.style.marginBottom = "6px";
      tag.textContent = `🎬 ${stagedMedia.name} (پشکنراو و سەلامەت)`;
      bubble.appendChild(tag);
    } else if (stagedMedia.dataUrl) {
      const img = document.createElement("img");
      img.src = stagedMedia.dataUrl;
      bubble.appendChild(img);
    }
  }

  if (text) {
    const p = document.createElement("p");
    p.textContent = text;
    bubble.appendChild(p);
  }

  const meta = document.createElement("span");
  meta.textContent =
    simMode === "chat"
      ? "نێردرا • پەسەندکراوە لەلایەن SafeGuard SDK ✓"
      : "بڵاوکرایەوە لە پەڕە • پەسەندکراوە لەلایەن SafeGuard SDK ✓";
  bubble.appendChild(meta);

  simFeed.appendChild(bubble);
  simFeed.scrollTop = simFeed.scrollHeight;

  simTextInput.value = "";
  clearStagedMedia();
}

simSendBtn.addEventListener("click", handleSimSend);
simTextInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSimSend();
});
