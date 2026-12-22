/**
 * Converts API records (snake_case, UPPER_CASE statuses) into the camelCase
 * shapes and display status strings the UI components already use.
 * Mappers only rename and format — they never invent values. Missing data
 * stays null/empty so the UI can show an honest empty state.
 */
import { resolveFileUrl } from './client.js';
import { formatBudget } from '../../utils/formatters.js';
import {
  PROJECT_STATUS,
  CONTRACT_STATUS,
  PROPOSAL_STATUS,
  PAYMENT_STATUS,
  WITHDRAWAL_STATUS,
  REPORT_STATUS,
} from '../../constants/index.js';

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const label = (map, value) => (value && map[value]) || value || '';

const dateOnly = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const daysUntil = (iso) => {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
};

const durationLabel = (iso) => {
  const days = daysUntil(iso);
  if (days === null) return '';
  if (days < 0) return 'انتهى الموعد';
  if (days <= 1) return 'يوم واحد';
  if (days < 7) return `${days} أيام`;
  if (days < 14) return 'أسبوع';
  if (days <= 30) return `${Math.round(days / 7)} أسابيع`;
  return `${Math.round(days / 30)} شهر`;
};

export const mapFile = (f) => f && ({
  id: f.id,
  name: f.file_name,
  url: resolveFileUrl(f.file_url),
  rawUrl: f.file_url,
  type: f.file_type,
  sizeBytes: num(f.file_size),
  size: f.file_size ? `${(Number(f.file_size) / (1024 * 1024)).toFixed(2)} MB` : '',
  isPublic: f.visibility === 'public',
});

export const mapUser = (u) => u && ({
  ...u,
  id: u.id,
  fullName: u.full_name || u.fullName,
  email: u.email,
  role: u.role,
  avatar: resolveFileUrl(u.avatar_url || u.avatar),
  status: u.is_active === false ? 'suspended' : 'active',
  isActive: u.is_active !== false,
  // Trust mark granted by the admins (not email verification).
  isVerified: Boolean(u.is_verified ?? u.isVerified),
  // Paid featured-freelancer program (blue badge); the end date is only sent
  // to the freelancer themselves and to admins.
  isFeatured: Boolean(u.is_featured ?? u.isFeatured ?? (u.featured_until && new Date(u.featured_until) > new Date())),
  featuredUntil: u.featured_until || u.featuredUntil || null,
  // Why an inactive account is inactive: SELF, ADMIN or DELETED.
  deactivationType: u.deactivation_type || null,
  isDeleted: Boolean(u.deleted_at),
  createdAt: u.created_at || u.createdAt,
  lastLoginAt: u.last_login_at || u.lastLoginAt,
  hasPassword: u.has_password !== undefined ? u.has_password : (u.hasPassword !== undefined ? u.hasPassword : true),
  // Accounts from list endpoints (admin) don't carry the flag; treat as verified.
  emailVerified: u.email_verified !== false && u.emailVerified !== false,
  googleLinked: Boolean(u.google_linked || u.googleLinked),
  // Campaign emails (offers and tips); account emails are always sent.
  marketingEmails: u.marketing_emails !== false && u.marketingEmails !== false,
  googleId: u.google_id || u.googleId || null,
  provider: u.provider || u.auth_provider || u.authProvider || null,
  authProvider: u.auth_provider || u.authProvider || u.provider || null,
  isGoogle: Boolean(
    u.is_google ||
    u.isGoogle ||
    u.google_id ||
    u.googleId ||
    (u.provider && String(u.provider).toLowerCase() === 'google') ||
    (u.auth_provider && String(u.auth_provider).toLowerCase() === 'google') ||
    (u.authProvider && String(u.authProvider).toLowerCase() === 'google') ||
    ((u.google_linked || u.googleLinked) && (u.has_password === false || u.hasPassword === false))
  ),
  profileComplete: u.profile_complete !== undefined ? u.profile_complete : u.profileComplete,
  missingProfileFields: u.missing_profile_fields || u.missingProfileFields || [],
});

