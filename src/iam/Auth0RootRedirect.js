import React from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Navigate, useLocation } from 'react-router-dom';

const Auth0RootRedirect = () => {
    const { isLoading, error } = useAuth0();
    const { search } = useLocation();
    const params = new URLSearchParams(search);
    const isCallback = params.get('state') &&
        (params.get('code') || params.get('connect_code') || params.get('error'));

    if (isCallback && isLoading) {
        return <div>Checking authentication...</div>;
    }

    if (isCallback && error) {
        return <div>Authentication error: {error.message}</div>;
    }

    return <Navigate to="/home" replace />;
};

export default Auth0RootRedirect;
