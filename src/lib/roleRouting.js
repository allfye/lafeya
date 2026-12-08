export function isOwnerRole(role) {
    return role === 'owner';
}

export function isAdminOrOwnerRole(role) {
    return role === 'admin' || role === 'owner';
}

export function isStaffOrAdminRole(role) {
    return role === 'admin' || role === 'staff' || role === 'owner';
}

export function getRoleLabel(role) {
    if (role === 'owner') return 'Owner';
    if (role === 'admin') return 'Admin';
    if (role === 'staff') return 'Pegawai';
    return 'Customer';
}

export function getDefaultRouteForRole(role) {
    if (role === 'owner') return '/owner';
    if (role === 'admin' || role === 'staff') return '/admin';
    return '/';
}

export function canAccessPath(role, path) {
    if (!path || !path.startsWith('/')) return false;
    const cleanPath = path.split('?')[0].split('#')[0];

    if (cleanPath === '/owner' || cleanPath.startsWith('/owner/')) {
        return isOwnerRole(role);
    }
    if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
        return isStaffOrAdminRole(role);
    }
    return true;
}

export function resolvePostLoginRedirect(role, explicitReturnTo) {
    const defaultRoute = getDefaultRouteForRole(role);

    if (
        !explicitReturnTo ||
        explicitReturnTo === '/' ||
        explicitReturnTo === '/login' ||
        explicitReturnTo === '/register' ||
        explicitReturnTo === '/auth/callback'
    ) {
        return defaultRoute;
    }

    if (canAccessPath(role, explicitReturnTo)) {
        return explicitReturnTo;
    }

    return defaultRoute;
}
