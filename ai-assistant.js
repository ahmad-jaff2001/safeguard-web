const aiChatFeed = document.getElementById("aiChatFeed");
const aiUserInput = document.getElementById("aiUserInput");
const aiSendBtn = document.getElementById("aiSendBtn");
const geminiKeyInput = document.getElementById("geminiKeyInput");

function appendAiMessage(text, isUser = false) {
  const msg = document.createElement("div");
  msg.className = `sim-msg ${isUser ? "outgoing" : "incoming"}`;

  const p = document.createElement("p");
  p.textContent = text;
  msg.appendChild(p);

  const meta = document.createElement("span");
  meta.textContent = isUser ? "تۆ • ئێستا" : "SafeGuard AI • ئێستا";
  msg.appendChild(meta);

  aiChatFeed.appendChild(msg);
  aiChatFeed.scrollTop = aiChatFeed.scrollHeight;
}

function getBuiltInKurdishReply(question) {
  const q = question.toLowerCase();

  if (q.includes("چۆن کار دەکات") || q.includes("safeguard") || q.includes("سیستەم")) {
    return "سیستەمی SafeGuard قەڵغانێکی گشتگیری سایبەرییە کە بە تەواوی لەناو ئامێرەکەی خۆتدا (Client-Side) کار دەکات و 0 KB فایلی تایبەت دەنێرێت بۆ سێرڤەر.\n٧ بەشی سەرەکی هەیە: پاراستنی وێنە (pHash)، پشکنینی لینکی ساختە، فلتەری ڤیدیۆی AI، هاوشێوەسازی سۆشیال میدیا، پشکنینی کامێرای نهێنی و QR کۆد، گەڕاندنەوەی هەژمار، و یاریدەدەری زیرەکی کوردی.";
  }

  if (q.includes("کامێرا") || q.includes("هۆتێل") || q.includes("نهێنی")) {
    return "بۆ دۆزینەوەی کامێرای نهێنی:\n1. بچۆ بەشی [05] کامێرای نهێنی و QR.\n2. ژوورەکە تاریک بکە و فلتەری (IR Night) هەڵبژێرە بۆ بینینی تیشکی ژێر سوور.\n3. دواتر فلاش هەڵبکە و فلتەری (Glint) بەکاربهێنە بۆ دۆزینەوەی درەوشانەوەی عەدەسە لەناو پلاک، سەعات و ئاوێنەدا.";
  }

  if (q.includes("سناپ") || q.includes("هاک") || q.includes("پاسۆرد") || q.includes("فەیسبووک") || q.includes("ئینستا")) {
    return "ئەگەر هەژمارەکەت هاک کراوە یان پاسۆردت بیرچووە:\n1. بچۆ بەشی [06] گەڕاندنەوەی هەژمار و داواکاریی فەرمی دروست بکە.\n2. تەنها لینکی فەرمیی کۆمپانیاکە بەکاربهێنە.\n3. هەرگیز کارتی نیشتیمانی یان وێنەی سێڵفی مەنێرە بۆ هیچ پەیج و کەسێکی نەناسراو بە ناوی گەڕاندنەوەی ئەکاونتەوە!";
  }

  if (q.includes("لینک") || q.includes("فیشینگ") || q.includes("بانک") || q.includes("ساختە")) {
    return "پێش کلیککردن لە هەر لینکێکی گوماناوی:\n1. کۆپی بکە و بیخەرە بەشی [02] لینکی ساختە تا ڕێژەی مەترسییەکەی بزانیت.\n2. هەرگیز کۆدی OTPـی بانک (Qi Card یان FIB) بە هیچ کەسێک مەدە.\n3. لە کاتی سکانکردنی QR کۆد لە شوێنە گشتییەکاندا، بەشی [05] سکانەری QR بەکاربهێنە.";
  }

  if (q.includes("وێنە") || q.includes("کۆپیرایت") || q.includes("phash")) {
    return "لە بەشی [01] پاراستنی وێنە، وێنەکەت دەگۆڕدرێت بۆ کۆدێکی ژمارەیی ٦٤-بتی (pHash) بەبێ ئەوەی وێنەکە بچێتە سەر سێرڤەر. پاشان لە بەشی [04] دەتوانیت تاقی بکەیتەوە و ببینیت چۆن پێش ناردن بلۆک دەکرێت.";
  }

  if (q.includes("ڤیدیۆ") || q.includes("نەشیاو")) {
    return "بەشی [03] فلتەری ڤیدیۆ بە زیرەکی دەستکردی TensorFlow.js فرەیمەکانی ڤیدیۆ لەناو براوسەرەکەتدا دەپشکنێت و ڕێگە لە بڵاوبوونەوەی ناوەرۆکی نەشیاو دەگرێت.";
  }

  return "سوپاس بۆ پرسیارەکەت! من یاریدەدەری تایبەتی سیستەمی SafeGuardـم. دەتوانیت پرسیارم لێ بکەیت دەربارەی:\n• چۆنیەتی کارکردنی SafeGuard\n• ئاشکراکردنی کامێرای نهێنی\n• پشکنینی لینکی ساختە و QR کۆد\n• گەڕاندنەوەی سناپچات و هەژمارەکان\n• پاراستنی وێنە (pHash) و فلتەری ڤیدیۆ";
}

async function askSafeGuardAI(question) {
  const apiKey = geminiKeyInput.value.trim();

  if (!apiKey) {
    setTimeout(() => {
      appendAiMessage(getBuiltInKurdishReply(question), false);
    }, 350);
    return;
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `تۆ یاریدەدەری فەرمیی سیستەمی ئاسایشی دیجیتاڵی SafeGuard CYBER v5.0ـیت. تەنها بە زمانی کوردیی سۆرانیی ڕوون، کورت و دڵسۆزانە وەڵامی بەکارهێنەران بدەرەوە دەربارەی ئاسایشی دیجیتاڵی و بەشەکانی SafeGuard.\n\nپرسیاری بەکارهێنەر: ${question}`
              }
            ]
          }
        ]
      })
    });

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    appendAiMessage(reply || getBuiltInKurdishReply(question), false);
  } catch (_) {
    appendAiMessage(getBuiltInKurdishReply(question), false);
  }
}

function handleAiSend() {
  const q = aiUserInput.value.trim();
  if (!q) return;
  appendAiMessage(q, true);
  aiUserInput.value = "";
  window.logTerminal("AI-CHAT", "Processing Kurdish security query...", "info");
  askSafeGuardAI(q);
}

aiSendBtn.addEventListener("click", handleAiSend);
aiUserInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleAiSend();
});

document.querySelectorAll(".ai-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    aiUserInput.value = chip.dataset.q;
    handleAiSend();
  });
});