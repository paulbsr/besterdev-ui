import React, { useCallback, useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import BannerLight from '../banners/BannerLight';
import BannerWhite from '../banners/BannerWhite';
import GradientLine from '../gradientlines/GradientLine';
import GradientLineThin from '../gradientlines/GradientLineThin';
import BreakingNews from '../breakingnews/BreakingNews';
import CyclopediaTicker from '../cyclopedia/CyclopediaTicker';
import CombinedCreateFP from '../quicks/CombinedCreateFP';
import ToastComponent from '../ToastComponent';
import { requestIamApi } from '../iam/IamApiClient';
import '../HomePage.css';
import './IamManagementPage.css';

const getUserLabel = (user) => user.displayName || user.email || `User ${user.id}`;

export default function IamManagementPage() {
  const { getAccessTokenSilently } = useAuth0();
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  const loadManagementData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuccess('');

    try {
      const [loadedUsers, loadedPermissions] = await Promise.all([
        requestIamApi(getAccessTokenSilently, '/api/v1/iam/users'),
        requestIamApi(getAccessTokenSilently, '/api/v1/iam/permissions')
      ]);
      setUsers(loadedUsers);
      setPermissions(loadedPermissions);
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : String(requestError));
    } finally {
      setLoading(false);
    }
  }, [getAccessTokenSilently]);

  useEffect(() => {
    loadManagementData();
  }, [loadManagementData]);

  const updateUser = (userId, changes) => {
    setUsers((currentUsers) => currentUsers.map((user) => (
      user.id === userId ? { ...user, ...changes } : user
    )));
    setSuccess('');
  };

  const togglePermission = (user, permissionCode) => {
    const assigned = new Set(user.permissions);
    if (assigned.has(permissionCode)) {
      assigned.delete(permissionCode);
    } else {
      assigned.add(permissionCode);
    }
    updateUser(user.id, { permissions: Array.from(assigned) });
  };

  const saveUser = async (user) => {
    setSavingUserId(user.id);
    setError(null);
    setSuccess('');

    try {
      const savedUser = await requestIamApi(
        getAccessTokenSilently,
        `/api/v1/iam/users/${user.id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            approvalStatus: user.approvalStatus,
            enabled: user.enabled,
            permissions: user.permissions
          })
        }
      );
      setUsers((currentUsers) => currentUsers.map((currentUser) => (
        currentUser.id === savedUser.id ? savedUser : currentUser
      )));
      setSuccess(`Saved changes for ${getUserLabel(savedUser)}.`);
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : String(requestError));
    } finally {
      setSavingUserId(null);
    }
  };

  return (
    <div className="home-route" data-theme="dark">
      <BannerWhite />
      <GradientLine />
      <BannerLight />
      <GradientLineThin />
      <BreakingNews />
      <GradientLineThin />
      <CyclopediaTicker />
      <GradientLineThin />
      <CombinedCreateFP className="home-quick-adds" />
      <main className="home-page iam-management-page">
        <section className="home-dashboard">
          <header className="iam-management-heading">
            <p className="home-eyebrow">ACCESS CONTROL</p>
            <h1>IAM management</h1>
            <p>Approve accounts, enable access, and assign application permissions.</p>
          </header>

          {error && <div className="iam-management-message error" role="alert">{error}</div>}
          {success && <div className="iam-management-message success" role="status">{success}</div>}
          {loading ? (
            <p role="status">Loading IAM users...</p>
          ) : (
            <div className="iam-management-table-wrap">
              <table className="iam-management-table">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Approval</th>
                    <th scope="col">Enabled</th>
                    <th scope="col">Permissions</th>
                    <th scope="col"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const userLabel = getUserLabel(user);
                    return (
                      <tr key={user.id}>
                        <th scope="row">
                          <span>{userLabel}</span>
                          {user.email && <small>{user.email}</small>}
                        </th>
                        <td>
                          <select
                            aria-label={`Approval status for ${userLabel}`}
                            value={user.approvalStatus}
                            onChange={(event) => updateUser(user.id, {
                              approvalStatus: event.target.value
                            })}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="APPROVED">Approved</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Enabled for ${userLabel}`}
                            checked={user.enabled}
                            onChange={(event) => updateUser(user.id, {
                              enabled: event.target.checked
                            })}
                          />
                        </td>
                        <td>
                          <div className="iam-management-permissions">
                            {permissions.map((permission) => (
                              <label key={permission.permissionCode}>
                                <input
                                  type="checkbox"
                                  aria-label={`${permission.permissionCode} for ${userLabel}`}
                                  checked={user.permissions.includes(permission.permissionCode)}
                                  onChange={() => togglePermission(user, permission.permissionCode)}
                                />
                                <span>{permission.permissionCode}</span>
                              </label>
                            ))}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="iam-management-save"
                            aria-label={`Save changes for ${userLabel}`}
                            disabled={savingUserId !== null}
                            onClick={() => saveUser(user)}
                          >
                            {savingUserId === user.id ? 'Saving...' : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {users.length === 0 && !error && (
                    <tr>
                      <td colSpan="5">No IAM users found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      <ToastComponent />
    </div>
  );
}
