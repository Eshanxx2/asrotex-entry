// Asrotex প্রবেশ ও খাবারের কুপন — Firebase সংস্করণ (আলাদা ডেটা: entry* কালেকশন)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  updatePassword, setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, collection, getDoc, getDocs, setDoc, updateDoc, addDoc,
  onSnapshot, query, where, orderBy, limit, runTransaction, writeBatch,
  serverTimestamp, increment, getCountFromServer, Timestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const BN = "০১২৩৪৫৬৭৮৯";
const toBn = (n) => String(n).replace(/[0-9]/g, (d) => BN[d]);
const parseNum = (s) => {
  const en = String(s || "").replace(/[০-৯]/g, (d) => BN.indexOf(d)).replace(/[^0-9]/g, "");
  return en ? parseInt(en, 10) : NaN;
};
const fmtTime = (ts) => {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString("bn-BD", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};
function setMsg(id, text, ok) {
  const el = $(id);
  el.textContent = text || "";
  el.className = "msg " + (ok ? "ok" : "bad");
}
// Firestore-এর নতুন নিয়ম (entry* কালেকশন) এখনো Publish না হলে বাংলায় জানানো
function isPermError(e) {
  return e && (e.code === "permission-denied" ||
    String(e.message || "").includes("permission"));
}
function showPermWarn() {
  const el = $("configWarn");
  if (el) {
    el.textContent = "অনুমতি মেলেনি: Firebase-এ নতুন নিয়ম এখনো চালু হয়নি। " +
      "সুপার অ্যাডমিনকে Firestore Rules Publish করতে বলুন, তারপর অ্যাপ আবার খুলুন।";
    el.hidden = false;
  }
}


// ---------- অ্যাডমিন প্যানেলের ভাষা (বাংলা / English) ----------
// মূল স্ক্যান পাতা সবসময় বাংলায় থাকে; ভাষা বদল শুধু অ্যাডমিন ও সুপার অ্যাডমিন প্যানেলে।
const STR = {
  bn: {
    adminPassTitle:"অ্যাডমিন পাসওয়ার্ড দিন", password:"পাসওয়ার্ড", login:"ঢুকুন",
    superAdmin:"সুপার অ্যাডমিন", logout:"বের হোন", createTitle:"কুপন তৈরি",
    createHint:"একসঙ্গে কতগুলো কুপন বানাবেন লিখুন।", create:"তৈরি করুন",
    printTitle:"ছাপানোর শিট", printHint:"A4 পাতায় ১৮টা করে কুপন। খুললে ছাপানো বা PDF হিসেবে রাখা যাবে।",
    openSheet:"শিট খুলুন", reactivateTitle:"ভুল স্ক্যান ফিরিয়ে নিন", couponNumber:"কুপন নম্বর",
    reactivate:"ফিরিয়ে নিন", superPassTitle:"সুপার অ্যাডমিন পাসওয়ার্ড দিন",
    superPassword:"সুপার অ্যাডমিন পাসওয়ার্ড", openControl:"কন্ট্রোল প্যানেল খুলুন",
    controlTitle:"কন্ট্রোল প্যানেল", masterLabel:"অ্যাপ চালু/বন্ধ (সব ফোনে)",
    totalPhones:"মোট ফোন", activeNow:"এখন সক্রিয়", enteredToday:"আজ ঢুকেছে", exitedToday:"আজ বের হয়েছে",
    refreshCounts:"হিসাব হালনাগাদ করুন", announceTitle:"ঘোষণার বার্তা",
    announceHint:"লিখে পাঠালে সবার ফোনের উপরে দেখাবে। খালি রেখে পাঠালে সরে যাবে।",
    announcePh:"ঘোষণা লিখুন", send:"পাঠান", mealTitle:"খাবারের সময়ের লেখা", save:"সংরক্ষণ করুন",
    phoneList:"ফোনের তালিকা", eventLog:"ঢোকা-বের হওয়ার লগ", reportTitle:"প্রতিবেদন",
    downloadReport:"প্রতিবেদন ডাউনলোড করুন", passChangeTitle:"পাসওয়ার্ড বদল",
    passChangeHint:"যে হিসাবে এখন লগইন আছেন, তার পাসওয়ার্ড বদলাবে। অনেকক্ষণ আগে লগইন করা থাকলে আবার লগইন করে তারপর বদলান।",
    newAdminPass:"নতুন সাধারণ অ্যাডমিন পাসওয়ার্ড", newSuperPass:"নতুন সুপার অ্যাডমিন পাসওয়ার্ড",
    newPassword:"নতুন পাসওয়ার্ড", change:"বদলান", deleteTitle:"সব কুপন মুছে ফেলা",
    deleteHint:"সব কুপন ও স্ক্যানের হিসাব মুছে যাবে। ফেরত আনা যাবে না।", deleteAll:"সব মুছে ফেলুন",
    superLogout:"সুপার অ্যাডমিন থেকে বের হোন", appOn:"চালু আছে", appOff:"বন্ধ আছে",
    enterPassword:"পাসওয়ার্ড দিন", wrongPassword:"পাসওয়ার্ড মেলেনি", noInternet:"ইন্টারনেট পাওয়া যাচ্ছে না, ইন্টারনেট চালু করে আবার চেষ্টা করুন", tooManyTries:"অনেকবার ভুল চেষ্টা হয়েছে, কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন", loginFailed:"ঢোকা যায়নি: ",
    countRange:"১ থেকে ১০০০০-এর মধ্যে সংখ্যা লিখুন",
    creating:"{a} / {b} তৈরি হয়েছে…", created:"{n}টি কুপন তৈরি হয়েছে (নম্বর {a}–{b})",
    createFailed:"তৈরি করা যায়নি: ", popupBlocked:"নতুন পাতা খোলা যায়নি, পপ-আপ অনুমতি দিন",
    sheetOpened:"{n}টি কুপনের শিট খোলা হয়েছে", enterCouponNumber:"কুপন নম্বর লিখুন",
    noSuchCoupon:"এমন কুপন নেই", reactivated:"কুপন {n} ফিরিয়ে নেওয়া হয়েছে",
    reactivateFailed:"ফিরিয়ে নেওয়া যায়নি", entered:"ঢুকেছে", exited:"বের হয়েছে",
    noLogToday:"আজ কোনো লগ নেই", phone:"ফোন", firstSeen:"প্রথম দেখা", lastSeen:"শেষ দেখা",
    totalEntered:"মোট ঢুকেছে", times:"বার", okScans:"সফল স্ক্যান", rejected:"বাতিল",
    state:"অবস্থা", blockedState:"বন্ধ করা", activeState:"চালু",
    unblockPhone:"এই ফোন চালু করুন", blockPhone:"এই ফোন বন্ধ করুন",
    noDevices:"এখনো কোনো ফোন নথিভুক্ত হয়নি", countsFailed:"হিসাব আনা যায়নি: ",
    changeFailed:"বদলানো যায়নি: ", announceSent:"ঘোষণা পাঠানো হয়েছে", announceFailed:"পাঠানো যায়নি",
    enterText:"লেখা দিন", saved:"সংরক্ষণ হয়েছে", saveFailed:"সংরক্ষণ করা যায়নি",
    reportMaking:"প্রতিবেদন তৈরি হচ্ছে…", reportDone:"প্রতিবেদন ডাউনলোড হয়েছে",
    reportFailed:"প্রতিবেদন তৈরি করা যায়নি: ", notLoggedIn:"{label} হিসাবে লগইন নেই",
    passMin:"পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে", passChanged:"{label} পাসওয়ার্ড বদলানো হয়েছে",
    relogin:"আগে বের হয়ে আবার লগইন করুন, তারপর পাসওয়ার্ড বদলান", passChangeFailed:"পাসওয়ার্ড বদলানো যায়নি",
    adminLabel:"সাধারণ অ্যাডমিনের", superLabel:"সুপার অ্যাডমিনের",
    confirmDelete1:"সব কুপন ও স্ক্যানের হিসাব মুছে যাবে। নিশ্চিত?",
    confirmDelete2:"আবার বলছি — ফেরত আনা যাবে না। মুছবেন?",
    deletedAll:"সব মুছে ফেলা হয়েছে", deleteFailed:"মোছা যায়নি: ",
    reportHead:"Asrotex প্রবেশ ও খাবারের কুপন — প্রতিবেদন", rTotal:"মোট কুপন", rUsed:"ভেতরে", rLeft:"বাইরে", rFood:"খাবার হয়েছে",
    rPhones:"ফোনের হিসাব:", rFirst:"প্রথম", rLast:"শেষ", rEntered:"ঢুকেছে", rOk:"সফল স্ক্যান",
    rBad:"বাতিল", rBlocked:"বন্ধ", rActive:"চালু", rRecent:"সাম্প্রতিক স্ক্যান (সর্বোচ্চ ২০০০):",
    rCoupon:"কুপন", rSuccess:"সফল", rRejected:"বাতিল", rPhone:"ফোন",
    sheetMaking:"শিট তৈরি হচ্ছে…", sheetNoCoupons:"কোনো কুপন নেই। আগে কুপন তৈরি করুন।", sheetFailed:"শিট তৈরি করা যায়নি: "
  },
  en: {
    adminPassTitle:"Enter admin password", password:"Password", login:"Log in",
    superAdmin:"Super admin", logout:"Log out", createTitle:"Create coupons",
    createHint:"Enter how many coupons to create at once.", create:"Create",
    printTitle:"Print sheet", printHint:"18 coupons per A4 page. Open it to print or save as PDF.",
    openSheet:"Open sheet", reactivateTitle:"Undo a mistaken scan", couponNumber:"Coupon number",
    reactivate:"Reactivate", superPassTitle:"Enter super admin password",
    superPassword:"Super admin password", openControl:"Open control panel",
    controlTitle:"Control panel", masterLabel:"App on/off (all phones)",
    totalPhones:"Total phones", activeNow:"Active now", enteredToday:"Entered today", exitedToday:"Exited today",
    refreshCounts:"Refresh counts", announceTitle:"Announcement message",
    announceHint:"Send a message to show at the top of everyone's phone. Send empty to remove it.",
    announcePh:"Write announcement", send:"Send", mealTitle:"Meal-time text", save:"Save",
    phoneList:"Phone list", eventLog:"Enter/exit log", reportTitle:"Report",
    downloadReport:"Download report", passChangeTitle:"Change password",
    passChangeHint:"This changes the password of the account you are logged in with. If you logged in long ago, log in again first.",
    newAdminPass:"New regular admin password", newSuperPass:"New super admin password",
    newPassword:"New password", change:"Change", deleteTitle:"Delete all coupons",
    deleteHint:"All coupons and scan records will be deleted. This cannot be undone.", deleteAll:"Delete all",
    superLogout:"Log out of super admin", appOn:"On", appOff:"Off",
    enterPassword:"Enter password", wrongPassword:"Password did not match", noInternet:"No internet connection, turn internet on and try again", tooManyTries:"Too many wrong attempts, wait a while and try again", loginFailed:"Could not log in: ",
    countRange:"Enter a number between 1 and 10000",
    creating:"{a} / {b} created…", created:"{n} coupons created (numbers {a}–{b})",
    createFailed:"Could not create: ", popupBlocked:"Could not open a new page, allow pop-ups",
    sheetOpened:"Sheet with {n} coupons opened", enterCouponNumber:"Enter coupon number",
    noSuchCoupon:"No such coupon", reactivated:"Coupon {n} reactivated",
    reactivateFailed:"Could not reactivate", entered:"Entered", exited:"Exited",
    noLogToday:"No log today", phone:"Phone", firstSeen:"First seen", lastSeen:"Last seen",
    totalEntered:"Total entries", times:"times", okScans:"Successful scans", rejected:"Rejected",
    state:"State", blockedState:"Blocked", activeState:"Active",
    unblockPhone:"Unblock this phone", blockPhone:"Block this phone",
    noDevices:"No phone registered yet", countsFailed:"Could not load counts: ",
    changeFailed:"Could not change: ", announceSent:"Announcement sent", announceFailed:"Could not send",
    enterText:"Enter text", saved:"Saved", saveFailed:"Could not save",
    reportMaking:"Preparing report…", reportDone:"Report downloaded",
    reportFailed:"Could not prepare report: ", notLoggedIn:"Not logged in as {label}",
    passMin:"Password must be at least 6 characters", passChanged:"{label} password changed",
    relogin:"Log out and log in again, then change the password", passChangeFailed:"Could not change password",
    adminLabel:"Regular admin", superLabel:"Super admin",
    confirmDelete1:"All coupons and scan records will be deleted. Are you sure?",
    confirmDelete2:"Again — this cannot be undone. Delete?",
    deletedAll:"Everything deleted", deleteFailed:"Could not delete: ",
    reportHead:"Asrotex entry & food coupon — report", rTotal:"Total coupons", rUsed:"Inside", rLeft:"Outside", rFood:"Food done",
    rPhones:"Phones:", rFirst:"First", rLast:"Last", rEntered:"Entries", rOk:"Successful scans",
    rBad:"Rejected", rBlocked:"Blocked", rActive:"Active", rRecent:"Recent scans (max 2000):",
    rCoupon:"Coupon", rSuccess:"Success", rRejected:"Rejected", rPhone:"Phone",
    sheetMaking:"Preparing sheet…", sheetNoCoupons:"No coupons yet. Create coupons first.", sheetFailed:"Could not prepare sheet: "
  }
};
let adminLang = localStorage.getItem("asrotex-entry-admin-lang") === "en" ? "en" : "bn";
const t = (key, vars) => {
  let text = (STR[adminLang] && STR[adminLang][key]) || STR.bn[key] || key;
  if (vars) for (const k in vars) text = text.replace("{" + k + "}", vars[k]);
  return text;
};
const fmtNum = (n) => adminLang === "en" ? String(n) : toBn(n);
const fmtTimeAdmin = (ts) => {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString(adminLang === "en" ? "en-GB" : "bn-BD",
    { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};
function applyAdminLang() {
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("langBn").classList.toggle("active", adminLang === "bn");
  $("langEn").classList.toggle("active", adminLang === "en");
  const cc = $("createCount");
  if (cc) cc.value = fmtNum(parseNum(cc.value) || 1800);
  updateOverlays();
}
function setAdminLang(lang) {
  adminLang = lang === "en" ? "en" : "bn";
  localStorage.setItem("asrotex-entry-admin-lang", adminLang);
  document.querySelectorAll("#viewAdmin .msg").forEach((el) => { el.textContent = ""; });
  applyAdminLang();
  if (superUser && !$("superPanel").hidden) loadControlPanel();
}
$("langBn").onclick = () => setAdminLang("bn");
$("langEn").onclick = () => setAdminLang("en");

// ---------- শব্দ ও কম্পন ----------
let audioCtx = null;
function beep(freq, dur, delay) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = "sine";
    g.gain.setValueAtTime(0.25, audioCtx.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(audioCtx.currentTime + delay); o.stop(audioCtx.currentTime + delay + dur);
  } catch (e) { /* শব্দ না হলেও চলবে */ }
}
// দিয়ার রেকর্ড করা কণ্ঠে ঘোষণা (ডেমোর মতোই): সাকসেসফুলি স্ক্যান / অলরেডি স্ক্যান + প্রথম স্ক্যানের সময় / ফেক কুপন
let voiceToken = 0, voiceAudio = null;
const voiceBase = new URL("voice/", location.href).href;
function playClips(names) {
  const token = ++voiceToken;
  if (voiceAudio) { try { voiceAudio.pause(); } catch (e) {} }
  (async () => {
    for (const name of names) {
      if (token !== voiceToken) return;
      await new Promise((resolve) => {
        const a = new Audio((window.VOICE_DATA&&window.VOICE_DATA[name])||voiceBase+name);
        voiceAudio = a;
        a.onended = resolve; a.onerror = resolve;
        a.play().catch(resolve);
      });
    }
  })();
}
function daypartClip(h) {
  if (h >= 4 && h <= 11) return "morning.mp3";
  if (h >= 12 && h <= 14) return "noon.mp3";
  if (h >= 15 && h <= 17) return "afternoon.mp3";
  if (h >= 18 && h <= 19) return "evening.mp3";
  return "night.mp3";
}
function announceAlready(usedAt) {
  const names = ["already.mp3"];
  const d = usedAt ? (usedAt.toDate ? usedAt.toDate() : new Date(usedAt)) : null;
  if (d && !isNaN(d)) {
    const h24 = d.getHours(), hour = h24 % 12 || 12, min = d.getMinutes();
    names.push("first-scan-natural.mp3", daypartClip(h24), `hour/${hour}.mp3`);
    if (min > 0) names.push(`minute/${min}.mp3`);
  }
  playClips(names);
}
function feedbackOk() { playClips(["success.mp3"]); if (navigator.vibrate) navigator.vibrate(250); }
function feedbackBad(fake = true) {
  if (fake) playClips(["fake.mp3"]);
  else { beep(220, 0.3, 0); beep(180, 0.35, 0.28); }
  if (navigator.vibrate) navigator.vibrate([90, 70, 90, 70, 90]);
}
// প্রথম ছোঁয়ায় মূল তিনটি ঘোষণা আগেই নামিয়ে রাখা, যাতে স্ক্যানের সঙ্গে সঙ্গে বাজে
document.addEventListener("pointerdown", () => {
  ["success.mp3", "already.mp3", "fake.mp3"].forEach((n) => { const a = new Audio((window.VOICE_DATA&&window.VOICE_DATA[n])||voiceBase+n); a.preload = "auto"; });
}, { once: true });

// ---------- অবস্থা ----------
const cfg = window.FIREBASE_CONFIG || {};
const ADMIN_EMAIL = (window.ADMIN_EMAIL || "").toLowerCase();
const SUPER_EMAIL = (window.SUPER_ADMIN_EMAIL || "").toLowerCase();
let db = null, dbSuper = null, authAdmin = null, authSuper = null;
let adminUser = null, superUser = null;
let settings = { appOn: true, announcement: "", mealLine: "প্রবেশ ও খাবার • দুপুর ১২টা–২টা" };
let deviceBlocked = false;
let currentView = "scan";
let scanner = null, scanning = false;
// স্ক্যানের ধরন: entry (প্রবেশ) / exit (বের হওয়া) / food (খাবার)
let currentMode = "entry";
const MODE_LABEL = { entry: "প্রবেশ", exit: "বের হওয়া", food: "খাবার" };
function setMode(mode) {
  currentMode = mode;
  $("modeEntry").classList.toggle("active", mode === "entry");
  $("modeExit").classList.toggle("active", mode === "exit");
  $("modeFood").classList.toggle("active", mode === "food");
  $("scanBtn").textContent = "QR স্ক্যান করুন — " + MODE_LABEL[mode];
}
$("modeEntry").onclick = () => setMode("entry");
$("modeExit").onclick = () => setMode("exit");
$("modeFood").onclick = () => setMode("food");

let deviceId = localStorage.getItem("asrotex-entry-device-id");
if (!deviceId) {
  deviceId = (crypto.randomUUID ? crypto.randomUUID() :
    "dev-" + Date.now() + "-" + Math.random().toString(16).slice(2));
  localStorage.setItem("asrotex-entry-device-id", deviceId);
}

function updateOverlays() {
  $("appOff").hidden = settings.appOn || currentView === "admin";
  $("deviceBlocked").hidden = !deviceBlocked || currentView === "admin";
  const ann = $("announcement");
  if (settings.announcement) { ann.textContent = settings.announcement; ann.hidden = false; }
  else ann.hidden = true;
  $("mealLine").textContent = settings.mealLine || "প্রবেশ ও খাবার • দুপুর ১২টা–২টা";
  const sw = $("masterSwitch");
  sw.textContent = settings.appOn ? t("appOn") : t("appOff");
  sw.classList.toggle("off", !settings.appOn);
}

// ---------- পাতা বদল ----------
function showView(name) {
  currentView = name;
  $("viewScan").hidden = name !== "scan";
  $("viewList").hidden = name !== "list";
  $("viewAdmin").hidden = name !== "admin";
  $("tabScan").classList.toggle("active", name === "scan");
  $("tabList").classList.toggle("active", name === "list");
  $("adminBtn").classList.toggle("active", name === "admin");
  if (name === "list") { loadRecent(); refreshStats(); }
  updateOverlays();
}
$("tabScan").onclick = () => showView("scan");
$("tabList").onclick = () => showView("list");
$("adminBtn").onclick = () => showView(currentView === "admin" ? "scan" : "admin");

// ---------- হিসাব ----------
async function refreshStats() {
  if (!db) return;
  try {
    const col = collection(db, "entryCouponsPublic");
    const total = (await getCountFromServer(col)).data().count;
    const inside = (await getCountFromServer(
      query(col, where("inside", "==", true)))).data().count;
    const food = (await getCountFromServer(
      query(col, where("foodUsed", "==", true)))).data().count;
    $("statTotal").textContent = toBn(total);
    $("statInside").textContent = toBn(inside);
    $("statOutside").textContent = toBn(Math.max(0, total - inside));
    $("statFood").textContent = toBn(food);
  } catch (e) { if (isPermError(e)) showPermWarn(); }
}

async function loadRecent() {
  if (!db) return;
  try {
    const snap = await getDocs(query(collection(db, "entryCouponsPublic"),
      orderBy("lastAt", "desc"), limit(10)));
    const items = [];
    snap.forEach((d) => {
      const c = d.data();
      if (c.lastAt) items.push(`<li><span>কুপন ${toBn(c.number)} — ${MODE_LABEL[c.lastAction] || ""}</span><span>${fmtTime(c.lastAt)}</span></li>`);
    });
    $("recentList").innerHTML = items.length ? items.join("") : "<li>এখনো কোনো স্ক্যান হয়নি</li>";
  } catch (e) {
    if (isPermError(e)) showPermWarn();
    $("recentList").innerHTML = "<li>তালিকা আনা যায়নি</li>";
  }
}

// ---------- স্ক্যান যাচাই ----------
function showResult(html, ok) {
  const el = $("scanResult");
  el.innerHTML = html;
  el.className = "result " + (ok ? "ok" : "bad");
  el.hidden = false;
}

async function recordBadScan(number) {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "entryDevices", deviceId),
      { scanBad: increment(1), lastSeen: serverTimestamp() });
    batch.set(doc(collection(db, "entryScanEvents")),
      { deviceId, number: number || 0, result: "bad", mode: currentMode, at: serverTimestamp() });
    await batch.commit();
  } catch (e) { /* লগ না হলেও মূল ফল দেখানো হবে */ }
}

