const PRODUCTION_ALIAS = 'balatrocalc.pages.dev';
const DEFAULT_ADMIN_EMAIL = 'bryceleezx@gmail.com';

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function parseBasicAuth(value) {
  if (!value || !value.startsWith('Basic ')) {
    return null;
  }

  try {
    const decoded = atob(value.slice(6));
    const separator = decoded.indexOf(':');
    if (separator < 0) return null;
    return {
      user: decoded.slice(0, separator),
      pass: decoded.slice(separator + 1)
    };
  } catch {
    return null;
  }
}

function getAllowedAdminEmails(env) {
  const raw = env.ADMIN_ALLOWED_EMAILS || env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL;
  return new Set(
    String(raw)
      .split(',')
      .map(normalizeEmail)
      .filter(Boolean)
  );
}

const TRACKER_TAG = '<script defer src="/bc-analytics.js"></script>';

// Classic page scripts can run before the deferred SDK. Its loader drains pvuv.q.
const PVUV_TAG = `<script>
window.bcPvuv = function (name, props) {
  try {
    if (navigator.globalPrivacyControl === true) return;
    if (!window.pvuv) {
      window.pvuv = function () {
        if (window.pvuv.q.length < 64) window.pvuv.q.push(arguments);
      };
      window.pvuv.q = [];
    }
    window.pvuv('event', name, props);
  } catch (_) {}
};
</script><script defer src="https://www.pvuv.ai/f.js" data-site="3XoK5rYY" data-api="https://in.pvuv.ai" data-ns="lqeijwbt"></script>`;

// The URL changes whenever these files do: tools/version-assets.mjs stamps ?v= with a content
// hash, and a changed .webp gets a new file name. Everything else keeps the default.
function withLongCache(request, response) {
  const { pathname, searchParams } = new URL(request.url);
  const versioned = /\.(?:js|mjs|css)$/.test(pathname) && searchParams.has('v');
  if (response.status !== 200 || !(versioned || /^\/assets\/.+\.webp$/.test(pathname))) return response;
  if ((response.headers.get('content-type') || '').includes('text/html')) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'public, max-age=2592000');
  return new Response(response.body, { status: 200, statusText: response.statusText, headers });
}

// Keep preview and local traffic out of the production PVUV report.
async function withBehaviorTracker(request, env, next) {
  const response = withLongCache(request, await next());
  if (typeof HTMLRewriter === 'undefined') return response;
  if (request.method !== 'GET' || response.status !== 200) return response;
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;
  const pvuv = new URL(request.url).hostname === 'balatrocalc.com' ? PVUV_TAG : '';
  const tags = env.BEHAVIOR_TRACKING === 'off' ? '' : TRACKER_TAG + pvuv;
  const rewritten = new HTMLRewriter()
    .on('head', { element(element) { if (tags) element.append(tags, { html: true }); } })
    .transform(response);
  // Preserve the existing cache behavior for rewritten pages.
  const headers = new Headers(rewritten.headers);
  headers.set('Cache-Control', 'private, no-cache');
  return new Response(rewritten.body, { status: rewritten.status, statusText: rewritten.statusText, headers });
}

export async function onRequest(context) {
  const response = await handleRequest(context);
  // Keep preview deployments (<hash>.balatrocalc.pages.dev) out of the index. This wraps
  // the whole handler so previews still go through the admin check below.
  const { hostname } = new URL(context.request.url);
  if (!hostname.endsWith('.pages.dev') || hostname === PRODUCTION_ALIAS) return response;
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function handleRequest({ request, next, env, data }) {
  const url = new URL(request.url);
  if (url.hostname === 'www.balatrocalc.com' && (request.method === 'GET' || request.method === 'HEAD')) {
    url.hostname = 'balatrocalc.com';
    return Response.redirect(url.toString(), 301);
  }

  // Search engines (Bing in particular) index the Pages default domain despite the
  // canonical tag, so send it to the real domain.
  if (url.hostname === PRODUCTION_ALIAS && (request.method === 'GET' || request.method === 'HEAD') && !url.pathname.startsWith('/api/')) {
    url.hostname = 'balatrocalc.com';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }

  // Pages serves decoded asset paths. Authenticate the same normalized path,
  // otherwise /%61dmin/... can expose a protected static admin page.
  let path = url.pathname;
  try {
    for (let depth = 0; depth < 4; depth++) {
      const decoded = decodeURIComponent(path);
      if (decoded === path) break;
      path = decoded;
    }
    path = new URL(path.replace(/\\/g, '/').replace(/\/+/g, '/'), url.origin).pathname;
  } catch {
    return new Response('Invalid path', { status: 400, headers: { 'Cache-Control': 'private, no-store' } });
  }
  if (!path.startsWith('/admin') && !path.startsWith('/api/admin')) {
    // Keep the retired frame compatibility page inert, even on cached visits.
    if (path.startsWith('/api/') || path.startsWith('/adsterra-')) return next();
    return withBehaviorTracker(request, env, next);
  }

  const expectedPass = env.ADMIN_PASS || '';
  const auth = parseBasicAuth(request.headers.get('Authorization') || '');
  const allowedEmails = getAllowedAdminEmails(env);
  const requestedEmail = normalizeEmail(auth?.user);

  if (!expectedPass || !requestedEmail || auth?.pass !== expectedPass || !allowedEmails.has(requestedEmail)) {
    return new Response('Unauthorized', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Basic realm="Admin"', 'Cache-Control': 'private, no-store' }
    });
  }

  if (data) data.adminEmail = requestedEmail;
  const response = await next();
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  headers.set('Referrer-Policy', 'no-referrer');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
