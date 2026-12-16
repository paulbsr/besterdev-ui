import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import Auth0ProviderWithNavigate from './Auth0ProviderWithNavigate';
import ProtectedRoute from './ProtectedRoute';
import { useIam } from './IamContext';

let redirectCallback;
let providerAuthorizationParams;

jest.mock('@auth0/auth0-react', () => ({
    Auth0Provider: ({ children, onRedirectCallback, authorizationParams }) => {
        redirectCallback = onRedirectCallback;
        providerAuthorizationParams = authorizationParams;
        return children;
    },
    useAuth0: jest.fn()
}));

jest.mock('./IamContext', () => ({
    useIam: jest.fn()
}));

const Calendar = () => {
    const location = useLocation();
    return <div>Calendar {location.search}</div>;
};

const renderApp = (path) => render(
    <MemoryRouter initialEntries={[path]}>
        <Auth0ProviderWithNavigate>
            <Routes>
                <Route path="/" element={<Navigate to="/home" replace />} />
                <Route path="/home" element={<div>Home</div>} />
                <Route
                    path="/calendar"
                    element={<ProtectedRoute requiredPermission="CALENDAR_ACCESS"><Calendar /></ProtectedRoute>}
                />
            </Routes>
        </Auth0ProviderWithNavigate>
    </MemoryRouter>
);

beforeEach(() => {
    useIam.mockReturnValue({
        iamUser: {
            approvalStatus: 'APPROVED',
            enabled: true,
            permissions: ['CALENDAR_ACCESS']
        },
        loading: false,
        error: null
    });
});

test('requests access tokens for the configured SPA API audience', () => {
    const previousAudience = process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
    process.env.REACT_APP_AUTH0_SPA_AUDIENCE = 'https://api.bester.ie';
    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: true });

    try {
        renderApp('/home');
        expect(providerAuthorizationParams.audience).toBe('https://api.bester.ie');
    } finally {
        if (previousAudience === undefined) {
            delete process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
        } else {
            process.env.REACT_APP_AUTH0_SPA_AUDIENCE = previousAudience;
        }
    }
});

test('returns to the requested calendar URL after Auth0 authorization', async () => {
    const loginWithRedirect = jest.fn();
    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: false, loginWithRedirect });
    const firstRender = renderApp('/calendar?view=month');

    await waitFor(() => expect(loginWithRedirect).toHaveBeenCalledTimes(1));
    const { appState } = loginWithRedirect.mock.calls[0][0];
    firstRender.unmount();

    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: true, loginWithRedirect });
    renderApp('/');
    expect(screen.getByText('Home')).toBeInTheDocument();

    act(() => redirectCallback(appState));
    expect(screen.getByText('Calendar ?view=month')).toBeInTheDocument();
});

test('denies calendar access when the user lacks CALENDAR_ACCESS', () => {
    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: true });
    useIam.mockReturnValue({
        iamUser: {
            approvalStatus: 'APPROVED',
            enabled: true,
            permissions: []
        },
        loading: false,
        error: null
    });

    renderApp('/calendar');

    expect(screen.getByRole('alert')).toHaveTextContent(
        'You do not have permission to view this page.'
    );
    expect(screen.queryByText(/^Calendar/)).not.toBeInTheDocument();
});

test.each([
    ['PENDING', false],
    ['APPROVED', false]
])('denies calendar access when approvalStatus=%s and enabled=%s', (approvalStatus, enabled) => {
    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: true });
    useIam.mockReturnValue({
        iamUser: {
            approvalStatus,
            enabled,
            permissions: ['CALENDAR_ACCESS']
        },
        loading: false,
        error: null
    });

    renderApp('/calendar');

    expect(screen.getByRole('status')).toHaveTextContent(
        'Your account is not approved for access.'
    );
    expect(screen.queryByText(/^Calendar/)).not.toBeInTheDocument();
});

test('does not render calendar while IAM permissions are loading', () => {
    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: true });
    useIam.mockReturnValue({ iamUser: null, loading: true, error: null });

    renderApp('/calendar');

    expect(screen.getByText('Checking account permissions...')).toBeInTheDocument();
    expect(screen.queryByText(/^Calendar/)).not.toBeInTheDocument();
});

test('surfaces errors when IAM permissions cannot be loaded', () => {
    useAuth0.mockReturnValue({ isLoading: false, isAuthenticated: true });
    useIam.mockReturnValue({
        iamUser: null,
        loading: false,
        error: new Error('IAM service unavailable')
    });

    renderApp('/calendar');

    expect(screen.getByRole('alert')).toHaveTextContent(
        'Unable to verify account permissions: IAM service unavailable'
    );
    expect(screen.queryByText(/^Calendar/)).not.toBeInTheDocument();
});
