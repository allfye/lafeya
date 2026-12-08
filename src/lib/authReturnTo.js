// Shared by the auth pages (Login, Register, AuthCallback, and route guards).
// Keep redirect validation in one place — it is security-sensitive and easy to drift.

function sanitizeSameOriginPath(raw) {
    if (!raw) return null;
    try {
        const url = new URL(raw, window.location.origin);
        if (url.origin !== window.location.origin) return null;
        for (const p of ['access_token', 'clear_access_token', 'app_id', 'app_base_url', 'functions_version', 'from_url']) {
            url.searchParams.delete(p);
        }
        const path = url.pathname + url.search;
        if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return null;
        return path;
    } catch {
        return null;
    }
}

export function getExplicitReturnTo() {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('returnTo');
    return sanitizeSameOriginPath(raw);
}

// Resolve ?returnTo= to a safe same-origin path, else "/".
export function safeReturnTo() {
    return getExplicitReturnTo() || '/';
}
