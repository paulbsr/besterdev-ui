import axios from 'axios';
import { getAccessToken } from './OAuth2TokenService';
import { recordApiResult } from '../consolelogs/ConsoleCapture';

const OAuth2APIClient = axios.create({
  baseURL: 'https://besterdev-api-13a0246c9cf2.herokuapp.com'
});

OAuth2APIClient.interceptors.request.use(async (config) => {
  const caller = config.caller || 'unknown';

  const token = await getAccessToken(caller);
  config.headers.Authorization = `Bearer ${token}`;
  config.diagnosticsStartedAt = Date.now();

  return config;
});

OAuth2APIClient.interceptors.response.use(
  (response) => {
    recordApiResult(response.config, response.status, Date.now() - response.config.diagnosticsStartedAt);
    return response;
  },
  (error) => {
    if (error.config && error.config.diagnosticsStartedAt != null) {
      recordApiResult(error.config, error.response?.status, Date.now() - error.config.diagnosticsStartedAt);
    }
    return Promise.reject(error);
  }
);

export default OAuth2APIClient;