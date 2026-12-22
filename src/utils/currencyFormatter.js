/**
 * Currency formatting helpers
 */
export const formatCurrency = (amount = 0, currency = 'USD', locale = 'en-US') => {
  const numericAmount = typeof amount === 'number' ? amount : parseFloat(amount) || 0;

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch (error) {
    return `${currency} ${numericAmount.toFixed(2)}`;
  }
};

export const formatINR = (amount = 0) => {
  return formatCurrency(amount, 'INR', 'en-IN');
};