async function redeem(mode, number, proof) {
  if (!settings.appOn) { feedbackBad(false); showResult("অ্যাপ এখন বন্ধ আছে", false); return; }
  if (deviceBlocked) { feedbackBad(false); showResult("এই ফোনটি বন্ধ করা হয়েছে", false); return; }
  showResult("যাচাই হচ্ছে…", true);
  if (navigator.vibrate) navigator.vibrate(60);
  const couponRef = doc(db, "entryCouponsPublic", String(number));
  try {
    const outcome = await runTransaction(db, async (tx) => {
      const snap = await tx.get(couponRef);
      if (!snap.exists()) return { kind: "notfound" };
      const c = snap.data();
      if (mode === "entry" && c.inside) return { kind: "already", at: c.enteredAt };
      if (mode === "exit" && !c.inside) return { kind: "notinside", at: c.exitedAt };
      if (mode === "food" && c.foodUsed) return { kind: "already", at: c.foodAt };
      const upd = {
        inside: c.inside, foodUsed: c.foodUsed,
        enteredAt: c.enteredAt, exitedAt: c.exitedAt, foodAt: c.foodAt,
        lastAction: mode, lastAt: serverTimestamp(),
        lastByDevice: deviceId, redeemProof: proof
      };
      if (mode === "entry") { upd.inside = true; upd.enteredAt = serverTimestamp(); }
      if (mode === "exit") { upd.inside = false; upd.exitedAt = serverTimestamp(); }
      if (mode === "food") { upd.foodUsed = true; upd.foodAt = serverTimestamp(); }
      tx.update(couponRef, upd);
      tx.update(doc(db, "entryDevices", deviceId),
        { scanOk: increment(1), lastSeen: serverTimestamp() });
      tx.set(doc(collection(db, "entryScanEvents")),
        { deviceId, number, result: "ok", mode, at: serverTimestamp() });
      return { kind: "ok" };
    });
    if (outcome.kind === "ok") {
      feedbackOk();
      const done = mode === "entry" ? "প্রবেশ হলো"
        : mode === "exit" ? "বের হওয়া নথিভুক্ত হলো" : "খাবার দেওয়া হলো";
      showResult(`${done}<div class="sub">কুপন নম্বর ${toBn(number)}</div>`, true);
    } else if (outcome.kind === "already") {
      announceAlready(outcome.at);
      if (navigator.vibrate) navigator.vibrate([90, 70, 90, 70, 90]);
      const msg = mode === "entry"
        ? "এই কুপনে আগেই প্রবেশ করা হয়েছে, এখনো ভেতরে আছে"
        : "এই কুপনে আগেই খাবার দেওয়া হয়েছে";
      showResult(`${msg}<div class="sub">কুপন ${toBn(number)} • ${fmtTime(outcome.at)}</div>`, false);
      recordBadScan(number);
    } else if (outcome.kind === "notinside") {
      feedbackBad(false);
      showResult(`এই কুপন এখন ভেতরে নেই, বের হওয়া যাবে না<div class="sub">কুপন ${toBn(number)}${outcome.at ? " • বের হয়েছে " + fmtTime(outcome.at) : " • এখনো প্রবেশ হয়নি"}</div>`, false);
      recordBadScan(number);
    } else {
      feedbackBad();
      showResult(`এমন কুপন পাওয়া যায়নি<div class="sub">নম্বর ${toBn(number)}</div>`, false);
      recordBadScan(number);
    }
  } catch (e) {
    // নিয়মে আটকেছে: টোকেন/কোড মেলেনি, অ্যাপ/ফোন বন্ধ, অথবা নতুন নিয়ম Publish হয়নি।
    feedbackBad();
    if (isPermError(e)) showPermWarn();
    showResult(`কুপনটি গ্রহণ করা হয়নি<div class="sub">QR বা গোপন কোড মেলেনি — কুপন ${toBn(number)}। ঠিক থাকলে সুপার অ্যাডমিনকে নতুন নিয়ম চালু করতে বলুন।</div>`, false);
    recordBadScan(number);
  }
  refreshStats();
}