export const mapPortfolioItem = (p) => ({
  id: p.id,
  title: p.title,
  description: p.description || '',
  link: p.project_url || '',
  image: resolveFileUrl(p.image_url),
  imageId: p.image_id,
  createdAt: p.created_at,
});

const skillNames = (skills) => (skills || []).map((s) => (typeof s === 'string' ? s : s.name));

// Freelancer card/profile shape (merges user + profile).
export const mapFreelancer = (row, extra = {}) => {
  if (!row) return null;
  return {
    id: row.user_id || row.id,
    userId: row.user_id || row.id,
    fullName: row.full_name,
    photo: resolveFileUrl(row.avatar_url),
    isVerified: Boolean(row.is_verified),
    isFeatured: Boolean(row.is_featured),
    // Main specialty (platform category).
    categoryId: row.category_id || '',
    categoryName: row.category_name || '',
    title: row.title || '',
    bio: row.bio || '',
    location: row.location || '',
    availability: row.availability || 'available',
    hourlyRate: num(row.hourly_rate),
    languages: row.languages || [],
    experience: row.experience || '',
    skills: skillNames(row.skills || extra.skills),
    avgRating: num(row.rating) || 0,
    totalReviews: Number(row.review_count || 0),
    completedProjects: Number(row.completed_contracts ?? extra.completedProjects ?? 0),
    portfolio: (extra.portfolio || []).map(mapPortfolioItem),
    joinedAt: row.joined_at || extra.joinedAt,
  };
};

// GET /users/:id, /freelancers/:id, /clients/:id → { user, profile, ... }
export const mapPublicProfile = (data) => {
  if (!data) return null;
  const user = mapUser(data.user);
  if (data.user.role === 'freelancer') {
    return {
      user,
      profile: mapFreelancer(
        { ...(data.profile || {}), user_id: data.user.id, full_name: data.user.full_name, avatar_url: data.user.avatar_url, is_verified: data.user.is_verified, is_featured: data.user.is_featured },
        { skills: data.skills, portfolio: data.portfolio, completedProjects: data.stats?.completed_contracts, joinedAt: data.user.created_at }
      ),
    };
  }
  if (data.user.role === 'client') {
    const p = data.profile || {};
    return {
      user,
      profile: {
        userId: data.user.id,
        companyName: p.company_name || '',
        industry: p.industry || '',
        description: p.description || '',
        location: p.location || '',
        phone: p.phone || '',
        logo: resolveFileUrl(data.user.avatar_url),
        companyLogo: resolveFileUrl(data.user.avatar_url),
        contactInfo: { phone: p.phone || '', location: p.location || '' },
        avgRating: num(p.rating) || 0,
        totalReviews: Number(p.review_count || 0),
        completedProjects: Number(data.stats?.completed_contracts || 0),
        postedProjectsCount: Number(data.stats?.projects_posted || 0),
      },
    };
  }
  return { user, profile: null };
};

export const mapProject = (p) => p && ({
  id: p.id,
  title: p.title,
  description: p.description,
  categoryId: p.category_id,
  category: p.category_name || '',
  categoryName: p.category_name || '',
  budget: num(p.budget),
  // Upper end of a budget range; null for a fixed budget.
  budgetMax: num(p.budget_max),
  budgetLabel: formatBudget(p.budget, p.budget_max),
  customCategory: p.custom_category || '',
  deadline: dateOnly(p.deadline),
  deadlineAt: p.deadline,
  duration: durationLabel(p.deadline),
  daysLeft: daysUntil(p.deadline),
  deadlinePassed: Boolean(p.deadline) && new Date(p.deadline).getTime() <= Date.now(),
  status: label(PROJECT_STATUS, p.status),
  rawStatus: p.status,
  // Owner and admins only (the server strips these for anyone else).
  closeReason: p.close_reason || null,
  closeNote: p.close_note || '',
  closedAt: p.closed_at || null,
  // Status a closed project returns to when reopened (OPEN unless closed in moderation).
  reopenStatus: p.reopen_status || null,
  skills: skillNames(p.skills),
  attachments: (p.attachments || []).map(mapFile),
  clientId: p.client_id,
  clientName: p.client_name || '',
  clientAvatar: resolveFileUrl(p.client_avatar_url),
  proposalsCount: Number(p.proposals_count || 0),
  contractId: p.contract_id || null,
  contractStatus: label(CONTRACT_STATUS, p.contract_status),
  reviewNote: p.review_note || '',
  submittedAt: p.submitted_at || null,
  reviewedAt: p.reviewed_at || null,
  createdAt: p.created_at,
});

