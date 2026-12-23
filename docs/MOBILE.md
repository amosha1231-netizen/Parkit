# האפליקציות ל-iOS ול-Android

האפליקציות הן מעטפת נייטיב (Capacitor) סביב האתר החי ב-Vercel. כל deploy של האתר מגיע מיד גם למשתמשי האפליקציה, בלי גרסה חדשה בחנות. צריך גרסה חדשה בחנות רק כששינית משהו בתיקיות `android/`, `ios/`, `mobile/` או ב-`capacitor.config.ts`.

| מה | איפה |
| --- | --- |
| מזהה האפליקציה (Bundle ID / Package name) | `com.parkit.telaviv`, ב-`capacitor.config.ts`. אחרי ההעלאה הראשונה לחנות אי אפשר לשנות אותו. |
| כתובת האתר שהאפליקציה פותחת | משתנה הסביבה `PARKIT_APP_URL` בזמן `npx cap sync` |
| דף שמוצג בלי אינטרנט | `mobile/www/offline.html` |
| אייקון ומסך פתיחה | קובצי המקור ב-`assets/`, ואז `npm run app:icons` |

Capacitor CLI דורש Node 24 ומעלה.

## לפני ההגשה לחנויות (חובה)

1. **האתר באוויר** ב-Vercel עם Supabase, ו-`NEXT_PUBLIC_SITE_URL` מוגדר.
2. **מיגרציות**: להריץ ב-Supabase את `0001` עד `0004` לפי הסדר. `0004` מוסיפה מחיקת חשבון, ששתי החנויות דורשות.
3. **קוד כניסה במייל**: בתוך אפליקציה, קישור במייל נפתח בדפדפן והמשתמש נשאר לא מחובר. לכן הכניסה עובדת עם קוד. ב-Supabase: Authentication > Emails > Magic Link, להוסיף לתבנית את השורה `הקוד שלך: {{ .Token }}`.
4. **מייל ליצירת קשר**: להגדיר ב-Vercel את `NEXT_PUBLIC_CONTACT_EMAIL`. הוא מופיע בדף מדיניות הפרטיות.
5. **כתובת מדיניות פרטיות** לטופס החנויות: `https://<האתר>/privacy`.

## Google Play

**בנייה אוטומטית ב-GitHub (בלי Android Studio):**

1. ב-GitHub: Settings > Secrets and variables > Actions > Variables, ליצור `PARKIT_APP_URL` עם כתובת האתר.
2. ליצור מפתח העלאה פעם אחת (לשמור את הקובץ והסיסמה במקום בטוח, בלי זה אי אפשר לעדכן את האפליקציה):
   ```
   keytool -genkeypair -v -keystore parkit-upload.jks -alias parkit -keyalg RSA -keysize 2048 -validity 10000
   base64 -i parkit-upload.jks | pbcopy   # במק. בווינדוס: certutil -encode
   ```
3. להוסיף Secrets: `ANDROID_KEYSTORE_BASE64` (התוכן מהשלב הקודם), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`parkit`), `ANDROID_KEY_PASSWORD`.
4. Actions > Android app > Run workflow. בסוף יש להוריד `parkit-debug-apk` (להתקנה ישירה בטלפון לבדיקה) ו-`parkit-play-bundle` (הקובץ `.aab` לחנות).

**בחנות:**

1. חשבון מפתח ב-[Google Play Console](https://play.google.com/console) (תשלום חד פעמי של 25 דולר). חשבון אישי חדש חייב בדיקה סגורה עם 12 בודקים במשך 14 יום לפני שאפשר לפרסם לכולם.
2. Create app > לבחור עברית, App, Free.
3. Testing > Closed testing > להעלות את ה-`.aab`.
4. למלא: Data safety (מייל, מספר רכב, מיקום חניה; לא נמכר; אפשר למחוק), דירוג תוכן, קהל יעד 18+, כתובת מדיניות פרטיות, צילומי מסך מהטלפון.

## App Store (דורש מק)

1. חשבון [Apple Developer](https://developer.apple.com/programs/) (99 דולר בשנה).
2. במק עם Xcode:
   ```
   npm ci
   PARKIT_APP_URL=https://<האתר> npx cap sync ios
   npm run app:ios
   ```
3. ב-Xcode: App > Signing & Capabilities > לבחור Team. אחר כך Product > Archive > Distribute App > App Store Connect.
4. ב-[App Store Connect](https://appstoreconnect.apple.com): ליצור אפליקציה עם Bundle ID `com.parkit.telaviv`, למלא App Privacy, כתובת מדיניות פרטיות, צילומי מסך של 6.9 אינץ', ופרטי כניסה לבודק של Apple (מייל שאפשר לקבל אליו קוד, או חשבון בדיקה).

**סיכון בבדיקה של Apple:** Apple דוחה לפעמים אפליקציות שהן "רק אתר בתוך מסגרת" (סעיף 4.2). מה שעוזר: מסך פתיחה, אייקון, דף בלי אינטרנט, ניווט ב-Waze ופתיחת קישורים חיצוניים כבר קיימים. אם תהיה דחייה, הצעד הבא הוא הוספת יכולת נייטיב כמו התראות על תחילת וסיום חניה.
