const simHeaderTitle = document.getElementById("simHeaderTitle");
const simHeaderSub = document.getElementById("simHeaderSub");
const simFeed = document.getElementById("simFeed");
const simStaging = document.getElementById("simStaging");
const simThumbImg = document.getElementById("simThumbImg");
const simThumbVid = document.getElementById("simThumbVid");
const simFileName = document.getElementById("simFileName");
const simSdkScanState = document.getElementById("simSdkScanState");
const simCancelMediaBtn = document.getElementById("simCancelMediaBtn");
const simBlockBanner = document.getElementById("simBlockBanner");
const simBlockReason = document.getElementById("simBlockReason");
const simMediaInput = document.getElementById("simMediaInput");
const simAttachBtn = document.getElementById("simAttachBtn");
const simTextInput = document.getElementById("simTextInput");
const simSendBtn = document.getElementById("simSendBtn");

const stepIntercept = document.getElementById("stepIntercept");
const stepInspect = document.getElementById("stepInspect");
const stepInspectDetail = document.getElementById("stepInspectDetail");
const stepVault = document.getElementById("stepVault");
const stepVaultDetail = document.getElementById("stepVaultDetail");
const stepDecision = document.getElementById("stepDecision");
const stepDecisionDetail = document.getElementById("stepDecisionDetail");

let simMode = "chat";
let stagedMedia = null;
let simIsBlocked = false;
let simIsScanning = false;

document.querySelectorAll(".mode-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".mode-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    simMode = pill.dataset.mode;

    if (simMode === "chat") {
      simHeaderTitle.textContent = "گفتوگۆی تایبەت (Messenger Simulation)";
      simHeaderSub.textContent = "پارێزراوە بە SafeGuard Pre-Upload SDK";
      simSendBtn.textContent = "ناردن ➤";
    } else {
      simHeaderTitle.textContent = "بڵاوکردنەوەی پۆست (Social Post Simulation)";
      simHeaderSub.textContent = "پشکنینی پێشوەختەی SafeGuard پێش بڵاوبوونەوە";
      simSendBtn.textContent = "بڵاوکردنەوە 🌐";
    }
  });
});

function resetPipeline() {
  [stepIntercept, stepInspect, stepVault, stepDecision].forEach((el) => {
    el.classList.remove("active-ok", "active-block");
  });
  stepInspectDetail.textContent = "0 KB دەنێردرێت بۆ سێرڤەر؛ پشکنین تەنها لەناو ئامێردا دەکرێت.";
  stepVaultDetail.textContent = "پشکنینی مەودای هامینگ لە داتابەیسی هاشە پارێزراوەکان.";
  stepDecisionDetail.textContent = "چاوەڕوانی هەڵبژاردنی فایل...";
}

function clearStagedMedia() {
  stagedMedia = null;
  simIsBlocked = false;
  simIsScanning = false;
  simStaging.hidden = true;
  simBlockBanner.hidden = true;
  simThumbImg.hidden = true;
  simThumbVid.hidden = true;
  simThumbImg.src = "";
  simSendBtn.disabled = false;
  resetPipeline();
}

simAttachBtn.addEventListener("click", () => simMediaInput.click());
simCancelMediaBtn.addEventListener("click", clearStagedMedia);

simMediaInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  simMediaInput.value = "";
  await inspectStagedFile(file);
});

