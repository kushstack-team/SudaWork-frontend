import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import './ProjectDetails.css';
import DashboardNavbar from '../../components/DashboardNavbar/DashboardNavbar';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/auth';
import { api } from '../../services/api';
import { usePlatform } from '../../context/platform';
import { FEATURES } from '../../constants/features';
import ErrorState from '../../components/common/ErrorState/ErrorState';
import ReportModal from '../../components/ReportModal/ReportModal';
import { FiFlag } from 'react-icons/fi';
import { calculateFreelancerNet, calculatePlatformFee } from '../../utils/finance';
import ConfirmModal from '../../components/common/ConfirmModal/ConfirmModal';
import defaultAvatar from '../../assets/default-avatar.svg';
import FeaturedBadge from '../../components/FeaturedBadge/FeaturedBadge';
import BidsPanel from './BidsPanel';
import {
  FiClock,
  FiTag,
  FiCheckCircle,
  FiXCircle,
  FiMessageSquare,
  FiFileText,
  FiPaperclip,
  FiBriefcase,
  FiAlertCircle,
  FiX,
  FiSend,
  FiTrash2,
  FiInfo,
  FiEdit2,
  FiEdit3
} from 'react-icons/fi';
import useLoader from '../../hooks/useLoader';
import { PROJECT_STATUS, CLIENT_MANAGEABLE_PROJECT_STATUSES, PROJECT_STATUS_LABELS } from '../../constants/projectStatuses';
import { DetailsSkeleton } from '../../components/common/Skeleton/Skeleton';
import RatingBadge from '../../components/RatingBadge/RatingBadge';
import MoneyInput from '../../components/FormControls/MoneyInput';
import { toDigits } from '../../utils/numbers';

const statusLabel = (status) => PROJECT_STATUS_LABELS[status] || status;