$("manualBtn").onclick = () => {
  const number = parseNum($("manualNumber").value);
  const code = $("manualCode").value.trim().toUpperCase();
  if (!number || !code) { showResult("কুপন নম্বর ও গোপন কোড দুটোই লিখুন", false); return; }
  redeem(currentMode, number, code);
};

$("searchBtn").onclick = async () => {
  const number = parseNum($("searchNumber").value);
  const el = $("searchResult");
  el.hidden = false;
  if (!number) { el.className = "result bad"; el.textContent = "কুপন নম্বর লিখুন"; return; }
  try {
    const snap = await getDoc(doc(db, "entryCouponsPublic", String(number)));
    if (!snap.exists()) {
      el.className = "result bad";
      el.innerHTML = `এমন কুপন নেই<div class="sub">নম্বর ${toBn(number)}</div>`;
    } else {
      const c = snap.data();
      el.className = "result " + (c.inside ? "ok" : "bad");
      el.innerHTML =
        `${c.inside ? "এখন ভেতরে আছে" : "এখন বাইরে আছে"}<div class="sub">কুপন ${toBn(number)}` +
        `${c.enteredAt ? " • প্রবেশ " + fmtTime(c.enteredAt) : ""}` +
        `${c.exitedAt ? " • বের " + fmtTime(c.exitedAt) : ""}<br>` +
        `খাবার: ${c.foodUsed ? "হয়েছে " + fmtTime(c.foodAt) : "এখনো হয়নি"}</div>`;
    }
  } catch (e) {
    el.className = "result bad"; el.textContent = isPermError(e) ? "অনুমতি মেলেনি, নতুন নিয়ম চালু হয়নি" : "খোঁজা যায়নি, ইন্টারনেট দেখুন"; if (isPermError(e)) showPermWarn();
  }
};

