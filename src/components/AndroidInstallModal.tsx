import React, { useState } from 'react';
import JSZip from 'jszip';
import { AppLogo } from './common/AppLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  X,
  Smartphone,
  Download,
  ExternalLink,
  WifiOff,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  QrCode,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Language } from '../types/nailing';

export const OFFICIAL_ANDROID_URL =
  'https://ais-pre-ngd2bk2rvmsm7bvtk2evdd-655471265608.europe-west2.run.app';

interface AndroidInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

export const AndroidInstallModal: React.FC<AndroidInstallModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const isFa = lang === 'fa';
  const [activeTab, setActiveTab] = useState<'install' | 'apk' | 'features'>('install');
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [apkBuilding, setApkBuilding] = useState(false);
  const [apkStatus, setApkStatus] = useState<string>('');
  const [apkError, setApkError] = useState<string>('');
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!isOpen) return null;

  const activeOrigin =
    typeof window !== 'undefined' &&
    window.location.origin.startsWith('https://') &&
    !window.location.hostname.includes('ais-dev-')
      ? window.location.origin
      : OFFICIAL_ANDROID_URL;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(activeOrigin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInstallClick = async () => {
    await install();
  };

  const handleDirectCloudApkBuild = async () => {
    setApkBuilding(true);
    setApkError('');
    setApkStatus(isFa ? 'در حال ارسال درخواست ساخت مستقیم *.APK به سرور PWABuilder...' : 'Sending *.APK build request to PWABuilder CloudAPK...');

    try {
      const origin = activeOrigin;
      const payload = {
        additionalTrustedOrigins: [],
        appVersion: '1.0.0.0',
        appVersionCode: 1,
        backgroundColor: '#090d16',
        display: 'standalone',
        enableNotifications: false,
        enableSiteSettingsShortcut: true,
        fallbackType: 'customtabs',
        features: {
          locationDelegation: { enabled: false },
          playBilling: { enabled: false },
        },
        host: origin,
        iconUrl: `${origin}/pwa-512x512.png`,
        maskableIconUrl: `${origin}/pwa-maskable-512x512.png`,
        includeSourceCode: false,
        launcherName: 'SoilNailLRFD',
        name: 'Soil Nail Design Suite',
        navigationColor: '#090d16',
        navigationColorDark: '#090d16',
        navigationDividerColor: '#090d16',
        navigationDividerColorDark: '#090d16',
        orientation: 'any',
        packageId: 'com.geomechanics.soilnail',
        pwaUrl: `${origin}/`,
        shortcuts: [],
        signingMode: 'new',
        signing: {
          file: null,
          alias: 'soilnail-release',
          fullName: 'Soil Nail Design Suite',
          organization: 'Geomechanics Engineering',
          organizationalUnit: 'Engineering',
          countryCode: 'IR',
          keyPassword: 'SoilNailKey2026!',
          storePassword: 'SoilNailStore2026!',
        },
        splashScreenFadeOutDuration: 300,
        startUrl: '/',
        themeColor: '#090d16',
        themeColorDark: '#090d16',
        webManifestUrl: `${origin}/manifest.webmanifest`,
      };

      const enqueueResp = await fetch('https://pwabuilder-cloudapk.azurewebsites.net/enqueuePackageJob', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'platform-identifier': 'SoilNailDesignSuite',
          'platform-identifier-version': '1.0.0',
        },
        body: JSON.stringify(payload),
      });

      if (!enqueueResp.ok) {
        throw new Error(`CloudAPK enqueue HTTP ${enqueueResp.status}`);
      }

      const { id: jobId, accessToken } = await enqueueResp.json();
      setApkStatus(isFa ? 'در حال کامپایل و امضای دیجیتال فایل *.APK (حدود ۱۵ تا ۳۰ ثانیه)...' : 'Compiling and signing Android *.APK package (15-30s)...');

      let completed = false;
      for (let attempt = 0; attempt < 45; attempt++) {
        await new Promise((r) => setTimeout(r, 2000));
        const jobResp = await fetch(
          `https://pwabuilder-cloudapk.azurewebsites.net/getPackageJob?id=${encodeURIComponent(jobId)}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: 'no-store',
          }
        );
        if (!jobResp.ok) continue;
        const job = await jobResp.json();
        if (job.status === 'Completed') {
          completed = true;
          break;
        }
        if (job.status === 'Failed') {
          const lastLog = Array.isArray(job.logs) && job.logs.length > 0 ? job.logs[job.logs.length - 1] : '';
          throw new Error(lastLog || 'CloudAPK build job failed');
        }
      }

      if (!completed) {
        throw new Error(isFa ? 'زمان انتظار ساخت APK به پایان رسید.' : 'CloudAPK packaging timed out.');
      }

      setApkStatus(isFa ? 'در حال استخراج مستقیم فایل *.APK آماده نصب...' : 'Extracting installable *.APK file...');
      const zipResp = await fetch(
        `https://pwabuilder-cloudapk.azurewebsites.net/downloadPackageZip?id=${encodeURIComponent(jobId)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        }
      );
      if (!zipResp.ok) {
        throw new Error(`Download HTTP ${zipResp.status}`);
      }

      const zipBlob = await zipResp.blob();
      const zip = await JSZip.loadAsync(zipBlob);
      const apkEntryName = Object.keys(zip.files).find((name) => name.toLowerCase().endsWith('.apk') && !zip.files[name].dir);

      let downloadBlob: Blob = zipBlob;
      let downloadName = 'SoilNailDesignSuite1.0-android-package.zip';

      if (apkEntryName) {
        const apkBytes = await zip.files[apkEntryName].async('blob');
        downloadBlob = new Blob([apkBytes], { type: 'application/vnd.android.package-archive' });
        downloadName = 'SoilNailDesignSuite1.0-arm64.apk';
      }

      const url = URL.createObjectURL(downloadBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setApkStatus(
        isFa
          ? `فایل ${downloadName} با موفقیت ساخته و دانلود شد.`
          : `${downloadName} built and downloaded successfully.`
      );
    } catch (err) {
      console.error(err);
      setApkError(
        isFa
          ? 'سرور ابری PWABuilder به آدرس فعلی دسترسی عمومی نداشت (پیش‌نمایش خصوصی یا عدم انتشار). ابتدا نسخه منتشرشده (Share) را باز کنید یا از اسکریپت آفلاین build-apk.bat در پوشه پروژه استفاده نمایید.'
          : 'CloudAPK could not reach this URL publicly (private preview or unpublished URL). Open the published Share URL or run build-apk.bat locally.'
      );
      setApkStatus('');
    } finally {
      setApkBuilding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto text-slate-200 text-xs"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3">
            <AppLogo size="md" className="shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-100 flex flex-wrap items-center gap-2">
                <span>{isFa ? 'اپلیکیشن اندروید و نصب موبایل (WebAPK)' : 'Android App & Mobile Installation'}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono">
                  Android 6 - 15 / iOS
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isFa
                  ? 'نصب مستقیم روی گوشی به صورت اپلیکیشن مستقل و ۱۰۰٪ آفلاین در کارگاه‌های گودبرداری'
                  : 'Install as a standalone 100% offline mobile app on construction & excavation sites'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={isFa ? 'بستن' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-slate-800 bg-slate-950/50 px-4 pt-2 gap-1.5 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('install')}
            className={`px-3.5 py-2 font-bold rounded-t-lg transition flex items-center gap-1.5 border-t-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'install'
                ? 'bg-slate-900 text-emerald-400 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{isFa ? 'نصب سریع روی گوشی (پیشنهادی)' : 'Quick Mobile Install'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apk')}
            className={`px-3.5 py-2 font-bold rounded-t-lg transition flex items-center gap-1.5 border-t-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'apk'
                ? 'bg-slate-900 text-cyan-400 border-cyan-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isFa ? 'تولید فایل *.APK (PWABuilder)' : 'Signed *.APK Package'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('features')}
            className={`px-3.5 py-2 font-bold rounded-t-lg transition flex items-center gap-1.5 border-t-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'features'
                ? 'bg-slate-900 text-amber-400 border-amber-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isFa ? 'قابلیت‌های آفلاین کارگاهی' : 'Offline Field Specs'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {activeTab === 'install' && (
            <div className="space-y-4">
              {/* Direct 1-click install banner when browser fires beforeinstallprompt */}
              {isInstallable && !isInstalled && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/90 to-slate-900 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                  <div className="space-y-1">
                    <span className="font-bold text-emerald-300 text-sm block">
                      {isFa ? 'دستگاه شما آماده نصب مستقیم است!' : 'Ready for Direct 1-Click Install!'}
                    </span>
                    <p className="text-slate-300 text-xs">
                      {isFa
                        ? 'با لمس دکمه زیر، برنامه مستقیماً در صفحه اصلی و لیست برنامه‌های دستگاه شما نصب می‌شود.'
                        : 'Tap the button to install immediately with custom icon and offline support.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isFa ? 'نصب فوری اپلیکیشن' : 'Install App Now'}</span>
                  </button>
                </div>
              )}

              {isInstalled && (
                <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 flex items-center gap-2.5 text-emerald-300 font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>
                    {isFa
                      ? 'برنامه هم‌اکنون به عنوان اپلیکیشن مستقل روی دستگاه شما نصب و فعال است.'
                      : 'App is currently installed and running in standalone mode.'}
                  </span>
                </div>
              )}

              {/* QR Code + Official Android WebAPK Link */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-4 flex flex-col items-center justify-center p-3 rounded-xl bg-slate-900 border border-slate-800">
                  {!qrFailed ? (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&bgcolor=0f172a&color=f8fafc&data=${encodeURIComponent(OFFICIAL_ANDROID_URL)}`}
                      alt="Android App QR Code"
                      className="w-32 h-32 rounded-lg border border-slate-700"
                      onError={() => setQrFailed(true)}
                    />
                  ) : (
                    <div className="w-32 h-32 rounded-lg border border-slate-700 bg-slate-950 flex flex-col items-center justify-center text-slate-400 p-2 text-center gap-1">
                      <QrCode className="w-8 h-8 text-amber-400" />
                      <span className="text-[10px]">
                        {isFa ? 'لینک را کپی و در گوشی باز کنید' : 'Copy link below'}
                      </span>
                    </div>
                  )}
                  <span className="text-[10px] text-slate-400 mt-2 font-medium text-center">
                    {isFa ? 'اسکن با دوربین گوشی اندروید' : 'Scan with phone camera'}
                  </span>
                </div>

                <div className="sm:col-span-8 space-y-3">
                  <div className="font-bold text-slate-100 text-xs flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    <span>{isFa ? 'آدرس رسمی نصب اپلیکیشن اندروید:' : 'Official Live Android Installation URL:'}</span>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-lg border border-slate-800" dir="ltr">
                    <code className="text-[11px] text-sky-300 truncate flex-1 select-all">
                      {OFFICIAL_ANDROID_URL}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? (isFa ? 'کپی شد' : 'Copied') : (isFa ? 'کپی لینک' : 'Copy')}</span>
                    </button>
                  </div>

                  <ol className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed list-decimal list-inside">
                    <li>
                      {isFa
                        ? 'لینک بالا را در مرورگر Google Chrome یا Samsung Internet گوشی باز کنید (یا QR را اسکن کنید).'
                        : 'Open the URL above in Google Chrome or Samsung Internet on Android.'}
                    </li>
                    <li>
                      {isFa
                        ? 'منوی سه‌نقطه (⋮) را لمس کرده و گزینه «Install app / نصب برنامه» یا «Add to Home screen» را انتخاب کنید.'
                        : 'Tap the menu (⋮) and choose "Install app" or "Add to Home screen".'}
                    </li>
                    <li>
                      {isFa
                        ? 'سیستم‌عامل اندروید در ۵ ثانیه یک WebAPK اختصاصی با آیکون مهندسی نیلینگ می‌سازد و در کشوی برنامه‌ها نصب می‌کند.'
                        : 'Android installs a standalone native WebAPK with custom icon and offline engine.'}
                    </li>
                    {isIOS && (
                      <li className="text-amber-300">
                        {isFa
                          ? 'کاربران آیفون (Safari): دکمه Share را بزنید و گزینه Add to Home Screen را انتخاب کنید.'
                          : 'iOS Safari: Tap Share -> Add to Home Screen.'}
                      </li>
                    )}
                  </ol>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'apk' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-cyan-800/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                    <Download className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>
                      {isFa ? 'ساخت و دانلود مستقیم فایل *.APK (بدون نصب ابزار)' : 'Direct 1-Click Signed *.APK Build & Download'}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono border border-cyan-500/30">
                    Direct APK
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  {isFa
                    ? 'این ابزار مستقیماً بستهٔ نصبی اندروید را ساخته و فایل آمادهٔ *.apk را برای نصب روی گوشی دانلود می‌کند (نیازمند دسترسی عمومی لینک منتشرشدهٔ برنامه):'
                    : 'Builds and extracts the signed Android *.apk directly into your downloads (requires the published public app URL):'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDirectCloudApkBuild}
                    disabled={apkBuilding}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    {apkBuilding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>
                      {apkBuilding
                        ? isFa ? 'در حال ساخت APK...' : 'Building APK...'
                        : isFa ? 'ساخت و دانلود مستقیم *.APK' : 'Build & Download *.APK'}
                    </span>
                  </button>

                  <a
                    href={`https://www.pwabuilder.com/?url=${encodeURIComponent(activeOrigin)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-cyan-600/90 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/20 transition-all cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{isFa ? 'باز کردن در PWABuilder' : 'Open in PWABuilder'}</span>
                  </a>
                </div>

                {apkStatus && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-[11px] flex items-center gap-2">
                    {apkBuilding ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    <span>{apkStatus}</span>
                  </div>
                )}

                {apkError && (
                  <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[11px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{apkError}</span>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-1.5">
                <div className="font-bold text-amber-300">
                  {isFa ? 'ساخت آفلاین ARMv8 در ویندوز: build-apk.bat' : 'Offline ARMv8 APK Builder: build-apk.bat'}
                </div>
                <p className="text-slate-400">
                  {isFa
                    ? 'در پوشه اصلی پروژه، اسکریپت build-apk.bat بدون نیاز به اجرای Vite build مستقیماً دارایی‌ها را از resources\\app_assets.bundle استخراج کرده و فایل release\\SoilNailDesignSuite1.0-arm64-v8a.apk را می‌سازد.'
                    : 'Run build-apk.bat to unpack resources\\app_assets.bundle into dist\\ and compile release\\SoilNailDesignSuite1.0-arm64-v8a.apk.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'features' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold">
                  <WifiOff className="w-4 h-4" />
                  <span>{isFa ? 'کارکرد ۱۰۰٪ آفلاین در گودبرداری' : '100% Offline in Excavation Pits'}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa
                    ? 'کلیه جداول مقاومت پیوستگی qu، روابط LRFD آیین‌نامه AASHTO و FHWA، فونت‌ها و نقشه‌های CAD در کش گوشی ذخیره شده و بدون اینترنت کار می‌کنند.'
                    : 'All AASHTO/FHWA equations, bond tables, fonts, and interactive CAD drawings run seamlessly without cellular signal.'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-sky-400 font-bold">
                  <Smartphone className="w-4 h-4" />
                  <span>{isFa ? 'طراحی ارگونومیک لمسی و تمام‌صفحه' : 'Thumb-Friendly Standalone Mobile UI'}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa
                    ? 'دارای نوار ناوبری پایین صفحه اختصاصی موبایل، دکمه‌های لمسی استاندارد (≥44px) و نمایشگر تمام‌صفحه بدون نوار آدرس مرورگر.'
                    : 'Features dedicated mobile bottom tab navigation, ≥44px touch targets, and full-screen standalone launch.'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isFa ? 'به‌روزرسانی خودکار در پس‌زمینه' : 'Background Auto-Update'}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa
                    ? 'به محض دسترسی به اینترنت، نسخه جدید موتور محاسباتی و امکانات بدون نیاز به نصب مجدد به صورت خودکار دریافت می‌شود.'
                    : 'Service worker silently caches updated releases whenever connectivity returns.'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-purple-400 font-bold">
                  <Sparkles className="w-4 h-4" />
                  <span>{isFa ? 'تبادل مستقیم فایل *.SNDA با ویندوز' : 'Cross-Platform *.SNDA Files'}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa
                    ? 'پروژه‌های ذخیره‌شده با فرمت *.SNDA در نسخه ویندوز عیناً در موبایل اندروید باز و ویرایش شده و گزارش PDF تولید می‌کنند.'
                    : 'Open, inspect, edit, and generate official PDF booklets from *.SNDA files created on Windows.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{isFa ? 'سازگار با Android 6.0 تا 15+ و آیفون' : 'Compatible with Android 6.0 to 15+ & iOS'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
          >
            {isFa ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
