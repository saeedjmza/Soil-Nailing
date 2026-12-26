<div dir="rtl">

<div align="center">

# سامانه طراحی دیوارهای میخ‌کوبی‌شده بر مبنای AASHTO LRFD و FHWA (`SoilNailDesignSuite`)

**نرم‌افزار دوزبانه (فارسی / انگلیسی) برای طراحی اجزای داخلی، کنترل رویه شاتکریت و بتن، ارزیابی خوردگی خاک و تولید دفترچه محاسبات فنی سیستم نیلینگ (Soil Nailing)**

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](#دانلود-و-نسخه‌های-انتشار)
[![Package ID](https://img.shields.io/badge/package-ir.zavareh.soilnail-0f766e.svg)](#دانلود-و-نسخه‌های-انتشار)
[![Standards](https://img.shields.io/badge/standards-AASHTO%20LRFD%202020%20%7C%20FHWA--NHI--14--007-indigo.svg)](#روش‌های-محاسباتی-و-مراجع-مهندسی)
[![Validation Status](https://img.shields.io/badge/verification-Pending%20Independent%20Benchmarks-amber.svg)](#وضعیت-راستی‌آزمایی-و-اعتبارسنجی)
[![License](https://img.shields.io/badge/license-Apache--2.0-green.svg)](./LICENSE)

[English README](./README.md) • [راهنمای نصب](./docs/fa/installation.md) • [راهنمای کاربری](./docs/fa/user-guide.md) • [مبانی و فرمول‌های محاسباتی](./docs/fa/calculation-method.md) • [محدودیت‌های شناخته‌شده](./docs/fa/limitations.md) • [چارچوب اعتبارسنجی](./validation/README.md)

</div>

---

## هدف پروژه و مخاطبان

**سامانه جامع طراحی سیستم میخ‌کوبی (AASHTO & FHWA Soil Nail Design Suite - نسخه `v1.0.0`، شناسه پکیج: `ir.zavareh.soilnail`)** یک نرم‌افزار مهندسی رایگان و متن‌باز است که برای **مهندسان ژئوتکنیک، طراحان سازه، مهندسان مشاور و کنترل‌کنندگان طرح‌های گودبرداری و پایدارسازی شیروانی در ایران و سایر کشورها** توسعه یافته است.

این سامانه کنترل‌های طراحی **حالات حدی مقاومت (LRFD)** برای اجزای داخلی سیستم نیلینگ، **برآورد اولیه ابعاد سیستم**، **کنترل پوشش موقت شاتکریت و رویه بتنی دائم**، **ارزیابی الکتروشیمیایی خورندگی خاک و سیستم حفاظت خوردگی**، **نقشه‌های اجرایی تعاملی SVG** و **دفترچه محاسبات دوزبانه (فارسی راست‌به‌چپ / انگلیسی چپ‌به‌راست)** را بر اساس مراجع زیر پیاده‌سازی می‌کند:
- **AASHTO LRFD Bridge Design Specifications (9th Edition, 2020)** — بخش‌های 11.12، 11.5.7 و جدول 3.4.1-2
- **FHWA-NHI-14-007 (Geotechnical Engineering Circular No. 7 — Soil Nail Walls Reference Manual, 2015)**
- رابطه **Clouterre (1991)** برای محاسبه نیروی سر نیل ($T_0$)

> **تذکر مهم مهندسی:** این نرم‌افزار **طراحی اجزای داخلی و پوشش سطحی** را برای نیروی کششی حداکثر نیل ($T_{\max}$) و طول مهاری مؤثر ($L_p$) که توسط کاربر وارد می‌شود انجام می‌دهد و **تحلیل پایداری کلی تعادل حدی (Limit Equilibrium Slip Surface Search)** را انجام نمی‌دهد. برای طراحی نهایی گودبرداری، استخراج $T_{\max}$ و $L_p$ از نرم‌افزارهای تحلیل پایداری شیروانی یا محاسبات دستی معتبر الزامی است. جزئیات کامل در سند [محدودیت‌های شناخته‌شده](./docs/fa/limitations.md) آمده است.

---

## قابلیت‌های اصلی (تأییدشده در کد منبع)

- **رابط کاربری دوزبانه (`fa` / `en`):** تغییر آنی بین محیط کاربری فارسی (RTL) و انگلیسی (LTR)، راهنمای پارامترها و دفترچه محاسبات فنی (`src/App.tsx`، `src/utils/translations.ts`).
- **تعیین مشخصات و برآورد اولیه سیستم (`calculatePreliminaryNailingEstimate`):** محاسبه ضریب فشار فعال کولمب/رنکین $K_a$ (برای جداره قائم یا شیب‌دار و پس‌خاک افقی یا شیب‌دار با فرض $\delta = 0$)، فشار فعال خاک، برآورد اولیه $T_{\max}$ در حالت دانه‌ای و تعدیل‌شده با چسبندگی (بخش 5.2 FHWA)، بازه پیشنهادی طول نیل ($0.7H$ تا $1.0H$) و تفکیک طول مهاری/غیرمهاری.
- **۵ ماژول اصلی طراحی LRFD اجزای داخلی و پوشش (`src/utils/calculations.ts`):**
  1. **نیروی سر نیل ($T_0$) و کنترل مقاومت کششی میلگرد (`calculateTendonCapacity`، AASHTO 11.12.6.1):** محاسبه $T_0$ با رابطه Clouterre، سطح مقطع فولاد مورد نیاز $A_{s,\text{req}}$، مقاومت اسمی و ضریب‌دار $\phi_T R_T$ و نسبت‌های DCR و CDR برای رده‌های فولادی Grade 60، 75، 95 و 150.
  2. **مقاومت کشش بیرونی / برون‌کشی نیل (`calculatePulloutCapacity`، AASHTO 11.12.5.2):** محاسبه $\phi_{PO} R_{PO} = \phi_{PO} (\pi D_D L_p q_u)$ همراه با جدول مرجع مقاومت باند پیشنهادی آیین‌نامه (`PRESUMPTIVE_BOND_STRENGTHS`) برای خاک‌های دانه‌ای، ریزدانه و سازندهای سنگی.
  3. **طراحی صفحه باربر سر نیل (`calculateBearingPlate`):** کنترل تنش تکیه‌گاهی مجاز روی شاتکریت ($f_p = 0.7 f'_c$) و کنترل تنش خمشی طره‌ای ورق به روش تنش مجاز ASD ($F_b = 0.75 F_y$) با کسر مساحت سوراخ مرکزی.
  4. **طراحی پوشش شاتکریت موقت و رویه بتنی دائم (`calculateFacingFlexure`، `calculateFacingPunching`، `calculateHeadedStuds`):** کنترل خمش و برش پانچینگ پوشش موقت و پوشش دائم و همچنین مقاومت کششی گل‌میخ‌های سر نیل ($R_{FH}$) برای دیوارهای دائم (در صورت انتخاب سیستم `temporary`، کنترل‌های پوشش دائم و گل‌میخ از پاس/رد کلی مستثنی می‌شوند).
  5. **ارزیابی خورندگی خاک و طراحی حفاظت خوردگی (`evaluateCorrosionProtection`، AASHTO 11.12.8):** بررسی ۵ پارامتر شیمیایی خاک ($\text{pH}$، مقاومت ویژه الکتریکی/هدایت الکتریکی، کلرید، سولفات و مواد آلی با شرط معافیت $\rho \ge 5000\ \Omega\cdot\text{cm}$)، تفکیک سیستم‌های `temporary` (کمتر از ۲ سال، معاف) از `permanent` (بیش از ۷۵ سال) و کنترل ضخامت دیواره، قطر داخلی و پوشش دوغاب غلاف موج‌دار PVC/HDPE در کلاس A.
- **نقشه‌های مقاطع مهندسی تعاملی SVG (`InteractiveCrossSectionSvg.tsx`):** ترسیم پارامتریک جزئیات اتصال سر نیل (با نمایش اختیاری مخروط برش پانچ $45^\circ$ و خطوط اندازه) و مقطع گمانه بر اساس داده‌های ورودی پروژه.
- **دفترچه محاسبات فنی و خروجی PDF / چاپ (`ReportModal.tsx`):** تولید گزارش کامل و ساختاریافته با قابلیت چاپ مرورگر (`window.print()`) و دانلود فایل PDF قطع A4 (`jsPDF` و `html2canvas`).
- **ذخیره و بازیابی سناریوها (`*.snda`) و بسته‌بندی چندسکویی:**
  - ذخیره‌سازی بدون افت داده با فرمت JSON اختصاصی `*.snda` (`src/utils/sndaFile.ts`) همراه با دو پروژه نمونه آماده (`SAMPLE_PROJECT_FROM_PDF` و `DEEP_EXCAVATION_PRESET`).
  - پشتیبانی آفلاین PWA (`vite-plugin-pwa`)، ساخت تک‌فایل اجرایی پرتابل ویندوز (`scripts/SoilNailLauncher.cs` و `build-portable-exe.bat`) با ذخیره پایدار در پوشه `SoilNailData/`، و اسکریپت‌های ساخت نسخه اندروید (`build-apk.bat` و GitHub Actions).

---

## تصاویر محیط نرم‌افزار — نسخه دسکتاپ ویندوز (v1.0.0)

### ۱. مشخصات پروژه و سربرگ دفترچه (`1. Project Info`)
![Project Information and Booklet Metadata](docs/images/00-project-info.png)

### ۲. مشخصات سیستم نیلینگ و برآورد اولیه (`2. Nailing System`)
![Nailing System Specifications and FHWA GEC-7 Preliminary Sizing](docs/images/01-system-specs-and-dashboard.png)

### ۳. ماژول‌های محاسباتی طراحی LRFD (`3. Design`)
![LRFD Internal Design Modules — Tendon, Pullout, Plate, Facings, Corrosion](docs/images/02-calculation-modules.png)

### ۴. نقشه‌های مقاطع CAD تعاملی (`4. Drawing`)
![Interactive CAD Nail Head and Borehole Encapsulation Cross-Sections](docs/images/03-cad-cross-sections.png)

### ۵. داشبورد مهندسی ناظر و دفترچه محاسبات PDF (`5. Report`)
![Executive Supervision Dashboard and Bilingual Calculation Booklet PDF](docs/images/04-calculation-booklet-pdf.png)

### ۶. راهنمای جامع، مبانی و مراجع آیین‌نامه‌ای (`Help`)
![Integrated Help Modal with Step-by-Step Guide, Standards References, and Glossary](docs/images/05-help-guide-and-references.png)

### ۷. پنجره درباره نرم‌افزار — نسخه همگام‌سازی‌شده (`v1.0.0`) و شناسه پکیج (`ir.zavareh.soilnail`)
![About Dialog showing v1.0.0 and ir.zavareh.soilnail](docs/images/06-windows-about-version.png)

---

## تصاویر محیط نرم‌افزار — نسخه موبایل اندروید (`ir.zavareh.soilnail` — v1.0.0)

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/android/android-01-project-info.png" alt="Android Project Info" width="240"/><br/><sub><b>۱. مشخصات پروژه</b></sub></td>
    <td align="center" width="33%"><img src="docs/images/android/android-02-system-specs.png" alt="Android Nailing System" width="240"/><br/><sub><b>۲. مشخصات سیستم نیلینگ</b></sub></td>
    <td align="center" width="33%"><img src="docs/images/android/android-03-design-modules.png" alt="Android LRFD Design" width="240"/><br/><sub><b>۳. ماژول‌های طراحی</b></sub></td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <img src="docs/images/android/android-04-cad-drawing.png" alt="Android Interactive CAD" width="240"/>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <img src="docs/images/android/android-05-report-dashboard.png" alt="Android Report Dashboard" width="240"/>
      <br/><sub><b>۴. نقشه‌های CAD تعاملی</b> &nbsp;•&nbsp; <b>۵. داشبورد و دفترچه محاسبات</b></sub>
    </td>
  </tr>
</table>

---

## راهنمای نصب و اجرا

### روش ۱: اجرا از روی کد منبع (توسعه و وب)

**پیش‌نیازها:**
- [Node.js](https://nodejs.org/) نسخه ۲۰ به بالا (نسخه ۲۲ پیشنهاد می‌شود) و `npm`

<div dir="ltr">

```bash
git clone https://github.com/saeedjmza/Soil-Nailing.git
cd Soil-Nailing
npm install
npm run dev
```

</div>

سپس آدرس `http://localhost:3000` را در مرورگر باز کنید. برای تولید نسخه نهایی وب در پوشه `dist/`:

<div dir="ltr">

```bash
npm run build
npm run preview
```

</div>

### روش ۲: ساخت نسخه پرتابل دسکتاپ ویندوز (`*.EXE`)

1. روی ویندوز ۱۰ یا ۱۱ (با حضور Node.js، کامپایلر داخلی `csc.exe` ویندوز و مرورگر Microsoft Edge یا Google Chrome)، فایل `build-portable-exe.bat` را اجرا کنید.
2. خروجی در مسیر `release\SoilNailDesignSuite1.0.exe` ایجاد می‌شود که فایل‌های وب را به صورت فشرده در خود جای داده و روی پورت لوکال `127.0.0.1:47291` در یک پنجره مستقل دسکتاپ اجرا می‌گردد. داده‌های کاربر به‌صورت خودکار در پوشه `SoilNailData/` کنار فایل اجرایی ذخیره می‌شوند.
3. همچنین می‌توانید بدون کامپایل فایل `.exe`، مستقیماً فایل `start-offline-app.bat` را اجرا کنید.

### روش ۳: نسخه اندروید (`*.APK` / PWA)

- **ساخت فایل نصبی بومی ARMv8 (`arm64-v8a`):** با اجرای `build-apk.bat` روی ویندوز (نیازمند Node.js، Java JDK 17+ و Android SDK Command-Line Tools؛ مبتنی بر Capacitor v6 و Gradle) یا اجرای گردش‌کار خودکار `.github/workflows/build-all.yml` در گیت‌هاب.
- **نصب وب‌اپلیکیشن (PWA):** هنگام میزبانی برنامه روی یک نشانی HTTPS عمومی، امکان نصب مستقیم از طریق گزینه **Install App** در مرورگر موبایل وجود دارد. *(توجه: لینک پیش‌نمایش درج‌شده در `AndroidInstallModal.tsx` در حال حاضر از نظر دسترسی عمومی **تأییدنشده** است.)*

جزئیات کامل نصب و عیب‌یابی در [docs/fa/installation.md](./docs/fa/installation.md) آورده شده است.

---

## راهنمای سریع استفاده

1. **اطلاعات پروژه (سربرگ `۱. مشخصات پروژه` / `1. Project Info`):** مشخصات کارفرما، مشاور، طراح، کنترل‌کننده، تاریخ و یادداشت‌های پروژه را وارد کنید یا یکی از پروژه‌های نمونه آماده را بارگذاری نمایید.
2. **مشخصات سیستم (سربرگ `۲. مشخصات سیستم نیلینگ` / `2. Nailing System`):** ارتفاع گود ($H$)، شیب جداره ($\alpha$)، شیب پشت‌بند ($\beta$)، زاویه نیل ($\theta$)، طول کل ($L$)، سربار ($q_s$)، پارامترهای خاک ($\gamma, c', \phi'$)، فواصل شبکه ($S_h, S_v$) و نوع عمر سازه (`موقت` یا `دائم`) را تنظیم کنید و برآورد اولیه $K_a$ و $T_{\max}$ را بررسی نمایید.
3. **کنترل‌های محاسباتی (سربرگ `۳. طراحی` / `3. Design`):** پنج گام طراحی (میلگرد، برون‌کشی، صفحه باربر، رویه شاتکریت و بتن، حفاظت خوردگی) را به‌صورت مرحله‌ای یا یکپارچه تنظیم و وضعیت `OK` / `NG` و نسبت‌های `CDR` و `DCR` را در کارت خلاصه بالا پایش کنید.
4. **نقشه‌های اجرایی (سربرگ `۴. نقشه` / `4. Drawing`):** جزئیات مونتاژ سر نیل و مقطع گمانه را به همراه مخروط برش پانچ ۴۵ درجه و اندازه‌گذاری‌ها بررسی کنید.
5. **ذخیره، راهنما و چاپ دفترچه (سربرگ `۵. گزارش`، منوی `فایل` و `راهنما`):** فایل سناریو را با پسوند `*.snda` ذخیره (`Ctrl+S`) یا بازیابی (`Ctrl+O`) کنید، از منوی **راهنما** به **راهنمای گام‌به‌گام** و **مبانی و مراجع** دسترسی داشته باشید و در سربرگ **گزارش** دفترچه کامل را چاپ یا به فایل PDF تبدیل نمایید.

راهنمای جامع کاربری در [docs/fa/user-guide.md](./docs/fa/user-guide.md) قرار دارد.

---

## روش‌های محاسباتی و مراجع مهندسی

تمامی روابط فعال برنامه در فایل [`src/utils/calculations.ts`](./src/utils/calculations.ts) و جداول مرجع در [`src/constants/standardsData.ts`](./src/constants/standardsData.ts) پیاده‌سازی شده‌اند:

| بخش | تابع در کد منبع (`calculations.ts`) | مرجع آیین‌نامه‌ای | خلاصه رابطه |
| --- | --- | --- | --- |
| برآورد اولیه سیستم | `calculatePreliminaryNailingEstimate` | FHWA-NHI-14-007 §5.2 | ضریب $K_a$ کولمب ($\delta=0$)، برآورد $T_{\max}$، طول پیشنهادی $0.7H \dots 1.0H$ |
| نیروی سر نیل | `calculateNailHeadTension` | Clouterre (1991) | $T_0 = T_{\max}[0.6 + 0.2(\max(S_h,S_v)-1)]$ |
| کشش میلگرد | `calculateTendonCapacity` | AASHTO LRFD 11.12.6.1 | $\phi_T R_T = \phi_T A_s f_y \ge \gamma_{p\text{-EV}} T_{\max}$ |
| برون‌کشی نیل | `calculatePulloutCapacity` | AASHTO LRFD 11.12.5.2 | $\phi_{PO} R_{PO} = \phi_{PO} \pi D_D L_p q_u \ge \gamma_{p\text{-EV}} T_{\max}$ |
| صفحه سر نیل | `calculateBearingPlate` | FHWA-NHI-14-007 و خمش ASD | تنش تکیه‌گاهی $f_p = 0.7 f'_c$ و خمش طره‌ای ورق با $F_b = 0.75 F_y$ |
| خمش پوشش | `calculateFacingFlexure` | AASHTO LRFD 11.12.6.2.2 | $R_{FF} = 0.0038\,C_F\,f_y\,F$ |
| برش پانچ پوشش | `calculateFacingPunching` | AASHTO LRFD 11.12.6.2.2 | $V_F = 330\sqrt{f'_c}\,\pi D_c'\,h_c$، $R_{FP} = C_p V_F$ |
| گل‌میخ سر نیل | `calculateHeadedStuds` | AASHTO LRFD 11.12.6.2.3 (فقط کشش) | $R_{FH} = N_H A_s f_{y,hs}$ |
| حفاظت خوردگی | `evaluateCorrosionProtection` | AASHTO LRFD 11.12.8 / FHWA §3.4 | معافیت نیل موقت؛ ارزیابی ۵ شاخص خاک و ابعاد غلاف کلاس A/B |

توضیح گام‌به‌گام فرمول‌ها و یکاها در [docs/fa/calculation-method.md](./docs/fa/calculation-method.md) موجود است.

---

## پارامترهای ورودی و خروجی پشتیبانی‌شده

- **ورودی‌ها:** شناسنامه پروژه؛ هندسه دیوار و نیل ($H, \alpha, \beta, \theta, L, S_h, S_v$)؛ سربار $q_s$ و مشخصات خاک یکنواخت ($\gamma, c', \phi'$)؛ نیروی $T_{\max}$، ضریب بار $\gamma_{p\text{-EV}}$، رده فولاد، $f_y$، $\phi_T$ و قطر میلگرد؛ قطر گمانه $D_D$، طول مؤثر $L_p$، چسبندگی باند $q_u$ و $\phi_{PO}$؛ ابعاد پلیت ($B, D_{\text{hole}}, t$)، $f_{y,\text{plate}}$ و $f'_{c,\text{shotcrete}}$؛ ضخامت، $f'_c$، $f_y$، شبکه میلگرد ($a_{vn}, a_{vm}, a_{hn}, a_{hm}$)، $C_F$، $C_p$، $\phi_{FF}$ و $\phi_{FP}$ برای پوشش موقت و دائم؛ تعداد و مشخصات گل‌میخ‌ها؛ و آزمون‌های شیمیایی خاک به همراه مشخصات غلاف PVC/HDPE.
- **خروجی‌ها:** برآورد $K_a$ و $T_{\max}$؛ نیروی سر نیل $T_0$؛ بارهای ضریب‌دار، مقاومت اسمی و ضریب‌دار، نسبت‌های `DCR` و `CDR`، سطح مقطع مورد نیاز میلگرد $A_{s,\text{req}}$ و ضخامت مورد نیاز پلیت $t_{\text{req}}$؛ وضعیت ایمنی خوردگی و ابعاد غلاف؛ وضعیت کلی طراحی (`isOverallPassed`)؛ مقاطع تعاملی SVG؛ فایل سناریو `*.snda` و دفترچه محاسبات قابل چاپ/PDF.

---

## محدودیت‌های شناخته‌شده

پیش از استفاده در پروژه‌های اجرایی، محدودیت‌های زیر را (با جزئیات کامل در [docs/fa/limitations.md](./docs/fa/limitations.md)) مد نظر قرار دهید:
1. **نبود تحلیل پایداری کلی (Global Stability):** الگوریتم جست‌وجوی سطح لغزش بحرانی (مانند بیشاپ، جانبو یا اسپنسر) در برنامه **پیاده‌سازی نشده** است؛ کاربر باید $T_{\max}$ و $L_p$ را از تحلیل‌های مستقل وارد کند.
2. **نبود بارگذاری لرزه‌ای ($k_h, k_v$) و فشار آب منفذی / سطح ایستابی (Groundwater).**
3. **مدل تک‌لایه خاک در برآورد اولیه:** بخش `SystemSpecsInputs` تنها یک لایه خاک همگن ($\gamma, c', \phi'$) را برای برآورد اولیه می‌پذیرد.
4. **کنترل کشش فولاد گل‌میخ بدون کنترل گسیختگی مخروط بتنی (Concrete Breakout):** تابع `calculateHeadedStuds` فقط ظرفیت کششی ساق گل‌میخ‌ها را کنترل می‌کند.
5. **ترکیب مبنای LRFD و ASD در پلیت سر نیل:** تابع `calculateBearingPlate` تنش تکیه‌گاهی $0.7 f'_c$ و خمش طره‌ای کلاسیک با $F_b = 0.75 F_y$ (یکای `kgf/cm²`) را تحت نیروی سرویس $T_0$ کنترل می‌کند.
6. **عدم محاسبه نشست، تغییرمکان جانبی جداره و پایداری خارجی (لغزش، واژگونی، گسیختگی کف گود).**

---

## وضعیت راستی‌آزمایی و اعتبارسنجی

- **وضعیت فعلی:** **در انتظار راستی‌آزمایی مستقل (`Not verified`)**
- در حال حاضر مجموعه آزمون خودکار (Unit Tests) در `package.json` وجود ندارد و نتایج برنامه هنوز به‌طور رسمی با مثال‌های عددی حل‌شده FHWA مقایسه و ثبت نشده‌اند.
- چارچوب مستند و تکرارپذیر اعتبارسنجی به همراه قالب‌های آماده بنچمارک و ثبت نتایج در پوشه [`validation/`](./validation/README.md) فراهم شده است.

---

## نقشه راه (Roadmap)

1. اجرای آزمون‌های بنچمارک مستقل بر اساس مثال‌های FHWA-NHI-14-007 و انتشار نتایج در پوشه `validation/`.
2. افزودن آزمون‌های واحد خودکار (مانند Vitest) برای `calculations.ts` و `sndaFile.ts`.
3. افزودن کنترل شکست مخروط بتنی (Concrete Breakout) برای گل‌میخ‌های سر نیل.
4. بررسی افزودن سطح ایستابی، بارگذاری شبه‌استاتیکی زلزله ($k_h$) و تعریف چند لایه خاک.
5. پاک‌سازی بسته‌های بلااستفاده در `package.json`.

---

## مشارکت در توسعه (Contribution)

مشارکت مهندسان ژئوتکنیک، طراحان سازه و توسعه‌دهندگان نرم‌افزار گرامی داشته می‌شود:
- پیش از ارسال Pull Request، فایل‌های [CONTRIBUTING.md](./CONTRIBUTING.md) و [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) را مطالعه کنید.
- هرگونه تغییر در الگوریتم‌های محاسباتی (`src/utils/calculations.ts`) یا جداول آیین‌نامه‌ای **باید** همراه با ذکر بند دقیق آیین‌نامه و فایل محاسبات دستی کنترل‌شده باشد.

---

## لایسنس و مجوز انتشار

این نرم‌افزار تحت مجوز متن‌باز **Apache License, Version 2.0 (`Apache-2.0`)** منتشر شده است. متن کامل شرایط استفاده، سلب مسئولیت و محدودیت مسئولیت در فایل [LICENSE](./LICENSE) موجود است.

---

## دانلود و نسخه‌های انتشار

- **مخزن کد منبع:** https://github.com/saeedjmza/Soil-Nailing
- **صفحه انتشار فایل‌های نصبی و امضاشده (EXE / APK / ZIP کامل):** https://github.com/saeedjmza/Soil-Nailing/releases
- **شناسه پکیج:** `ir.zavareh.soilnail`
- **نسخه‌گذاری و امضای خودکار در GitHub Actions:** با هر بار اجرای گردش‌کار ساخت، شماره نسخه به‌صورت خودکار با گردش `۰ تا ۹` از `1.0.0` افزایش می‌یابد (`1.0.9` ← `1.1.0` و `1.9.9` ← `2.0.0`)، در رابط کاربری، نسخه ویندوز و نسخه اندروید (`versionCode = major*100 + minor*10 + patch`) همگام‌سازی می‌شود، در صورت تعریف GitHub Secrets فایل‌ها با امضای شخصی امضا می‌گردند و یک Release جدید ساخته می‌شود.
- **ساخت محلی:** اجرای `build-portable-exe.bat` برای ویندوز، `build-apk.bat` برای اندروید یا `npm run build` برای نسخه وب.

---

## گزارش خطا و راه‌های ارتباطی

- **گزارش باگ نرم‌افزاری، پیشنهاد قابلیت یا مغایرت محاسباتی:** از بخش [GitHub Issues](https://github.com/saeedjmza/Soil-Nailing/issues/new/choose) و فرم‌های تخصصی (**Bug Report**، **Feature Request** یا **Engineering Calculation Discrepancy**) استفاده کنید.
- **سرپرست علمی و مدیر طراحی سامانه:** دکتر سعید جمالی زواره — دکترای مهندسی مکانیک سنگ، عضو هیئت علمی دانشگاه تربیت مدرس
  - ایمیل دانشگاهی: `s.jamali@modares.ac.ir`
  - ایمیل شخصی: `Saeed.jm.za@gmail.com`

</div>
