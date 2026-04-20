import { useEffect } from 'react';
import { Snackbar, Alert, AlertTitle, Slide } from '@mui/material';
import { useRBAC } from '../../context/RBACContext';

function SlideTransition(props) {
  return <Slide {...props} direction="down" />;
}

export default function GlobalNotification() {
  const { state, dispatch } = useRBAC();
  const { successMessage, error } = state;

  const handleSuccessClose = () => {
    dispatch({ type: 'CLEAR_SUCCESS_MESSAGE' });
  };

  const handleErrorClose = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  return (
    <>
      <Snackbar
        open={!!successMessage}
        autoHideDuration={6000}
        onClose={handleSuccessClose}
        TransitionComponent={SlideTransition}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={handleSuccessClose}
          severity="success"
          variant="filled"
          sx={{
            minWidth: '400px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          }}
        >
          <AlertTitle sx={{ fontWeight: 700 }}>操作成功</AlertTitle>
          {successMessage}
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!error}
        autoHideDuration={5000}
        onClose={handleErrorClose}
        TransitionComponent={SlideTransition}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={handleErrorClose}
          severity="error"
          variant="filled"
          sx={{
            minWidth: '400px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          }}
        >
          <AlertTitle sx={{ fontWeight: 700 }}>操作失败</AlertTitle>
          {error}
        </Alert>
      </Snackbar>
    </>
  );
}
