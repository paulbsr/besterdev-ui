import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import Auth0ProviderWithNavigate from './Auth0ProviderWithNavigate';
import ProtectedRoute from './ProtectedRoute';

let redirectCallback;

jest.mock('@auth0/auth0-react', () => ({
    Auth0Provider: ({ children, onRedirectCallback }) => {
        redirectCallback = onRedirectCallback;
        return children;
    },
    useAuth0: jest.fn()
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
                <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
            </Routes>
        </Auth0ProviderWithNavigate>
    </MemoryRouter>
);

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
