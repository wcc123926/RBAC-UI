export const HIGH_RISK_PERMISSIONS = ['delete', 'manage users', 'manage roles'];

export const isHighRiskPermission = (permissionName) => {
  return HIGH_RISK_PERMISSIONS.includes(permissionName.toLowerCase());
};

export const getPermissionChanges = (originalPermissions, newPermissions) => {
  const originalSet = new Set(originalPermissions);
  const newSet = new Set(newPermissions);

  const added = Array.from(newSet).filter((p) => !originalSet.has(p));
  const removed = Array.from(originalSet).filter((p) => !newSet.has(p));

  const addedHighRisk = added.filter(isHighRiskPermission);
  const removedHighRisk = removed.filter(isHighRiskPermission);

  return {
    added,
    removed,
    addedHighRisk,
    removedHighRisk,
    hasHighRiskChanges: addedHighRisk.length > 0 || removedHighRisk.length > 0,
    hasChanges: added.length > 0 || removed.length > 0,
  };
};

export const formatPermissionChangeSummary = (changes) => {
  const { added, removed, addedHighRisk, removedHighRisk } = changes;
  const parts = [];

  if (added.length > 0) {
    parts.push(`新增 ${added.length} 个权限${addedHighRisk.length > 0 ? `（含 ${addedHighRisk.length} 个高风险权限）` : ''}`);
  }
  if (removed.length > 0) {
    parts.push(`移除 ${removed.length} 个权限${removedHighRisk.length > 0 ? `（含 ${removedHighRisk.length} 个高风险权限）` : ''}`);
  }

  return parts.join('，') || '无权限变更';
};
