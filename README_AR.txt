ربط Ismail Atelier مع Cloudflare D1
==================================

النسخة المعدلة تحتفظ بالحفظ المحلي الحالي في IndexedDB. المزامنة هنا يدوية وآمنة نسبيًا:
- «رفع بيانات هذا الجهاز للسحابة» يستبدل السجل السحابي ببيانات الجهاز.
- «تنزيل البيانات من السحابة لهذا الجهاز» يستبدل بيانات الجهاز ببيانات السحابة.
لا تستخدم تنزيل/رفع قبل عمل نسخة احتياطية من داخل التطبيق.

خطوات إعداد Cloudflare:
1) افتح Worker: ismail-atelier-api في لوحة Cloudflare.
2) استبدل كود Worker بكامل محتوى worker.js ثم Save and Deploy.
3) في Settings > Variables and Secrets أضف Secret باسم SYNC_TOKEN وضع قيمة طويلة سرية من اختيارك.
4) تأكد أن D1 binding باسم ATELIER_DB مربوط بقاعدة ismail-atelier-db.
5) افتح D1 Console ونفّذ schema.sql.
6) افتح التطبيق، من الإعدادات > المزامنة السحابية، أدخل رابط Worker ومفتاح SYNC_TOKEN نفسه، ثم احفظ.
7) ارفع بيانات جهازك أول مرة. وعلى جهاز آخر، أدخل نفس Worker/token ثم نزّل البيانات من السحابة.

اختبار:
افتح https://ismail-atelier-api.zcd87k6mh9.workers.dev/health
ينبغي أن يعرض JSON فيه ok:true.
مهم: لا تضع SYNC_TOKEN داخل ملف Worker كقيمة مكتوبة؛ احفظه كـ Secret في Cloudflare. لا تشارك المفتاح.
