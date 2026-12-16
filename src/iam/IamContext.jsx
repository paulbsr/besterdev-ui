import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { requestIamApi } from './IamApiClient';

const IamContext = createContext(null);

export const IamProvider = ({ children }) => {
  const {
    getAccessTokenSilently,
    isAuthenticated,
    isLoading: auth0Loading
  } = useAuth0();
  const [iamUser, setIamUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    if (auth0Loading) {
      return () => {
        active = false;
      };
    }

    if (!isAuthenticated) {
      setIamUser(null);
      setLoading(false);
      setError(null);
      return () => {
        active = false;
      };
    }

    const loadIamUser = async () => {
      setIamUser(null);
      setLoading(true);
      setError(null);

      try {
        const user = await requestIamApi(
          getAccessTokenSilently,
          '/api/v1/iam/me'
        );
        if (active) {
          setIamUser(user);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error
            ? requestError
            : new Error(String(requestError)));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadIamUser();

    return () => {
      active = false;
    };
  }, [auth0Loading, getAccessTokenSilently, isAuthenticated]);

  return (
    <IamContext.Provider value={{ iamUser, loading: auth0Loading || loading, error }}>
      {children}
    </IamContext.Provider>
  );
};

export const useIam = () => {
  const context = useContext(IamContext);
  if (!context) {
    throw new Error('useIam must be used within an IamProvider');
  }
  return context;
};
