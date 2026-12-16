export const isIamUserActive = (iamUser) =>
  iamUser?.approvalStatus === 'APPROVED' && iamUser.enabled === true;

export const hasIamPermission = (iamUser, permissionCode) =>
  isIamUserActive(iamUser) &&
  Array.isArray(iamUser.permissions) &&
  iamUser.permissions.includes(permissionCode);