async function inspectStagedFile(file) {
  clearStagedMedia();
  simIsScanning = true;
  simSendBtn.disabled = true;
  simStaging.hidden = false;
  simFileName.textContent = file.name;
  simSdkScanState.className = "scan-state scanning";
  simSdkScanState.textContent = "خەریکی پشکنینی SDK لەناو ئامێردا...";

  stepIntercept.classList.add("active-ok");
  window.logTerminal("SDK", `Intercepted upload: ${file.name} (0 KB sent to server).`, "info");

  if (file.type.startsWith("image/")) {
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });

    simThumbImg.src = dataUrl;
    simThumbImg.hidden = false;

    const tempImg = new Image();
    tempImg.src = dataUrl;
    await new Promise((resolve) => {
      tempImg.onload = resolve;
    });

    const hash = window.computeAverageHashFromImage(tempImg);
    stepInspect.classList.add("active-ok");
    stepInspectDetail.textContent = `پەنجەمۆری ٦٤-بتی دروست کرا: ${hash.slice(0, 16)}...`;

    const match = await window.queryProtectedHashOnly(hash);
    if (match.matched) {
      simIsBlocked = true;
      simIsScanning = false;
      simSendBtn.disabled = true;
      simSdkScanState.className = "scan-state blocked";
      simSdkScanState.textContent = "⛔ بلۆک کرا (وێنەی پارێزراو)";
      simBlockBanner.hidden = false;
      simBlockReason.textContent = `ئەم وێنەیە پێشتر بە ناسنامەی (${match.ownerId}) لە ${match.source} تۆمار کراوە (هامینگ: ${match.distance}). ناردنی ڕاگیرا!`;

      stepVault.classList.add("active-block");
      stepVaultDetail.textContent = `هاوشێوەبوون دۆزرایەوە لە ${match.source} (Owner ID: ${match.ownerId}).`;
      stepDecision.classList.add("active-block");
      stepDecisionDetail.textContent = "BLOCKED: دوگمەی ناردن قفڵ کرا و فایلەکە نەچووە دەرەوە.";
      window.logTerminal("SDK-BLOCK", `Image blocked before upload (Owner: ${match.ownerId}).`, "danger");
    } else {
      stagedMedia = { type: "image", src: dataUrl, name: file.name };
      simIsBlocked = false;
      simIsScanning = false;
      simSendBtn.disabled = false;
      simSdkScanState.className = "scan-state ok";
      simSdkScanState.textContent = "✅ سەلامەتە • ئامادەیە بۆ ناردن";

      stepVault.classList.add("active-ok");
      stepVaultDetail.textContent = "هیچ پەنجەمۆرێکی قەدەغەکراو نەدۆزرایەوە.";
      stepDecision.classList.add("active-ok");
      stepDecisionDetail.textContent = "ALLOWED: مۆڵەتی ناردن درا.";
      window.logTerminal("SDK-OK", `Image verified clean -> ready to send.`, "normal");
    }
  } else if (file.type.startsWith("video/")) {
    simThumbVid.hidden = false;
    stepInspect.classList.add("active-ok");
    stepInspectDetail.textContent = "سکانکردنی فرەیمەکانی ڤیدیۆ بە AI لەناو براوسەردا...";

    try {
      const res = await window.scanVideoFileWithAI(file);
      if (res.blocked) {
        simIsBlocked = true;
        simIsScanning = false;
        simSendBtn.disabled = true;
        simSdkScanState.className = "scan-state blocked";
        simSdkScanState.textContent = `⛔ بلۆک کرا (نەشیاوی: ${res.risk}%)`;
        simBlockBanner.hidden = false;
        simBlockReason.textContent = `فلتەری AI ناوەرۆکی نەشیاوی بە ڕێژەی ${res.risk}% دۆزییەوە و پێش بارکردن ڕایگرت.`;

        stepVault.classList.add("active-block");
        stepVaultDetail.textContent = `فرەیمی ${res.flaggedFrame} ئاڵای سووری وەرگرت (${res.risk}%).`;
        stepDecision.classList.add("active-block");
        stepDecisionDetail.textContent = "BLOCKED: بڵاوکردنەوەی ڤیدیۆکە قەدەغە کرا.";
        window.logTerminal("SDK-BLOCK", `Video blocked by AI (${res.risk}%).`, "danger");
      } else {
        stagedMedia = { type: "video", name: file.name };
        simIsBlocked = false;
        simIsScanning = false;
        simSendBtn.disabled = false;
        simSdkScanState.className = "scan-state ok";
        simSdkScanState.textContent = `✅ سەلامەتە (${res.risk}%) • ئامادەیە`;

        stepVault.classList.add("active-ok");
        stepVaultDetail.textContent = `پشکنینی ${res.samples} فرەیم تەواو بوو بێ کێشە.`;
        stepDecision.classList.add("active-ok");
        stepDecisionDetail.textContent = "ALLOWED: مۆڵەتی ناردنی ڤیدیۆ درا.";
        window.logTerminal("SDK-OK", `Video verified clean (${res.risk}%).`, "normal");
      }
    } catch (err) {
      simIsBlocked = true;
      simIsScanning = false;
      simSdkScanState.className = "scan-state blocked";
      simSdkScanState.textContent = "هەڵە لە خوێندنەوەی ڤیدیۆ";
    }
  }
}

function sendSimulatedMessage() {
  if (simIsBlocked || simIsScanning) return;
  const text = simTextInput.value.trim();
  if (!text && !stagedMedia) return;

  const msgEl = document.createElement("div");
  msgEl.className = "sim-msg outgoing";

  if (stagedMedia?.type === "image") {
    const img = document.createElement("img");
    img.src = stagedMedia.src;
    msgEl.appendChild(img);
  } else if (stagedMedia?.type === "video") {
    const pVid = document.createElement("p");
    pVid.textContent = `🎬 ڤیدیۆی پشکنراو: ${stagedMedia.name}`;
    msgEl.appendChild(pVid);
  }

  if (text) {
    const p = document.createElement("p");
    p.textContent = text;
    msgEl.appendChild(p);
  }

  const meta = document.createElement("span");
  meta.textContent = simMode === "chat" ? "تۆ • نێردرا بە سەلامەتی ✓" : "پۆستەکەت • بڵاوکرایەوە ✓";
  msgEl.appendChild(meta);

  simFeed.appendChild(msgEl);
  simFeed.scrollTop = simFeed.scrollHeight;
  simTextInput.value = "";
  clearStagedMedia();
}

simSendBtn.addEventListener("click", sendSimulatedMessage);
simTextInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendSimulatedMessage();
});