export const mapProposal = (p) => p && ({
  id: p.id,
  projectId: p.project_id,
  freelancerId: p.freelancer_id,
  bidAmount: num(p.bid_amount),
  deliveryTime: Number(p.delivery_days),
  coverLetter: p.cover_letter || '',
  status: label(PROPOSAL_STATUS, p.status),
  rawStatus: p.status,
  createdAt: p.created_at,
  updatedAt: p.updated_at,
  freelancerName: p.freelancer_name || '',
  freelancerPhoto: resolveFileUrl(p.freelancer_avatar_url),
  freelancerTitle: p.freelancer_title || '',
  freelancerRating: num(p.freelancer_rating) || 0,
  freelancerReviews: Number(p.freelancer_review_count || 0),
  freelancerIsFeatured: Boolean(p.freelancer_is_featured),
  projectTitle: p.project_title || '',
  projectStatus: label(PROJECT_STATUS, p.project_status),
  projectBudget: num(p.project_budget),
  projectBudgetMax: num(p.project_budget_max),
  projectBudgetLabel: formatBudget(p.project_budget, p.project_budget_max),
  projectDeadline: dateOnly(p.project_deadline),
  categoryName: p.category_name || '',
  clientId: p.client_id,
  contractId: p.contract_id || null,
  contractStatus: label(CONTRACT_STATUS, p.contract_status),
});

export const mapContract = (c) => {
  if (!c) return null;
  const start = c.started_at || c.created_at;
  let deliveryDate = '';
  if (c.delivery_days && start) {
    const d = new Date(start);
    d.setDate(d.getDate() + Number(c.delivery_days));
    deliveryDate = dateOnly(d.toISOString());
  }
  return {
    id: c.id,
    projectId: c.project_id,
    projectTitle: c.project_title || '',
    projectStatus: label(PROJECT_STATUS, c.project_status),
    clientId: c.client_id,
    freelancerId: c.freelancer_id,
    proposalId: c.proposal_id,
    agreedPrice: num(c.amount),
    deliveryDays: num(c.delivery_days),
    deliveryDate: c.started_at ? deliveryDate : '',
    status: label(CONTRACT_STATUS, c.status),
    rawStatus: c.status,
    createdAt: c.created_at,
    startedAt: c.started_at,
    completedAt: c.completed_at,
    cancelledAt: c.cancelled_at,
    platformFee: num(c.platform_fee),
    freelancerNet: num(c.freelancer_net),
    commissionPercent: num(c.commission_percent),
    clientName: c.client_name || '',
    clientAvatar: resolveFileUrl(c.client_avatar_url),
    clientCompany: c.client_company || '',
    freelancerName: c.freelancer_name || '',
    freelancerAvatar: resolveFileUrl(c.freelancer_avatar_url),
    freelancerTitle: c.freelancer_title || '',
    paymentStatus: label(PAYMENT_STATUS, c.payment_status),
    paymentRejectionReason: c.payment_rejection_reason || '',
    conversationId: c.conversation_id || null,
    deliverablesCount: Number(c.deliverables_count || 0),
  };
};

const DELIVERABLE_STATUS = { PENDING_REVIEW: 'Pending Review', REVISION_REQUESTED: 'Revision Requested', ACCEPTED: 'Accepted' };

