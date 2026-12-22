import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Notifications.css';
import DashboardNavbar from '../../components/DashboardNavbar/DashboardNavbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/auth';
import { api } from '../../services/api';
import { homeForRole } from '../../utils/roles';
import ErrorState from '../../components/common/ErrorState/ErrorState';
import ConfirmModal from '../../components/common/ConfirmModal/ConfirmModal';
import {
  FiBell,
  FiFileText,
  FiCheckCircle,
  FiDollarSign,
  FiAlertTriangle,
  FiStar,
  FiTrash2,
  FiCheck,
  FiExternalLink,
  FiClock
} from 'react-icons/fi';
import useLoader from '../../hooks/useLoader';
import { RowListSkeleton } from '../../components/common/Skeleton/Skeleton';
import PushSettingsCard from '../../components/PushManager/PushSettingsCard';
import ProjectAlertsCard from '../../components/PushManager/ProjectAlertsCard';

const Notifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // all | unread | projects | contracts | finance | disputes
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

  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState('');

  const loadNotifications = async () => {
    try {
      const page = await api.notifications.list({ limit: 100 });
      setNotifications(page.items);
      setLoadError(null);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  };

  useLoader(loadNotifications, [user?.id], Boolean(user));

  const runAction = async (fn, successMessage) => {
    setActionError('');
    try {
      await fn();
      if (successMessage) {
        setActionSuccess(successMessage);
        setTimeout(() => setActionSuccess(''), 4000);
      }
      await loadNotifications();
      window.dispatchEvent(new Event('sudawork:notifications-changed'));
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleMarkAllRead = () => runAction(() => api.notifications.markAllRead(), 'تم تحديد كافة الإشعارات كمقروءة بنجاح');

  const handleClearAll = () => {
    setConfirmModal({
      isOpen: true,
      title: 'مسح الإشعارات',
      message: 'هل أنت متأكد من رغبتك في مسح كافة الإشعارات؟',
      confirmText: 'مسح الكل',
      cancelText: 'إلغاء',
      type: 'danger',
      onConfirm: () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        runAction(() => api.notifications.clear(), 'تم مسح سجل الإشعارات بنجاح');
      }
    });
  };

  const handleMarkAsRead = (id, e) => {
    e.stopPropagation();
    runAction(() => api.notifications.markRead(id));
  };

  const handleDelete = (id, e) => {
    e.stopPropagation();
    runAction(() => api.notifications.remove(id));
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.notifications.markRead(notif.id);
        window.dispatchEvent(new Event('sudawork:notifications-changed'));
      } catch {
        // Navigation still proceeds; the item stays unread.
      }
    }
    if (notif.link) navigate(notif.link);
  };

  // Filter notifications
  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.isRead;
    if (activeTab === 'projects') {
      return ['proposal_received', 'proposal_accepted', 'proposal_rejected', 'proposal_withdrawn', 'proposal_updated', 'project_moderated',
        'project_submitted', 'project_approved', 'project_rejected', 'project_match', 'project_closed', 'project_reopened'].includes(n.type);
    }
    if (activeTab === 'contracts') {
      return ['work_submitted', 'revision_requested', 'contract_cancelled', 'new_message'].includes(n.type);
    }
    if (activeTab === 'finance') {
      return ['payment_submitted', 'escrow_funded', 'payment_rejected', 'escrow_released', 'withdrawal_requested',
        'withdrawal_approved', 'withdrawal_rejected', 'withdrawal_completed',
        'subscription_submitted', 'subscription_approved', 'subscription_rejected'].includes(n.type);
    }
    if (activeTab === 'disputes') {
      return ['dispute_opened', 'dispute_resolved', 'review_received'].includes(n.type);
    }
    return true; // all
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const formatDate = (isoString) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('ar-SD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const getNotifDetails = (type) => {
    switch (type) {
      case 'project_submitted':
        return { icon: <FiClock />, label: 'مشروع بانتظار المراجعة', theme: 'delivery' };
      case 'project_approved':
        return { icon: <FiCheckCircle />, label: 'نشر مشروع', theme: 'success' };
      case 'project_match':
        return { icon: <FiFileText />, label: 'مشروع جديد في تخصصك', theme: 'proposal' };
      case 'project_rejected':
        return { icon: <FiAlertTriangle />, label: 'رفض نشر مشروع', theme: 'dispute' };
      case 'project_closed':
        return { icon: <FiClock />, label: 'إغلاق مشروع', theme: 'delivery' };
      case 'project_reopened':
        return { icon: <FiCheckCircle />, label: 'إعادة فتح مشروع', theme: 'success' };
      case 'proposal_received':
        return { icon: <FiFileText />, label: 'عرض جديد على المشروع', theme: 'proposal' };
      case 'proposal_rejected':
        return { icon: <FiFileText />, label: 'تحديث على عرض', theme: 'proposal' };
      case 'proposal_withdrawn':
        return { icon: <FiFileText />, label: 'سحب عرض', theme: 'proposal' };
      case 'proposal_updated':
        return { icon: <FiFileText />, label: 'تعديل عرض', theme: 'proposal' };
      case 'payment_rejected':
        return { icon: <FiDollarSign />, label: 'رفض إثبات الدفع', theme: 'dispute' };
      case 'payment_submitted':
        return { icon: <FiDollarSign />, label: 'إثبات دفع جديد', theme: 'payment' };
      case 'withdrawal_requested':
      case 'withdrawal_approved':
      case 'withdrawal_completed':
        return { icon: <FiDollarSign />, label: 'سحب الأرباح', theme: 'payment' };
      case 'withdrawal_rejected':
        return { icon: <FiDollarSign />, label: 'رفض طلب سحب', theme: 'dispute' };
      case 'revision_requested':
        return { icon: <FiClock />, label: 'طلب تعديلات', theme: 'delivery' };
      case 'contract_cancelled':
        return { icon: <FiAlertTriangle />, label: 'إلغاء عقد', theme: 'dispute' };
      case 'dispute_resolved':
        return { icon: <FiCheckCircle />, label: 'قرار بشأن بلاغ', theme: 'success' };
      case 'new_message':
        return { icon: <FiBell />, label: 'رسالة جديدة', theme: 'default' };
      case 'proposal_accepted':
        return { icon: <FiCheckCircle />, label: 'قبول عرض وبدء عقد', theme: 'success' };
      case 'work_submitted':
        return { icon: <FiClock />, label: 'تسليم مرحلة عمل جديدة', theme: 'delivery' };
      case 'escrow_funded':
        return { icon: <FiDollarSign />, label: 'إيداع وتوثيق الضمان', theme: 'payment' };
      case 'escrow_released':
        return { icon: <FiDollarSign />, label: 'تحرير دفعة أرباح', theme: 'payment' };
      case 'dispute_opened':
        return { icon: <FiAlertTriangle />, label: 'نزاع أو بلاغ تحكيم', theme: 'dispute' };
      case 'subscription_submitted':
        return { icon: <FiStar />, label: 'طلب اشتراك في برنامج المستقل المميز', theme: 'payment' };
      case 'subscription_approved':
        return { icon: <FiCheckCircle />, label: 'تفعيل اشتراك المستقل المميز', theme: 'success' };
      case 'subscription_rejected':
        return { icon: <FiAlertTriangle />, label: 'رفض طلب الاشتراك', theme: 'dispute' };
      case 'review_received':
        return { icon: <FiStar />, label: 'تقييم ومراجعة جديدة', theme: 'review' };
      default:
        return { icon: <FiBell />, label: 'تنبيه من المنصة', theme: 'default' };
    }
  };

  return (
    <div className="notifications-page" dir="rtl">
      <DashboardNavbar />

      <main className="notifications-main">
        <div className="notifications-container">

          {/* Breadcrumb Navigation */}
          <div className="notifications-breadcrumb">
            <Link to="/" className="breadcrumb-link">الرئيسية</Link>
            <span className="breadcrumb-sep">/</span>
            <span className="breadcrumb-current">مركز الإشعارات والتنبيهات</span>
          </div>

          {/* Alert Success */}
          {actionSuccess && (
            <div className="notifications-alert-banner" role="alert">
              <FiCheckCircle />
              <span>{actionSuccess}</span>
            </div>
          )}

          {/* Header Hero Card */}
          <div className="notifications-hero-card">
            <div className="hero-content">
              <div className="hero-badge">
                <FiBell />
                <span>التنبيهات المباشرة</span>
              </div>
              <h1 className="hero-title">مركز الإشعارات والأنشطة</h1>
              <p className="hero-subtitle">
                متابعة فورية لجميع تحركات حسابك: العروض، العقود، التسليمات، عمليات الضمان المالي عبر بنكك، ورسائل التحكيم.
              </p>
            </div>

            <div className="hero-actions">
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="hero-btn primary"
                  onClick={handleMarkAllRead}
                >
                  <FiCheck />
                  <span>تحديد الكل كمقروء ({unreadCount})</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  className="hero-btn secondary"
                  onClick={handleClearAll}
                >
                  <FiTrash2 />
                  <span>مسح الكل</span>
                </button>
              )}
            </div>
          </div>

          <PushSettingsCard />
          {user?.role === 'freelancer' && <ProjectAlertsCard />}

          {/* Filter Tabs Bar */}
          <div className="notifications-tabs-bar">
            <div className="tabs-wrapper">
              <button
                type="button"
                className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                الكل ({notifications.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'unread' ? 'active' : ''}`}
                onClick={() => setActiveTab('unread')}
              >
                غير مقروءة ({unreadCount})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
                onClick={() => setActiveTab('projects')}
              >
                المشاريع والعروض
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'contracts' ? 'active' : ''}`}
                onClick={() => setActiveTab('contracts')}
              >
                العقود والتسليمات
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'finance' ? 'active' : ''}`}
                onClick={() => setActiveTab('finance')}
              >
                المالية والضمان
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'disputes' ? 'active' : ''}`}
                onClick={() => setActiveTab('disputes')}
              >
                النزاعات والتقييمات
              </button>
            </div>
          </div>

          {actionError && (
            <div className="notifications-alert-banner" role="alert">
              <span>{actionError}</span>
            </div>
          )}

          {/* Notifications Feed */}
          {loading ? (
            <RowListSkeleton label="جارٍ تحميل الإشعارات والتحديثات..." count={6} variant="notification" />
          ) : loadError ? (
            <ErrorState title="تعذر تحميل الإشعارات" error={loadError} onRetry={() => { setLoading(true); loadNotifications(); }} />
          ) : filteredNotifications.length === 0 ? (
            <div className="notifications-empty-box">
              <div className="empty-icon-wrap">
                <FiBell />
              </div>
              <h3>{notifications.length === 0 || activeTab === 'unread' ? 'أنت على اطلاع بكل جديد' : 'لا توجد إشعارات في هذا التبويب'}</h3>
              <p>
                ستظهر الإشعارات الجديدة هنا عند حدوث أي نشاط على حسابك، مثل العروض والمدفوعات والتسليمات.
              </p>
              <Link to={homeForRole(user?.role)} className="empty-back-link">
                العودة إلى لوحة التحكم
              </Link>
            </div>
          ) : (
            <div className="notifications-list">
              {filteredNotifications.map((notif) => {
                const meta = getNotifDetails(notif.type);
                return (
                  <div
                    key={notif.id}
                    className={`notification-card ${!notif.isRead ? 'unread' : ''}`}
                    onClick={() => handleNotificationClick(notif)}
                    role="button"
                    tabIndex={0}
                  >
                    {/* Icon Container */}
                    <div className={`notification-icon-container ${meta.theme}`}>
                      {meta.icon}
                    </div>

                    {/* Content Details */}
                    <div className="notification-content">
                      <div className="notification-meta-top">
                        <span className={`notification-type-pill ${meta.theme}`}>
                          {meta.label}
                        </span>
                        <span className="notification-date">
                          <FiClock className="time-icon" />
                          {formatDate(notif.createdAt)}
                        </span>
                        {!notif.isRead && (
                          <span className="unread-dot-badge">جديد</span>
                        )}
                      </div>

                      {notif.title && <strong className="notification-text">{notif.title}</strong>}
                      <p className="notification-text">{notif.message}</p>

                      {notif.link && (
                        <div className="notification-link-preview">
                          <span className="link-text">الانتقال إلى التفاصيل</span>
                          <FiExternalLink className="link-icon" />
                        </div>
                      )}
                    </div>

                    {/* Actions on Card */}
                    <div className="notification-card-actions">
                      {!notif.isRead && (
                        <button
                          type="button"
                          className="action-icon-btn mark-read"
                          title="تحديد كمقروء"
                          onClick={(e) => handleMarkAsRead(notif.id, e)}
                        >
                          <FiCheck />
                        </button>
                      )}
                      <button
                        type="button"
                        className="action-icon-btn delete"
                        title="حذف هذا الإشعار"
                        onClick={(e) => handleDelete(notif.id, e)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>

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

export default Notifications;
