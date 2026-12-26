/**
 * Windows Standalone Desktop (*.EXE), Web App Edition & Unified Package Modal
 * Delivers all 3 ready editions:
 *  1) Real browser-independent Windows Desktop EXE (Electron Portable x64)
 *     - Streamed via <=14 MB verified chunks (/win-desktop-parts) to bypass 32 MB proxy limits
 *  2) Web App Edition (Offline Single-File HTML + PWA + Local Web Launcher)
 *  3) Complete Unified ZIP Archive (WindowsApp + WebApp + Android APK)
 */
import React, { useState } from 'react';
import JSZip from 'jszip';
import { Language } from '../types/nailing';
import { AppLogo } from './common/AppLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { buildOrFetchAndroidApk } from '../utils/apkBuilder';
import { APP_VERSION } from '../constants/appInfo';
import {
  X,
  Monitor,
  Sparkles,
  ShieldCheck,
  Terminal,
  FolderArchive,
  FileCode,
  Download,
  HardDriveDownload,
  ExternalLink,
  CheckCircle2,
  Cpu,
  Smartphone,
  Loader2,
  AlertCircle,
  Globe,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

const DESKTOP_EXE_FILENAME = 'SoilNailDesignSuite1.0-Desktop-x64.exe';
const DESKTOP_PARTS_BASE = '/win-desktop-parts';

interface DesktopManifest {
  filename: string;
  totalBytes: number;
  sha256?: string;
  parts: Array<{ file: string; bytes: number }>;
}

async function fetchBinarySlice(url: string): Promise<Uint8Array> {
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`);
  }
  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(`Unexpected HTML fallback for ${url}`);
  }
  return new Uint8Array(await resp.arrayBuffer());
}

async function fetchStandaloneDesktopExeBytes(
  onProgress?: (percent: number, loadedMB: string, totalMB: string) => void
): Promise<Uint8Array> {
  try {
    const manifestResp = await fetch(`${DESKTOP_PARTS_BASE}/manifest.json`, { cache: 'no-store' });
    const ct = (manifestResp.headers.get('content-type') || '').toLowerCase();
    if (manifestResp.ok && !ct.includes('text/html')) {
      const manifest = (await manifestResp.json()) as DesktopManifest;
      if (manifest && Array.isArray(manifest.parts) && manifest.parts.length > 0 && manifest.totalBytes > 1000000) {
        const merged = new Uint8Array(manifest.totalBytes);
        const totalMB = (manifest.totalBytes / 1048576).toFixed(1);
        let offset = 0;

        for (let i = 0; i < manifest.parts.length; i++) {
          const part = manifest.parts[i];
          const chunk = await fetchBinarySlice(`${DESKTOP_PARTS_BASE}/${part.file}`);
          if (offset + chunk.byteLength > manifest.totalBytes) {
            throw new Error('Desktop EXE chunk overflow');
          }
          merged.set(chunk, offset);
          offset += chunk.byteLength;
          if (onProgress) {
            const pct = Math.min(100, Math.round((offset / manifest.totalBytes) * 100));
            onProgress(pct, (offset / 1048576).toFixed(1), totalMB);
          }
        }

        if (offset !== manifest.totalBytes || merged[0] !== 0x4d || merged[1] !== 0x5a) {
          throw new Error('Assembled Desktop EXE failed integrity check');
        }
        return merged;
      }
    }
  } catch (chunkErr) {
    console.warn('Chunked desktop EXE fetch failed, trying direct binary fallback:', chunkErr);
  }

  const fallback = await fetchBinarySlice(`/${DESKTOP_EXE_FILENAME}`);
  if (fallback.length < 1000000 || fallback[0] !== 0x4d || fallback[1] !== 0x5a) {
    throw new Error('Invalid Windows PE executable');
  }
  if (onProgress) {
    const mb = (fallback.length / 1048576).toFixed(1);
    onProgress(100, mb, mb);
  }
  return fallback;
}

export const WindowsExeModal: React.FC<Props> = ({ isOpen, onClose, lang }) => {
  const [activeTab, setActiveTab] = useState<'desktop-exe' | 'web-app' | 'portable-zip'>('desktop-exe');
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [downloadingExe, setDownloadingExe] = useState(false);
  const [exeStatus, setExeStatus] = useState('');
  const [includeDesktopExeInZip, setIncludeDesktopExeInZip] = useState(true);
  const [includeApkInZip, setIncludeApkInZip] = useState(true);
  const [zipStatus, setZipStatus] = useState('');
  const [zipWarning, setZipWarning] = useState('');
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (!isOpen) return null;
  const isFa = lang === 'fa';

  const handleDownloadDesktopExe = async () => {
    setDownloadingExe(true);
    setZipWarning('');
    setExeStatus(isFa ? 'در حال دریافت نسخه مستقل ویندوز (.EXE)...' : 'Downloading standalone Windows Desktop (.EXE)...');
    try {
      const exeBytes = await fetchStandaloneDesktopExeBytes((pct, loadedMB, totalMB) => {
        setExeStatus(
          isFa
            ? `در حال دریافت فایل مستقل ویندوز: ${loadedMB} / ${totalMB} MB (${pct}%)`
            : `Downloading Windows Desktop (.EXE): ${loadedMB} / ${totalMB} MB (${pct}%)`
        );
      });
      const blob = new Blob([exeBytes as BlobPart], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = DESKTOP_EXE_FILENAME;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setExeStatus(
        isFa
          ? `فایل ${DESKTOP_EXE_FILENAME} با موفقیت دانلود شد.`
          : `${DESKTOP_EXE_FILENAME} downloaded successfully.`
      );
    } catch (err) {
      console.error(err);
      setExeStatus('');
      setZipWarning(
        isFa
          ? 'خطا در دریافت فایل EXE. در صورت استفاده از مخزن محلی، فایل builtall.bat را اجرا کنید.'
          : 'Failed to download Desktop EXE. If using local repository files, run builtall.bat.'
      );
    } finally {
      setDownloadingExe(false);
    }
  };

  const handleDownloadSingleFile = async () => {
    setDownloadingHtml(true);
    try {
      let htmlContent = '';
      try {
        const resp = await fetch('/SoilNail_Design_Suite_Offline.html');
        if (resp.ok) htmlContent = await resp.text();
      } catch {
        // Fallback
      }
      if (!htmlContent) {
        htmlContent = document.documentElement.outerHTML;
      }
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SoilNail_Design_Suite_Offline.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloadingHtml(false);
    }
  };

  const handleDownloadPortableZip = async () => {
    setDownloadingZip(true);
    setZipStatus(isFa ? 'در حال آماده‌سازی فایل‌های وب‌اپ، ویندوز و اندروید...' : 'Preparing Web App, Windows & Android files...');
    setZipWarning('');

    try {
      const zip = new JSZip();

      const batContent = `@echo off
title Soil Nail Wall Design Suite v${APP_VERSION} - Web App Launcher
cd /d "%~dp0"
if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
    exit
)
if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
    exit
)
if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="file:///%~dp0SoilNail_Design_Suite_Offline.html" --window-size=1440,900
    exit
)
start "" "SoilNail_Design_Suite_Offline.html"
`;

      const vbsContent = `Set WshShell = CreateObject("WScript.Shell")
