
import React, { useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useLocation } from 'react-router-dom';
import { useIam } from './IamContext';
import { hasIamPermission, isIamUserActive } from './permissions';

const ProtectedRoute = ({ children, requiredPermission }) => {
    const {
        isAuthenticated,
        isLoading,
        loginWithRedirect,
        error
    } = useAuth0();
    const {
        iamUser,
        loading: iamLoading,
        error: iamError
    } = useIam();

    const location = useLocation();

    useEffect(() => {
        if (!isLoading && !isAuthenticated && !error) {
            loginWithRedirect({
                appState: {
                    targetUrl: location.pathname + location.search
                }
            });
        }
    }, [
        isLoading,
        isAuthenticated,
        error,
        loginWithRedirect,
        location.pathname,
        location.search
    ]);

    if (isLoading) {
        return <div>Checking authentication...</div>;
    }

    if (error) {
        return (
            <div>
                Authentication error: {error.message}
            </div>
        );
    }

    if (!isAuthenticated) {
        return <div>Redirecting to login...</div>;
    }

    if (iamLoading) {
        return <div>Checking account permissions...</div>;
    }

    if (iamError) {
        return (
            <div role="alert">
                Unable to verify account permissions: {iamError.message}
            </div>
        );
    }

    if (!iamUser) {
        return <div role="alert">Unable to load your application profile.</div>;
    }

    if (!isIamUserActive(iamUser)) {
        return <div role="status">Your account is not approved for access.</div>;
    }

    if (requiredPermission && !hasIamPermission(iamUser, requiredPermission)) {
        return <div role="alert">You do not have permission to view this page.</div>;
    }

    return children;
};

export default ProtectedRoute;
