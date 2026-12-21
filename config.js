// ============================================================
// এখানে আপনার Firebase প্রজেক্টের তথ্য বসান (README দেখুন)।
// Firebase কনসোল → Project settings → Your apps → Web app
// সেখান থেকে firebaseConfig-এর মানগুলো হুবহু বসান।
// এই তথ্যগুলো গোপন নয়; নিরাপত্তা আসে firestore.rules থেকে।
// ============================================================
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAk13bNKgzjRAlkriCuvatKFrnLJerDs2o",
  authDomain: "asrotex-coupon.firebaseapp.com",
  projectId: "asrotex-coupon",
  storageBucket: "asrotex-coupon.firebasestorage.app",
  messagingSenderId: "714182858856",
  appId: "1:714182858856:web:e9f8f3f342af3ce38e43dd"
};

// Firebase Authentication-এ বানানো দুটি হিসাবের ইমেইল এখানে বসান।
// হুবহু একই দুটি ইমেইল firestore.rules ফাইলেও বসাতে হবে।
window.ADMIN_EMAIL = "eshanadmin@asrotex.nix";
window.SUPER_ADMIN_EMAIL = "eshanofficial2@gmail.com";
