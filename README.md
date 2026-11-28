# دكان عبود

تطبيق ويب (PWA) بيتنزّل من المتصفح كتطبيق على الموبايل، وبيشتغل حتى لو النت ضعيف.

## مين بيستخدمه
- **المشتري**: بيفتح الرابط وبيشتري على طول بدون حساب (دخول مجهول من Firebase). بيعبّي اسمه وجواله وعنوانه مرة وحدة. وفي زر "تواصل مع عبود" بيفتح محادثة واتساب.
- **عبود (الأدمن)**: بيدخل من زر 👑 باسم المستخدم `abood` وكلمة السر. عنده: الطلبات، البضاعة، العروض، التقارير، الإعدادات.

## الملفات
- `docs/index.html` التطبيق كامل
- `docs/config.js` إعدادات Firebase وإيميل عبود
- `docs/sw.js` و `docs/manifest.webmanifest` و `docs/icons/` عشان يتنزّل كتطبيق
- `firestore.rules` قواعد الحماية (مين بيقدر يقرأ ويكتب شو)
- `firebase.json` إعدادات النشر على Firebase Hosting

## الموقع
- Firebase Hosting: https://dukkan-abood.web.app
- GitHub Pages (نسخة ثانية من نفس الملفات): https://razanjarrar-cyber.github.io/dukkan-abood/

كل ما ينرفع تعديل على `main`، الـ GitHub Action (`.github/workflows/firebase-deploy.yml`) بينشر الموقع على Firebase لحاله. قواعد الحماية (`firestore.rules`) بتنحط باليد من Firebase > Firestore > Rules لما تتغير.
بيحتاج secret اسمه `FIREBASE_SERVICE_ACCOUNT` بالريبو: من Firebase > Project settings > Service accounts > Generate new private key، والصقي محتوى ملف JSON بـ GitHub > Settings > Secrets and variables > Actions > New repository secret.

## الأدمن
`abood@dukkan.app` و `admin@dukkan.app` و `dukkan.abood@gmail.com`. بالتطبيق بيكفي تكتب `abood` أو `admin`، أو الإيميل كامل. لإضافة أدمن: اعمليله مستخدم بـ Firebase وأضيفي إيميله بـ `docs/config.js` و `firestore.rules`.

## خطوات التشغيل على Firebase
1. اعملي مشروع على https://console.firebase.google.com
2. **Build > Authentication > Sign-in method**: فعّلي **Anonymous** و **Email/Password**.
3. من **Users > Add user** أضيفي مستخدم لعبود: الإيميل `abood@dukkan.app` (وهمي، ما بيوصله اشي) وكلمة سر 6 حروف أو أكثر. عبود بيكتب بالتطبيق `abood` بس.
4. **Build > Firestore Database**: اعملي قاعدة بيانات.
5. **Project settings > Your apps > Web (</>)**: سجّلي تطبيق ويب وانسخي الـ `firebaseConfig` لـ `docs/config.js`.
6. (اختياري) لو بدك اسم غير `abood`، غيّري الإيميل بـ `docs/config.js` و `firestore.rules` بنفس الشكل.
7. (اختياري، بدل GitHub Pages) النشر على Firebase Hosting من الكمبيوتر:
   ```
   npm install -g firebase-tools
   firebase login
   firebase use --add        (اختاري المشروع)
   firebase deploy
   ```
8. افتحي الرابط اللي بيطلع (مثل `https://اسم-المشروع.web.app`) على الموبايل:
   - أندرويد/كروم: زر 📲 بالتطبيق، أو القائمة ⋮ > "تثبيت التطبيق".
   - آيفون/سفاري: زر المشاركة > "إضافة إلى الشاشة الرئيسية".
9. عبود بيدخل، بيروح على **الإعدادات** وبيحط رقم الواتساب (بالصيغة الدولية مثل 970599123456)، وبيضيف البضاعة. (في زر "عبّي أصناف مثال" لو بدك تجربي بسرعة.)

## ملاحظات
- **الصور** بتنضغط على الجهاز (حوالي 100KB) وبتنحفظ مع الصنف بـ Firestore، عشان ما نحتاج Firebase Storage (اللي صار بدو خطة مدفوعة). لحد 3 صور للصنف.
- **سعر التكلفة** ما بيشوفه إلا عبود (محفوظ بمجموعة `costs` منفصلة).
- **شراء بضاعة**: عبود بيكتب كم حبة بالعلبة وسعر العلبة وكم علبة، والتطبيق بيحسب تكلفة الحبة وبيزيد المخزون. لو في مخزون قديم بتكلفة ثانية، بياخد المتوسط.
- **المخزون** بينقص لما عبود يكبس "وصل" على الطلب، وبنفس اللحظة بتنحفظ تكلفة الطلب عشان التقارير.
- **إشعارات الطلبات لعبود**: أول ما يوصل طلب جديد، تطبيق عبود بيرن وبيطلع إشعار بتفاصيل الطلب ورقم على أيقونة التطبيق. عبود بيفعّلها من الإعدادات (أو من الشريط بتبويب الطلبات). هاد شغال طول ما التطبيق مفتوح أو بالخلفية. عشان يوصل الإشعار والتطبيق مسكّر كليا، بنحتاج Firebase Cloud Messaging مع Cloud Function، وهاد بدو خطة Blaze (عليها حد مجاني كبير، بس بدها بطاقة).
- على آيفون، الإشعارات بتشتغل بس بعد ما ينزل التطبيق عالشاشة الرئيسية (iOS 16.4 وأحدث).
