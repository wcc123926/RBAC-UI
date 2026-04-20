import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControl,
  FormLabel,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Box,
  Chip,
  Alert,
  AlertTitle,
  Typography,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Warning as WarningIcon,
  Check as CheckIcon,
  Info as InfoIcon,
  Security as SecurityIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useRBAC } from '../../context/RBACContext';
import { api } from '../../services/api';
import {
  isHighRiskPermission,
  getPermissionChanges,
  formatPermissionChangeSummary,
} from '../../utils/permissionUtils';
import { getPermissionIcon } from '../../utils/iconMapping';

const PermissionChangeChip = ({ permission, type }) => {
  const IconComponent = getPermissionIcon(permission);
  const isHighRisk = isHighRiskPermission(permission);

  return (
    <Chip
      icon={<IconComponent sx={{ fontSize: 14 }} />}
      label={permission}
      size="small"
      sx={{
        m: 0.5,
        backgroundColor: type === 'added'
          ? isHighRisk ? 'error.light' : 'success.light'
          : isHighRisk ? 'error.light' : 'warning.light',
        color: type === 'added'
          ? isHighRisk ? 'error.contrastText' : 'success.contrastText'
          : isHighRisk ? 'error.contrastText' : 'warning.contrastText',
        fontWeight: isHighRisk ? 700 : 500,
        border: isHighRisk ? '2px solid' : 'none',
        borderColor: isHighRisk ? 'error.dark' : 'transparent',
      }}
    />
  );
};

