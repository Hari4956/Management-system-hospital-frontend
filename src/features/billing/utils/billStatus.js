export const BILL_STATUS_VARIANTS = {
  Completed: 'success',
  Draft: 'default',
  'Partially Returned': 'warning',
  Returned: 'info',
  Cancelled: 'danger',
};

export const PAYMENT_STATUS_VARIANTS = {
  Paid: 'success',
  'Partially Paid': 'warning',
  Pending: 'danger',
  Refunded: 'info',
};

export const billStatusVariant = (status) => BILL_STATUS_VARIANTS[status] || 'default';
export const paymentStatusVariant = (status) => PAYMENT_STATUS_VARIANTS[status] || 'default';

export const isBillCancelled = (bill) => bill?.status === 'Cancelled';

export const canPayBill = (bill) =>
  !!bill && !isBillCancelled(bill) && !['Paid', 'Refunded'].includes(bill.paymentStatus) && Number(bill.balanceAmount) > 0;

export const canReturnBill = (bill) => !!bill && !isBillCancelled(bill) && bill.status !== 'Returned';

export const canCancelBill = (bill) => !!bill && !isBillCancelled(bill) && bill.status !== 'Returned';
