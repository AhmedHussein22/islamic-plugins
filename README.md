# Islamic Plugins

إضافتان مستقلتان لـ Android Studio، بمحتوى عربي محفوظ داخل كل إضافة.

| الإضافة | المحتوى | العرض اليدوي |
| --- | --- | --- |
| Islamic Dua | أدعية الأنبياء من القرآن وأدعية ثابتة من السنة | Tools → اعرض دعاء الآن |
| Islamic Adhkar | أذكار قصيرة ثابتة من السنة، ذكر واحد في كل إشعار | Tools → اعرض ذكر الآن |

تحت النص يظهر السياق ومرجعه. لكل إضافة إعداد مستقل تحت **Settings → Tools** لاختيار تذكير كل ٣٠ أو ٦٠ أو ١٢٠ دقيقة أو إيقافه. الوضع الافتراضي ٦٠ دقيقة، ويظهر الإشعار التلقائي أثناء العمل في نافذة مشروع نشطة. يشتغل المحتوى أوفلاين.

## Android Studio

الهدف الأول Android Studio Rabbit 3 (فرع IntelliJ Platform `262`) مع JDK 25.

```bash
./gradlew test buildPlugin
./gradlew :android-studio:dua:runIde
./gradlew :android-studio:adhkar:runIde
```

ممكن تستخدم تثبيت محلي لـ Android Studio بإضافة `-PstudioPath=/path/to/android-studio`. ناتج كل إضافة موجود داخل `build/distributions` بتاع الموديول. للتثبيت المحلي اختار **Settings → Plugins → Install Plugin from Disk**.

## المحتوى والمصادر

`content/dua.tsv` و`content/adhkar.tsv` ملفات UTF-8 مستقلة عن Android Studio، قابلة لإعادة الاستخدام في امتدادات VS Code لاحقًا. كل سطر فيه المعرّف والنص والسياق والمرجع ورابطه، بالترتيب. نص القرآن مقتطف من [Tanzil](https://tanzil.net/) وإشعار حقوقه في [TANZIL-NOTICE.txt](content/TANZIL-NOTICE.txt).

الاختيارات مستفادة من «أدعية وأذكار من الكتاب والسنة الصحيحة» لعبد المحسن العباد البدر، ومن ملفات «جوامع الدعاء» و«من جوامع دعاء النبي ﷺ» و«دعاء يوم عرفة»، مع الرجوع إلى الآية أو الحديث لكل نص. دعاء ليلة القدر بلفظ رواية [ابن ماجه](https://sunnah.com/ibnmajah:3850). لو الذكر مرتبط بمناسبة أو ورد له عدد في الحديث، بيظهر السياق في الوصف المختصر تحت النص.

## المساهمة

اعمل Fork وابعت Pull Request. الدمج على `main` يحتاج مراجعة مالك الكود.
