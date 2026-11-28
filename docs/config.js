// إعدادات دكان عبود
// 1) الصقي هون إعدادات Firebase (من Project settings > Your apps > Web app).
//    طالما firebase = null التطبيق بيشتغل كنسخة تجريبية والبيانات على الجهاز بس.
// 2) حساب عبود: بـ Firebase > Authentication > Users أضيفي مستخدم إيميله abood@dukkan.app
//    (إيميل وهمي، ما بيوصله اشي) وكلمة سر 6 حروف أو أكثر.
//    عبود بيكتب بالتطبيق "abood" بس، والتطبيق بيزيد "@dukkan.app" لحاله.
window.DUKKAN_CONFIG = {
  firebase: {
    apiKey: "AIzaSyBG5cIf12LgnFzJG8aD3IT1x40jBw_FW8E",
    authDomain: "dukkan-abood.firebaseapp.com",
    projectId: "dukkan-abood",
    storageBucket: "dukkan-abood.firebasestorage.app",
    messagingSenderId: "399615019267",
    appId: "1:399615019267:web:aaaf72d0d291c06f730136",
    measurementId: "G-0G18P2SVEM"
  },
  adminDomain: "dukkan.app",
  adminEmails: ["abood@dukkan.app", "admin@dukkan.app", "dukkan.abood@gmail.com"]
};
