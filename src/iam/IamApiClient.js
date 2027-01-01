import { recordApiResult } from '../consolelogs/ConsoleCapture';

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
  const { diagnostics = false, baseUrl = getApiBaseUrl(), responseType = 'json', ...fetchOptions } = options;
  const headers = {
    ...fetchOptions.headers,
    Authorization: `Bearer ${accessToken}`
  };

  if (fetchOptions.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const startedAt = Date.now();
  const diagnosticRequest = { url: path, method: fetchOptions.method || 'GET' };
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...fetchOptions,
      headers
    });
  } catch (error) {
    if (diagnostics) recordApiResult(diagnosticRequest, undefined, Date.now() - startedAt);
    throw error;
  }
  if (diagnostics) recordApiResult(diagnosticRequest, response.status, Date.now() - startedAt);

  if (!response.ok) {
    throw new Error(`IAM request failed with status ${response.status}.`);
  }

  if (response.status === 204) {
    return null;
  }

  return responseType === 'blob' ? response.blob() : response.json();
};
