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
      try { window.clearTimeout(window.__snackTimer); } catch (e) { }
      window.__snackTimer = window.setTimeout(() => setSnackbarOpen(false), duration);
    }
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
    try { window.clearTimeout(window.__snackTimer); } catch (e) { }
  };

  return {
    snackbarOpen,
    snackbarMessage,
    snackbarVariant,
    showSnackbar,
    handleSnackbarClose
  };
}
