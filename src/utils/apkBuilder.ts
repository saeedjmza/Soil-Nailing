import JSZip from 'jszip';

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

async function tryFetchBundledApk(): Promise<BuiltApkPackage | null> {
  const candidateUrls = [
    '/SoilNailDesignSuite1.0-arm64-v8a.apk',
    '/release/SoilNailDesignSuite1.0-arm64-v8a.apk',
  ];

  for (const url of candidateUrls) {
    try {
      const resp = await fetch(url, { cache: 'no-store' });
      if (!resp.ok) continue;
      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) continue;

      const buf = await resp.arrayBuffer();
      if (buf.byteLength < 1024) continue;

      // Real Android APK is a ZIP archive starting with 'PK\x03\x04'
      const header = new Uint8Array(buf.slice(0, 4));
      const isZip =
        header[0] === 0x50 &&
        header[1] === 0x4b &&
        header[2] === 0x03 &&
        header[3] === 0x04;
      if (!isZip) continue;

      return {
        blob: new Blob([buf], { type: 'application/vnd.android.package-archive' }),
        fileName: 'SoilNailDesignSuite1.0-arm64-v8a.apk',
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
      ? 'در حال بررسی وجود فایل آماده *.APK در بسته برنامه...'
      : 'Checking for bundled *.APK in application package...'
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
    const apkBytes = await zip.files[apkEntryName].async('blob');
    return {
      blob: new Blob([apkBytes], { type: 'application/vnd.android.package-archive' }),
      fileName: 'SoilNailDesignSuite1.0-arm64-v8a.apk',
      source: 'cloudapk',
    };
  }

  return {
    blob: zipBlob,
    fileName: 'SoilNailDesignSuite1.0-android-package.zip',
    source: 'cloudapk',
  };
}
