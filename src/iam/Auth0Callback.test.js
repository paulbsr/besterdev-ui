import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';

const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
const { Auth0Provider } = require('@auth0/auth0-react');
const Auth0RootRedirect = require('./Auth0RootRedirect').default;

test('preserves the Auth0 callback until the SDK returns to the calendar', async () => {
    window.history.replaceState({}, '', '/?code=auth-code&state=auth-state');
    const client = {
        handleRedirectCallback: jest.fn().mockResolvedValue({
            appState: { targetUrl: '/calendar' },
            response_type: 'code'
        }),
        checkSession: jest.fn().mockResolvedValue(undefined),
        getUser: jest.fn().mockResolvedValue({ sub: 'user' })
    };

    const Provider = ({ children }) => {
        const navigate = useNavigate();
        return (
            <Auth0Provider client={client} onRedirectCallback={(state) => navigate(state.targetUrl, { replace: true })}>
                {children}
            </Auth0Provider>
        );
    };

    render(
        <BrowserRouter>
            <Provider>
                <Routes>
                    <Route path="/" element={<Auth0RootRedirect />} />
                    <Route path="/home" element={<div>Home</div>} />
                    <Route path="/calendar" element={<div>Calendar</div>} />
                </Routes>
            </Provider>
        </BrowserRouter>
    );

    expect(await screen.findByText('Calendar')).toBeInTheDocument();
    expect(client.handleRedirectCallback).toHaveBeenCalledTimes(1);
    expect(client.checkSession).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe('/calendar');
});

test('still redirects a normal root visit to home while Auth0 is loading', async () => {
    window.history.replaceState({}, '', '/');
    const client = {
        checkSession: jest.fn().mockReturnValue(new Promise(() => {}))
    };

    render(
        <BrowserRouter>
            <Auth0Provider client={client}>
                <Routes>
                    <Route path="/" element={<Auth0RootRedirect />} />
                    <Route path="/home" element={<div>Home</div>} />
                </Routes>
            </Auth0Provider>
        </BrowserRouter>
    );

    expect(await screen.findByText('Home')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/home');
});