// ক্যামেরা স্ক্যান
$("scanBtn").onclick = async () => {
  if (scanning) return;
  $("reader").hidden = false;
  $("stopScanBtn").hidden = false;
  scanner = scanner || new Html5Qrcode("reader");
  try {
    scanning = true;
    let busyUntil = 0, lastText = "", lastAt = 0;
    await scanner.start({ facingMode: "environment" }, { fps: 15, qrbox: 240 },
      (text) => {
        const now = Date.now();
        if (now < busyUntil) return;
        if (text === lastText && now - lastAt < 3000) return;
        lastText = text; lastAt = now; busyUntil = now + 2500;
        const m = /^ASROTEX2:(\d+):(.+)$/.exec(text.trim());
        if (!m) {
          feedbackBad();
          showResult("এটা আমাদের কুপনের QR নয়", false);
          recordBadScan(0);
          return;
        }
        redeem(currentMode, parseInt(m[1], 10), m[2]);
      },
      () => { /* প্রতি ফ্রেমে না পেলে চুপ */ });
  } catch (e) {
    scanning = false;
    $("reader").hidden = true; $("stopScanBtn").hidden = true;
    showResult("ক্যামেরা খোলা যায়নি<div class=\"sub\">ক্যামেরার অনুমতি দিন, অথবা হাতে নম্বর ও কোড লিখে যাচাই করুন</div>", false);
  }
};
async function stopScanner() {
  if (scanner && scanning) { try { await scanner.stop(); } catch (e) {} }
  scanning = false;
  $("reader").hidden = true; $("stopScanBtn").hidden = true;
}
$("stopScanBtn").onclick = stopScanner;
const soundTestBtn = $("soundTestBtn");
if (soundTestBtn) soundTestBtn.onclick = () => playClips(["success.mp3"]);

