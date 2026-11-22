// Helpers puros de segurança e geometria do processo principal (Electron).
const APP_USER_MODEL_ID = 'com.vitral.player';
const HOME = 'https://music.youtube.com/';

const LOGIN_HOSTS = new Set([
  'accounts.google.com',
  'accounts.youtube.com',
  'myaccount.google.com',
]);

const LOGIN_FLOW_HOSTS = new Set([
  'accounts.google.com',
  'accounts.youtube.com',
  'myaccount.google.com',
  'gds.google.com',
  'consent.google.com',
  'consent.youtube.com',
]);

const MEDIA_IMAGE_DOMAINS = ['ytimg.com', 'googleusercontent.com', 'ggpht.com'];
const ALLOWED_PERMISSIONS = new Set(['fullscreen', 'mediaKeySystem', 'clipboard-sanitized-write']);

function parseHttpsUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return u.protocol === 'https:' ? u : null;
  } catch {
    return null;
  }
}

function isYtm(rawUrl) {
  const u = parseHttpsUrl(rawUrl);
  return !!u && u.hostname === 'music.youtube.com';
}

function isHttpUrl(rawUrl) {
  try {
    const p = new URL(rawUrl).protocol;
    return p === 'https:' || p === 'http:';
  } catch {
    return false;
  }
}

function isAllowedLoginHost(rawUrl) {
  const u = parseHttpsUrl(rawUrl);
  return !!u && LOGIN_HOSTS.has(u.hostname);
}

function isAllowedLoginFlowUrl(rawUrl) {
  if (isYtm(rawUrl)) return true;
  const u = parseHttpsUrl(rawUrl);
  return !!u && LOGIN_FLOW_HOSTS.has(u.hostname);
}

function isAllowedMediaImageHost(rawUrl) {
  const u = parseHttpsUrl(rawUrl);
  if (!u) return false;
  const host = u.hostname;
  return MEDIA_IMAGE_DOMAINS.some((d) => host === d || host.endsWith('.' + d));
}

function isAllowedPermission(permission) {
  return ALLOWED_PERMISSIONS.has(permission);
}

function isOfflineUrl(rawUrl, offlineFileUrl) {
  if (typeof rawUrl !== 'string' || typeof offlineFileUrl !== 'string' || !offlineFileUrl) return false;
  return rawUrl === offlineFileUrl || rawUrl.startsWith(offlineFileUrl + '?') || rawUrl.startsWith(offlineFileUrl + '#');
}

function senderFrameUrl(event) {
  if (event?.senderFrame && typeof event.senderFrame.url === 'string') return event.senderFrame.url;
  return typeof event?.sender?.getURL === 'function' ? event.sender.getURL() : '';
}

function isAuthorizedWindowIpc(event, win, offlineFileUrl) {
  if (!win || win.isDestroyed() || event?.sender !== win.webContents) return false;
  const url = senderFrameUrl(event);
  return isYtm(url) || isOfflineUrl(url, offlineFileUrl);
}

function isAuthorizedYtmIpc(event, win) {
  if (!win || win.isDestroyed() || event?.sender !== win.webContents) return false;
  return isYtm(senderFrameUrl(event));
}

function visibleBounds(bounds, displays) {
  if (!bounds || !Number.isFinite(bounds.width) || !Number.isFinite(bounds.height)) return {};
  const w = Math.max(900, Math.round(bounds.width));
  const h = Math.max(560, Math.round(bounds.height));
  if (!Number.isFinite(bounds.x) || !Number.isFinite(bounds.y)) return { width: w, height: h };
  try {
    const list = Array.isArray(displays) ? displays : [];
    const onScreen = list.some(({ workArea: a }) =>
      a &&
      bounds.x + w > a.x + 60 &&
      bounds.x < a.x + a.width - 60 &&
      bounds.y + h > a.y + 60 &&
      bounds.y < a.y + a.height - 60
    );
    return onScreen ? { x: Math.round(bounds.x), y: Math.round(bounds.y), width: w, height: h } : { width: w, height: h };
  } catch {
    return { width: w, height: h };
  }
}

module.exports = {
  APP_USER_MODEL_ID,
  HOME,
  LOGIN_HOSTS,
  LOGIN_FLOW_HOSTS,
  ALLOWED_PERMISSIONS,
  isYtm,
  isHttpUrl,
  isAllowedLoginHost,
  isAllowedLoginFlowUrl,
  isAllowedMediaImageHost,
  isAllowedPermission,
  isOfflineUrl,
  isAuthorizedWindowIpc,
  isAuthorizedYtmIpc,
  visibleBounds,
};
