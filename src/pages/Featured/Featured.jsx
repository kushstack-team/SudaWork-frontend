import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiCheck, FiClock, FiAlertCircle, FiInfo, FiX, FiShield, FiEye, FiStar, FiTrendingUp } from 'react-icons/fi';
import DashboardNavbar from '../../components/DashboardNavbar/DashboardNavbar';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FeaturedBadge from '../../components/FeaturedBadge/FeaturedBadge';
import FilePicker from '../../components/FilePicker/FilePicker';
import { ConfirmModal, ErrorState, CardListSkeleton } from '../../components/common';
import { useAuth } from '../../context/auth';
import { usePlatform } from '../../context/platform';
import { FEATURES } from '../../constants/features';
import useApiData from '../../hooks/useApiData';
import { api } from '../../services/api';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate, paymentMethodLabel } from '../../utils/formatters';
import { acceptedPaymentMethods, effectiveMethod } from '../../constants/paymentMethods';
import './Featured.css';

const sdg = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.س`;
const STATUS = {
  PENDING: { text: 'بانتظار المراجعة', tone: 'pending' },
  APPROVED: { text: 'مفعّل', tone: 'ok' },
  REJECTED: { text: 'مرفوض', tone: 'bad' },
  CANCELLED: { text: 'ملغى', tone: 'muted' },
  REVOKED: { text: 'أُلغي من الإدارة', tone: 'bad' },
};
const durationText = (months) => (months === 1 ? 'شهر واحد' : months === 12 ? 'سنة كاملة' : months === 2 ? 'شهران' : months <= 10 ? `${months} أشهر` : `${months} شهراً`);

/**
 * Featured-freelancer program: the plans (prices in SDG at today's rate, set
 * by the admins), the freelancer's membership status, and the manual-transfer
 * checkout (proof of payment reviewed by the admins).
 */
export default function Featured() {
  const { user, role, isAuthenticated, refreshUser } = useAuth();
  const { settings, isFeatureAvailable } = usePlatform();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isFreelancer = role === 'freelancer';
  const programOpen = isFeatureAvailable(FEATURES.FEATURED_PROGRAM, 'freelancer');

  const plans = useApiData(() => api.featured.plans(), []);
  const membership = useApiData(() => api.featured.me(), [user?.id], { enabled: isFreelancer });

  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [proof, setProof] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const me = membership.data;
  const pending = me?.pending;
  const from = params.get('from');

  const choose = (plan) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/featured' } } });
      return;
    }
    setFormError('');
    setReference('');
    setProof([]);
    setMethod('');
    setCheckoutPlan(plan);
  };

  const submit = async (e) => {
    e.preventDefault();
    const proofFile = proof.find((f) => f.status === 'done')?.upload;
    if (!reference.trim()) return setFormError('يرجى إدخال رقم العملية من إشعار التحويل.');
    if (!proofFile) return setFormError('يرجى رفع صورة إشعار التحويل.');
    setSubmitting(true);
    setFormError('');
    try {
      await api.featured.subscribe({ planId: checkoutPlan.id, paymentMethod: chosenMethod, transactionReference: reference.trim(), proofFileId: proofFile.id });
      setCheckoutPlan(null);
      setNotice('تم إرسال طلبك. ستراجع الإدارة التحويل وتفعّل اشتراكك، وسيصلك إشعار عند التفعيل.');
      membership.reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const cancelRequest = async () => {
    setCancelling(true);
    try {
      await api.featured.cancel(pending.id);
      setCancelOpen(false);
      setNotice('تم إلغاء طلب الاشتراك.');
      membership.reload();
    } catch (err) {
      setNotice(getErrorMessage(err));
      setCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  // The session copy of the badge can lag behind an approval made meanwhile.
  const staleSession = Boolean(me && user && me.isFeatured !== user.isFeatured);
  useEffect(() => {
    if (staleSession) refreshUser().catch(() => {});
  }, [staleSession, refreshUser]);

  const instructions = settings?.payment_instructions;
  // Membership has its own transfer note (e.g. the comment to write on the
  // transfer); the escrow note is for contract payments and is not shown here.
  const membershipNote = instructions?.subscriptionNotes;
  const methods = acceptedPaymentMethods(settings);
  const chosenMethod = effectiveMethod(method, methods);
  const lastRejected = me?.history?.find((h) => h.status === 'REJECTED' || h.status === 'REVOKED');
  const showRejected = lastRejected && !pending && !me?.isFeatured && me.history[0]?.id === lastRejected.id;
  const benefits = [
    { icon: <FiShield />, title: 'العلامة الزرقاء', text: 'تظهر بجانب اسمك في ملفك وفي عروضك ونتائج البحث.' },
    { icon: <FiEye />, title: 'اطّلع على العروض الأخرى', text: 'شاهد عروض المستقلين الآخرين وأسعارهم على أي مشروع قبل أن تقدّم.' },
    { icon: <FiTrendingUp />, title: 'عرضك في المقدمة', text: 'يظهر عرضك مميزاً وفي أعلى قائمة العروض لدى العميل.' },
  ];

  return (
    <div className="featured-page" dir="rtl">
      {isAuthenticated ? <DashboardNavbar /> : <Navbar />}

      <header className="featured-hero">
        <div className="featured-hero__inner">
          <span className="featured-hero__seal"><FeaturedBadge size={44} /></span>
          <h1>برنامج المستقل المميز</h1>
          <p>
            احصل على علامة التوثيق الزرقاء، واطّلع على عروض المنافسين وأسعارهم، واجعل عرضك أول ما يراه العميل.
          </p>
          {from === 'bids' && (
            <div className="featured-hero__hint" role="status">
              <FiInfo /> عرض العروض الأخرى على المشاريع متاح للمستقلين المميزين فقط. اشترك لتفعيله.
            </div>
          )}
        </div>
      </header>

      <main className="featured-main">
        {notice && (
          <div className="featured-alert featured-alert--ok" role="status">
            <FiCheck /> <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="إغلاق"><FiX /></button>
          </div>
        )}

        {!programOpen && !plans.loading && (
          <div className="featured-alert" role="status"><FiInfo /> <span>الاشتراك في البرنامج متوقف مؤقتاً. يرجى المحاولة لاحقاً.</span></div>
        )}

        {isFreelancer && me && (
          <section className="featured-status" aria-label="حالة اشتراكك">
            {me.isFeatured ? (
              <div className="featured-status__card featured-status__card--active">
                <FeaturedBadge size={28} />
                <div>
                  <strong>أنت مستقل مميز</strong>
                  <span>اشتراكك ساري حتى {formatDate(me.featuredUntil)}. أي باقة تشتريها الآن تُضاف بعد هذا التاريخ.</span>
                </div>
              </div>
            ) : null}
            {pending && (
              <div className="featured-status__card featured-status__card--pending">
                <FiClock className="featured-status__icon" />
                <div>
                  <strong>طلبك بانتظار مراجعة الإدارة</strong>
                  <span>{pending.planName} — {sdg(pending.amount)} عبر {paymentMethodLabel(pending.paymentMethod)}، رقم العملية {pending.transactionReference}.</span>
                </div>
                <button type="button" className="featured-link-btn" onClick={() => setCancelOpen(true)}>إلغاء الطلب</button>
              </div>
            )}
            {showRejected && (
              <div className="featured-status__card featured-status__card--bad">
                <FiAlertCircle className="featured-status__icon" />
                <div>
                  <strong>{lastRejected.status === 'REJECTED' ? 'لم يُقبل طلبك الأخير' : 'أُلغي اشتراكك من الإدارة'}</strong>
                  <span>{lastRejected.reviewNote || 'تواصل مع الدعم لمعرفة التفاصيل.'} يمكنك إرسال طلب جديد.</span>
                </div>
              </div>
            )}
          </section>
        )}

        <section className="featured-benefits" aria-label="مزايا البرنامج">
          {benefits.map((b) => (
            <div key={b.title} className="featured-benefit">
              <span className="featured-benefit__icon">{b.icon}</span>
              <h3>{b.title}</h3>
              <p>{b.text}</p>
            </div>
          ))}
        </section>

        <section aria-label="الباقات">
          <h2 className="featured-section-title">اختر باقتك</h2>
          {plans.loading ? (
            <CardListSkeleton count={3} />
          ) : plans.error ? (
            <ErrorState title="تعذر تحميل الباقات" description={getErrorMessage(plans.error)} onRetry={plans.reload} />
          ) : !plans.data.purchasable || plans.data.plans.length === 0 ? (
            <div className="featured-alert" role="status"><FiInfo /> <span>الباقات غير متاحة حالياً. يرجى المحاولة لاحقاً.</span></div>
          ) : (
            <div className="featured-plans">
              {plans.data.plans.map((plan) => (
                <article key={plan.id} className={`featured-plan${plan.isHighlighted ? ' featured-plan--highlight' : ''}`}>
                  {plan.isHighlighted && <span className="featured-plan__ribbon"><FiStar /> الأكثر اختياراً</span>}
                  <h3 className="featured-plan__name">{plan.name}</h3>
                  <p className="featured-plan__duration">{durationText(plan.durationMonths)}</p>
                  <div className="featured-plan__price">
                    <strong>{Number(plan.price).toLocaleString('en-US')}</strong>
                    <span>ج.س</span>
                  </div>
                  <p className="featured-plan__monthly">
                    {plan.durationMonths > 1 ? `يعادل ${sdg(plan.monthlyPrice)} شهرياً` : 'يُدفع مرة واحدة، دون تجديد تلقائي'}
                  </p>
                  <ul className="featured-plan__benefits">
                    {plan.benefits.map((b) => (
                      <li key={b}><FiCheck aria-hidden="true" /> <span>{b}</span></li>
                    ))}
                  </ul>
                  {isAuthenticated && !isFreelancer ? (
                    <p className="featured-plan__note">البرنامج مخصص لحسابات المستقلين.</p>
                  ) : (
                    <button
                      type="button"
                      className="featured-plan__cta"
                      disabled={!programOpen || Boolean(pending)}
                      onClick={() => choose(plan)}
                    >
                      {pending ? 'لديك طلب قيد المراجعة' : me?.isFeatured ? 'تمديد الاشتراك' : 'اشترك الآن'}
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
          <p className="featured-fineprint">
            الأسعار بالجنيه السوداني حسب سعر الصرف المعتمد اليوم، ويُثبَّت المبلغ عند إرسال الطلب.
            يُفعَّل الاشتراك بعد تحقق الإدارة من التحويل.
          </p>
        </section>

        {isFreelancer && me?.history?.length > 0 && (
          <section className="featured-history" aria-label="سجل الاشتراكات">
            <h2 className="featured-section-title">سجل الاشتراكات</h2>
            <div className="featured-history__table" role="table">
              {me.history.map((h) => (
                <div key={h.id} className="featured-history__row" role="row">
                  <span role="cell">{h.planName}</span>
                  <span role="cell">{sdg(h.amount)}</span>
                  <span role="cell">{formatDate(h.createdAt)}</span>
                  <span role="cell">{h.endsAt && h.status === 'APPROVED' ? `حتى ${formatDate(h.endsAt)}` : ''}</span>
                  <span role="cell" className={`featured-pill featured-pill--${STATUS[h.status]?.tone || 'muted'}`}>{STATUS[h.status]?.text || h.status}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {checkoutPlan && (
        <div className="featured-modal-backdrop" onClick={() => !submitting && setCheckoutPlan(null)}>
          <div className="featured-modal" role="dialog" aria-modal="true" aria-labelledby="featured-checkout-title" onClick={(e) => e.stopPropagation()}>
            <div className="featured-modal__head">
              <h3 id="featured-checkout-title">الاشتراك في باقة {checkoutPlan.name}</h3>
              <button type="button" onClick={() => setCheckoutPlan(null)} disabled={submitting} aria-label="إغلاق"><FiX /></button>
            </div>
            <form onSubmit={submit} className="featured-modal__body">
              <div className="featured-amount">
                <span>المبلغ المطلوب تحويله</span>
                <strong>{sdg(checkoutPlan.price)}</strong>
              </div>

              {instructions?.accountNumber || instructions?.phone || membershipNote ? (
                <div className="featured-instructions">
                  <FiInfo />
                  <p>
                    حوّل المبلغ إلى الحساب التالي ثم أرسل بيانات التحويل:<br />
                    {instructions.bankName && <>البنك: <strong>{instructions.bankName}</strong><br /></>}
                    {instructions.accountName && <>اسم الحساب: <strong>{instructions.accountName}</strong><br /></>}
                    {instructions.accountNumber && <>رقم الحساب: <strong>{instructions.accountNumber}</strong><br /></>}
                    {instructions.phone && <>رقم الهاتف: <strong>{instructions.phone}</strong><br /></>}
                    {membershipNote}
                  </p>
                </div>
              ) : (
                <div className="featured-instructions">
                  <FiInfo />
                  <p>لم تُنشر بيانات حساب التحويل بعد. تواصل مع إدارة المنصة قبل التحويل.</p>
                </div>
              )}

              {formError && <div className="featured-alert featured-alert--bad" role="alert"><FiAlertCircle /> <span>{formError}</span></div>}

              <fieldset className="featured-field">
                <legend>طريقة التحويل</legend>
                <div className={`pay-methods${methods.length === 1 ? ' pay-methods--single' : ''}`}>
                  {methods.map((m) => (
                    <label key={m.id} className={`pay-method${chosenMethod === m.id ? ' is-selected' : ''}`}>
                      <input type="radio" name="featured-method" value={m.id} checked={chosenMethod === m.id} onChange={() => setMethod(m.id)} />
                      <span className="pay-method__dot" aria-hidden="true" />
                      <span className="pay-method__text">
                        <strong>{m.name}</strong>
                        <small>{m.hint}</small>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="featured-field">
                <label htmlFor="featured-ref">رقم العملية في إشعار التحويل <span aria-hidden="true">*</span></label>
                <input id="featured-ref" type="text" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} required autoComplete="off" />
              </div>

              <div className="featured-field">
                <label htmlFor="featured-proof">صورة إشعار التحويل <span aria-hidden="true">*</span></label>
                <FilePicker id="featured-proof" purpose="payment_proof" accept=".png,.jpg,.jpeg,.pdf" files={proof} onChange={setProof} disabled={submitting} />
              </div>

              <div className="featured-modal__actions">
                <button type="button" className="modal-btn modal-btn--ghost" onClick={() => setCheckoutPlan(null)} disabled={submitting}>إلغاء</button>
                <button type="submit" className="modal-btn modal-btn--primary" disabled={submitting || proof.some((f) => f.status === 'uploading')}>
                  {submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب للمراجعة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={cancelOpen}
        title="إلغاء طلب الاشتراك"
        message="سيُلغى طلبك ولن تراجعه الإدارة. إذا كنت قد حوّلت المبلغ فتواصل مع الدعم بدلاً من الإلغاء."
        confirmText="إلغاء الطلب"
        cancelText="رجوع"
        type="danger"
        isLoading={cancelling}
        onConfirm={cancelRequest}
        onCancel={() => setCancelOpen(false)}
      />

      {!isAuthenticated && (
        <p className="featured-guest-cta">لديك حساب مستقل؟ <Link to="/login" state={{ from: { pathname: '/featured' } }}>سجّل الدخول</Link> للاشتراك.</p>
      )}
      {!isAuthenticated && <Footer />}
    </div>
  );
}