function authErrorMsg(e) {
  const code = (e && e.code) || "";
  if (code.includes("network")) return t("noInternet");
  if (code.includes("too-many-requests")) return t("tooManyTries");
  if (code.includes("wrong-password") || code.includes("invalid-credential") || code.includes("user-not-found")) return t("wrongPassword");
  return t("loginFailed") + (code || "unknown");
}
// ---------- অ্যাডমিন ----------
function refreshAdminUI() {
  const isAdminUser = adminUser &&
    [ADMIN_EMAIL, SUPER_EMAIL].includes((adminUser.email || "").toLowerCase());
  $("adminLogin").hidden = !!isAdminUser;
  $("adminPanel").hidden = !isAdminUser;
  const isSuperUser = superUser &&
    (superUser.email || "").toLowerCase() === SUPER_EMAIL;
  $("superPanel").hidden = !isSuperUser;
  if (isSuperUser) $("superLogin").hidden = true;
}

$("adminLoginBtn").onclick = async () => {
  const pass = $("adminPassword").value;
  if (!pass) { setMsg("adminLoginMsg", t("enterPassword"), false); return; }
  try {
    // ইমেইল config.js-এ বসানো থাকে, এখানে শুধু পাসওয়ার্ড লাগে।
    await signInWithEmailAndPassword(authAdmin, ADMIN_EMAIL, pass);
    $("adminPassword").value = "";
    setMsg("adminLoginMsg", "", true);
  } catch (e) {
    setMsg("adminLoginMsg", authErrorMsg(e), false);
  }
};
$("adminLogoutBtn").onclick = () => signOut(authAdmin);

function randomToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function randomCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

$("createBtn").onclick = async () => {
  const count = parseNum($("createCount").value);
  if (!count || count < 1 || count > 10000) {
    setMsg("createMsg", t("countRange"), false); return;
  }
  $("createBtn").disabled = true;
  try {
    const last = await getDocs(query(collection(db, "entryCouponsPublic"),
      orderBy("number", "desc"), limit(1)));
    let start = 1;
    last.forEach((d) => { start = d.data().number + 1; });
    let done = 0;
    while (done < count) {
      const batch = writeBatch(db);
      const chunk = Math.min(200, count - done);
      for (let i = 0; i < chunk; i++) {
        const number = start + done + i;
        batch.set(doc(db, "entryCouponsPublic", String(number)), {
          number, inside: false, foodUsed: false,
          enteredAt: null, exitedAt: null, foodAt: null,
          lastAction: "", lastAt: null, lastByDevice: "", redeemProof: ""
        });
        batch.set(doc(db, "entryCouponSecrets", String(number)), {
          number, token: randomToken(), code: randomCode()
        });
      }
      await batch.commit();
      done += chunk;
      setMsg("createMsg", t("creating", { a: fmtNum(done), b: fmtNum(count) }), true);
    }
    setMsg("createMsg",
      t("created", { n: fmtNum(count), a: fmtNum(start), b: fmtNum(start + count - 1) }), true);
    refreshStats();
  } catch (e) {
    setMsg("createMsg", t("createFailed") + e.message, false);
  }
  $("createBtn").disabled = false;
};

