document.querySelectorAll(".sub-tool-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".sub-tool-pill").forEach((p) => p.classList.remove("active"));
    document.querySelectorAll(".sub-tool-panel").forEach((panel) => panel.classList.remove("active"));
    pill.classList.add("active");
    const target = document.getElementById(pill.dataset.subtool);
    if (target) target.classList.add("active");
    if (pill.dataset.subtool === "wifiTool") checkNetworkStatus();
  });
});

const camVideo = document.getElementById("camVideo");
const camOverlayCanvas = document.getElementById("camOverlayCanvas");
const camCtx = camOverlayCanvas.getContext("2d", { willReadFrequently: true });
const camPlaceholder = document.getElementById("camPlaceholder");
const startCamBtn = document.getElementById("startCamBtn");
const stopCamBtn = document.getElementById("stopCamBtn");
const toggleFlashBtn = document.getElementById("toggleFlashBtn");
const camFilterMode = document.getElementById("camFilterMode");
const camAlertStatus = document.getElementById("camAlertStatus");

let camStream = null;
let camAnimId = null;
let flashEnabled = false;

startCamBtn.addEventListener("click", async () => {
  try {
    camStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    camVideo.srcObject = camStream;
    await camVideo.play();
    camPlaceholder.hidden = true;
    startCamBtn.hidden = true;
    stopCamBtn.hidden = false;

    const track = camStream.getVideoTracks()[0];
    const caps = track.getCapabilities ? track.getCapabilities() : {};
    toggleFlashBtn.disabled = !caps.torch;

    camAlertStatus.className = "status-pill neutral";
    camAlertStatus.textContent = "سکانەری کامێرا چالاکە — بە هێواشی بەسەر ژوورەکەدا بیگێڕە...";
    window.logTerminal("CAM-SHIELD", "Hidden camera optical/IR scanner started.", "info");
    scanCameraFrame();
  } catch (err) {
    camAlertStatus.className = "status-pill blocked";
    camAlertStatus.textContent = "مۆڵەتی کامێرا نەدرا یان کامێرا بەردەست نییە.";
    window.logTerminal("CAM-ERR", err.message, "danger");
  }
});

stopCamBtn.addEventListener("click", stopHiddenCameraScanner);

function stopHiddenCameraScanner() {
  if (camAnimId) cancelAnimationFrame(camAnimId);
  if (camStream) {
    camStream.getTracks().forEach((t) => t.stop());
    camStream = null;
  }
  flashEnabled = false;
  camPlaceholder.hidden = false;
  startCamBtn.hidden = false;
  stopCamBtn.hidden = true;
  toggleFlashBtn.disabled = true;
  camAlertStatus.className = "status-pill neutral";
  camAlertStatus.textContent = "سکانەر وەستێنرا.";
}

toggleFlashBtn.addEventListener("click", async () => {
  if (!camStream) return;
  const track = camStream.getVideoTracks()[0];
  try {
    flashEnabled = !flashEnabled;
    await track.applyConstraints({ advanced: [{ torch: flashEnabled }] });
    toggleFlashBtn.textContent = flashEnabled ? "🔦 فلاش: کراوەیە" : "🔦 فلاش (عەدەسە)";
  } catch (_) {}
});

