// Mirrors PROJECT_STATUS in the backend (src/modules/projects/projects.constants.js).
// New projects start in PENDING_REVIEW and are published (OPEN) once an admin approves them.
export const PROJECT_STATUS = Object.freeze({
  PENDING_REVIEW: 'Pending Review',
  REJECTED: 'Rejected',
  OPEN: 'Open',
  // Closed by its owner before hiring: off the marketplace, proposals kept, can be reopened.
  CLOSED: 'Closed',
  AWAITING_PAYMENT: 'Awaiting Payment',
  IN_PROGRESS: 'In Progress',
  SUBMITTED: 'Submitted',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
});

// Display statuses in which the owner can still edit, delete or close the project.
export const CLIENT_MANAGEABLE_PROJECT_STATUSES = Object.freeze([
  PROJECT_STATUS.PENDING_REVIEW,
  PROJECT_STATUS.REJECTED,
  PROJECT_STATUS.OPEN,
]);

// Before hiring: a project with no proposals can be deleted in these.
export const PRE_HIRE_PROJECT_STATUSES = Object.freeze([...CLIENT_MANAGEABLE_PROJECT_STATUSES, PROJECT_STATUS.CLOSED]);

// One wording for every screen that shows a project's status.
export const PROJECT_STATUS_LABELS = Object.freeze({
  [PROJECT_STATUS.PENDING_REVIEW]: 'بانتظار موافقة الإدارة',
  [PROJECT_STATUS.REJECTED]: 'مرفوض - يحتاج تعديل',
  [PROJECT_STATUS.OPEN]: 'مفتوح للتقديم',
  [PROJECT_STATUS.CLOSED]: 'مغلق - لا يستقبل عروضاً',
  [PROJECT_STATUS.AWAITING_PAYMENT]: 'بانتظار الدفع',
  [PROJECT_STATUS.IN_PROGRESS]: 'قيد التنفيذ',
  [PROJECT_STATUS.SUBMITTED]: 'تم التسليم',
  [PROJECT_STATUS.COMPLETED]: 'مكتمل',
  [PROJECT_STATUS.CANCELLED]: 'ملغي',
});

// Why a client closes a project (mirrors CLOSE_REASONS in the backend).
export const CLOSE_REASONS = Object.freeze([
  { id: 'HIRED_OUTSIDE', label: 'وجدت مستقلاً خارج المنصة' },
  { id: 'NO_LONGER_NEEDED', label: 'لم أعد بحاجة إلى هذا المشروع' },
  { id: 'REQUIREMENTS_CHANGED', label: 'تغيّرت متطلبات المشروع' },
  { id: 'ENOUGH_PROPOSALS', label: 'تلقيت عروضاً كافية' },
  { id: 'OTHER', label: 'سبب آخر' },
]);
