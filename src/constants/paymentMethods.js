/**
 * Ways to send money to the platform. Mirrors PAYMENT_METHODS in the backend
 * (src/modules/payments/payment-methods.js). The admins choose which are
 * accepted right now (payment_instructions.methods); forms offer only those,
 * and the server refuses any other.
 */
export const PAYMENT_METHOD_OPTIONS = Object.freeze([
  { id: 'Bankak', name: 'بنكك', hint: 'تطبيق بنك الخرطوم' },
  { id: 'Bank Transfer', name: 'تحويل بنكي', hint: 'من أي بنك سوداني' },
  { id: 'Zain Cash', name: 'زين كاش', hint: 'محفظة زين' },
  { id: 'MTN Cash', name: 'MTN كاش', hint: 'محفظة MTN' },
]);

// Accepted until the admins choose otherwise (same default as the server).
export const DEFAULT_ACCEPTED_METHODS = Object.freeze(['Bankak']);

// The options to offer, in display order.
export const acceptedPaymentMethods = (settings) => {
  const ids = settings?.payment_instructions?.methods;
  const accepted = Array.isArray(ids) && ids.length ? ids : DEFAULT_ACCEPTED_METHODS;
  const options = PAYMENT_METHOD_OPTIONS.filter((m) => accepted.includes(m.id));
  return options.length ? options : PAYMENT_METHOD_OPTIONS.filter((m) => DEFAULT_ACCEPTED_METHODS.includes(m.id));
};

// The user's choice if it is still accepted, otherwise the first accepted one.
export const effectiveMethod = (chosen, options) =>
  (options.some((m) => m.id === chosen) ? chosen : options[0]?.id);