function scanCameraFrame() {
  if (!camStream || camVideo.readyState < 2) {
    camAnimId = requestAnimationFrame(scanCameraFrame);
    return;
  }

  const w = camVideo.videoWidth || 640;
  const h = camVideo.videoHeight || 480;
  if (camOverlayCanvas.width !== w || camOverlayCanvas.height !== h) {
    camOverlayCanvas.width = w;
    camOverlayCanvas.height = h;
  }

  camCtx.drawImage(camVideo, 0, 0, w, h);
  const frame = camCtx.getImageData(0, 0, w, h);
  const data = frame.data;
  const mode = camFilterMode.value;

  let hotspotCount = 0;
  let sumX = 0;
  let sumY = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const isIrGlow = (r > 210 && b > 175 && g < 150) || (r > 235 && g > 210 && b > 235);
    const isLensGlint = r > 245 && g > 245 && b > 245;

    if ((mode === "ir" && isIrGlow) || (mode === "glint" && isLensGlint) || (mode === "normal" && isIrGlow)) {
      const pxIdx = i / 4;
      sumX += pxIdx % w;
      sumY += Math.floor(pxIdx / w);
      hotspotCount++;
    }

    if (mode === "ir") {
      data[i] = Math.min(255, r * 1.25);
      data[i + 1] = g * 0.35;
      data[i + 2] = Math.min(255, b * 1.4);
    } else if (mode === "glint") {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const boosted = lum > 220 ? 255 : lum * 0.35;
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
  }

  camCtx.putImageData(frame, 0, 0);

  if (hotspotCount >= 6 && hotspotCount <= 1800) {
    const cx = sumX / hotspotCount;
    const cy = sumY / hotspotCount;
    camCtx.strokeStyle = "#ff2a5f";
    camCtx.lineWidth = 3;
    camCtx.beginPath();
    camCtx.arc(cx, cy, 26, 0, Math.PI * 2);
    camCtx.stroke();

    camCtx.fillStyle = "#ff2a5f";
    camCtx.font = "bold 14px Consolas, monospace";
    camCtx.fillText("IR / LENS SIGNAL", Math.max(10, cx - 55), Math.max(20, cy - 32));

    camAlertStatus.className = "status-pill blocked";
    camAlertStatus.textContent = "⚠️ خاڵێکی گوماناویی تیشکی ژێر سوور یان عەدەسە دۆزرایەوە! لێی نزیک ببەرەوە و بیپشکنە.";
  } else {
    camAlertStatus.className = "status-pill safe";
    camAlertStatus.textContent = "هیچ خاڵێکی تیشکی ژێر سووری گوماناوی لەم گۆشەیەدا نەدۆزرایەوە.";
  }

  camAnimId = requestAnimationFrame(scanCameraFrame);
}

const qrVideo = document.getElementById("qrVideo");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const startQrCamBtn = document.getElementById("startQrCamBtn");
const stopQrCamBtn = document.getElementById("stopQrCamBtn");
const qrImageInput = document.getElementById("qrImageInput");
const uploadQrBtn = document.getElementById("uploadQrBtn");
const qrStatusBadge = document.getElementById("qrStatusBadge");
const qrDecodedText = document.getElementById("qrDecodedText");
const qrFindingsList = document.getElementById("qrFindingsList");
const qrSafeOpenBtn = document.getElementById("qrSafeOpenBtn");
const qrCanvas = document.getElementById("qrCanvas");
const qrCtx = qrCanvas.getContext("2d", { willReadFrequently: true });

let qrStream = null;
let qrAnimId = null;

startQrCamBtn.addEventListener("click", async () => {
  try {
    qrStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    });
    qrVideo.srcObject = qrStream;
    await qrVideo.play();
    qrPlaceholder.hidden = true;
    startQrCamBtn.hidden = true;
    stopQrCamBtn.hidden = false;
    qrStatusBadge.className = "status-pill neutral";
    qrStatusBadge.textContent = "کامێرا ئاراستەی QR کۆدەکە بکە...";
    scanQrFrame();
  } catch (err) {
    qrStatusBadge.className = "status-pill blocked";
    qrStatusBadge.textContent = "کامێرا نەکرایەوە — دەتوانیت وێنەی QR کۆدەکە هەڵبژێریت.";
  }
});

stopQrCamBtn.addEventListener("click", stopQrCamera);

function stopQrCamera() {
  if (qrAnimId) cancelAnimationFrame(qrAnimId);
  if (qrStream) {
    qrStream.getTracks().forEach((t) => t.stop());
    qrStream = null;
  }
  qrPlaceholder.hidden = false;
  startQrCamBtn.hidden = false;
  stopQrCamBtn.hidden = true;
}