export const mapDeliverable = (d) => ({
  id: d.id,
  contractId: d.contract_id,
  notes: d.message,
  status: label(DELIVERABLE_STATUS, d.status),
  revisionNotes: d.revision_message || '',
  files: (d.attachments || []).map(mapFile),
  submittedAt: d.created_at,
  reviewedAt: d.reviewed_at,
});

export const mapPayment = (p) => p && ({
  id: p.id,
  contractId: p.contract_id,
  clientId: p.client_id,
  amount: num(p.amount),
  contractAmount: num(p.contract_amount),
  method: p.payment_method,
  paymentMethod: p.payment_method,
  transactionId: p.transaction_reference,
  status: label(PAYMENT_STATUS, p.status),
  rawStatus: p.status,
  rejectionReason: p.admin_reason || '',
  createdAt: p.created_at,
  reviewedAt: p.reviewed_at,
  projectId: p.project_id,
  projectTitle: p.project_title || '',
  clientName: p.client_name || '',
  contractStatus: label(CONTRACT_STATUS, p.contract_status),
  proof: p.proof_file_id ? { id: p.proof_file_id, name: p.proof_file_name, url: resolveFileUrl(p.proof_file_url), rawUrl: p.proof_file_url } : null,
});

export const mapWithdrawal = (w) => w && ({
  id: w.id,
  freelancerId: w.freelancer_id,
  freelancerName: w.freelancer_name || '',
  amount: num(w.amount),
  method: w.payment_method,
  accountName: w.account_name,
  accountNumber: w.account_number,
  accountDetails: `${w.account_number} - ${w.account_name}`,
  status: label(WITHDRAWAL_STATUS, w.status),
  rawStatus: w.status,
  adminReason: w.admin_reason || '',
  paidAmount: num(w.paid_amount),
  transactionReference: w.transaction_reference || '',
  paidAt: w.paid_at,
  note: w.admin_note || '',
  proofFileId: w.payout_proof_file_id || null,
  // Freelancer's answer after the payout: null, 'RECEIVED' or 'NOT_RECEIVED'.
  receiptStatus: w.receipt_status || null,
  receiptNote: w.receipt_note || '',
  receiptRespondedAt: w.receipt_responded_at || null,
  conversationId: w.conversation_id || null,
  createdAt: w.created_at,
});

export const mapReview = (r) => ({
  id: r.id,
  contractId: r.contract_id,
  fromUserId: r.reviewer_id,
  toUserId: r.reviewee_id,
  rating: Number(r.rating),
  comment: r.comment || '',
  createdAt: r.created_at,
  reviewerName: r.reviewer_name || '',
  reviewerAvatar: resolveFileUrl(r.reviewer_avatar_url),
  reviewerRole: r.reviewer_role,
  projectTitle: r.project_title || '',
});

export const mapReport = (r) => ({
  id: r.id,
  targetType: r.target_type,
  targetId: r.target_id,
  targetTitle: r.target_title || '',
  contractId: r.target_type === 'contract' ? r.target_id : null,
  reporterId: r.reporter_id,
  reporterName: r.reporter_name || '',
  reportedUserId: r.reported_user_id,
  reportedUserName: r.reported_user_name || '',
  reportedUserRole: r.reported_user_role || '',
  reason: r.reason,
  description: r.description || '',
  desiredResolution: r.desired_resolution || '',
  status: label(REPORT_STATUS, r.status),
  rawStatus: r.status,
  resolutionNotes: r.resolution || '',
  action: r.action || '',
  createdAt: r.created_at,
  resolvedAt: r.resolved_at,
});

export const mapNotification = (n) => ({
  id: n.id,
  type: n.type || 'general',
  title: n.title,
  message: n.message,
  link: n.link || '',
  isRead: Boolean(n.is_read),
  createdAt: n.created_at,
});

