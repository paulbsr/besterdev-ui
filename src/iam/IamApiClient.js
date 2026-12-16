const getApiBaseUrl = () => process.env.REACT_APP_API_BASE_URL ||
  (process.env.NODE_ENV === 'development'
    ? 'http://localhost:8000'
    : 'https://besterdev-api-13a0246c9cf2.herokuapp.com');

export const requestIamApi = async (getAccessTokenSilently, path, options = {}) => {
  const audience = process.env.REACT_APP_AUTH0_SPA_AUDIENCE;
  if (!audience) {
    throw new Error('REACT_APP_AUTH0_SPA_AUDIENCE is not configured.');
  }

  const accessToken = await getAccessTokenSilently({
    authorizationParams: { audience }
  });
  const headers = {
    ...options.headers,
    Authorization: `Bearer ${accessToken}`
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    throw new Error(`IAM request failed with status ${response.status}.`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};