WshShell.Run chr(34) & WshShell.CurrentDirectory & "\\Start_WebApp.bat" & Chr(34), 0
Set WshShell = Nothing
`;

      const htaContent = `<!DOCTYPE html>
<html>
<head>
<title>Soil Nail Wall Design Suite (AASHTO LRFD / FHWA GEC-7)</title>
<hta:application id="SoilNailDesignSuite" applicationname="SoilNailDesignSuite" border="thick" borderstyle="normal" caption="yes" maximizebutton="yes" minimizebutton="yes" showintaskbar="yes" singleinstance="yes" sysmenu="yes" windowstate="maximize" navigable="yes" />
<meta http-equiv="x-ua-compatible" content="ie=edge" />
<style>body, html { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#020617; } iframe { width:100%; height:100%; border:none; }</style>
</head>
<body><iframe src="SoilNail_Design_Suite_Offline.html"></iframe></body>
</html>`;

      const readmeTxt = `========================================================================
Soil Nail Wall Design Suite v${APP_VERSION} (AASHTO LRFD 2020 & FHWA GEC-7)
Open-Source License: Apache-2.0
========================================================================
All 3 ready-to-use editions are included in this package:

1. Standalone Windows Desktop Edition (No Browser Required):
   Run: WindowsApp\\SoilNailDesignSuite1.0-Desktop-x64.exe
   - Runs in an isolated native Chromium desktop window (Electron x64).
   - Works 100% offline with zero dependency on Chrome/Edge.
   - Saves settings and projects persistently next to the EXE (SoilNailData\\).

2. Web App Edition (Offline Browser / PWA):
   Open: WebApp\\SoilNail_Design_Suite_Offline.html
   Or run: WebApp\\Start_WebApp.vbs / WebApp\\Start_WebApp.bat

3. Android Mobile Edition:
   Install: Android\\SoilNailDesignSuite1.0-arm64-v8a.apk on Android devices.
========================================================================
`;

      zip.file('WebApp/Start_WebApp.bat', batContent, { compression: 'DEFLATE' });
      zip.file('WebApp/Start_WebApp.vbs', vbsContent, { compression: 'DEFLATE' });
      zip.file('WebApp/SoilNail_Design_Suite_App.hta', htaContent, { compression: 'DEFLATE' });
      zip.file('README.txt', readmeTxt, { compression: 'DEFLATE' });

      let htmlContent = '';
      try {
        const resp = await fetch('/SoilNail_Design_Suite_Offline.html');
        if (resp.ok) htmlContent = await resp.text();
      } catch {
        // Fallback
      }
      if (!htmlContent) {
        htmlContent = document.documentElement.outerHTML;
      }
      zip.file('WebApp/SoilNail_Design_Suite_Offline.html', htmlContent, { compression: 'DEFLATE' });

      let desktopExeIncluded = false;
      const warnings: string[] = [];

      if (includeDesktopExeInZip) {
        try {
          setZipStatus(
            isFa
              ? 'در حال دریافت فایل اجرایی مستقل ویندوز (WindowsApp\\*.EXE)...'
              : 'Fetching standalone Windows Desktop (WindowsApp\\*.EXE)...'
          );
          const exeBytes = await fetchStandaloneDesktopExeBytes((pct, loadedMB, totalMB) => {
            setZipStatus(
              isFa
                ? `در حال افزودن نسخه مستقل ویندوز (.EXE): ${loadedMB} / ${totalMB} MB (${pct}%)`
                : `Adding Windows Desktop (.EXE): ${loadedMB} / ${totalMB} MB (${pct}%)`
            );
          });
          if (exeBytes.byteLength < 50_000_000 || exeBytes[0] !== 0x4d || exeBytes[1] !== 0x5a) {
            throw new Error(`Invalid or empty Desktop EXE payload (${exeBytes.byteLength} bytes)`);
          }
          zip.file(`WindowsApp/${DESKTOP_EXE_FILENAME}`, exeBytes, { compression: 'STORE' });
          desktopExeIncluded = true;
        } catch (exeErr) {
          console.warn('Could not embed standalone Windows EXE into ZIP:', exeErr);
          warnings.push(
            isFa
              ? 'دریافت نسخه مستقل *.EXE با خطا مواجه شد؛ لطفاً اتصال شبکه را بررسی کرده یا در مخزن پروژه builtall.bat را اجرا کنید.'
              : 'Could not download standalone *.EXE; check network or run builtall.bat in the project repository.'
          );
        }
      }

      let apkIncluded = false;
      if (includeApkInZip) {
        try {
          const builtApk = await buildOrFetchAndroidApk((msg) => setZipStatus(msg), lang);
          const apkBuf = new Uint8Array(await builtApk.blob.arrayBuffer());
          if (apkBuf.byteLength < 1_000_000 || apkBuf[0] !== 0x50 || apkBuf[1] !== 0x4b) {
            throw new Error(`Invalid or empty APK payload (${apkBuf.byteLength} bytes)`);
          }
          zip.file(`Android/${builtApk.fileName}`, apkBuf, { compression: 'STORE' });
          apkIncluded = true;
        } catch (apkErr) {
          console.warn('Could not embed Android APK into ZIP:', apkErr);
          warnings.push(
            isFa
              ? 'فایل APK معتبر از بسته برنامه دریافت نشد (از builtall.bat یا build-apk.bat استفاده کنید).'
              : 'Valid APK could not be fetched from package assets (use builtall.bat or build-apk.bat).'
          );
        }
      }

      if (warnings.length > 0) {
        setZipWarning(warnings.join(' '));
      }

      setZipStatus(isFa ? 'در حال بسته‌بندی فایل نهایی ZIP...' : 'Packaging final ZIP archive...');
      const content = await zip.generateAsync({ type: 'blob', streamFiles: false });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        desktopExeIncluded && apkIncluded
          ? 'SoilNailDesignSuite1.0-Complete-Package.zip'
          : desktopExeIncluded
          ? 'SoilNailDesignSuite1.0-WinDesktop-And-WebApp.zip'
          : 'SoilNailDesignSuite1.0-WebApp-Portable.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

      if (desktopExeIncluded && apkIncluded) {
        setZipStatus(
          isFa
            ? 'پکیج کامل شامل هر ۳ نسخه (WindowsApp\\*.exe، WebApp و Android\\*.apk) با موفقیت دانلود شد.'
            : 'Complete package downloaded with all 3 editions (WindowsApp\\*.exe, WebApp & Android\\*.apk).'
        );
      } else if (desktopExeIncluded) {
        setZipStatus(
          isFa
            ? 'پکیج شامل نسخه مستقل ویندوز (.EXE) و نسخه وب‌اپ با موفقیت دانلود شد.'
            : 'Package with Standalone Windows Desktop (.EXE) and Web App downloaded.'
        );
      } else {
        setZipStatus(
          isFa ? 'بسته وب‌اپ پرتابل با موفقیت دانلود شد.' : 'Portable Web App package downloaded.'
        );
      }
    } catch (err) {
      console.error(err);
      setZipStatus('');
      setZipWarning(
        isFa
          ? 'خطا در ساخت پکیج ZIP در مرورگر. لطفاً فایل EXE و وب‌اپ را به‌صورت مستقیم دانلود کنید.'
          : 'Browser ZIP packaging failed. Please download the Desktop EXE and Web App directly.'
      );
    } finally {
      setDownloadingZip(false);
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
                <span>
                  {isFa
                    ? 'نسخه اجرایی مستقل ویندوز (*.EXE) و نسخه وب‌اپ آفلاین'
                    : 'Standalone Windows Desktop (*.EXE) & Web App Suite'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-mono">
                  Win 10 / 11 x64
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isFa
                  ? 'نرم‌افزار مستقل ویندوز بدون نیاز به مرورگر (Electron x64) + نسخه وب‌اپ PWA + بیلدر آماده builtall.bat'
                  : 'Browser-independent Windows executable (Electron x64) + Web App / PWA + builtall.bat all-in-one packager'}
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
            onClick={() => setActiveTab('desktop-exe')}
            className={`px-3.5 py-2 font-bold rounded-t-lg transition flex items-center gap-1.5 border-t-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'desktop-exe'
                ? 'bg-slate-900 text-amber-400 border-amber-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{isFa ? 'نسخه مستقل ویندوز (.EXE)' : 'Standalone Desktop (.EXE)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('web-app')}
            className={`px-3.5 py-2 font-bold rounded-t-lg transition flex items-center gap-1.5 border-t-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'web-app'
                ? 'bg-slate-900 text-emerald-400 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isFa ? 'نسخه وب‌اپ و PWA' : 'Web App & PWA'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('portable-zip')}
            className={`px-3.5 py-2 font-bold rounded-t-lg transition flex items-center gap-1.5 border-t-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'portable-zip'
                ? 'bg-slate-900 text-sky-400 border-sky-500'
                : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
            }`}
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>{isFa ? 'پکیج کامل (EXE + WebApp + APK)' : 'Complete Package (.ZIP)'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {activeTab === 'desktop-exe' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {isFa
                        ? 'اپلیکیشن واقعی ویندوز (مستقل از مرورگر / بدون Edge و Chrome)'
                        : 'True Browser-Independent Windows Desktop Executable (.EXE)'}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono border border-amber-500/30 shrink-0">
                    ~76 MB Portable
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  {isFa
                    ? 'این فایل اجرایی با موتور اختصاصی Electron x64 بسته‌بندی شده و در پنجره مستقل دسکتاپ ویندوز اجرا می‌شود. هیچ نیازی به مرورگر خارجی (Chrome/Edge)، نصب پیش‌نیاز یا اینترنت ندارد و تمام پروژه‌ها را در پوشه SoilNailData در کنار فایل ذخیره می‌کند.'
                    : 'Packaged as a standalone Electron x64 Portable Windows application with an embedded Chromium engine and internal persistent storage (SoilNailData/). Opens in its own native desktop window with zero reliance on external browsers or internet.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isFa ? 'اجرای کاملاً مستقل بدون مرورگر خارجی' : 'Zero dependency on Chrome / Edge'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isFa ? 'پرتابل واقعی (بدون نیاز به نصب یا ادمین)' : 'True Portable (no install / no admin)'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sky-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isFa ? 'منوی بومی فایل / چاپ PDF / باز کردن SNDA' : 'Native Menu bar, PDF Print & *.SNDA'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sky-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isFa ? 'ذخیره پایدار پروژه روی دیسک (SoilNailData)' : 'Persistent local disk storage'}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadDesktopExe}
                    disabled={downloadingExe}
                    className="flex-1 min-w-[220px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold shadow-md transition disabled:opacity-60 cursor-pointer"
                  >
                    {downloadingExe ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>
                      {isFa
                        ? 'دانلود نسخه مستقل ویندوز (.EXE)'
                        : 'Download Standalone Desktop (.EXE)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadSingleFile}
                    disabled={downloadingHtml}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition disabled:opacity-50 cursor-pointer"
                  >
                    <FileCode className="w-4 h-4 text-emerald-400" />
                    <span>{isFa ? 'دانلود نسخه وب‌اپ (.HTML)' : 'Download Web App (.HTML)'}</span>
                  </button>
                </div>

                {exeStatus && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-[11px] flex items-center gap-2">
                    {downloadingExe ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span>{exeStatus}</span>
                  </div>
                )}

                {zipWarning && (
                  <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[11px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{zipWarning}</span>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-200 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-cyan-400" />
                    <span>
                      {isFa
                        ? 'دسترسی سریع به هر ۳ نسخه آماده بدون نیاز به دانلود اضافه (builtall.bat)'
                        : 'Assemble All 3 Ready Editions Without Extra Downloads (builtall.bat)'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">builtall.bat</span>
                </div>
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 font-mono text-[11px] space-y-1" dir="ltr">
                  <div className="text-slate-400"># Assembles WindowsApp/*.exe, WebApp/ &amp; Android/*.apk into Complete-Package.zip:</div>
                  <div className="text-amber-300 font-bold select-all">builtall.bat</div>
                  <div className="text-slate-400 pt-1">
                    # Outputs in release\: WindowsApp\, WebApp\, Android\ &amp; SoilNailDesignSuite1.0-Complete-Package.zip
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'web-app' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <Monitor className="w-4 h-4 shrink-0" />
                    <span>
                      {isFa
                        ? 'نسخه وب‌اپ آفلاین و نصب دسکتاپ مرورگر (PWA)'
                        : 'Web App Edition: Offline Single-File HTML & Desktop PWA'}
                    </span>
                  </div>
                  {isInstallable && !isInstalled && (
                    <button
                      type="button"
                      onClick={() => install()}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isFa ? 'نصب PWA' : 'Install PWA'}</span>
                    </button>
                  )}
                </div>

                <p className="text-slate-300 text-xs leading-relaxed">
                  {isFa
                    ? 'نسخه وب‌اپ برای اجرا داخل مرورگر (Chrome، Edge، Firefox) یا نصب به عنوان PWA سبک (~2.1 مگابایت) طراحی شده است و تمام قابلیت‌های محاسباتی و خروجی PDF را کاملاً آفلاین در مرورگر اجرا می‌کند.'
                    : 'The lightweight (~2.1 MB) Web App runs in any modern browser or installs as a Desktop PWA with full offline calculation and PDF reporting capabilities.'}
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadSingleFile}
                    disabled={downloadingHtml}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    <FileCode className="w-4 h-4" />
                    <span>
                      {downloadingHtml
                        ? isFa ? 'در حال ذخیره...' : 'Saving...'
                        : isFa ? 'دانلود تک‌فایل وب‌اپ آفلاین (.HTML)' : 'Download Offline Web App (.HTML)'}
                    </span>
                  </button>
                </div>

                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-300 bg-slate-900/70 p-3 rounded-lg border border-slate-800">
                  <li>
                    {isFa
                      ? 'فایل SoilNail_Design_Suite_Offline.html را دانلود و با دو بار کلیک در مرورگر باز کنید.'
                      : 'Download SoilNail_Design_Suite_Offline.html and open it directly in any browser.'}
                  </li>
                  <li>
                    {isFa
                      ? 'یا در پوشه خروجی release\\WebApp فایل Start_WebApp.bat را اجرا کنید.'
                      : 'Or run release\\WebApp\\Start_WebApp.bat produced by builtall.bat.'}
                  </li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'portable-zip' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-sky-500/40 space-y-3">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm text-slate-100">
                      {isFa
                        ? 'دانلود پکیج یکپارچه (دسکتاپ مستقل ویندوز + وب‌اپ + اندروید APK)'
                        : 'Download Unified Package (Standalone Desktop EXE + Web App + APK)'}
                    </h4>
                    <p className="text-slate-300 mt-1 text-xs leading-relaxed">
                      {isFa
                        ? 'هر دو نسخه دسکتاپ مستقل ویندوز (WindowsApp\\SoilNailDesignSuite1.0-Desktop-x64.exe بدون نیاز به مرورگر) و نسخه وب‌اپ (WebApp\\*.html + لانچرها) به همراه نسخه اندروید (Android\\*.apk) در یک فایل ZIP بسته‌بندی می‌شوند.'
                        : 'Bundles BOTH the browser-independent Windows Desktop executable (WindowsApp\\SoilNailDesignSuite1.0-Desktop-x64.exe) and the Web App edition (WebApp\\*.html + launchers), alongside the Android *.APK in one archive.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900/90 border border-amber-500/30 text-xs text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeDesktopExeInZip}
                      onChange={(e) => setIncludeDesktopExeInZip(e.target.checked)}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                    <Cpu className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="font-semibold">
                      {isFa
                        ? 'قرار دادن نسخه مستقل ویندوز بدون مرورگر (Desktop x64 .EXE - حدود 76 MB)'
                        : 'Include Browser-Independent Windows Desktop (Desktop x64 .EXE ~76 MB)'}
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900/90 border border-emerald-500/30 text-xs text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeApkInZip}
                      onChange={(e) => setIncludeApkInZip(e.target.checked)}
                      className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                    />
                    <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold">
                      {isFa
                        ? 'قرار دادن فایل نصبی اندروید (Android *.APK - حدود 7 MB)'
                        : 'Include Android *.APK installer (~7 MB)'}
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadPortableZip}
                    disabled={downloadingZip}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    {downloadingZip ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FolderArchive className="w-4 h-4" />
                    )}
                    <span>
                      {downloadingZip
                        ? isFa ? 'در حال ساخت پکیج ZIP...' : 'Building Package ZIP...'
                        : isFa ? 'دانلود پکیج کامل (.ZIP)' : 'Download Unified Package (.ZIP)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadDesktopExe}
                    disabled={downloadingExe}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold border border-amber-500/40 transition disabled:opacity-50 cursor-pointer"
                  >
                    {downloadingExe ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>
                      {isFa ? 'دانلود مستقیم فایل مستقل (.EXE)' : 'Direct Desktop (.EXE)'}
                    </span>
                  </button>
                </div>

                {zipStatus && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-[11px] flex items-center gap-2">
                    {downloadingZip ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span>{zipStatus}</span>
                  </div>
                )}

                {zipWarning && (
                  <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[11px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{zipWarning}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <HardDriveDownload className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              {isFa
                ? 'تمامی محاسبات محلی روی سیستم کاربر اجرا شده و کاملاً محرمانه است.'
                : '100% client-side offline calculations.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://nodejs.org"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px]"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Node.js</span>
            </a>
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
    </div>
  );
};