export const mapMessage = (m) => ({
  id: m.id,
  conversationId: m.conversation_id,
  senderId: m.sender_id,
  body: m.message || '',
  text: m.message || '',
  isRead: Boolean(m.is_read),
  sentAt: m.created_at,
  createdAt: m.created_at,
  attachments: (m.attachments || []).map(mapFile),
  // 'text', 'withdrawal_proof' (payout notice) or 'withdrawal_receipt'.
  kind: m.kind || 'text',
  withdrawal: m.withdrawal
    ? {
      id: m.withdrawal.id,
      amount: num(m.withdrawal.paid_amount ?? m.withdrawal.amount),
      method: m.withdrawal.payout_method || m.withdrawal.payment_method || '',
      transactionReference: m.withdrawal.transaction_reference || '',
      rawStatus: m.withdrawal.status,
      receiptStatus: m.withdrawal.receipt_status || null,
      receiptNote: m.withdrawal.receipt_note || '',
    }
    : null,
});

export const mapConversation = (c) => ({
  id: c.id,
  // 'support' = chat with the platform administration.
  isSupport: c.kind === 'support',
  projectId: c.project_id,
  contractId: c.contract_id,
  projectTitle: c.project_title || '',
  contractStatus: label(CONTRACT_STATUS, c.contract_status),
  counterpartyId: c.other_id,
  // Users see the administration as one party, not the admin's own name.
  counterpartyName: c.kind === 'support' && c.other_role === 'admin' ? 'إدارة سوداوورك' : c.other_name || '',
  counterpartyAvatar: resolveFileUrl(c.other_avatar_url),
  counterpartyRole: c.other_role,
  counterpartyEmail: c.other_email || '',
  counterpartySubtitle: c.kind === 'support' && c.other_role === 'admin'
    ? 'فريق الدعم والمدفوعات'
    : c.other_role === 'freelancer' ? c.other_title || '' : c.other_company || '',
  lastMessage: c.last_message
    ? { id: c.last_message.id, body: c.last_message.message || '', senderId: c.last_message.sender_id, sentAt: c.last_message.created_at, kind: c.last_message.kind || 'text' }
    : null,
  unreadCount: Number(c.unread_count || 0),
  updatedAt: c.last_activity_at || c.updated_at,
});

export const mapCategory = (c) => ({
  id: c.id,
  name: c.name,
  description: c.description || '',
  isActive: c.is_active !== false,
  skillsCount: c.skills_count !== undefined ? Number(c.skills_count) : undefined,
  projectsCount: c.projects_count !== undefined ? Number(c.projects_count) : undefined,
});

// A client in the email-campaign audience.
export const mapAudienceClient = (c) => ({
  id: c.id,
  fullName: c.full_name || '',
  email: c.email || '',
  avatar: resolveFileUrl(c.avatar_url),
  createdAt: c.created_at,
  lastLoginAt: c.last_login_at,
  projectsCount: Number(c.projects_count || 0),
  lastProjectAt: c.last_project_at || null,
  isActive: c.is_active !== false,
  emailVerified: Boolean(c.email_verified_at),
  unsubscribed: Boolean(c.marketing_opt_out_at),
  canReceive: Boolean(c.can_receive),
});

// A freelancer in the email-campaign audience.
export const mapAudienceFreelancer = (f) => ({
  ...mapAudienceClient(f),
  title: f.title || '',
  isFeatured: Boolean(f.is_featured),
  featuredUntil: f.featured_until || null,
  proposalsCount: Number(f.proposals_count || 0),
  lastProposalAt: f.last_proposal_at || null,
});

// A bid in the featured freelancers' "other bids" view (no cover letters).
export const mapBid = (b) => ({
  id: b.id,
  freelancerId: b.freelancer_id,
  bidAmount: num(b.bid_amount),
  deliveryTime: Number(b.delivery_days),
  status: label(PROPOSAL_STATUS, b.status),
  rawStatus: b.status,
  createdAt: b.created_at,
  freelancerName: b.freelancer_name || '',
  freelancerPhoto: resolveFileUrl(b.freelancer_avatar_url),
  freelancerTitle: b.freelancer_title || '',
  freelancerRating: num(b.freelancer_rating) || 0,
  freelancerReviews: Number(b.freelancer_review_count || 0),
  isFeatured: Boolean(b.freelancer_is_featured),
  isMine: Boolean(b.is_mine),
});