function scanQrFrame() {
  if (!qrStream || qrVideo.readyState < 2) {
    qrAnimId = requestAnimationFrame(scanQrFrame);
    return;
  }

  qrCanvas.width = qrVideo.videoWidth;
  qrCanvas.height = qrVideo.videoHeight;
  qrCtx.drawImage(qrVideo, 0, 0, qrCanvas.width, qrCanvas.height);
  const imgData = qrCtx.getImageData(0, 0, qrCanvas.width, qrCanvas.height);

  if (typeof jsQR !== "undefined") {
    const code = jsQR(imgData.data, imgData.width, imgData.height);
    if (code && code.data) {
      stopQrCamera();
      evaluateQrContent(code.data);
      return;
    }
  }

  qrAnimId = requestAnimationFrame(scanQrFrame);
}

uploadQrBtn.addEventListener("click", () => qrImageInput.click());

qrImageInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  qrImageInput.value = "";

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      qrCanvas.width = img.width;
      qrCanvas.height = img.height;
      qrCtx.drawImage(img, 0, 0);
      const imgData = qrCtx.getImageData(0, 0, img.width, img.height);
      if (typeof jsQR !== "undefined") {
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code && code.data) {
          evaluateQrContent(code.data);
        } else {
          qrStatusBadge.className = "status-pill warning";
          qrStatusBadge.textContent = "هیچ QR کۆدێک لەم وێنەیەدا نەدۆزرایەوە.";
        }
      }
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

function evaluateQrContent(content) {
  qrDecodedText.textContent = `QR CONTENT: ${content}`;
  qrSafeOpenBtn.hidden = true;

  const isUrl = /^https?:\/\/|^[a-z0-9-]+\.[a-z]{2,}/i.test(content.trim());
  if (isUrl && typeof window.analyzeUrl === "function") {
    const analysis = window.analyzeUrl(content);
    if (analysis) {
      if (analysis.risk >= 50) {
        qrStatusBadge.className = "status-pill blocked";
        qrStatusBadge.textContent = `⛔ QR کۆدی مەترسیدار (${analysis.risk}%) — مەیکەرەوە!`;
        window.logTerminal("QR-BLOCK", `Malicious QR link detected: ${analysis.host}`, "danger");
      } else if (analysis.risk >= 20) {
        qrStatusBadge.className = "status-pill warning";
        qrStatusBadge.textContent = `⚠️ QR کۆدی گوماناوی (${analysis.risk}%)`;
        window.logTerminal("QR-WARN", `Suspicious QR link: ${analysis.host}`, "warn");
      } else {
        qrStatusBadge.className = "status-pill safe";
        qrStatusBadge.textContent = `✅ QR کۆدی سەلامەت (${analysis.risk}%)`;
        qrSafeOpenBtn.href = analysis.normalized;
        qrSafeOpenBtn.hidden = false;
        window.logTerminal("QR-SAFE", `Clean QR link verified: ${analysis.host}`, "normal");
      }

      qrFindingsList.innerHTML = analysis.findings
        .map((f) => `<li class="${f.type === "danger" ? "flag-danger" : "flag-safe"}">${f.text}</li>`)
        .join("");
      return;
    }
  }

  qrStatusBadge.className = "status-pill neutral";
  qrStatusBadge.textContent = "ناوەرۆکی QR کۆدەکە دەقێکی ئاساییە (لینک نییە)";
  qrFindingsList.innerHTML = `<li class="flag-safe">ئەم QR کۆدە لینک نییە؛ دڵنیابە پێش بەکارهێنانی ناوەرۆکەکەی.</li>`;
}

const audioInput = document.getElementById("audioInput");
const pickAudioBtn = document.getElementById("pickAudioBtn");
const audioResultBox = document.getElementById("audioResultBox");
const audioVerdictBadge = document.getElementById("audioVerdictBadge");
const audioDetailsText = document.getElementById("audioDetailsText");

pickAudioBtn.addEventListener("click", () => audioInput.click());

audioInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  audioInput.value = "";
  audioResultBox.hidden = false;
  audioVerdictBadge.className = "status-pill neutral";
  audioVerdictBadge.textContent = "خەریکی شیکردنەوەی شەپۆلی دەنگ...";
  audioDetailsText.textContent = `پشکنینی ${file.name} لەناو براوسەرەکەتدا...`;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);

    let zeroCrossings = 0;
    let energySum = 0;
    let flatFrames = 0;
    const step = Math.max(1, Math.floor(channelData.length / 20000));

    for (let i = step; i < channelData.length; i += step) {
      const prev = channelData[i - step];
      const curr = channelData[i];
      if ((prev >= 0 && curr < 0) || (prev < 0 && curr >= 0)) zeroCrossings++;
      energySum += Math.abs(curr);
      if (Math.abs(curr - prev) < 0.0008) flatFrames++;
    }

    const samplesChecked = Math.floor(channelData.length / step);
    const flatnessRatio = Math.round((flatFrames / samplesChecked) * 100);
    const avgEnergy = (energySum / samplesChecked).toFixed(4);
    await ctx.close();

    if (flatnessRatio > 45) {
      audioVerdictBadge.className = "status-pill warning";
      audioVerdictBadge.textContent = "گوماناوی • نیشانەی دەنگی دەستکاریکراو یان AI هەیە";
      audioDetailsText.textContent = `ڕێژەی یەکجۆریی شەپۆل (${flatnessRatio}%) و وزەی ناوەند (${avgEnergy}) نیشانی دەدات دەنگەکە دەستکاری کراوە یان بە AI دروست کراوە. لە پەیوەندیدا پشتی پێ مەبەستە!`;
      window.logTerminal("AUDIO-WARN", `Synthetic/compressed pattern detected (${flatnessRatio}%).`, "warn");
    } else {
      audioVerdictBadge.className = "status-pill safe";
      audioVerdictBadge.textContent = "شەپۆلی دەنگی سروشتی دەرکەوت";
      audioDetailsText.textContent = `ماوەی دەنگ: ${audioBuffer.duration.toFixed(1)} چرکە • ڕێژەی یەکجۆری: ${flatnessRatio}%. هیچ نیشانەیەکی دیاری دەنگی دەستکرد نەدۆزرایەوە.`;
      window.logTerminal("AUDIO-OK", `Natural voice profile detected (${file.name}).`, "normal");
    }
  } catch (err) {
    audioVerdictBadge.className = "status-pill blocked";
    audioVerdictBadge.textContent = "فایلە دەنگییەکە نەخوێندرایەوە";
    audioDetailsText.textContent = "تکایە فایلی MP3 یان WAVـی دروست هەڵبژێرە.";
  }
});

const wifiStatusBadge = document.getElementById("wifiStatusBadge");
const wifiInfoText = document.getElementById("wifiInfoText");
const recheckWifiBtn = document.getElementById("recheckWifiBtn");

function checkNetworkStatus() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const isHttps = window.location.protocol === "https:" || window.location.hostname === "localhost";

  if (!navigator.onLine) {
    wifiStatusBadge.className = "status-pill blocked";
    wifiStatusBadge.textContent = "پەیوەندی ئینتەرنێت بڕاوە";
    wifiInfoText.textContent = "ئامێرەکەت بە هیچ تۆڕێکەوە نەبەستراوە.";
    return;
  }

  const netType = conn?.type || conn?.effectiveType || "نەناسراو";
  const speed = conn?.downlink ? `${conn.downlink} Mbps` : "دیاری نەکراوە";

  if (isHttps) {
    wifiStatusBadge.className = "status-pill safe";
    wifiStatusBadge.textContent = "پەیوەندییەکەت کۆدکراوە (HTTPS)";
  } else {
    wifiStatusBadge.className = "status-pill warning";
    wifiStatusBadge.textContent = "ئاگاداربە • پەیوەندی بێ کۆدکردنە (HTTP)";
  }

  wifiInfoText.textContent = `جۆری تۆڕ: ${netType} • خێرایی مەزەندەکراو: ${speed}. ئەگەر لەسەر وایفای گشتی (کافێ/هۆتێل)یت، VPN چالاک بکە.`;
}

recheckWifiBtn.addEventListener("click", checkNetworkStatus);
checkNetworkStatus();