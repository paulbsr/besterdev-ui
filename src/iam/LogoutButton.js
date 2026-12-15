
import React from 'react';
import { useAuth0 } from '@auth0/auth0-react';

const LogoutButton = ({ color = '#D5441C' }) => {
    const { isAuthenticated, logout } = useAuth0();

    if (!isAuthenticated) {
        return null;
    }

    return (
        <button
            type="button"
            onClick={() =>
                logout({
                    logoutParams: {
                        returnTo: window.location.origin
                    }
                })
            }
            style={{
                background: 'none',
                border: 'none',
                padding: 0,
                marginLeft: '15px',
                color,
                fontFamily: 'Segoe UI',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline'
            }}
        >
            logout
        </button>
    );
};

export default LogoutButton;
