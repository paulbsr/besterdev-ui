
import React from 'react';
import { useAuth0 } from '@auth0/auth0-react';

const LogoutButton = () => {
    const { isAuthenticated, logout } = useAuth0();

    if (!isAuthenticated) {
        return null;
    }

    return (
        <button
            onClick={() =>
                logout({
                    logoutParams: {
                        returnTo: window.location.origin
                    }
                })
            }
        >
            Logout
        </button>
    );
};

export default LogoutButton;
