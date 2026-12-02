const videoInput = document.getElementById("videoInput");
const pickVideoBtn = document.getElementById("pickVideoBtn");
const videoUploadBox = document.getElementById("videoUploadBox");
const videoResultBox = document.getElementById("videoResultBox");
const videoVerdictBadge = document.getElementById("videoVerdictBadge");
const videoVerdictTitle = document.getElementById("videoVerdictTitle");
const videoRiskText = document.getElementById("videoRiskText");
const videoProgressBar = document.getElementById("videoProgressBar");
const videoDetailsText = document.getElementById("videoDetailsText");
const videoFrameCanvas = document.getElementById("videoFrameCanvas");
const videoFrameCtx = videoFrameCanvas.getContext("2d", { willReadFrequently: true });

let nsfwModelPromise = null;

async function getNsfwModel() {
  if (typeof nsfwjs === "undefined") return null;
  if (!nsfwModelPromise) {
    nsfwModelPromise = nsfwjs.load().catch(() => null);
  }
  return nsfwModelPromise;
}

function estimateLocalSkinRatio(canvas) {
  const { data } = videoFrameCtx.getImageData(0, 0, canvas.width, canvas.height);
  let skinPixels = 0;
  const totalPixels = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (r > 95 && g > 40 && b > 20 && max - min > 15 && Math.abs(r - g) > 15 && r > g && r > b) {
      skinPixels++;
    }
  }
  return Math.round((skinPixels / totalPixels) * 100);
}

