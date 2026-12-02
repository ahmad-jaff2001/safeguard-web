const firebaseConfig = {
  apiKey: "AIzaSyAvYeexL57JTKR_QJNiYyk8JV5JCPzOvbk",
  authDomain: "safeguard-495b8.firebaseapp.com",
  databaseURL: "https://safeguard-495b8-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "safeguard-495b8",
  storageBucket: "safeguard-495b8.firebasestorage.app",
  messagingSenderId: "144696450951",
  appId: "1:144696450951:web:65715e1e92eea0b1653d22",
  measurementId: "G-SMYYBM0CVZ"
};

window.LOCAL_API_URL = "http://localhost/copyright_api/check_hash.php";
window.STORAGE_KEY = "safeguard_hashes_v1";
window.firestoreDb = null;

const cyberLog = document.getElementById("cyberLog");

window.logTerminal = function (tag, message, type = "normal") {
  if (!cyberLog) return;
  const now = new Date().toTimeString().split(" ")[0];
  const line = document.createElement("div");
  line.className = `log-line ${type}`;
  line.textContent = `[${now}] [${tag}] ${message}`;
  cyberLog.appendChild(line);
  cyberLog.scrollTop = cyberLog.scrollHeight;
};

logTerminal("BOOT", "SafeGuard Cyber Shield v5.0 (Modular) initialized.", "info");
logTerminal("MATRIX", "Dual-direction code stream active (DOWN + UP).", "normal");

if (typeof firebase !== "undefined") {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    window.firestoreDb = firebase.firestore();
    logTerminal("CLOUD", `Connected to Firebase Firestore (${firebaseConfig.projectId}).`, "normal");
  } catch (err) {
    logTerminal("CLOUD-ERR", `Firebase init failed: ${err.message}`, "danger");
  }
}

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