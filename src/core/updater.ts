export const APP_VERSION = '0.4.0';
export const GITHUB_RELEASES_API = 'https://api.github.com/repos/R16-Code/Gestry/releases/latest';
export const GITHUB_RELEASES_PAGE = 'https://github.com/R16-Code/Gestry/releases/latest';

const UPDATE_CACHE_KEY = 'gestry.updateCheck.v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

export interface UpdateCheckResult {
  status: 'up_to_date' | 'update_available' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseName?: string;
  releaseNotes?: string;
  downloadUrl?: string;
  releaseUrl?: string;
  checkedAt: number;
  errorMessage?: string;
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

function normalizeVersion(raw: string): number[] {
  const clean = raw.trim().replace(/^v/i, '').split('-')[0];
  return clean
    .split('.')
    .map((part) => {
      const n = parseInt(part, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
}

export function compareSemver(a: string, b: string): number {
  const pa = normalizeVersion(a);
  const pb = normalizeVersion(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function loadCachedUpdateCheck(): UpdateCheckResult | null {
  try {
    const raw = localStorage.getItem(UPDATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateCheckResult;
    if (!parsed || typeof parsed.checkedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function checkForGitHubUpdate(force = false): Promise<UpdateCheckResult> {
  if (!force) {
    const cached = loadCachedUpdateCheck();
    if (
      cached &&
      cached.status !== 'error' &&
      Date.now() - cached.checkedAt < CACHE_TTL_MS &&
      cached.currentVersion === APP_VERSION
    ) {
      return cached;
    }
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        status: 'error',
        currentVersion: APP_VERSION,
        releaseUrl: GITHUB_RELEASES_PAGE,
        checkedAt: Date.now(),
        errorMessage: `GitHub API merespons HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as GitHubReleasePayload;
    const tag = (data.tag_name ?? '').trim();
    const latestVersion = tag.replace(/^v/i, '');
    if (!latestVersion) {
      return {
        status: 'error',
        currentVersion: APP_VERSION,
        releaseUrl: GITHUB_RELEASES_PAGE,
        checkedAt: Date.now(),
        errorMessage: 'Tag rilis tidak ditemukan',
      };
    }

    const exeAsset = data.assets?.find(
      (a) => typeof a.name === 'string' && /\.exe$/i.test(a.name) && a.browser_download_url
    );
    const releaseUrl = data.html_url || GITHUB_RELEASES_PAGE;
    const downloadUrl = exeAsset?.browser_download_url || releaseUrl;
    const isNewer = compareSemver(latestVersion, APP_VERSION) > 0;

    const result: UpdateCheckResult = {
      status: isNewer ? 'update_available' : 'up_to_date',
      currentVersion: APP_VERSION,
      latestVersion,
      releaseName: data.name || `v${latestVersion}`,
      releaseNotes: (data.body || '').trim().slice(0, 360),
      downloadUrl,
      releaseUrl,
      checkedAt: Date.now(),
    };

    try {
      localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage error
    }

    return result;
  } catch (err) {
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'Koneksi cek pembaruan timeout'
        : 'Tidak dapat menghubungi GitHub Releases';
    return {
      status: 'error',
      currentVersion: APP_VERSION,
      releaseUrl: GITHUB_RELEASES_PAGE,
      checkedAt: Date.now(),
      errorMessage: msg,
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
