<div dir="rtl">

# مبانی محاسباتی و ردیابی فرمول‌ها در کد منبع (نسخه فارسی)

این سند تمامی روابط مهندسی پیاده‌سازی‌شده در **`src/utils/calculations.ts`** و جداول مرجع در **`src/constants/standardsData.ts`** را به همراه نام دقیق تابع، یکاها، فرضیات و بندهای آیین‌نامه‌ای مستند می‌کند.

---

## یکاهای استاندارد و قرارداد علائم

| کمیت | یکای ورودی | یکای محاسبه داخلی | یکای خروجی |
| --- | --- | --- | --- |
| ارتفاع دیواره $H$، طول نیل $L$، فواصل $S_h, S_v$، طول مهاری $L_p$ | $\text{m}$ | $\text{m}$ | $\text{m}$ |
| زوایای $\alpha, \beta, \theta, \phi'$ | درجه ($^\circ$) | رادیان | درجه ($^\circ$) |
| وزن مخصوص خاک $\gamma$ | $\text{kN/m}^3$ | $\text{kN/m}^3$ | $\text{kN/m}^3$ |
| چسبندگی $c'$، سربار $q_s$، مقاومت باند $q_u$ | $\text{kPa}$ | $\text{kPa}$ | $\text{kPa}$ |
| نیروهای $T_{\max}, T_0$ و مقاومت‌ها | $\text{kN}$ | $\text{kN}$ | $\text{kN}$ |
| مقاومت مصالح $f_y, f'_c$ | $\text{MPa}$ | $\text{MPa}$ (به‌جز پلیت در $\text{kgf/cm}^2$) | $\text{MPa}$ / $\text{kN}$ |
| قطر میلگرد و گمانه $d_b, D_D$، ضخامت پوشش $h$ | $\text{mm}$ | $\text{cm}$ یا $\text{m}$ | $\text{cm}^2$، $\text{mm}$ |
| عرض پلیت $B$، سوراخ $D_{\text{hole}}$، ضخامت $t$ | $\text{cm}$ | $\text{cm}$ | $\text{cm}^2$، $\text{cm}$، $\text{kgf/cm}^2$ |
| مساحت شبکه آرماتور پوشش $a_{vn}, a_{vm}, a_{hn}, a_{hm}$ | $\text{mm}^2/\text{m}$ | $\text{mm}^2/\text{m}$ | $\text{mm}^2$ |

---

## ۰. برآورد اولیه سیستم و فشار فعال خاک
**تابع در کد:** `calculatePreliminaryNailingEstimate(system, Sh, Sv)` در `src/utils/calculations.ts` (خطوط ۲۳ تا ۸۶)  
**مرجع:** بخش 5.2 نشریه FHWA-NHI-14-007