const ConfirmationDialog = ({
  open,
  onClose,
  onConfirm,
  roleName,
  changes,
  isHighRiskOperation,
}) => {
  if (!changes) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {isHighRiskOperation ? <WarningIcon color="error" /> : <InfoIcon color="primary" />}
          <Typography variant="h6" component="span">
            确认修改角色权限
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        {isHighRiskOperation && (
          <Alert severity="error" sx={{ mb: 2, mt: 1 }}>
            <AlertTitle>高风险操作警告</AlertTitle>
            您正在修改包含高风险权限的角色配置。此操作可能影响系统安全和其他用户的访问权限。
          </Alert>
        )}

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
            角色：{roleName}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {formatPermissionChangeSummary(changes)}
          </Typography>
        </Box>

        {changes.added.length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AddIcon color="success" sx={{ fontSize: 18 }} />
              新增权限 ({changes.added.length})
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
              {changes.added.map((p) => (
                <PermissionChangeChip key={p} permission={p} type="added" />
              ))}
            </Box>
          </Box>
        )}

        {changes.removed.length > 0 && (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <RemoveIcon color="warning" sx={{ fontSize: 18 }} />
              移除权限 ({changes.removed.length})
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
              {changes.removed.map((p) => (
                <PermissionChangeChip key={p} permission={p} type="removed" />
              ))}
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose}>取消</Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          color={isHighRiskOperation ? 'error' : 'primary'}
          startIcon={<CheckIcon />}
        >
          {isHighRiskOperation ? '确认高风险操作' : '确认修改'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default function RoleFormModal({ open, onClose, role, permissions }) {
  const { dispatch } = useRBAC();
  const [formData, setFormData] = useState({
    name: '',
    permissions: [],
  });
  const [originalPermissions, setOriginalPermissions] = useState([]);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (role) {
      setFormData(role);
      setOriginalPermissions([...role.permissions]);
    } else {
      setFormData({
        name: '',
        permissions: [],
      });
      setOriginalPermissions([]);
    }
  }, [role]);

  const changes = useMemo(() => {
    if (!role) return null;
    return getPermissionChanges(originalPermissions, formData.permissions);
  }, [originalPermissions, formData.permissions, role]);

  const hasHighRiskChanges = changes?.hasHighRiskChanges || false;
  const hasChanges = changes?.hasChanges || false;

  const handlePermissionChange = (permission) => {
    const newPermissions = formData.permissions.includes(permission)
      ? formData.permissions.filter((p) => p !== permission)
      : [...formData.permissions, permission];
    setFormData({ ...formData, permissions: newPermissions });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (role && hasChanges) {
      setShowConfirmation(true);
    } else {
      performSubmit();
    }
  };

  const performSubmit = async () => {
    setIsSubmitting(true);
    try {
      if (role) {
        const updatedRole = await api.updateRole({ ...formData, id: role.id });
        dispatch({ type: 'UPDATE_ROLE', payload: updatedRole });
        dispatch({
          type: 'SET_RECENTLY_MODIFIED_ROLE',
          payload: { roleId: role.id, time: Date.now() },
        });
        dispatch({
          type: 'SET_SUCCESS_MESSAGE',
          payload: `角色 "${formData.name}" 权限更新成功！${hasChanges ? formatPermissionChangeSummary(changes) : ''}`,
        });
      } else {
        const newRole = await api.createRole(formData);
        dispatch({ type: 'ADD_ROLE', payload: newRole });
        dispatch({
          type: 'SET_SUCCESS_MESSAGE',
          payload: `角色 "${formData.name}" 创建成功！`,
        });
      }
      setShowConfirmation(false);
      onClose();
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirm = () => {
    performSubmit();
  };

  const handleCancelConfirmation = () => {
    setShowConfirmation(false);
  };

  const renderPermissionCheckbox = (permission) => {
    const isHighRisk = isHighRiskPermission(permission.name);
    const wasOriginallySelected = originalPermissions.includes(permission.name);
    const isCurrentlySelected = formData.permissions.includes(permission.name);
    const isChanged = wasOriginallySelected !== isCurrentlySelected;

    return (
      <Box
        key={permission.id}
        sx={{
          p: 1,
          borderRadius: 1,
          mb: 0.5,
          backgroundColor: isChanged
            ? isCurrentlySelected
              ? 'success.light'
              : 'warning.light'
            : 'transparent',
          transition: 'background-color 0.3s ease',
          border: isHighRisk ? '1px solid' : 'none',
          borderColor: isHighRisk ? 'error.main' : 'transparent',
        }}
      >
        <FormControlLabel
          control={
            <Checkbox
              checked={isCurrentlySelected}
              onChange={() => handlePermissionChange(permission.name)}
              sx={{
                '&.Mui-checked': {
                  color: isHighRisk ? 'error.main' : 'primary.main',
                },
              }}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {isHighRisk && (
                  <Tooltip title="高风险权限 - 需谨慎操作">
                    <SecurityIcon color="error" sx={{ fontSize: 16 }} />
                  </Tooltip>
                )}
                <Typography
                  sx={{
                    fontWeight: isHighRisk ? 700 : 400,
                    color: isHighRisk ? 'error.main' : 'text.primary',
                  }}
                >
                  {permission.name}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                - {permission.description}
              </Typography>
              {isChanged && (
                <Chip
                  label={isCurrentlySelected ? '新增' : '移除'}
                  size="small"
                  color={isCurrentlySelected ? 'success' : 'warning'}
                  variant="outlined"
                  sx={{ ml: 1 }}
                />
              )}
            </Box>
          }
        />
      </Box>
    );
  };

  return (
    <>
      <Dialog open={open && !showConfirmation} onClose={onClose} maxWidth="md" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {role ? <EditIcon /> : <AddIcon />}
              <Typography variant="h6">{role ? '编辑角色' : '添加角色'}</Typography>
            </Box>
          </DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              label="角色名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              margin="normal"
              required
            />

            {role && hasChanges && (
              <Alert severity="info" sx={{ mt: 2, mb: 2 }}>
                <AlertTitle>权限变更摘要</AlertTitle>
                {formatPermissionChangeSummary(changes)}
                {changes.added.length > 0 && (
                  <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ mr: 1 }}>新增：</Typography>
                    {changes.added.map((p) => (
                      <PermissionChangeChip key={p} permission={p} type="added" />
                    ))}
                  </Box>
                )}
                {changes.removed.length > 0 && (
                  <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ mr: 1 }}>移除：</Typography>
                    {changes.removed.map((p) => (
                      <PermissionChangeChip key={p} permission={p} type="removed" />
                    ))}
                  </Box>
                )}
              </Alert>
            )}

            {role && hasHighRiskChanges && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                <AlertTitle>高风险权限变更警告</AlertTitle>
                您正在修改高风险权限配置。请仔细检查以下变更：
                <List dense>
                  {changes.addedHighRisk.map((p) => (
                    <ListItem key={p}>
                      <ListItemIcon>
                        <AddIcon color="error" />
                      </ListItemIcon>
                      <ListItemText primary={`新增高风险权限: ${p}`} />
                    </ListItem>
                  ))}
                  {changes.removedHighRisk.map((p) => (
                    <ListItem key={p}>
                      <ListItemIcon>
                        <RemoveIcon color="error" />
                      </ListItemIcon>
                      <ListItemText primary={`移除高风险权限: ${p}`} />
                    </ListItem>
                  ))}
                </List>
              </Alert>
            )}

            <FormControl component="fieldset" sx={{ mt: 2 }} fullWidth>
              <FormLabel component="legend" sx={{ mb: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <SecurityIcon sx={{ fontSize: 18 }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    权限配置
                  </Typography>
                  <Chip
                    label={`已选 ${formData.permissions.length} 项`}
                    size="small"
                    variant="outlined"
                    sx={{ ml: 1 }}
                  />
                </Box>
              </FormLabel>
              <Divider sx={{ mb: 2 }} />
              <FormGroup>
                {permissions.map((permission) => renderPermissionCheckbox(permission))}
              </FormGroup>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={onClose} disabled={isSubmitting}>
              取消
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting || !formData.name}
              color={hasHighRiskChanges ? 'error' : 'primary'}
            >
              {isSubmitting ? '提交中...' : role ? '更新角色' : '创建角色'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {role && (
        <ConfirmationDialog
          open={showConfirmation}
          onClose={handleCancelConfirmation}
          onConfirm={handleConfirm}
          roleName={formData.name || role.name}
          changes={changes}
          isHighRiskOperation={hasHighRiskChanges}
        />
      )}
    </>
  );
}