$("printBtn").onclick = async () => {
  const win = window.open("", "_blank");
  if (!win) { setMsg("printMsg", t("popupBlocked"), false); return; }
  win.document.write("<p style='font-family:sans-serif'>" + t("sheetMaking") + "</p>");
  try {
    const snap = await getDocs(query(collection(db, "entryCouponSecrets"), orderBy("number")));
    const coupons = [];
    snap.forEach((d) => coupons.push(d.data()));
    if (!coupons.length) {
      win.document.body.innerHTML = "<p style='font-family:sans-serif'>" + t("sheetNoCoupons") + "</p>";
      return;
    }
    let pages = "";
    for (let p = 0; p < coupons.length; p += 18) {
      pages += "<div class='page'>";
      for (const c of coupons.slice(p, p + 18)) {
        const qr = qrcode(0, "M");
        qr.addData(`ASROTEX2:${c.number}:${c.token}`);
        qr.make();
        pages += `<div class="coupon">
          <img class="clogo" src="data:image/png;base64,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NFZpGu0WoXKU3sVPFO1EIzdUjrSR0+90wWis0qSNHHxMxVy8YGH8Go9N0IlF6rLm4jx5q4kvq4foR/1ecsoo4vcNiphmmZqUwhUYDDrRuMINWycOX3owkCc5nZl7uPfu7zFcXVuzuZT1kyLTXmS6EpnoiUwVIms3iWzYIjI4b1fb1m8VWT+x4/FtmJw9tnbzH/457l0f+1y3dbZds/GB41hfj/PONU5EhA1Tu+acr940O651c/Divg3zxzt43kdyG/S/fkJk4/T8eR78Xj/n/c+b7/raoQQYwLrJriwcayJSoQhMbJpg2ZLlv4ey/oeD9VsmZdnCsf8UY90Nf3jYNDkji8fa8/DjAWr48rGmuuG6G3nPu/+aow47jP1W7o1VSqxK5ClPerpse/7OhpNOOkmSJBOllOy75x4YY+SEE06Sz3zmM7vcWOfCBz/4fhkfHxetlSilZOXKveRd73rXLjnm888/X4466gg588wz543v9ttvl8c85lg55phj5KKLvr1Ljf3GG26VZmNUlEokz9qiVCJLxhfw9Kc9Wz79f/95ONYHLIS9+90fko/9w4cIvmC/fffi1a98FY2szZo1a7nt9tv/sE/xW8Cdq+5AIyxZtJjHPOYxbN26lWuu/jHXXP1j1t2/Vs74wPt3KYmwZvV9cuyxx7JlyxaWLVvG6ae9henpaT75yU/yf878GOd89my57bbbWLR46S4z7k0b13PzTbcwNTkxb793Jb+69joAJrZs2Qkj2zFsndhMv99DEXjRC1/I/vvvyzXX/Izvff9SLr/8+/z0mp/I57/wOTVPLzr3nC+I0ZmAls9+9rO7pA667bbffvtJkiRyyimnyAD+4R/+QbIskyc84Qm73DM85znPkWazKePj47Ju3Trx3ouIyPXXXy+AWGvlJS95yS417nPOOUcAec973jNvXDfffLMAkiSJnHvuubvUmK+44goxJhFArrzyR0PcOO6444TBJxpF5qtA/+/sT6FN4HnPew6ve93rhhxo1apVcu+998qqVatk9erVu5So63Q6VFU1/CokwNFHH01RFJx44ok7cWQPhDVr1siFF15It9vl4x//OMuWLRvG1B911FG8733vwznH17/+9Z080vnQaMRSmHmez9tflmX9+dPqEc99eLiQJLVLFBgfH6UoCoqiYHJyEgjD8c4jgOuuu46qqnjOc54z3HfttdfKIYccwsEHH8xhhx3GFVdc8Qd7iN8GkiSmDa5atYq3vOUtPPWpT+WZz3wmp512GmeeeeYu9VZuuOGG4Xgf9ahHIVK7k+uvl+y1117xW1vGcNddd+0yjKbX6wHEhdE5kKbpkCgG5+wqIBK/cQbwkY98hPe///3kec6vf/1rxsfHOfPMM4FtCKAoCkZHR7n66quH+1auXMnXv/51jj76aLTWjI+P/+Ge4reABQsWAPDyl7+cww8/nImJCfI859vf/jYbN27cZZAI4OCDDx5yy1tuuWXIhUKI+cNr167Fe49zjv3333+XIV6RGBIzV8pCHHe326XRaNBsNndw9c4BERmWQ7/sssv4xje+wYknnsjrX/96vvSlL/FXf/VXanjiYHvzm98s1lpRSsnPf/7zeTrdG9/4RlFKyfnnn79L6XrLly+XLMvkxhtvFBHhhz/8oQACyKc//eldaqz333+/rFixQkZGRuTJT36yiIj0ej0REel0OrLPPvtImqZywgkn7FLj/ta3viWAvOAFL5g3rgsvvHA41z/5yU92qTHPxYMHG9u8H7fccossXLhQAMnzXE4//XQ5++yz5ZxzzpHjjz9+l0SqlStXCiA/+9nPhuPae++9Jc9zOfbYY3epsYoIF1988dBwfP7zny+XX365fPnLX5aTTjpJWq2WAHLTTTftUuPeuHGjZFkmgPzN3/yNXH/99XLppZfK8uXLBZBDDz10lxqviHD55ZdLmqYPjwAG2/ve974h9QxuYq0VQK644opd6mEHY7z66quH4/rQhz4kgCil5LrrrtulxisSPRR77rnnkBAAabVa8oxnPEN+9atf7XLjFRGuuuoq0VoPCWGwHXHEEXLPPffscmP+xS9+MRzjxRdfvMPxPWAleC7ce++9sn79eprNJkuWLGHZsmW7jF7628CGDRtk6dJdx5++Ldx1112yevVqAJ74xCfusuOcCz/96U9l48aNlGXJgQceyNFHH71LjnvTpk3ivX9InH1QAtgNu+G/Ovy+Ecm7YTf8p4bdBLAb/lvDbgLYDf+tYTcB7Ib/1rCbAHbDf2vYTQC74b817CaA3fDfGnYTwG74rWHjxo2yadOm/1QLR+vXr3/Q8e4mgN3wANgekl9++eWyzz77sHXr1h1ed+qpp8qqVasE4Oqrr/6Dp3jedNNN8/q75ZZbZPny5bz0pS/d8Th2dszG7m3X32688Uax1srb3/52Gey77bbbZO45V111lQAy2H/sscfKX/7lX8ojNabtjRGQD37wg/Lxj39crrnmGgHkr//6r+Xaa6/d4Th2+uTu3nb97aCDDpLjjz9e7r//fhnse+1rXyv33nvv8PfjHve4QSqn/OAHP5A8z+X666+XR2pM5557rpxxxhnyuMc9To444ggxxsiznvUsufDCC+Wiiy4SQP73//7f8s///M8POoadPrm7t11zu/vuu+XGG2+UT3ziEwLIDTfcIDs698ILLxSllKxbt05ERI499lg566yzdnj+77uddtpp8rnPfU5++tOfSghBPvCBD8iznvWsYX+veMUr5DWveY28973vfcgx7PSJ3r3tetvLXvYyAeSggw6SRqMhn/vc52Rw7DOf+YycccYZw9/333+/WGsHCUlyxhlnyPHHHz88ftZZZ8mpp54q73rXu4b7fvSjH8mhhx4qt99+u8zt9+yzz5ZTTz1VXve61w33n3/++XLfffeJiHDppZfKT3/6U3HOiYiI917e+973DhPcRYRLLrlEAHnpS1863HfZZZfJqlWrRES444475N///d+Hx3b6ZO/e/uO21atXb7c6w+233y7nnHPOA/aLCBdccMG8/S9+8Yvlz//8z2X16tVy+umnCyDOObn00kvlTW96k7zqVa8actazzz5bAHnrW98qd955p7zkJS8RY4zcdddd8tnPflYOOeQQedrTniYXXnih3HLLLXLJJZfIy1/+cvnUpz4lK1askG9+85siEu2Jd7zjHXLiiSfKeeedJ3fffbd885vflFe96lUCyKtf/Wp505veJE960pPkhBNOkKqq5IYbbpDnPe958tWvflXe+c53Dp/hlFNOkUMOOURWr14td955pzz3uc+VvfbaS+644w5529veJsccc4yMj48Pz9/tBfovBJ///Od5wxvewIYNG+Z5Pc466yxe97rXPeD8N7/5zfKCF7xg+HvVqlVy/vnn86pXvYrzzz+f17zmNeR5zhlnnMHtt9/Opz71KfWrX/2KEAKnnXaa3HzzzSilcM7xla98ZZgb/NWvfhVrLevXr+c973kPMzMzvPnNb2bVqlX8y7/8i1qwYAF//ud/zsknn8z73/9++dKXvsTHPvYxPvzhD9NsNnnjG9/I1NQUrVYLrTUnnXQSn/rUp9Q73/lOfvKTn/DZz36WL37xi3zrW99SJ510Eueff/7wGbz3/OQnP+Eb3/gG55xzDjfddBPj4+Ocd955vP71r+cNb3gDb3jDG2YnYWdzrd3bzt3Wrl0rc39/9KMffdAMqk9/+tNy3nnnSVVV8vjHP14AOeecc2TLli0CyNOe9rThtd/4xjfkox/9qHz1q1+dd79zzz1XDjjgAHnve98rd955p4gI3/72t+UDH/jAUCqICJ/85CfnqUkbNmyQd7zjHQ/ISvzIRz4y/H3dddfJv/3bv8mPf/zj7T7DypUr5YILLpDvfOc7cv/998vuhJjd8DvBZZddJs9+9rO59dZbeetb38ro6Cj7778/T3rSk9i0aROvfOUrd7lMsRe+8IWycuVK3vrWt7J69WqUUtv7Rthu2A0PDc985jP5xCc+wZo1a5iZmeG73/0uU1NTHHzwwVxyySU7e3jz4KKLLpJLLrmE++67j/PPP18B7LfffsB2P5K3G3bDg0PtZ+ewww7j4osv5rDDDuOpT30qH/vYx7j00ks56qijdhnuf+WVV8pvfvMbms0mL3nJSx54ws7WQXdv//m2E088UY477rihbt9sNuUtb3nLLlkd4qlPfapccMEF81yzc7edPsDd23++7ZprrpG5v3dkcO7s7Uc/+pEAcuKJJ85bxZ677TaCd8N/abjrrrvkwcpM/v9gajdBzrnmzgAAAABJRU5ErkJggg==">
          <div class="ctitle">Thirty Years of Excellence</div>
          <div class="cbrand">Asrotex</div>
          <div class="cmeal">${settings.mealLine}</div>
          ${qr.createSvgTag({ cellSize: 3, margin: 2 })}
          <div class="cnum">কুপন নম্বর ${toBn(c.number)}</div>
          <div class="ccode">গোপন কোড: ${c.code}</div>
        </div>`;
      }
      pages += "</div>";
    }
    win.document.open();
    win.document.write(`<!DOCTYPE html><html lang="bn"><head><meta charset="UTF-8">
      <title>কুপনের শিট — Asrotex</title><style>
      @page { size: A4; margin: 8mm; }
      body { font-family: "Hind Siliguri","Noto Sans Bengali",sans-serif; margin:0; }
      .page { display:grid; grid-template-columns:repeat(3,1fr); grid-template-rows:repeat(6,1fr);
        height:281mm; page-break-after:always; }
      .coupon { border:1.5px dashed #999; text-align:center; padding:4mm 2mm;
        display:flex; flex-direction:column; align-items:center; justify-content:center; }
      .clogo { height:9mm; } .ctitle { color:#0b2a5b; font-weight:700; font-size:11px; }
      .cbrand { color:#0b2a5b; font-weight:800; font-size:17px; line-height:1.1; }
      .cmeal { font-size:11px; color:#333; margin-bottom:2mm; }
      .coupon svg { width:26mm; height:26mm; }
      .cnum { font-weight:800; font-size:14px; margin-top:2mm; }
      .ccode { font-size:12px; letter-spacing:1px; }
      </style></head><body>${pages}
      <script>window.onload=()=>setTimeout(()=>window.print(),600)<\/script>
      </body></html>`);
    win.document.close();
    setMsg("printMsg", t("sheetOpened", { n: fmtNum(coupons.length) }), true);
  } catch (e) {
    win.document.body.innerHTML = "<p style='font-family:sans-serif'>" + t("sheetFailed") + e.message + "</p>";
  }
};