window.scanVideoFileWithAI = async function (file, onProgress) {
  const objectUrl = URL.createObjectURL(file);
  const tempVideo = document.createElement("video");
  tempVideo.muted = true;
  tempVideo.playsInline = true;
  tempVideo.preload = "auto";
  tempVideo.src = objectUrl;

  try {
    await new Promise((resolve, reject) => {
      tempVideo.onloadedmetadata = resolve;
      tempVideo.onerror = () => reject(new Error("فایلی ڤیدیۆکە نەخوێندرایەوە."));
    });

    const duration = Number.isFinite(tempVideo.duration) && tempVideo.duration > 0 ? tempVideo.duration : 1;
    const sampleCount = Math.min(6, Math.max(3, Math.floor(duration / 2) + 2));
    const model = await getNsfwModel();

    let maxRisk = 0;
    let flaggedFrame = null;
    let engineUsed = model ? "TensorFlow.js + NSFWJS" : "Local Skin-Ratio Engine";

    for (let i = 0; i < sampleCount; i++) {
      const targetTime = Math.min(duration - 0.1, (duration / (sampleCount + 1)) * (i + 1));
      await new Promise((resolve) => {
        const onSeeked = () => {
          tempVideo.removeEventListener("seeked", onSeeked);
          resolve();
        };
        tempVideo.addEventListener("seeked", onSeeked);
        tempVideo.currentTime = Math.max(0, targetTime);
      });

      videoFrameCtx.drawImage(tempVideo, 0, 0, 224, 224);

      let frameRisk = 0;
      if (model) {
        const predictions = await model.classify(videoFrameCanvas);
        const porn = predictions.find((p) => p.className === "Porn")?.probability || 0;
        const hentai = predictions.find((p) => p.className === "Hentai")?.probability || 0;
        const sexy = predictions.find((p) => p.className === "Sexy")?.probability || 0;
        frameRisk = Math.round(Math.min(100, (porn + hentai) * 100 + sexy * 45));
      } else {
        const skinPct = estimateLocalSkinRatio(videoFrameCanvas);
        frameRisk = skinPct >= 42 ? Math.min(95, Math.round(skinPct * 1.4)) : Math.round(skinPct * 0.7);
      }

      if (frameRisk > maxRisk) {
        maxRisk = frameRisk;
        flaggedFrame = i + 1;
      }

      if (typeof onProgress === "function") {
        onProgress(i + 1, sampleCount, maxRisk);
      }

      if (maxRisk >= 70) break;
    }

    return {
      risk: maxRisk,
      blocked: maxRisk >= 55,
      warning: maxRisk >= 30 && maxRisk < 55,
      samples: sampleCount,
      flaggedFrame,
      engineUsed
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

pickVideoBtn.addEventListener("click", () => videoInput.click());

videoInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) {
    handleVideoUpload(file);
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
  if (file && file.type.startsWith("video/")) handleVideoUpload(file);
});

async function handleVideoUpload(file) {
  videoResultBox.hidden = false;
  videoVerdictBadge.className = "status-pill neutral";
  videoVerdictBadge.textContent = "خەریکی سکانکردنی فرەیمەکان...";
  videoVerdictTitle.textContent = `پشکنینی ڤیدیۆ: ${file.name}`;
  videoRiskText.textContent = "0%";
  videoProgressBar.style.width = "10%";
  videoProgressBar.style.background = "#00e5ff";
  videoDetailsText.textContent = "ئامادەکردنی مۆدێلی AI و وەرگرتنی فرەیمەکان لەناو براوسەردا (0 KB ناردن بۆ سێرڤەر)...";

  window.logTerminal("AI-VIDEO", `Starting client-side NSFW scan for: ${file.name}`, "info");

  try {
    const result = await window.scanVideoFileWithAI(file, (step, total, currentRisk) => {
      const pct = Math.round((step / total) * 100);
      videoProgressBar.style.width = `${Math.max(pct, currentRisk)}%`;
      videoRiskText.textContent = `${currentRisk}%`;
      videoDetailsText.textContent = `پشکنینی فرەیمی ${step} لە ${total}...`;
    });

    videoRiskText.textContent = `${result.risk}%`;
    videoProgressBar.style.width = `${Math.max(8, result.risk)}%`;

    if (result.blocked) {
      videoVerdictBadge.className = "status-pill blocked";
      videoVerdictBadge.textContent = "قەدەغەکراو • ناوەرۆکی نەشیاو دۆزرایەوە";
      videoVerdictTitle.textContent = "ڤیدیۆکە بلۆک کرا و ڕێگەی بڵاوبوونەوەی پێنادرێت";
      videoProgressBar.style.background = "#ff2a5f";
      videoDetailsText.textContent = `بزوێنەری (${result.engineUsed}) لە فرەیمی ژمارە ${result.flaggedFrame} دیمەنی نەشیاوی بە ڕێژەی ${result.risk}% دۆزییەوە.`;
      window.logTerminal("AI-BLOCK", `NSFW content detected (${result.risk}%) -> Video blocked.`, "danger");
    } else if (result.warning) {
      videoVerdictBadge.className = "status-pill warning";
      videoVerdictBadge.textContent = "گوماناوی • پێویستی بە پشکنینی زیاترە";
      videoVerdictTitle.textContent = "ڕێژەیەکی مامناوەند لە هەستیاری تۆمار کرا";
      videoProgressBar.style.background = "#ffb800";
      videoDetailsText.textContent = `بزوێنەری (${result.engineUsed}) ڕێژەی ${result.risk}%ـی تۆمار کرد لە کۆی ${result.samples} فرەیم.`;
      window.logTerminal("AI-WARN", `Moderate sensitivity (${result.risk}%) in video.`, "warn");
    } else {
      videoVerdictBadge.className = "status-pill safe";
      videoVerdictBadge.textContent = "سەلامەت • هیچ دیمەنێکی نەشیاو نەدۆزرایەوە";
      videoVerdictTitle.textContent = "ڤیدیۆکە پاکە و شیاوە بۆ بڵاوکردنەوە";
      videoProgressBar.style.background = "#00ff88";
      videoDetailsText.textContent = `سەرجەم ${result.samples} فرەیمەکە بە (${result.engineUsed}) پشکنران و ڕێژەی مەترسی تەنها ${result.risk}% بوو.`;
      window.logTerminal("AI-SAFE", `Video clean (${result.risk}%).`, "normal");
    }
  } catch (err) {
    videoVerdictBadge.className = "status-pill blocked";
    videoVerdictBadge.textContent = "هەڵە لە پشکنین";
    videoDetailsText.textContent = err.message;
    window.logTerminal("AI-ERR", err.message, "danger");
  }
}