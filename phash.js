const hashCanvas = document.getElementById("hashCanvas");
const hashCtx = hashCanvas.getContext("2d", { willReadFrequently: true });

window.computeAverageHashFromImage = function (imgElement) {
  hashCtx.clearRect(0, 0, 8, 8);
  hashCtx.drawImage(imgElement, 0, 0, 8, 8);
  const { data } = hashCtx.getImageData(0, 0, 8, 8);

  const luminances = [];
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    luminances.push(lum);
    sum += lum;
  }

  const avg = Math.floor(sum / luminances.length);
  return luminances.map((val) => (val >= avg ? "1" : "0")).join("");
};

window.getHammingDistance = function (hash1, hash2) {
  let distance = 0;
  const len = Math.min(hash1.length, hash2.length);
  for (let i = 0; i < len; i++) {
    if (hash1[i] !== hash2[i]) distance++;
  }
  return distance;
};

window.queryProtectedHashOnly = async function (hash) {
  if (window.firestoreDb) {
    try {
      const snapshot = await window.firestoreDb.collection("protected_hashes").get();
      for (const doc of snapshot.docs) {
        const data = doc.data();
        if (!data.hash) continue;
        const dist = window.getHammingDistance(hash, data.hash);
        if (dist <= 5) {
          return {
            matched: true,
            source: "Firebase Cloud Firestore",
            ownerId: data.ownerId || "123",
            distance: dist
          };
        }
      }
    } catch (_) {}
  }

  const stored = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || "[]");
  for (const item of stored) {
    const dist = window.getHammingDistance(hash, item.hash);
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
};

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
  localStorage.removeItem(window.STORAGE_KEY);
  window.logTerminal("VAULT", "Local browser hash cache cleared.", "warn");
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
  const stored = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || "[]");

  for (const item of stored) {
    const dist = window.getHammingDistance(hash, item.hash);
    if (dist <= 5) {
      return {
        status: "blocked",
        message: `ئاگاداری! ئەم وێنەیە پێشتر بە ناسنامەی (${item.ownerId || "123"}) تۆمار کراوە یان هاوشێوەیە (مەودای هامینگ: ${dist}).`
      };
    }
  }

  stored.push({ hash, ownerId, createdAt: new Date().toISOString() });
  localStorage.setItem(window.STORAGE_KEY, JSON.stringify(stored));

  return {
    status: "safe",
    message: `وێنەکە پشکنینی بۆ کرا و پەنجەمۆرە ٦٤-بتییەکەی بە ناسنامەی (${ownerId}) تۆمار کرا. ئێستا دەتوانیت لە بەشی [04] تاقی بکەیتەوە!`
  };
}

async function checkInFirebaseFirestore(hash, ownerId) {
  const snapshot = await window.firestoreDb.collection("protected_hashes").get();

  for (const doc of snapshot.docs) {
    const data = doc.data();
    if (!data.hash) continue;

    const dist = window.getHammingDistance(hash, data.hash);
    if (dist <= 5) {
      return {
        status: "blocked",
        message: `قەدەغەکراو! ئەم وێنەیە پێشتر بە ناوی خاوەن ناسنامەی (${data.ownerId || "نەناسراو"}) لە داتابەیسی ئۆنلاین تۆمار کراوە (جیاوازی هامینگ: ${dist}).`
      };
    }
  }

  await window.firestoreDb.collection("protected_hashes").add({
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
  window.logTerminal("pHash", `Generated 64-bit hash: ${hash.slice(0, 18)}...`, "info");

  if (window.firestoreDb) {
    try {
      window.logTerminal("FIREBASE", "Querying Firestore protected_hashes collection...", "info");
      const cloudResult = await checkInFirebaseFirestore(hash, ownerId);

      if (cloudResult.status === "blocked") {
        setStatus("blocked", "قەدەغەکراو / مافی پارێزراو", cloudResult.message);
        window.logTerminal("BLOCK", "Copyright match found in Firestore!", "danger");
      } else {
        setStatus("safe", "سەلامەت و تۆمارکراو (Online DB)", cloudResult.message);
        window.logTerminal("CLOUD-OK", "Hash registered in Firestore successfully.", "normal");
      }
      return;
    } catch (err) {
      window.logTerminal("FB-ERR", `Firestore error (${err.message}) -> switching to local vault.`, "warn");
    }
  }

  const isLocalHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

  if (isLocalHost) {
    const formData = new URLSearchParams();
    formData.append("image_hash", hash);
    formData.append("user_id", ownerId);

    try {
      const response = await fetch(window.LOCAL_API_URL, {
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
    } catch (_) {}
  }

  const localResult = checkInBrowserStorage(hash, ownerId);
  if (localResult.status === "blocked") {
    setStatus("blocked", "قەدەغەکراو / کۆپیرایت (Local Vault)", localResult.message);
    window.logTerminal("BLOCK", "Match found in local vault! Image blocked.", "danger");
  } else {
    setStatus("safe", "سەلامەت و تۆمارکراو (Local Vault)", localResult.message);
    window.logTerminal("SAFE", "No collision found. Hash saved to local vault.", "normal");
  }
}

function processImageFile(file) {
  window.logTerminal("SCAN", `Reading local image: ${file.name}`, "info");
  const reader = new FileReader();
  reader.onload = () => {
    imagePreview.src = reader.result;
    previewGrid.hidden = false;
    imagePreview.onload = async () => {
      const hash = window.computeAverageHashFromImage(imagePreview);
      hashOutput.value = hash;
      await sendHashToServer(hash);
    };
  };
  reader.readAsDataURL(file);
}