const ProjectDetails = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const { isFeatureAvailable, commissionPercent, minProjectBudget } = usePlatform();
  const featuredProgram = isFeatureAvailable(FEATURES.FEATURED_PROGRAM);
  const canSubmitProposals = isFeatureAvailable(FEATURES.PROPOSALS);
  // Clients can talk to a bidder before deciding.
  const canMessage = isFeatureAvailable(FEATURES.MESSAGING);

  const [project, setProject] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [bidsOpen, setBidsOpen] = useState(false);

  // Proposal modal state
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);
  const [bidAmount, setBidAmount] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('7');
  // Set while the freelancer edits their pending proposal (same form).
  const [editingProposalId, setEditingProposalId] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'تأكيد',
    cancelText: 'إلغاء',
    type: 'warning',
    onConfirm: null
  });

  const loadData = async () => {
    try {
      const proj = await api.projects.get(id);
      setProject(proj);
      setLoadError(null);

      // The owner sees every proposal; a freelancer only their own.
      if (user?.id && user.id === proj.clientId) {
        setProposals(await api.projects.proposals(proj.id));
      } else if (user?.role === 'freelancer') {
        const mine = await api.proposals.mine();
        setProposals(mine.filter((p) => p.projectId === proj.id));
      } else {
        setProposals([]);
      }
    } catch (err) {
      if (err.isNotFound) setProject(null);
      else setLoadError(err);
    } finally {
      setLoading(false);
    }
  };

  useLoader(loadData, [id, user?.id], Boolean(id));

  const isClientOwner = user?.id === project?.clientId;

  // Accept a proposal
  const handleAcceptProposal = (proposal) => {
    setConfirmModal({
      isOpen: true,
      title: 'قبول عرض العمل',
      message: `هل أنت متأكد من قبول عرض المستقل بقيمة ${Number(proposal.bidAmount).toLocaleString()} ج.س وإنشاء عقد العمل؟ سيتم استبعاد بقية العروض، ويبدأ العقد بعد تأكيد الإدارة لدفعتك.`,
      confirmText: 'نعم، اقبل العرض',
      cancelText: 'إلغاء',
      type: 'success',
      onConfirm: () => performAcceptProposal(proposal)
    });
  };

  const performAcceptProposal = async (proposal) => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }));
    setProcessingId(proposal.id);
    setActionError('');
    try {
      // One server-side transaction: accept, reject the rest, create the contract.
      const { contract } = await api.proposals.accept(proposal.id);
      setActionSuccess('تم قبول العرض وإنشاء عقد العمل بنجاح! جاري التوجيه إلى صفحة العقد لإرسال الدفعة...');
      setTimeout(() => {
        navigate(`/contracts/${contract.id}`);
      }, 1200);
    } catch (err) {
      setActionError(err.message);
      loadData();
    } finally {
      setProcessingId(null);
    }
  };

  // Reject a proposal
  const handleRejectProposal = (proposalId) => {
    setConfirmModal({
      isOpen: true,
      title: 'استبعاد العرض',
      message: 'هل تريد استبعاد هذا العرض؟',
      confirmText: 'استبعاد',
      cancelText: 'إلغاء',
      type: 'warning',
      onConfirm: () => performRejectProposal(proposalId)
    });
  };

  const performRejectProposal = async (proposalId) => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }));
    setProcessingId(proposalId);
    setActionError('');
    try {
      await api.proposals.reject(proposalId);
      setActionSuccess('تم رفض العرض.');
      setTimeout(() => setActionSuccess(''), 3000);
      loadData();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  // Open Proposal Modal
  const handleOpenProposalModal = () => {
    if (!isAuthenticated) {
      navigate(`/login?role=freelancer&redirect=/projects/${project?.id || id}`);
      return;
    }
    setEditingProposalId(null);
    setBidAmount(project?.budget ? String(Math.round(project.budget)) : '');
    setDeliveryTime('7');
    setCoverLetter('');
    setProposalError('');
    setIsProposalModalOpen(true);
  };

  const handleOpenEditProposal = (proposal) => {
    setEditingProposalId(proposal.id);
    setBidAmount(String(Math.round(Number(proposal.bidAmount) || 0)));
    setDeliveryTime(String(proposal.deliveryTime || ''));
    setCoverLetter(proposal.coverLetter || '');
    setProposalError('');
    setIsProposalModalOpen(true);
  };

  // Other freelancers' bids: featured members see them; everyone else is shown the plans.
  const handleViewBids = () => {
    if (user?.isFeatured) setBidsOpen(true);
    else navigate('/featured?from=bids');
  };

  // Submit Proposal
  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    setProposalError('');

    const numBid = Number(bidAmount);
    const numDays = Number(deliveryTime);

    if (!numBid || numBid <= 0) {
      setProposalError('يرجى إدخال قيمة عرض صالحة بالجنيه السوداني');
      return;
    }
    if (minProjectBudget && numBid < minProjectBudget) {
      setProposalError(`أقل قيمة مسموح بها للعرض في المنصة هي ${minProjectBudget.toLocaleString('en-US')} ج.س`);
      return;
    }
    if (!numDays || numDays < 1 || numDays > 365) {
      setProposalError('يرجى تحديد مدة تسليم صالحة بين يوم و365 يوماً');
      return;
    }
    if (!coverLetter.trim() || coverLetter.trim().length < 20) {
      setProposalError('يرجى كتابة رسالة عرض واضحة ومفصلة لا تقل عن 20 حرفاً');
      return;
    }

    setSubmittingProposal(true);
    try {
      const terms = { bidAmount: numBid, deliveryDays: numDays, coverLetter: coverLetter.trim() };
      if (editingProposalId) await api.proposals.update(editingProposalId, terms);
      else await api.proposals.submit(project.id, terms);
      setIsProposalModalOpen(false);
      setActionSuccess(editingProposalId
        ? 'تم تحديث عرضك، وأُبلغ صاحب المشروع بالتعديل.'
        : 'تم إرسال عرضك بنجاح إلى صاحب المشروع!');
      setEditingProposalId(null);
      setTimeout(() => setActionSuccess(''), 4000);
      loadData();
    } catch (err) {
      setProposalError(err.message || 'حدث خطأ أثناء إرسال العرض، يرجى المحاولة ثانية');
    } finally {
      setSubmittingProposal(false);
    }
  };

  // Withdraw Proposal
  const handleWithdrawProposal = (proposalId) => {
    setConfirmModal({
      isOpen: true,
      title: 'سحب العرض',
      message: 'هل أنت متأكد من رغبتك في سحب هذا العرض؟ لا يمكن التراجع عن هذا الإجراء.',
      confirmText: 'سحب العرض',
      cancelText: 'إلغاء',
      type: 'danger',
      onConfirm: () => performWithdrawProposal(proposalId)
    });
  };

  const performWithdrawProposal = async (proposalId) => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }));
    setWithdrawingId(proposalId);
    setActionError('');
    try {
      await api.proposals.withdraw(proposalId);
      setActionSuccess('تم سحب عرضك بنجاح. يمكنك تقديم عرض جديد ما دام المشروع مفتوحاً.');
      setTimeout(() => setActionSuccess(''), 4000);
      loadData();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setWithdrawingId(null);
    }
  };

  if (loading) {
    return (
      <div className="project-details-page" dir="rtl">
        {isAuthenticated ? <DashboardNavbar /> : <Navbar />}
        <main className="project-details-main">
          <div className="project-details-container">
            <DetailsSkeleton label="جارٍ تحميل تفاصيل المشروع..." />
          </div>
        </main>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="project-not-found" dir="rtl">
        {isAuthenticated ? <DashboardNavbar /> : <Navbar />}
        <main className="not-found-main">
          <ErrorState
            title="تعذر تحميل المشروع"
            error={loadError}
            onRetry={() => {
              setLoading(true);
              loadData();
            }}
          />
        </main>
        <Footer />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="project-not-found" dir="rtl">
        {isAuthenticated ? <DashboardNavbar /> : <Navbar />}
        <main className="not-found-main">
          <h2>المشروع غير موجود</h2>
          <p>عذراً، لم يتم العثور على المشروع المطلوب أو تم حذفه.</p>
          <Link to="/projects" className="back-btn">العودة لتصفح المشاريع</Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Mirrors the server rule: an open project stops taking bids once its deadline passes.
  const { deadlinePassed } = project;
  const acceptingProposals = project.status === 'Open' && !deadlinePassed;

  const existingFreelancerProposal = proposals.find((p) => p.freelancerId === user?.id && p.status !== 'Withdrawn');

  const openAttachment = async (att) => {
    setActionError('');
    try {
      await api.uploads.open(att);
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <div className="project-details-page" dir="rtl">
      {isAuthenticated ? <DashboardNavbar /> : <Navbar />}

      <main className="project-details-main">
        <div className="project-details-container">

          {/* Breadcrumb Navigation */}
          <div className="project-breadcrumb">
            <Link to="/projects" className="breadcrumb-link">المشاريع</Link>
            <span className="breadcrumb-sep">/</span>
            <span className="breadcrumb-current">{project.title}</span>
            {isAuthenticated && !isClientOwner && user?.role !== 'admin' && isFeatureAvailable(FEATURES.DISPUTES) && (
              <button
                type="button"
                className="report-link-btn"
                style={{ marginInlineStart: 'auto' }}
                onClick={() => setReportOpen(true)}
                disabled={reportSent}
              >
                <FiFlag />
                <span>{reportSent ? 'تم إرسال البلاغ' : 'الإبلاغ عن المشروع'}</span>
              </button>
            )}
          </div>
          <ReportModal
            isOpen={reportOpen}
            targetType="project"
            targetId={project.id}
            targetLabel={project.title}
            onClose={() => setReportOpen(false)}
            onReported={() => setReportSent(true)}
          />

          {actionSuccess && (
            <div className="action-success-banner" role="alert">
              <FiCheckCircle className="banner-icon" />
              <span>{actionSuccess}</span>
            </div>
          )}
          {actionError && (
            <div className="modal-error-alert" role="alert">
              <FiAlertCircle />
              <span>{actionError}</span>
            </div>
          )}

          {/* Moderation state: only the owner, admins and existing bidders can see an unpublished project. */}
          {project.status === PROJECT_STATUS.PENDING_REVIEW && (
            <div className="modal-error-alert" role="status" style={{ backgroundColor: '#fff7ed', color: '#9a3412', borderColor: '#fed7aa' }}>
              <FiInfo />
              <span>هذا المشروع بانتظار موافقة الإدارة ولن يظهر في سوق المشاريع أو يستقبل عروضاً قبل الموافقة عليه.</span>
            </div>
          )}
          {project.status === PROJECT_STATUS.REJECTED && (
            <div className="modal-error-alert" role="status">
              <FiAlertCircle />
              <span>
                لم تتم الموافقة على نشر هذا المشروع{project.reviewNote ? `: ${project.reviewNote}` : '.'}
                {isClientOwner && ' عدّل المشروع لإعادة إرساله للمراجعة.'}
              </span>
            </div>
          )}

          {project.status === PROJECT_STATUS.CLOSED && (
            <div className="modal-error-alert" role="status" style={{ backgroundColor: '#f8fafc', color: '#334155', borderColor: '#cbd5e1' }}>
              <FiInfo />
              <span>
                {isClientOwner
                  ? 'أغلقت هذا المشروع، فلا يظهر في سوق المشاريع ولا يستقبل عروضاً جديدة. العروض والمحادثات محفوظة: يمكنك قبول أحد العروض أدناه، أو إعادة فتح المشروع من صفحة "إدارة مشاريعي".'
                  : 'أغلق صاحب المشروع هذا المشروع ولم يعد يستقبل عروضاً جديدة. عرضك ومحادثاتك محفوظة، وقد يعيد فتحه أو يختار من العروض المقدمة.'}
              </span>
            </div>
          )}

          {/* Main Hero Card */}
          <div className="project-main-card">
            <div className="project-card-header">
              <div>
                <span className="project-cat-pill">
                  <FiTag className="pill-icon" />
                  <span>{project.categoryName || 'عام'}</span>
                </span>
                <h1 className="project-title">{project.title}</h1>
                {isClientOwner && CLIENT_MANAGEABLE_PROJECT_STATUSES.includes(project.status) && (
                  <Link
                    to={`/projects/${project.id}/edit`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 14px',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      textDecoration: 'none',
                      marginTop: '8px',
                    }}
                  >
                    <FiEdit2 />
                    <span>تعديل المشروع</span>
                  </Link>
                )}
              </div>

              <div className="budget-box">
                <span className="budget-label">الميزانية المقدرة</span>
                <span className="budget-amount">{project.budgetLabel}</span>
              </div>
            </div>

            {/* Quick Meta */}
            <div className="project-meta-strip">
              <span className="meta-strip-item">
                <FiClock className="meta-icon" />
                <span>موعد التسليم: {project.deadline}</span>
              </span>
              <span className="meta-strip-item">
                <FiFileText className="meta-icon" />
                <span>تاريخ النشر: {new Date(project.createdAt).toLocaleDateString('ar-EG')}</span>
              </span>
              <span className="meta-strip-item">
                <FiBriefcase className="meta-icon" />
                <span>الحالة: {statusLabel(project.status)}</span>
              </span>
            </div>

            {/* Description Body */}
            <div className="project-body-section">
              <h3 className="section-title">تفاصيل المشروع</h3>
              <p className="project-desc-content">{project.description}</p>
            </div>

            {/* Skills */}
            {project.skills && project.skills.length > 0 && (
              <div className="project-skills-section">
                <h3 className="section-title">المهارات والخبرات المطلوبة</h3>
                <div className="skills-tags-list">
                  {project.skills.map((s) => (
                    <span key={s} className="skill-chip">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Attachments */}
            {project.attachments && project.attachments.length > 0 && (
              <div className="project-attachments-section">
                <h3 className="section-title">المرفقات</h3>
                <div className="attachments-grid">
                  {project.attachments.map((att) => (
                    <button
                      key={att.id}
                      type="button"
                      className="attachment-chip"
                      onClick={() => (isAuthenticated ? openAttachment(att) : navigate(`/login?redirect=/projects/${project.id}`))}
                      title={isAuthenticated ? 'فتح المرفق' : 'سجّل الدخول لعرض المرفقات'}
                    >
                      <FiPaperclip className="paperclip-icon" />
                      <span>{att.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Freelancer Action Area */}
            {!isClientOwner && (
              <div className="freelancer-proposal-cta-box">
                {!isAuthenticated ? (
                  <div className="submit-prompt">
                    <h4>هل أنت مستقل ومستعد لتنفيذ هذا المشروع؟</h4>
                    <p>سجل دخولك أو أنشئ حسابك كمستقل لتقديم عرض مالي وفني على هذا المشروع والتواصل مع صاحب العمل.</p>
                    <Link to={`/login?redirect=/projects/${project.id}`} className="open-proposal-modal-btn link-as-btn">
                      تسجيل الدخول لتقديم عرض
                    </Link>
                  </div>
                ) : user?.role === 'freelancer' ? (
                  existingFreelancerProposal ? (
                    <div className="already-applied-card">
                      <div className="already-applied-header">
                        <div className="notice-title-row">
                          <FiCheckCircle className="notice-icon" />
                          <div>
                            <h4>لقد قدمت عرضاً على هذا المشروع</h4>
                            <span className="applied-date">
                              تاريخ التقديم: {new Date(existingFreelancerProposal.createdAt).toLocaleDateString('ar-EG')}
                            </span>
                          </div>
                        </div>
                        <span className={`prop-badge badge-${existingFreelancerProposal.status.toLowerCase()}`}>
                          {existingFreelancerProposal.status === 'Pending' ? 'معلق - قيد المراجعة' : existingFreelancerProposal.status === 'Accepted' ? 'تم قبول عرضك بنجاح' : 'مستبعد'}
                        </span>
                      </div>

                      <div className="applied-details-grid">
                        <div className="applied-detail-item">
                          <span className="detail-label">قيمة عرضك:</span>
                          <strong className="detail-val price">{Number(existingFreelancerProposal.bidAmount).toLocaleString()} ج.س</strong>
                        </div>
                        <div className="applied-detail-item">
                          <span className="detail-label">صافي أرباحك المقدرة ({100 - commissionPercent}%):</span>
                          <strong className="detail-val net">{Number(calculateFreelancerNet(existingFreelancerProposal.bidAmount, commissionPercent)).toLocaleString()} ج.س</strong>
                        </div>
                        <div className="applied-detail-item">
                          <span className="detail-label">مدة التسليم:</span>
                          <strong className="detail-val">{existingFreelancerProposal.deliveryTime} يوم</strong>
                        </div>
                      </div>

                      {existingFreelancerProposal.contractId && (
                        <div className="accepted-contract-notice">
                          <FiCheckCircle className="notice-icon" />
                          <Link to={`/contracts/${existingFreelancerProposal.contractId}`}>الانتقال إلى عقد العمل</Link>
                        </div>
                      )}

                      <div className="applied-letter-box">
                        <h5>خطاب التقديم الخاص بك:</h5>
                        <p>{existingFreelancerProposal.coverLetter}</p>
                      </div>

                      {existingFreelancerProposal.status === 'Pending' && acceptingProposals && (
                        <div className="proposal-withdraw-strip">
                          <button
                            type="button"
                            className="edit-proposal-btn"
                            onClick={() => handleOpenEditProposal(existingFreelancerProposal)}
                          >
                            <FiEdit3 />
                            <span>تعديل العرض</span>
                          </button>
                          <button
                            type="button"
                            className="withdraw-proposal-btn"
                            disabled={withdrawingId === existingFreelancerProposal.id}
                            onClick={() => handleWithdrawProposal(existingFreelancerProposal.id)}
                          >
                            <FiTrash2 />
                            <span>{withdrawingId === existingFreelancerProposal.id ? 'جارٍ سحب العرض...' : 'سحب العرض وإلغاؤه'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : acceptingProposals && !canSubmitProposals ? (
                    <div className="project-closed-notice">
                      <FiInfo className="notice-info-icon" />
                      <span>تقديم العروض غير متاح حالياً بقرار من إدارة المنصة. يرجى المحاولة لاحقاً.</span>
                    </div>
                  ) : acceptingProposals ? (
                    <div className="submit-prompt">
                      <h4>هل أنت جاهز لتنفيذ هذا المشروع؟</h4>
                      <p>قدم عرضك المالي وحدد مدة التنفيذ ووضح مهاراتك لبدء العمل فور موافقة العميل.</p>
                      <button
                        type="button"
                        className="open-proposal-modal-btn"
                        onClick={handleOpenProposalModal}
                      >
                        تقديم عرض الآن
                      </button>
                    </div>
                  ) : (
                    <div className="project-closed-notice">
                      <FiInfo className="notice-info-icon" />
                      <span>
                        {project.status === 'Open' && deadlinePassed
                          ? 'انتهى موعد هذا المشروع ولم يعد يستقبل عروضاً جديدة.'
                          : `هذا المشروع مغلق لتلقي العروض حالياً (${statusLabel(project.status)}).`}
                      </span>
                    </div>
                  )
                ) : null}

                {user?.role === 'freelancer' && featuredProgram && project.status === 'Open' && (
                  <div className="other-bids-strip">
                    <div className="other-bids-strip__text">
                      <FeaturedBadge size={20} />
                      <div>
                        <strong>اطّلع على العروض الأخرى</strong>
                        <span>{user.isFeatured ? 'شاهد أسعار ومدد تسليم المستقلين الآخرين على هذا المشروع.' : 'ميزة للمستقلين المميزين: شاهد أسعار المنافسين قبل أن تحدد عرضك.'}</span>
                      </div>
                    </div>
                    <button type="button" className="other-bids-strip__btn" onClick={handleViewBids}>
                      {user.isFeatured ? 'عرض العروض الأخرى' : 'اشترك لعرض العروض'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Proposals Section (for Client Owner) */}
          {isClientOwner && (
            <div className="proposals-management-section">
              <div className="proposals-section-header">
                <h2>العروض المقدمة على هذا المشروع ({proposals.length})</h2>
                <p>قارن بين خبرات المستقلين وقيم العروض، واختر الأنسب لبدء العمل فوراً.</p>
              </div>

              {proposals.length === 0 ? (
                <div className="no-proposals-card">
                  <FiAlertCircle className="empty-icon" />
                  <h3>لم يتم تقديم عروض بعد</h3>
                  <p>
                    {project.status === PROJECT_STATUS.PENDING_REVIEW
                      ? 'سيظهر مشروعك للمستقلين ويبدأ في استقبال العروض فور موافقة الإدارة عليه.'
                      : project.status === PROJECT_STATUS.REJECTED
                        ? 'عدّل المشروع وأعد إرساله للمراجعة ليتمكن المستقلون من تقديم عروضهم.'
                        : 'تم نشر مشروعك بنجاح وسيبدأ المستقلون المؤهلون في إرسال عروضهم قريباً.'}
                  </p>
                </div>
              ) : (
                <div className="proposals-cards-list">
                  {proposals.map((prop) => {
                    const fl = {
                      name: prop.freelancerName,
                      photo: prop.freelancerPhoto || defaultAvatar,
                      rating: prop.freelancerRating,
                      reviews: prop.freelancerReviews,
                      title: prop.freelancerTitle,
                    };

                    return (
                      <div key={prop.id} className={`proposal-item-card status-${prop.status.toLowerCase()}${prop.freelancerIsFeatured ? ' is-featured' : ''}`}>
                        {prop.freelancerIsFeatured && (
                          <span className="featured-proposal-tag"><FeaturedBadge size={14} /> مستقل مميز</span>
                        )}

                        {/* Freelancer Header */}
                        <div className="proposal-fl-header">
                          <div className="fl-user-info">
                            <img src={fl.photo} alt={fl.name} className="fl-avatar" />
                            <div>
                              <Link to={`/freelancers/${prop.freelancerId}`} className="fl-name-link">
                                {fl.name}
                              </Link>
                              {prop.freelancerIsFeatured && <FeaturedBadge size={16} />}
                              <p className="fl-title-text">{fl.title}</p>
                              <div className="fl-rating-row">
                                <RatingBadge rating={fl.rating} count={fl.reviews} size="sm" />
                              </div>
                            </div>
                          </div>

                          <div className="proposal-terms-box">
                            <div className="term-item">
                              <span className="term-label">قيمة العرض:</span>
                              <strong className="term-value price">{Number(prop.bidAmount).toLocaleString()} ج.س</strong>
                            </div>
                            <div className="term-item">
                              <span className="term-label">مدة التسليم:</span>
                              <strong className="term-value">{prop.deliveryTime} يوم</strong>
                            </div>
                            <div className="term-item">
                              <span className="term-label">الحالة:</span>
                              <span className={`prop-badge badge-${prop.status.toLowerCase()}`}>
                                {prop.status === 'Pending' ? 'معلق' : prop.status === 'Accepted' ? 'تم القبول' : 'مرفوض'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Cover Letter */}
                        <div className="proposal-letter-body">
                          <h4 className="letter-heading">رسالة العرض:</h4>
                          <p className="letter-text">{prop.coverLetter}</p>
                        </div>

                        {/* Client Actions */}
                        {prop.status === 'Pending' && [PROJECT_STATUS.OPEN, PROJECT_STATUS.CLOSED].includes(project.status) && (
                          <div className="proposal-actions-strip">
                            <button
                              type="button"
                              className="accept-proposal-btn"
                              disabled={processingId === prop.id}
                              onClick={() => handleAcceptProposal(prop)}
                            >
                              <FiCheckCircle />
                              <span>قبول العرض وبدء العقد</span>
                            </button>

                            {canMessage && (
                              <Link
                                to={`/messages?userId=${prop.freelancerId}&projectId=${project.id}`}
                                className="message-proposal-btn"
                              >
                                <FiMessageSquare />
                                <span>مراسلة المستقل</span>
                              </Link>
                            )}

                            <button
                              type="button"
                              className="reject-proposal-btn"
                              disabled={processingId === prop.id}
                              onClick={() => handleRejectProposal(prop.id)}
                            >
                              <FiXCircle />
                              <span>استبعاد</span>
                            </button>
                          </div>
                        )}

                        {prop.status === 'Accepted' && (
                          <div className="accepted-contract-notice">
                            <FiCheckCircle className="notice-icon" />
                            <span>تم قبول هذا العرض وتحويله إلى عقد عمل رسمي.</span>
                          </div>
                        )}

                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </main>

      {bidsOpen && (
        <BidsPanel
          projectId={project.id}
          onClose={() => setBidsOpen(false)}
          onUpgrade={() => navigate('/featured?from=bids')}
        />
      )}

      {/* Proposal Submission Modal */}
      {isProposalModalOpen && (
        <div className="proposal-modal-backdrop" onClick={() => !submittingProposal && setIsProposalModalOpen(false)}>
          <div className="proposal-modal-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <div>
                <h3 className="modal-title">{editingProposalId ? 'تعديل عرضك على المشروع' : 'تقديم عرض على المشروع'}</h3>
                <p className="modal-subtitle">{project.title}</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsProposalModalOpen(false)}
                disabled={submittingProposal}
                aria-label="إغلاق"
              >
                <FiX />
              </button>
            </div>

            <form noValidate onSubmit={handleSubmitProposal} className="proposal-modal-form">
              <div className="modal-project-meta-box">
                <span className="meta-item">
                  الميزانية المقدرة: <strong>{project.budgetLabel}</strong>
                </span>
                <span className="meta-item">
                  موعد التسليم المطلوب: <strong>{project.deadline}</strong>
                </span>
              </div>

              {proposalError && (
                <div className="modal-error-alert" role="alert">
                  <FiAlertCircle />
                  <span>{proposalError}</span>
                </div>
              )}

              <div className="form-group-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="proposal-bid">
                    قيمة عرضك (بالجنيه السوداني) <span className="required">*</span>
                  </label>
                  <MoneyInput
                    id="proposal-bid"
                    placeholder="مثال: 150,000"
                    value={bidAmount}
                    onChange={setBidAmount}
                  />
                  {minProjectBudget && (
                    <span className="field-hint">الحد الأدنى للعروض في المنصة: {minProjectBudget.toLocaleString('en-US')} ج.س</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="proposal-delivery">
                    مدة التسليم (بالأيام) <span className="required">*</span>
                  </label>
                  <div className="input-with-affix">
                    <input
                      id="proposal-delivery"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      className="modal-input"
                      placeholder="مثال: 7"
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(toDigits(e.target.value).slice(0, 3))}
                    />
                    <span className="affix">أيام</span>
                  </div>
                </div>
              </div>

              {/* Fee Breakdown Calculator */}
              {Number(bidAmount) > 0 && (
                <div className="fee-calculator-box">
                  <div className="calc-row">
                    <span className="calc-label">قيمة العرض الإجمالية:</span>
                    <span className="calc-value">{Number(bidAmount).toLocaleString()} ج.س</span>
                  </div>
                  <div className="calc-row fee">
                    <span className="calc-label">رسوم خدمة المنصة ({commissionPercent}%):</span>
                    <span className="calc-value">-{Number(calculatePlatformFee(bidAmount, commissionPercent)).toLocaleString()} ج.س</span>
                  </div>
                  <div className="calc-row net">
                    <span className="calc-label">المبلغ الصافي المستلم ({100 - commissionPercent}%):</span>
                    <span className="calc-value highlight">{Number(calculateFreelancerNet(bidAmount, commissionPercent)).toLocaleString()} ج.س</span>
                  </div>
                </div>
              )}

              <div className="form-group">
                <div className="label-with-hint">
                  <label className="form-label" htmlFor="proposal-letter">
                    رسالة العرض وخطاب التقديم <span className="required">*</span>
                  </label>
                  <span className="char-count-hint">
                    {coverLetter.trim().length} حرف (الأدنى 20)
                  </span>
                </div>
                <textarea
                  id="proposal-letter"
                  rows="6"
                  className="modal-textarea"
                  placeholder="اشرح للعميل لماذا أنت المستقل الأنسب لإنجاز هذا المشروع، خطتك العملية، وأي نماذج أعمال ذات صلة قمت بتنفيذها..."
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  required
                />
              </div>

              <div className="modal-actions-footer">
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={submittingProposal}
                >
                  <FiSend />
                  <span>
                    {submittingProposal
                      ? (editingProposalId ? 'جارٍ حفظ التعديل...' : 'جارٍ إرسال العرض...')
                      : (editingProposalId ? 'حفظ التعديلات' : 'تأكيد وإرسال العرض')}
                  </span>
                </button>
                <button
                  type="button"
                  className="modal-cancel-btn"
                  disabled={submittingProposal}
                  onClick={() => setIsProposalModalOpen(false)}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        type={confirmModal.type}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />

      <Footer />
    </div>
  );
};

export default ProjectDetails;
