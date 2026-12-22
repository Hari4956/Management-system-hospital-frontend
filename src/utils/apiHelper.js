/**
 * Standard API error message extractor
 */
export const getErrorMessage = (error, defaultMsg = 'An unexpected error occurred') => {
  if (!error) return defaultMsg;

  if (typeof error === 'string') return error;

  if (error.response) {
    const data = error.response.data;
    if (data && data.message) return data.message;
    if (data && data.error) return data.error;
    if (error.response.statusText) return error.response.statusText;
  }

  if (error.message) return error.message;

  return defaultMsg;
};
