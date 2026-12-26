import JSZip from 'jszip';
import { APP_ID, APP_VERSION } from '../constants/appInfo';

export const OFFICIAL_ANDROID_URL =
  'https://ais-pre-ngd2bk2rvmsm7bvtk2evdd-655471265608.europe-west2.run.app';

export interface BuiltApkPackage {
  blob: Blob;
  fileName: string;
  source: 'bundled' | 'cloudapk';
}

export function getActivePublicAppOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location.origin.startsWith('https://') &&
    !window.location.hostname.includes('ais-dev-')
  ) {
    return window.location.origin;
  }
  return OFFICIAL_ANDROID_URL;
}

interface ApkManifest {
  filename: string;
  totalBytes: number;
  sha256?: string;
  parts: Array<{ file: string; bytes: number }>;
}

const APK_PARTS_BASE = '/android-apk-parts';
const APK_FILENAME = 'SoilNailDesignSuite1.0-arm64-v8a.apk';
const MIN_VALID_APK_BYTES = 1_000_000;

function isValidApkBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= MIN_VALID_APK_BYTES &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

async function tryFetchApkFromParts(): Promise<BuiltApkPackage | null> {
  try {
    const manifestResp = await fetch(`${APK_PARTS_BASE}/manifest.json`, { cache: 'no-store' });
    if (!manifestResp.ok) return null;
    const ct = (manifestResp.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) return null;

    const manifest = (await manifestResp.json()) as ApkManifest;
    if (
      !manifest ||
      !Array.isArray(manifest.parts) ||
      manifest.parts.length === 0 ||
      manifest.totalBytes < MIN_VALID_APK_BYTES
    ) {
      return null;
    }

    const merged = new Uint8Array(manifest.totalBytes);
    let offset = 0;

    for (const part of manifest.parts) {
      const partResp = await fetch(`${APK_PARTS_BASE}/${part.file}`, { cache: 'no-store' });
      if (!partResp.ok) return null;
      const partCt = (partResp.headers.get('content-type') || '').toLowerCase();
      if (partCt.includes('text/html')) return null;

      const chunk = new Uint8Array(await partResp.arrayBuffer());
      if (chunk.byteLength === 0 || offset + chunk.byteLength > manifest.totalBytes) {
        return null;
      }
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    if (offset !== manifest.totalBytes || !isValidApkBytes(merged)) {
      return null;
    }

    return {
      blob: new Blob([merged], { type: 'application/vnd.android.package-archive' }),
      fileName: manifest.filename || APK_FILENAME,
      source: 'bundled',
    };
  } catch {
    return null;
  }
}

async function tryFetchBundledApk(): Promise<BuiltApkPackage | null> {
  const fromParts = await tryFetchApkFromParts();
  if (fromParts) {
    return fromParts;
  }

  const candidateUrls = [
    `/${APK_FILENAME}`,
    `/release/Android/${APK_FILENAME}`,
    `/release/${APK_FILENAME}`,
  ];

  for (const url of candidateUrls) {
    try {
      const resp = await fetch(url, { cache: 'no-store' });
      if (!resp.ok) continue;
      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) continue;

      const bytes = new Uint8Array(await resp.arrayBuffer());
      if (!isValidApkBytes(bytes)) continue;

      return {
        blob: new Blob([bytes], { type: 'application/vnd.android.package-archive' }),
        fileName: APK_FILENAME,
        source: 'bundled',
      };
    } catch {
      // Try next path
    }
  }
  return null;
}

export async function buildOrFetchAndroidApk(
  onStatus?: (msg: string) => void,
  lang: 'fa' | 'en' = 'en'
): Promise<BuiltApkPackage> {
  const isFa = lang === 'fa';

  onStatus?.(
    isFa
      ? 'در حال استخراج فایل آماده و امضاشده *.APK از بسته برنامه...'
      : 'Fetching prebuilt signed *.APK from application package...'
  );

  const bundled = await tryFetchBundledApk();
  if (bundled) {
    return bundled;
  }

  const origin = getActivePublicAppOrigin();
  onStatus?.(
    isFa
      ? 'در حال ارسال درخواست ساخت مستقیم *.APK به سرور PWABuilder...'
      : 'Sending *.APK build request to PWABuilder CloudAPK...'
  );

  const payload = {
    additionalTrustedOrigins: [],
    appVersion: `${APP_VERSION}.0`,
    appVersionCode: 100,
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
    packageId: APP_ID,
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
  onStatus?.(
    isFa
      ? 'در حال کامپایل و امضای دیجیتال فایل *.APK (حدود ۱۵ تا ۳۰ ثانیه)...'
      : 'Compiling and signing Android *.APK package (15-30s)...'
  );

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

  onStatus?.(
    isFa ? 'در حال استخراج مستقیم فایل *.APK آماده نصب...' : 'Extracting installable *.APK file...'
  );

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
  const apkEntryName = Object.keys(zip.files).find(
    (name) => name.toLowerCase().endsWith('.apk') && !zip.files[name].dir
  );

  if (apkEntryName) {
    const apkBytes = await zip.files[apkEntryName].async('uint8array');
    if (apkBytes.byteLength < 100_000 || apkBytes[0] !== 0x50 || apkBytes[1] !== 0x4b) {
      throw new Error('Extracted APK entry was empty or invalid');
    }
    return {
      blob: new Blob([apkBytes as BlobPart], { type: 'application/vnd.android.package-archive' }),
      fileName: APK_FILENAME,
      source: 'cloudapk',
    };
  }

  throw new Error('No valid APK found inside CloudAPK package');
}