$("reactivateBtn").onclick = async () => {
  const number = parseNum($("reactivateNumber").value);
  if (!number) { setMsg("reactivateMsg", t("enterCouponNumber"), false); return; }
  try {
    const ref = doc(db, "entryCouponsPublic", String(number));
    const snap = await getDoc(ref);
    if (!snap.exists()) { setMsg("reactivateMsg", t("noSuchCoupon"), false); return; }
    await updateDoc(ref, {
      inside: false, foodUsed: false, enteredAt: null, exitedAt: null, foodAt: null,
      lastAction: "", lastAt: null, lastByDevice: "", redeemProof: ""
    });
    setMsg("reactivateMsg", t("reactivated", { n: fmtNum(number) }), true);
    refreshStats();
  } catch (e) { setMsg("reactivateMsg", t("reactivateFailed"), false); }
};

// ---------- সুপার অ্যাডমিন ----------
$("superBtn").onclick = () => {
  if (superUser && (superUser.email || "").toLowerCase() === SUPER_EMAIL) {
    $("superPanel").hidden = false;
    loadControlPanel();
  } else {
    $("superLogin").hidden = !$("superLogin").hidden;
  }
};
$("superLoginBtn").onclick = async () => {
  const pass = $("superPassword").value;
  if (!pass) { setMsg("superLoginMsg", t("enterPassword"), false); return; }
  try {
    // ইমেইল config.js-এ বসানো থাকে, এখানে শুধু পাসওয়ার্ড লাগে।
    await signInWithEmailAndPassword(authSuper, SUPER_EMAIL, pass);
    $("superPassword").value = "";
    setMsg("superLoginMsg", "", true);
    loadControlPanel();
  } catch (e) { setMsg("superLoginMsg", authErrorMsg(e), false); }
};
$("superLogoutBtn").onclick = () => signOut(authSuper);

async function ensureSettings() {
  const ref = doc(dbSuper, "entrySettings", "app");
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { appOn: true, announcement: "", mealLine: settings.mealLine });
  }
}

async function loadControlPanel() {
  if (!dbSuper) return;
  try {
    await ensureSettings();
    const totalDevices = (await getCountFromServer(collection(dbSuper, "entryDevices"))).data().count;
    const active = (await getCountFromServer(query(collection(dbSuper, "entryDevices"),
      where("lastSeen", ">=", Timestamp.fromMillis(Date.now() - 3 * 60 * 1000))))).data().count;
    $("cpDevices").textContent = fmtNum(totalDevices);
    $("cpActive").textContent = fmtNum(active);

    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const events = await getDocs(query(collection(dbSuper, "entryDeviceEvents"),
      where("at", ">=", Timestamp.fromDate(startOfDay)), orderBy("at", "desc"), limit(1000)));
    let enter = 0, exit = 0;
    const logItems = [];
    events.forEach((d) => {
      const ev = d.data();
      if (ev.type === "enter") enter++; else exit++;
      if (logItems.length < 50) {
        logItems.push(`<li><span>${ev.type === "enter" ? t("entered") : t("exited")}</span><span>${fmtTimeAdmin(ev.at)}</span></li>`);
      }
    });
    $("cpEnter").textContent = fmtNum(enter);
    $("cpExit").textContent = fmtNum(exit);
    $("eventLog").innerHTML = logItems.length ? logItems.join("") : "<li>" + t("noLogToday") + "</li>";

    const devices = await getDocs(query(collection(dbSuper, "entryDevices"),
      orderBy("lastSeen", "desc"), limit(200)));
    let html = "";
    devices.forEach((d) => {
      const v = d.data();
      html += `<div class="device">
        <div class="dev-id">${t("phone")}: ${d.id.slice(0, 13)}…</div>
        ${t("firstSeen")}: ${fmtTimeAdmin(v.firstSeen)} • ${t("lastSeen")}: ${fmtTimeAdmin(v.lastSeen)}<br>
        ${t("totalEntered")}: ${fmtNum(v.enterCount || 0)} ${t("times")} •
        ${t("okScans")}: ${fmtNum(v.scanOk || 0)} • ${t("rejected")}: ${fmtNum(v.scanBad || 0)}<br>
        ${t("state")}: ${v.blocked ? t("blockedState") : t("activeState")}
        <br><button class="block-btn ${v.blocked ? "unblock" : ""}" data-device="${d.id}" data-blocked="${v.blocked ? 1 : 0}">
          ${v.blocked ? t("unblockPhone") : t("blockPhone")}</button>
      </div>`;
    });
    $("deviceList").innerHTML = html || "<p class='hint'>" + t("noDevices") + "</p>";
    document.querySelectorAll(".block-btn").forEach((btn) => {
      btn.onclick = async () => {
        await updateDoc(doc(dbSuper, "entryDevices", btn.dataset.device),
          { blocked: btn.dataset.blocked !== "1" });
        loadControlPanel();
      };
    });
    $("announceText").value = settings.announcement || "";
    $("mealText").value = settings.mealLine || "";
  } catch (e) {
    setMsg("announceMsg", t("countsFailed") + e.message, false);
  }
}
$("cpRefresh").onclick = loadControlPanel;

