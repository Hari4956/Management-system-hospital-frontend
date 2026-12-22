import toast from 'react-hot-toast';

export const showToast = {
  success: (message, options = {}) => {
    toast.success(message, {
      duration: 3500,
      position: 'top-right',
      style: {
        borderRadius: '8px',
        background: '#0f172a',
        color: '#fff',
        border: '1px solid #1e293b',
      },
      ...options,
    });
  },
  error: (message, options = {}) => {
    toast.error(message || 'Something went wrong', {
      duration: 4000,
      position: 'top-right',
      style: {
        borderRadius: '8px',
        background: '#0f172a',
        color: '#fff',
        border: '1px solid #1e293b',
      },
      ...options,
    });
  },
  info: (message, options = {}) => {
    toast(message, {
      duration: 3500,
      position: 'top-right',
      icon: 'ℹ️',
      style: {
        borderRadius: '8px',
        background: '#0f172a',
        color: '#fff',
        border: '1px solid #1e293b',
      },
      ...options,
    });
  },
  warning: (message, options = {}) => {
    toast(message, {
      duration: 3500,
      position: 'top-right',
      icon: '⚠️',
      style: {
        borderRadius: '8px',
        background: '#0f172a',
        color: '#fff',
        border: '1px solid #1e293b',
      },
      ...options,
    });
  },
};
