import { useAuth0 } from '@auth0/auth0-react';
import { useIam } from './IamContext';
import { hasIamPermission } from './permissions';

export default function useRecordEditPermission() {
  const { isAuthenticated } = useAuth0();
  const { iamUser, loading, error } = useIam();
  return isAuthenticated && !loading && !error &&
    hasIamPermission(iamUser, 'RECORDS_EDIT_DELETE');
}
