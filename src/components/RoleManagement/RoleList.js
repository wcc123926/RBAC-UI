import { useState, useEffect } from 'react';
import {
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  CircularProgress,
  Box,
  Divider,
  useTheme,
  ListItemIcon,
  Chip,
  Tooltip,
  Typography,
  Collapse,
  Fade,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Security as SecurityIcon,
  Update as UpdateIcon,
  CheckCircle as SuccessIcon,
} from '@mui/icons-material';
import ActionButton from '../Common/ActionButton';
import { getPermissionIcon, getRoleIcon } from '../../utils/iconMapping';
import { isHighRiskPermission } from '../../utils/permissionUtils';
import { useRBAC } from '../../context/RBACContext';

const PermissionChip = ({ permission }) => {
  const theme = useTheme();
  const IconComponent = getPermissionIcon(permission);
  const isHighRisk = isHighRiskPermission(permission);

  return (
    <Box
      sx={{
        px: 1.5,
        py: 0.5,
        borderRadius: 12,
        fontSize: '0.75rem',
        fontWeight: isHighRisk ? 700 : 500,
        backgroundColor: isHighRisk
          ? theme.palette.mode === 'dark'
            ? 'rgba(244, 67, 54, 0.2)'
            : 'rgba(244, 67, 54, 0.1)'
          : theme.palette.mode === 'dark'
          ? 'rgba(0, 0, 0, 0.2)'
          : 'rgba(0, 0, 0, 0.08)',
        color: isHighRisk
          ? theme.palette.error.main
          : theme.palette.text.secondary,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        margin: '0 4px 4px 0',
        border: isHighRisk ? '1px solid' : 'none',
        borderColor: isHighRisk ? theme.palette.error.main : 'transparent',
      }}
    >
      <IconComponent sx={{ fontSize: 14 }} />
      {permission}
    </Box>
  );
};

const ModifiedIndicator = () => {
  const theme = useTheme();
  return (
    <Fade in timeout={500}>
      <Chip
        icon={<SuccessIcon sx={{ fontSize: 14 }} />}
        label="已更新"
        size="small"
        color="success"
        variant="outlined"
        sx={{
          animation: 'pulse 1.5s ease-in-out infinite',
          '@keyframes pulse': {
            '0%': { opacity: 1 },
            '50%': { opacity: 0.6 },
            '100%': { opacity: 1 },
          },
        }}
      />
    </Fade>
  );
};

export default function RoleList({ roles, onEdit, onDelete, loading }) {
  const theme = useTheme();
  const { state, dispatch } = useRBAC();
  const { recentlyModifiedRoleId, lastModificationTime } = state;
  const [highlightedRoleId, setHighlightedRoleId] = useState(null);

  useEffect(() => {
    if (recentlyModifiedRoleId) {
      setHighlightedRoleId(recentlyModifiedRoleId);

      const timeout = setTimeout(() => {
        setHighlightedRoleId(null);
        dispatch({ type: 'CLEAR_RECENTLY_MODIFIED_ROLE' });
      }, 8000);

      return () => clearTimeout(timeout);
    }
  }, [recentlyModifiedRoleId, lastModificationTime, dispatch]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <List>
      {roles.map((role, index) => {
        const IconComponent = getRoleIcon(role.name);
        const isHighlighted = highlightedRoleId === role.id;
        const hasHighRiskPermissions = role.permissions.some(isHighRiskPermission);

        return (
          <Box key={role.id}>
            <ListItem
              sx={{
                '&:hover': {
                  backgroundColor: theme.palette.mode === 'dark'
                    ? 'rgba(255,255,255,0.05)'
                    : 'rgba(0,0,0,0.02)',
                },
                py: 2,
                backgroundColor: isHighlighted
                  ? theme.palette.mode === 'dark'
                    ? 'rgba(76, 175, 80, 0.15)'
                    : 'rgba(76, 175, 80, 0.08)'
                  : 'transparent',
                borderLeft: isHighlighted
                  ? `4px solid ${theme.palette.success.main}`
                  : '4px solid transparent',
                transition: 'all 0.3s ease',
              }}
            >
              <ListItemIcon
                sx={{
                  color: theme.palette.mode === 'dark'
                    ? theme.palette.primary.light
                    : theme.palette.primary.main,
                  minWidth: 40,
                }}
              >
                <Box sx={{ position: 'relative' }}>
                  <IconComponent sx={{ fontSize: 20 }} />
                  {isHighlighted && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -4,
                        right: -4,
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: theme.palette.success.main,
                        animation: 'ripple 1.2s infinite',
                        '@keyframes ripple': {
                          '0%': {
                            transform: 'scale(.8)',
                            opacity: 1,
                          },
                          '100%': {
                            transform: 'scale(2.4)',
                            opacity: 0,
                          },
                        },
                      }}
                    />
                  )}
                </Box>
              </ListItemIcon>
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                      variant="body1"
                      sx={{
                        fontWeight: 500,
                        color: 'text.primary',
                      }}
                    >
                      {role.name}
                    </Typography>
                    {hasHighRiskPermissions && (
                      <Tooltip title="包含高风险权限">
                        <SecurityIcon
                          color="error"
                          sx={{ fontSize: 16 }}
                        />
                      </Tooltip>
                    )}
                    {isHighlighted && <ModifiedIndicator />}
                  </Box>
                }
                secondary={
                  <Box sx={{ mt: 1 }}>
                    {role.permissions.length > 0 ? (
                      role.permissions.map((permission) => (
                        <PermissionChip key={permission} permission={permission} />
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary" fontStyle="italic">
                        暂无权限配置
                      </Typography>
                    )}
                  </Box>
                }
              />
              <ListItemSecondaryAction>
                <ActionButton
                  icon={<EditIcon />}
                  onClick={() => onEdit(role)}
                  tooltip="编辑角色权限"
                />
                <ActionButton
                  icon={<DeleteIcon />}
                  onClick={() => onDelete(role.id)}
                  tooltip="删除角色"
                />
              </ListItemSecondaryAction>
            </ListItem>
            {index < roles.length - 1 && <Divider />}
          </Box>
        );
      })}
    </List>
  );
}