$("masterSwitch").onclick = async () => {
  try {
    await ensureSettings();
    await updateDoc(doc(dbSuper, "entrySettings", "app"), { appOn: !settings.appOn });
  } catch (e) { alert(t("changeFailed") + e.message); }
};
$("announceBtn").onclick = async () => {
  try {
    await ensureSettings();
    await updateDoc(doc(dbSuper, "entrySettings", "app"),
      { announcement: $("announceText").value.trim() });
    setMsg("announceMsg", t("announceSent"), true);
  } catch (e) { setMsg("announceMsg", t("announceFailed"), false); }
};
$("mealBtn").onclick = async () => {
  const text = $("mealText").value.trim();
  if (!text) { setMsg("mealMsg", t("enterText"), false); return; }
  try {
    await ensureSettings();
    await updateDoc(doc(dbSuper, "entrySettings", "app"), { mealLine: text });
    setMsg("mealMsg", t("saved"), true);
  } catch (e) { setMsg("mealMsg", t("saveFailed"), false); }
};

$("reportBtn").onclick = async () => {
  setMsg("reportMsg", t("reportMaking"), true);
  try {
    const total = (await getCountFromServer(collection(dbSuper, "entryCouponsPublic"))).data().count;
    const used = (await getCountFromServer(query(collection(dbSuper, "entryCouponsPublic"),
      where("inside", "==", true)))).data().count;
    const foodDone = (await getCountFromServer(query(collection(dbSuper, "entryCouponsPublic"),
      where("foodUsed", "==", true)))).data().count;
    const devices = await getDocs(query(collection(dbSuper, "entryDevices"), orderBy("lastSeen", "desc")));
    const scans = await getDocs(query(collection(dbSuper, "entryScanEvents"),
      orderBy("at", "desc"), limit(2000)));
    let text = `${t("reportHead")}\n${new Date().toLocaleString(adminLang === "en" ? "en-GB" : "bn-BD")}\n\n`;
    text += `${t("rTotal")}: ${total}\n${t("rUsed")}: ${used}\n${t("rLeft")}: ${total - used}\n${t("rFood")}: ${foodDone}\n\n${t("rPhones")}\n`;
    devices.forEach((d) => {
      const v = d.data();
      text += `- ${d.id} | ${t("rFirst")}: ${fmtTimeAdmin(v.firstSeen)} | ${t("rLast")}: ${fmtTimeAdmin(v.lastSeen)} | ${t("rEntered")}: ${v.enterCount || 0} | ${t("rOk")}: ${v.scanOk || 0} | ${t("rBad")}: ${v.scanBad || 0} | ${v.blocked ? t("rBlocked") : t("rActive")}\n`;
    });
    text += `\n${t("rRecent")}\n`;
    scans.forEach((d) => {
      const s = d.data();
      text += `- ${t("rCoupon")} ${s.number} | ${s.mode || ""} | ${s.result === "ok" ? t("rSuccess") : t("rRejected")} | ${fmtTimeAdmin(s.at)} | ${t("rPhone")} ${String(s.deviceId).slice(0, 13)}…\n`;
    });
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "asrotex-entry-report.txt";
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("reportMsg", t("reportDone"), true);
  } catch (e) { setMsg("reportMsg", t("reportFailed") + e.message, false); }
};

async function changePassword(auth, inputId, label) {
  const pass = $(inputId).value;
  if (!auth.currentUser) { setMsg("passwordMsg", t("notLoggedIn", { label }), false); return; }
  if (!pass || pass.length < 6) {
    setMsg("passwordMsg", t("passMin"), false); return;
  }
  try {
    await updatePassword(auth.currentUser, pass);
    $(inputId).value = "";
    setMsg("passwordMsg", t("passChanged", { label }), true);
  } catch (e) {
    setMsg("passwordMsg",
      e.code === "auth/requires-recent-login"
        ? t("relogin")
        : t("passChangeFailed"), false);
  }
}
$("changeAdminPasswordBtn").onclick = () =>
  changePassword(authAdmin, "newAdminPassword", t("adminLabel"));
$("changeSuperPasswordBtn").onclick = () =>
  changePassword(authSuper, "newSuperPassword", t("superLabel"));

$("resetBtn").onclick = async () => {
  if (!confirm(t("confirmDelete1"))) return;
  if (!confirm(t("confirmDelete2"))) return;
  $("resetBtn").disabled = true;
  try {
    for (const name of ["entryCouponsPublic", "entryCouponSecrets", "entryScanEvents"]) {
      while (true) {
        const snap = await getDocs(query(collection(dbSuper, name), limit(400)));
        if (snap.empty) break;
        const batch = writeBatch(dbSuper);
        snap.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    setMsg("resetMsg", t("deletedAll"), true);
    refreshStats();
  } catch (e) { setMsg("resetMsg", t("deleteFailed") + e.message, false); }
  $("resetBtn").disabled = false;
};

// ---------- ফোন নথিভুক্ত করা ----------
async function registerDevice() {
  const ref = doc(db, "entryDevices", deviceId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        firstSeen: serverTimestamp(), lastSeen: serverTimestamp(),
        enterCount: 1, scanOk: 0, scanBad: 0, blocked: false
      });
    } else {
      await updateDoc(ref, { lastSeen: serverTimestamp(), enterCount: increment(1) });
    }
    await addDoc(collection(db, "entryDeviceEvents"),
      { deviceId, type: "enter", at: serverTimestamp() });
  } catch (e) { if (isPermError(e)) showPermWarn(); }
  onSnapshot(ref, (snap) => {
    if (snap.exists()) { deviceBlocked = !!snap.data().blocked; updateOverlays(); }
  });
  setInterval(() => {
    updateDoc(ref, { lastSeen: serverTimestamp() }).catch(() => {});
  }, 60000);
  let exitSent = false;
  const sendExit = () => {
    if (exitSent) return;
    exitSent = true;
    addDoc(collection(db, "entryDeviceEvents"),
      { deviceId, type: "exit", at: serverTimestamp() }).catch(() => {});
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") sendExit();
    else exitSent = false;
  });
  window.addEventListener("pagehide", sendExit);
}

// ---------- শুরু ----------
async function init() {
  if (!cfg.apiKey || !cfg.projectId) {
    $("configWarn").hidden = false;
    return;
  }
  const app = initializeApp(cfg);
  const superApp = initializeApp(cfg, "superApp");
  db = getFirestore(app);
  dbSuper = getFirestore(superApp);
  authAdmin = getAuth(app);
  authSuper = getAuth(superApp);
  await setPersistence(authAdmin, browserLocalPersistence).catch(() => {});
  await setPersistence(authSuper, browserLocalPersistence).catch(() => {});
  onAuthStateChanged(authAdmin, (user) => { adminUser = user; refreshAdminUI(); });
  onAuthStateChanged(authSuper, (user) => { superUser = user; refreshAdminUI(); });

  onSnapshot(doc(db, "entrySettings", "app"), (snap) => {
    if (snap.exists()) settings = { ...settings, ...snap.data() };
    updateOverlays();
  }, (e) => { if (isPermError(e)) showPermWarn(); });

  await registerDevice();
  refreshStats();
  setInterval(refreshStats, 30000);
  updateOverlays();
}
applyAdminLang();
init();