// A featured-program plan. Users get SDG prices only; admins also get USD.
export const mapPlan = (p) => ({
  id: p.id,
  name: p.name,
  durationMonths: Number(p.duration_months),
  price: num(p.price),
  monthlyPrice: num(p.monthly_price),
  priceUsd: p.price_usd !== undefined ? num(p.price_usd) : null,
  benefits: p.benefits || [],
  isHighlighted: Boolean(p.is_highlighted),
  isActive: p.is_active !== false,
  sortOrder: Number(p.sort_order || 0),
  subscriptionsCount: Number(p.subscriptions_count || 0),
});

export const mapSubscription = (s) => s && ({
  id: s.id,
  freelancerId: s.freelancer_id,
  freelancerName: s.freelancer_name || '',
  freelancerEmail: s.freelancer_email || '',
  freelancerAvatar: resolveFileUrl(s.freelancer_avatar_url),
  freelancerFeaturedUntil: s.featured_until || null,
  planId: s.plan_id,
  planName: s.plan_name,
  durationMonths: Number(s.duration_months),
  amount: num(s.amount),
  priceUsd: s.price_usd !== undefined ? num(s.price_usd) : null,
  exchangeRate: s.exchange_rate !== undefined ? num(s.exchange_rate) : null,
  paymentMethod: s.payment_method || '',
  transactionReference: s.transaction_reference || '',
  proof: s.proof ? mapFile(s.proof) : null,
  status: s.status,
  reviewNote: s.review_note || '',
  reviewedByName: s.reviewed_by_name || '',
  reviewedAt: s.reviewed_at,
  startsAt: s.starts_at,
  endsAt: s.ends_at,
  createdAt: s.created_at,
});

// Admin view of a client ↔ freelancer conversation.
export const mapMonitoredConversation = (c) => {
  const person = (p) => p && ({ id: p.id, fullName: p.full_name || '', role: p.role, avatar: resolveFileUrl(p.avatar_url), email: p.email || '' });
  return {
    id: c.id,
    participant1: person(c.participant1),
    participant2: person(c.participant2),
    projectId: c.project_id || null,
    projectTitle: c.project_title || '',
    messagesCount: Number(c.messages_count || 0),
    lastMessage: c.last_message?.message || '',
    lastSenderId: c.last_message?.sender_id || null,
    contractStatus: c.contract_status || null,
    lastActivityAt: c.last_activity_at || c.updated_at,
    createdAt: c.created_at,
  };
};

export const mapCampaign = (c) => c && ({
  id: c.id,
  subject: c.subject || '',
  message: c.message || '',
  ctaLabel: c.cta_label || '',
  ctaUrl: c.cta_url || '',
  audienceRole: c.audience_role || 'client',
  audience: c.audience || {},
  status: c.status,
  statusReason: c.status_reason || '',
  total: Number(c.total_recipients || 0),
  sent: Number(c.sent_count || 0),
  failed: Number(c.failed_count || 0),
  skipped: Number(c.skipped_count || 0),
  createdByName: c.created_by_name || '',
  createdAt: c.created_at,
  startedAt: c.started_at,
  finishedAt: c.finished_at,
  problems: (c.problems || []).map((p) => ({ id: p.id, email: p.email, name: p.full_name || '', status: p.status, error: p.error || '' })),
});

export const mapPage = (page, mapper) => ({
  items: (page?.data || []).map(mapper),
  total: Number(page?.total || 0),
  page: Number(page?.page || 1),
  limit: Number(page?.limit || 10),
  totalPages: Number(page?.totalPages || 1),
});
