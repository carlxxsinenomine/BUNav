import { useState } from 'react';

export function useSnackbar() {
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarVariant, setSnackbarVariant] = useState('info');

  const showSnackbar = (message, variant = 'info', duration = 4000) => {
    setSnackbarMessage(message);
    setSnackbarVariant(variant);
    setSnackbarOpen(true);
    if (duration > 0) {
      window.clearTimeout(window.__snackTimer)
      window.__snackTimer = window.setTimeout(() => setSnackbarOpen(false), duration);
    }
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
    window.clearTimeout(window.__snackTimer)
  };

  return {
    snackbarOpen,
    snackbarMessage,
    snackbarVariant,
    showSnackbar,
    handleSnackbarClose
  };
}