1. **محدودسازی ورودی‌ها (Clamping):**
   - $H = \max(1,\ H_{\text{input}})$
   - $\phi' = \min(55^\circ,\ \max(10^\circ,\ \phi'_{\text{input}}))$
   - زاویه انحراف جداره از قائم $\alpha = \min(30^\circ,\ \max(0^\circ,\ \alpha_{\text{input}}))$
   - شیب زمین پشت‌بند $\beta = \min(\max(0^\circ,\ \beta_{\text{input}}),\ \phi' - 1^\circ)$
2. **ضریب فشار فعال $K_a$ (رابطه کولمب با $\delta = 0$):**
   - در حالت قائم و زمین افقی ($\alpha = 0, \beta = 0$):
     $$K_a = \tan^2\left(45^\circ - \frac{\phi'}{2}\right)$$
   - در حالت کلی شیب‌دار:
     $$K_a = \frac{\cos^2(\phi' - \alpha)}{\cos^2(\alpha) \left(1 + \sqrt{\frac{\sin\phi' \sin(\phi' - \beta)}{\cos\alpha \cos(\beta + \alpha)}}\right)^2}$$
3. **تنش فعال و اثر چسبندگی:**
   - تنش قائم کل در تراز کف گود: $\sigma_v = \gamma H + q_s\ (\text{kPa})$
   - فشار فعال بدون چسبندگی: $\sigma_a = K_a(\gamma H + q_s)\ (\text{kPa})$
   - فشار فعال تعدیل‌شده با چسبندگی و حد پایین رنکین:
     $$\sigma_{a,\text{adj}} = \max\left(0.2\,K_a \gamma H,\ \ K_a(\gamma H + q_s) - 2c'\sqrt{K_a}\right)$$
4. **برآورد اولیه نیروی سرویس $T_{\max}$:**
   - سطح بارگیر هر میخ: $A_t = \max(0.25,\ S_h S_v)\ (\text{m}^2)$
   - حد بالای دانه‌ای: $T_{\max,\text{upper}} = 0.75\,\sigma_a\,A_t\ (\text{kN})$
   - برآورد با لحاظ چسبندگی: $T_{\max,\text{adj}} = 0.70\,\sigma_{a,\text{adj}}\,A_t\ (\text{kN})$
5. **روابط هندسی اولیه:**
   - طول کل پیشنهادی: $L \in [0.7H,\ 1.0H]$
   - طول غیرمهاری تخمینی گوه فعال: $L_u \approx 0.35H$
   - طول مهاری مؤثر تخمینی: $L_{p,\text{est}} \approx \max(1.5,\ L - 0.35H)\ (\text{m})$

---

## ۱. نیروی کششی سر نیل ($T_0$)
**تابع در کد:** `calculateNailHeadTension(Tmax, Sh, Sv)` در `src/utils/calculations.ts` (خطوط ۹۲ تا ۹۶)  
**مرجع:** رابطه Clouterre (1991) / FHWA-NHI-14-007

$$T_0 = T_{\max} \left[0.6 + 0.2 \left(\max(S_h, S_v) - 1\right)\right]$$

*(یادآوری: برای فواصل کمتر از ۱ متر، این رابطه خطی ضریبی کوچکتر از `0.6` می‌دهد که در صورت نیاز باید حداقل توصیه‌شده را جداگانه کنترل کرد.)*

---

## ۲. مقاومت کششی میلگرد نیل (LRFD)
**تابع در کد:** `calculateTendonCapacity` در `src/utils/calculations.ts` (خطوط ۱۰۲ تا ۱۳۶)  
**مرجع:** AASHTO LRFD (2020) §11.12.6.1، جدول 3.4.1-2 ($\gamma_{p\text{-EV}} = 1.35$)، جدول 11.5.7-1 ($\phi_T = 0.75$ برای Grade 60/75 و $0.65$ برای Grade 95/150)

- نیروی کششی ضریب‌دار: $T_u = \gamma_{p\text{-EV}}\,T_{\max}\ (\text{kN})$
- سطح مقطع میلگرد بر اساس قطر $d_b\ (\text{mm})$:
  $$A_{s,\text{prov}} = \pi \left(\frac{d_b}{20}\right)^2\ (\text{cm}^2)$$
- مقاومت اسمی و ضریب‌دار:
  $$R_T = \frac{A_{s,\text{prov}} \cdot 100 \cdot f_y}{1000}\ (\text{kN}), \qquad R_{T,r} = \phi_T R_T\ (\text{kN})$$
- سطح مقطع مورد نیاز و نسبت‌های ایمنی:
  $$A_{s,\text{req}} = \frac{T_u \cdot 1000}{\phi_T \cdot f_y \cdot 100}\ (\text{cm}^2), \qquad \text{CDR} = \frac{\phi_T R_T}{T_u} \ge 1.0$$

---

## ۳. مقاومت برون‌کشی دوغاب و خاک (LRFD)
**تابع در کد:** `calculatePulloutCapacity` در `src/utils/calculations.ts` (خطوط ۱۴۳ تا ۱۷۱)  
**مرجع:** AASHTO LRFD (2020) §11.12.5.2، جداول C11.12.5.2-1/2/3 (`PRESUMPTIVE_BOND_STRENGTHS`)، $\phi_{PO} = 0.65$

- قطر گمانه به متر: $D_D = \text{drillholeDiameterMm}/1000\ (\text{m})$
- مقاومت اسمی و ضریب‌دار:
  $$R_{PO} = \pi D_D L_p q_u\ (\text{kN}), \qquad R_{PO,r} = \phi_{PO} R_{PO} \ge \gamma_{p\text{-EV}} T_{\max}$$

---

## ۴. طراحی صفحه باربر سر نیل (Bearing Plate)
**تابع در کد:** `calculateBearingPlate` در `src/utils/calculations.ts` (خطوط ۱۷۷ تا ۲۳۷)  
**مرجع:** FHWA-NHI-14-007 و خمش طره‌ای کلاسیک ورق فولادی (ASD)

- تنش تکیه‌گاهی مجاز روی شاتکریت: $f_p = 0.7\,f'_c\ (\text{MPa})$
- مساحت مورد نیاز و سطح خالص پلیت:
  $$A_{\text{req}} = \frac{T_0}{0.1\,f_p}\ (\text{cm}^2), \qquad A_{\text{net}} = B^2 - \frac{\pi}{4} D_{\text{hole}}^2\ (\text{cm}^2)$$
- فشار تماس تحت بار سرویس $T_0$ ($1\ \text{kN} = 101.9716\ \text{kgf}$):
  $$q = \frac{101.9716\,T_0}{\max(A_{\text{net}}, 1)}\ (\text{kgf/cm}^2)$$
- بازوی طره، لنگر خمشی و تنش مجاز خمشی ASD ($F_b = 0.75 F_y$):
  $$l = \frac{B - D_{\text{hole}}}{2}\ (\text{cm}), \qquad M = \frac{q\,l^2}{2}\ (\text{kgf}\cdot\text{cm/cm}), \qquad F_b = 0.75\,(10.19716\,f_{y,\text{plate}})\ (\text{kgf/cm}^2)$$
- ضخامت مورد نیاز و تنش خمشی واقعی:
  $$t_{\text{req}} = \sqrt{\frac{6M}{F_b}}\ (\text{cm}), \qquad \sigma_b = \frac{6M}{t^2} \le F_b$$

---

## ۵. مقاومت خمشی پوشش (موقت و دائم)
**تابع در کد:** `calculateFacingFlexure` در `src/utils/calculations.ts` (خطوط ۲۴۵ تا ۲۸۱)  
**مرجع:** AASHTO LRFD (2020) §11.12.6.2.2 و FHWA-NHI-14-007

$$T_{0,u} = \gamma_{p\text{-EV}}\,T_0\ (\text{kN}), \qquad h = \frac{\text{thicknessMm}}{1000}\ (\text{m})$$
$$F = \min\left((a_{vn} + a_{vm})\frac{S_h\,h}{S_v},\ \ (a_{hn} + a_{hm})\frac{S_v\,h}{S_h}\right)\ (\text{mm}^2)$$
$$R_{FF} = 0.0038\,C_F\,f_y\,F\ (\text{kN}), \qquad \text{CDR} = \frac{\phi_{FF} R_{FF}}{\max(T_{0,u}, 0.001)} \ge 1.0$$

---

## ۶. مقاومت برش پانچینگ پوشش (موقت و دائم)
**تابع در کد:** `calculateFacingPunching` در `src/utils/calculations.ts` (خطوط ۲۹۰ تا ۳۲۱)  
**مرجع:** AASHTO LRFD (2020) §11.12.6.2.2 و FHWA-NHI-14-007

$$D'_c = L_{PB} + h_c = \frac{B_{\text{plate}}}{100} + \frac{h_{\text{facing}}}{1000}\ (\text{m})$$
$$V_F = 330\sqrt{f'_c}\ \pi\,D'_c\,h_c\ (\text{kN}), \qquad R_{FP} = C_p\,V_F\ (\text{kN}), \qquad \text{CDR} = \frac{\phi_{FP} R_{FP}}{\max(T_{0,u}, 0.001)} \ge 1.0$$

---

## ۷. مقاومت کششی گل‌میخ‌های سر نیل (پوشش دائم)
**تابع در کد:** `calculateHeadedStuds` در `src/utils/calculations.ts` (خطوط ۳۲۸ تا ۳۵۸)  
**مرجع:** AASHTO LRFD (2020) §11.12.6.2.3 (فقط حد کشش فولاد گل‌میخ)

$$A_{s,1} = \pi\left(\frac{d_{hs}}{20}\right)^2\ (\text{cm}^2), \qquad R_{FH} = \frac{N_H A_{s,1} \cdot 100 \cdot f_{y,hs}}{1000}\ (\text{kN}), \qquad \text{CDR} = \frac{\phi_{FH} R_{FH}}{\max(T_{0,u}, 0.001)} \ge 1.0$$

*(تذکر: گسیختگی مخروط بتنی در این تابع کنترل نمی‌شود؛ رجوع کنید به [محدودیت‌های شناخته‌شده](./limitations.md).)*

---

## ۸. ارزیابی خورندگی خاک و سیستم حفاظت خوردگی
**تابع در کد:** `evaluateCorrosionProtection` در `src/utils/calculations.ts` (خطوط ۳۶۴ تا ۴۵۵)  
**مرجع:** AASHTO LRFD (2020) §11.12.8 و FHWA-NHI-14-007 §3.4

1. **شرط خاک غیرتهاجمی (Non-Aggressive):**
   - $5.0 \le \text{pH} \le 10.0$
   - مقاومت ویژه الکتریکی $\rho \ge 3000\ \Omega\cdot\text{cm}$
   - کلرید $\text{Cl}^- \le 100\ \text{ppm}$ و سولفات $\text{SO}_4^{2-} \le 200\ \text{ppm}$ (در صورت $\rho \ge 5000\ \Omega\cdot\text{cm}$، الزام کلرید و سولفات معاف می‌شود)
   - مواد آلی $\le 1.0\%$
2. **سیستم موقت (`temporary`):** از کنترل حفاظت خوردگی معاف و به‌طور خودکار `Compliant` است.
3. **سیستم دائم (`permanent`):**
   - انتخاب کلاس `None` مجاز نیست (`Non-Compliant`).
   - کلاس `ClassB` فقط برای خاک غیرتهاجمی مجاز است.
   - کلاس `ClassA` نیازمند رعایت هم‌زمان حداقل ضخامت غلاف ($1.0\ \text{mm}$ برای PVC و $1.5\ \text{mm}$ برای HDPE)، حداقل قطر داخلی ($d_{\text{bar}} + 10\ \text{mm}$) و پوشش داخلی دوغاب ($\ge 5.0\ \text{mm}$) است.

---

## ۹. وضعیت کلی طراحی (`calculateAll`)
خروجی `isOverallPassed` تنها زمانی `true` است که تمام کنترل‌های میلگرد، برون‌کشی، پلیت، خمش و پانچینگ شاتکریت موقت و وضعیت خوردگی تایید شوند و در صورت `permanent` بودن سیستم، خمش و پانچینگ پوشش دائم و کشش گل‌میخ‌ها نیز همگی پاس شوند.

</div>
