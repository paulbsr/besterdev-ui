
import React, { useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
    const {
        isAuthenticated,
        isLoading,
        loginWithRedirect,
        error
    } = useAuth0();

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

    return children;
};

export default ProtectedRoute;
