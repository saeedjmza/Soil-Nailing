#!/usr/bin/env node
/**
 * Computes the next release version using strict single-digit rollover (0..9)
 * for minor and patch digits:
 *   1.0.0 -> 1.0.1 -> ... -> 1.0.9 -> 1.1.0 -> ... -> 1.9.9 -> 2.0.0
 *
 * Also computes Android monotonic versionCode:
 *   major * 100 + minor * 10 + patch  (e.g. 1.0.0 => 100, 1.0.9 => 109, 1.1.0 => 110)
 *
 * Usage:
 *   node scripts/next-version.cjs [--format env|json] [--override 1.2.3] [--current 1.0.9]
 */
const { execSync } = require('child_process');

const BASE_VERSION = '1.0.0';
const SEMVER_RE = /^v?(\d+)\.(\d)\.(\d)$/;
const STRICT_VER_RE = /^v?(\d+)\.(\d+)\.(\d+)$/;

function parseArgs(argv) {
  const args = { format: 'json', override: '', current: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--format' && argv[i + 1]) args.format = argv[++i];
    else if (a === '--override' && argv[i + 1]) args.override = argv[++i].trim();
    else if (a === '--current' && argv[i + 1]) args.current = argv[++i].trim();
  }
  return args;
}

function toParts(ver) {
  const m = STRICT_VER_RE.exec(String(ver).trim());
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

function compareVersions(a, b) {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  return a.patch - b.patch;
}

function incrementRollover(ver) {
  const m = SEMVER_RE.exec(String(ver).trim());
  if (!m) {
    throw new Error(`Invalid version format for 0-9 rollover: "${ver}"`);
  }
  let major = Number(m[1]);
  let minor = Number(m[2]);
  let patch = Number(m[3]);
  if (patch < 9) {
    patch += 1;
  } else {
    patch = 0;
    if (minor < 9) {
      minor += 1;
    } else {
      minor = 0;
      major += 1;
    }
  }
  return `${major}.${minor}.${patch}`;
}

function getLatestTagFromGit() {
  try {
    const out = execSync('git tag --list "v*"', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const parsed = out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => SEMVER_RE.test(s))
      .map((s) => ({ raw: s.replace(/^v/, ''), parts: toParts(s) }))
      .filter((x) => x.parts);
    if (parsed.length === 0) return null;
    parsed.sort((a, b) => compareVersions(a.parts, b.parts));
    return parsed[parsed.length - 1].raw;
  } catch {
    return null;
  }
}

function computeNext(args) {
  let version;
  if (args.override) {
    const parts = toParts(args.override);
    if (!parts) {
      throw new Error(`Invalid --override version: "${args.override}" (expected X.Y.Z)`);
    }
    if (parts.minor > 9 || parts.patch > 9) {
      throw new Error(`Minor and patch must be between 0 and 9 (got "${args.override}")`);
    }
    version = `${parts.major}.${parts.minor}.${parts.patch}`;
  } else {
    const latest = args.current || getLatestTagFromGit();
    version = latest ? incrementRollover(latest) : BASE_VERSION;
  }
  const p = toParts(version);
  const versionCode = p.major * 100 + p.minor * 10 + p.patch;
  return {
    version,
    tag: `v${version}`,
    versionCode,
  };
}

const args = parseArgs(process.argv.slice(2));
const result = computeNext(args);

if (args.format === 'env') {
  console.log(`version=${result.version}`);
  console.log(`tag=${result.tag}`);
  console.log(`version_code=${result.versionCode}`);
} else {
  console.log(JSON.stringify(result));
}
