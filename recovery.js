const recPlatform = document.getElementById("recPlatform");
const recIssue = document.getElementById("recIssue");
const recUsername = document.getElementById("recUsername");
const recEmail = document.getElementById("recEmail");
const generateAppealBtn = document.getElementById("generateAppealBtn");
const recOutputBox = document.getElementById("recOutputBox");
const recAppealText = document.getElementById("recAppealText");
const copyAppealBtn = document.getElementById("copyAppealBtn");
const recOfficialLink = document.getElementById("recOfficialLink");

const officialRecoveryUrls = {
  snapchat: "https://help.snapchat.com/hc/en-us/requests/new",
  facebook: "https://www.facebook.com/hacked",
  instagram: "https://www.instagram.com/hacked/",
  tiktok: "https://www.tiktok.com/legal/report/feedback"
};

const platformLabels = {
  snapchat: "Snapchat",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok"
};

generateAppealBtn.addEventListener("click", () => {
  const platform = recPlatform.value;
  const issue = recIssue.value;
  const username = recUsername.value.trim() || "[YOUR_USERNAME]";
  const email = recEmail.value.trim() || "[YOUR_EMAIL]";
  const pName = platformLabels[platform];

  let issueDesc = "";
  if (issue === "forgot") {
    issueDesc = "I have forgotten my password and no longer have access to the linked phone number or recovery email.";
  } else if (issue === "hacked") {
    issueDesc = "My account has been compromised by an unauthorized party who changed my login credentials and recovery information.";
  } else {
    issueDesc = "My account has been locked or disabled by mistake, and I believe I have not violated the Community Guidelines.";
  }

  const appeal = `Subject: Account Recovery Request - ${pName} (${username})

Hello ${pName} Support Team,

I am writing to request assistance in recovering my ${pName} account.
- Username: ${username}
- Contact Email: ${email}

Issue Details:
${issueDesc}

I am the original owner of this account and I am ready to verify my identity through your official verification steps. Please guide me on how to regain secure access to my account.

Thank you for your time and support.`;

  recAppealText.value = appeal;
  recOfficialLink.href = officialRecoveryUrls[platform];
  recOutputBox.hidden = false;
  window.logTerminal("RECOVERY", `Generated official recovery appeal for ${pName} (${username}).`, "info");
});

copyAppealBtn.addEventListener("click", async () => {
  if (!recAppealText.value) return;
  try {
    await navigator.clipboard.writeText(recAppealText.value);
    copyAppealBtn.textContent = "کۆپی کرا ✓";
    setTimeout(() => {
      copyAppealBtn.textContent = "کۆپیکردنی دەق";
    }, 1800);
  } catch (_) {}
});