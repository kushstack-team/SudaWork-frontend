import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiX, FiPaperclip, FiPlus, FiEdit2, FiTrash2, FiArrowUp, FiArrowDown, FiSearch, FiStar, FiSlash } from 'react-icons/fi';
import { api } from '../../../services/api';
import { formatDate, paymentMethodLabel } from '../../../utils/formatters';
import ConfirmModal from '../../../components/common/ConfirmModal/ConfirmModal';
import FeaturedBadge from '../../../components/FeaturedBadge/FeaturedBadge';
import defaultAvatar from '../../../assets/default-avatar.svg';
import './AdminFeatured.css';

const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const FILTERS = [
  { id: 'PENDING', label: 'بانتظار المراجعة' },
  { id: 'ACTIVE', label: 'سارية الآن' },
  { id: 'APPROVED', label: 'المعتمدة' },
  { id: 'REJECTED', label: 'المرفوضة' },
  { id: 'REVOKED', label: 'الملغاة من الإدارة' },
  { id: 'all', label: 'الكل' },
];
const STATUS = {
  PENDING: { text: 'بانتظار المراجعة', tone: 'warn' },
  APPROVED: { text: 'معتمد', tone: 'ok' },
  REJECTED: { text: 'مرفوض', tone: 'bad' },
  CANCELLED: { text: 'ألغاه المستقل', tone: 'muted' },
  REVOKED: { text: 'أُلغي من الإدارة', tone: 'bad' },
};
const EMPTY_PLAN = { name: '', durationMonths: '1', priceUsd: '', benefits: [''], isHighlighted: false, isActive: true, sortOrder: '0' };
const MAX_BENEFITS = 12;

/**
 * Featured-freelancer program: review subscription requests (manual transfer
 * + proof), and manage the plans: name, duration, price in USD (users see it
 * in SDG at the current rate) and the benefits each plan card lists.
 */
export default function AdminFeaturedTab({ onSuccess: onSuccessProp, onError: onErrorProp, onPendingChange: onPendingProp }) {
  // The dashboard recreates its callbacks on every render; refs keep the
  // loaders below stable so they don't refetch in a loop.
  const callbacks = useRef({});
  useLayoutEffect(() => {
    callbacks.current = { onSuccess: onSuccessProp, onError: onErrorProp, onPendingChange: onPendingProp };
  });
  const onSuccess = useCallback((m) => callbacks.current.onSuccess?.(m), []);
  const onError = useCallback((m) => callbacks.current.onError?.(m), []);
  const onPendingChange = useCallback((n) => callbacks.current.onPendingChange?.(n), []);
  const [view, setView] = useState('requests');

  // ---------- Requests ----------
  const [filter, setFilter] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [requests, setRequests] = useState({ items: [], totalPages: 1, total: 0, pendingCount: 0 });
  const [reqState, setReqState] = useState('loading');
  const [busyId, setBusyId] = useState(null);
  const [reasonTarget, setReasonTarget] = useState(null); // { sub, action: 'reject' | 'revoke' }
  const [reason, setReason] = useState('');
  const [approveTarget, setApproveTarget] = useState(null);

  // ---------- Plans ----------
  const [plans, setPlans] = useState([]);
  const [plansState, setPlansState] = useState('loading');
  const [rate, setRate] = useState(null);
  const [editor, setEditor] = useState(null); // { id?, ...form }
  const [savingPlan, setSavingPlan] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadRequests = useCallback(async () => {
    setReqState((s) => (s === 'ready' ? 'refreshing' : 'loading'));
    try {
      const data = await api.admin.featuredSubscriptions({ status: filter, search: query || undefined, page, limit: 20 });
      setRequests(data);
      setReqState('ready');
      onPendingChange?.(data.pendingCount);
    } catch (err) {
      setReqState('error');
      onError?.(err.message);
    }
  }, [filter, query, page, onError, onPendingChange]);

  const loadPlans = useCallback(async () => {
    try {
      const [list, pricing] = await Promise.all([api.admin.featuredPlans(), api.admin.pricing()]);
      setPlans(list);
      setRate(pricing.usdRate || null);
      setPlansState('ready');
    } catch (err) {
      setPlansState('error');
      onError?.(err.message);
    }
  }, [onError]);

  useEffect(() => {
    const t = setTimeout(view === 'requests' ? loadRequests : loadPlans, 0);
    return () => clearTimeout(t);
  }, [view, loadRequests, loadPlans]);

  const act = async (id, fn, msg) => {
    setBusyId(id);
    try {
      await fn();
      onSuccess?.(msg);
      await loadRequests();
      return true;
    } catch (err) {
      onError?.(err.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const approve = async () => {
    const sub = approveTarget;
    setApproveTarget(null);
    await act(sub.id, () => api.admin.approveSubscription(sub.id), `تم تفعيل اشتراك ${sub.freelancerName}.`);
  };

  const submitReason = async (e) => {
    e.preventDefault();
    const { sub, action } = reasonTarget;
    const ok = await act(
      sub.id,
      () => (action === 'reject' ? api.admin.rejectSubscription(sub.id, reason.trim()) : api.admin.revokeSubscription(sub.id, reason.trim())),
      action === 'reject' ? 'تم رفض الطلب وإبلاغ المستقل.' : 'تم إلغاء الاشتراك وإبلاغ المستقل.'
    );
    if (ok) setReasonTarget(null);
  };

  // ---------- Plan editor ----------
  const openEditor = (plan) => {
    setEditor(plan
      ? {
        id: plan.id,
        name: plan.name,
        durationMonths: String(plan.durationMonths),
        priceUsd: String(plan.priceUsd),
        benefits: plan.benefits.length ? [...plan.benefits] : [''],
        isHighlighted: plan.isHighlighted,
        isActive: plan.isActive,
        sortOrder: String(plan.sortOrder),
      }
      : { ...EMPTY_PLAN, benefits: [''] });
  };
  const setField = (key, value) => setEditor((e) => ({ ...e, [key]: value }));
  const setBenefit = (i, value) => setEditor((e) => ({ ...e, benefits: e.benefits.map((b, j) => (j === i ? value : b)) }));
  const moveBenefit = (i, d) => setEditor((e) => {
    const next = [...e.benefits];
    const j = i + d;
    if (j < 0 || j >= next.length) return e;
    [next[i], next[j]] = [next[j], next[i]];
    return { ...e, benefits: next };
  });
  const removeBenefit = (i) => setEditor((e) => ({ ...e, benefits: e.benefits.length > 1 ? e.benefits.filter((_, j) => j !== i) : [''] }));
  const addBenefit = () => setEditor((e) => (e.benefits.length >= MAX_BENEFITS ? e : { ...e, benefits: [...e.benefits, ''] }));

  const editorPayload = editor && {
    name: editor.name.trim(),
    durationMonths: Number(editor.durationMonths),
    priceUsd: Number(editor.priceUsd),
    benefits: editor.benefits.map((b) => b.trim()).filter(Boolean),
    isHighlighted: editor.isHighlighted,
    isActive: editor.isActive,
    sortOrder: Number(editor.sortOrder) || 0,
  };
  const editorError = !editor ? ''
    : editorPayload.name.length < 2 ? 'اكتب اسماً للباقة.'
      : !(Number.isInteger(editorPayload.durationMonths) && editorPayload.durationMonths >= 1 && editorPayload.durationMonths <= 36) ? 'المدة بين 1 و36 شهراً.'
        : !(editorPayload.priceUsd > 0) ? 'السعر بالدولار يجب أن يكون أكبر من صفر.'
          : editorPayload.benefits.length === 0 ? 'أضف ميزة واحدة على الأقل.'
            : editorPayload.benefits.some((b) => b.length > 150) ? 'كل ميزة 150 حرفاً كحد أقصى.'
              : '';

  const savePlan = async (e) => {
    e.preventDefault();
    if (editorError) return;
    setSavingPlan(true);
    try {
      const list = editor.id
        ? await api.admin.updateFeaturedPlan(editor.id, editorPayload)
        : await api.admin.createFeaturedPlan(editorPayload);
      setPlans(list);
      setEditor(null);
      onSuccess?.('تم حفظ الباقة.');
    } catch (err) {
      onError?.(err.message);
    } finally {
      setSavingPlan(false);
    }
  };

  const togglePlan = async (plan, changes, msg) => {
    try {
      setPlans(await api.admin.updateFeaturedPlan(plan.id, changes));
      onSuccess?.(msg);
    } catch (err) {
      onError?.(err.message);
    }
  };

  const deletePlan = async () => {
    const plan = deleteTarget;
    setDeleteTarget(null);
    try {
      setPlans(await api.admin.deleteFeaturedPlan(plan.id));
      onSuccess?.(plan.subscriptionsCount > 0 ? 'للباقة اشتراكات سابقة، لذلك تم إخفاؤها بدلاً من حذفها.' : 'تم حذف الباقة.');
    } catch (err) {
      onError?.(err.message);
    }
  };

  const switchView = (next) => {
    if (next === view) return;
    setView(next);
    window.scrollTo(0, 0);
  };

  const goToPage = (next) => {
    setPage(next);
    window.scrollTo(0, 0);
  };

  return (
    <div className="admin-tab-content">
      <div className="af-switch" role="tablist" aria-label="أقسام برنامج المستقل المميز">
        <button type="button" role="tab" aria-selected={view === 'requests'} className={view === 'requests' ? 'is-active' : ''} onClick={() => switchView('requests')}>
          طلبات الاشتراك {requests.pendingCount > 0 && <span className="af-count">{requests.pendingCount}</span>}
        </button>
        <button type="button" role="tab" aria-selected={view === 'plans'} className={view === 'plans' ? 'is-active' : ''} onClick={() => switchView('plans')}>
          الباقات والمزايا
        </button>
      </div>

      {view === 'requests' && (
        <section className="admin-card-section">
          <div className="section-header">
            <div>
              <h3 className="section-title">طلبات الاشتراك</h3>
              <p className="section-desc">طابق رقم العملية والمبلغ مع كشف الحساب ثم فعّل الاشتراك. التجديد قبل الانتهاء يُضاف بعد تاريخ الانتهاء الحالي.</p>
            </div>
          </div>

          <div className="af-toolbar">
            <div className="af-filters" role="tablist" aria-label="حالة الطلب">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? 'is-active' : ''} onClick={() => { setFilter(f.id); setPage(1); }}>
                  {f.label}
                </button>
              ))}
            </div>
            <label className="af-search">
              <FiSearch aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="الاسم أو البريد أو رقم العملية" aria-label="بحث في الطلبات" />
            </label>
          </div>

          <div className="admin-table-wrapper" aria-busy={reqState !== 'ready'}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>المستقل</th>
                  <th>الباقة</th>
                  <th>المبلغ</th>
                  <th>التحويل</th>
                  <th>التاريخ</th>
                  <th>الحالة</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {reqState === 'loading' && <tr><td colSpan="7" className="empty-table-cell">جارٍ التحميل...</td></tr>}
                {reqState === 'error' && <tr><td colSpan="7" className="empty-table-cell">تعذر تحميل الطلبات. <button type="button" className="af-link" onClick={loadRequests}>إعادة المحاولة</button></td></tr>}
                {(reqState === 'ready' || reqState === 'refreshing') && requests.items.length === 0 && (
                  <tr><td colSpan="7" className="empty-table-cell">لا توجد طلبات.</td></tr>
                )}
                {reqState !== 'loading' && reqState !== 'error' && requests.items.map((s) => {
                  const st = STATUS[s.status] || { text: s.status, tone: 'muted' };
                  const active = s.status === 'APPROVED' && s.endsAt && new Date(s.endsAt) > new Date();
                  return (
                    <tr key={s.id}>
                      <td>
                        <div className="af-person">
                          <img src={s.freelancerAvatar || defaultAvatar} alt="" />
                          <div>
                            <Link to={`/freelancers/${s.freelancerId}`} className="table-link" target="_blank" rel="noopener noreferrer">{s.freelancerName}</Link>
                            <span dir="ltr">{s.freelancerEmail}</span>
                          </div>
                        </div>
                      </td>
                      <td>{s.planName}<div className="input-hint">{s.durationMonths} شهر</div></td>
                      <td className="font-bold">
                        {fmt(s.amount)} ج.س
                        {s.priceUsd !== null && <div className="input-hint">${fmt(s.priceUsd)} × {fmt(s.exchangeRate)}</div>}
                      </td>
                      <td>
                        {paymentMethodLabel(s.paymentMethod)}
                        <div className="font-mono">{s.transactionReference}</div>
                        {s.proof && (
                          <button type="button" className="table-link" onClick={() => api.uploads.open(s.proof)}>
                            <FiPaperclip aria-hidden="true" /> عرض الإشعار
                          </button>
                        )}
                      </td>
                      <td>
                        {formatDate(s.createdAt)}
                        {s.status === 'APPROVED' && s.endsAt && <div className="input-hint">{formatDate(s.startsAt)} ← {formatDate(s.endsAt)}</div>}
                      </td>
                      <td>
                        <span className={`af-pill af-pill--${st.tone}`}>{st.text}</span>
                        {s.reviewNote && <div className="input-hint">{s.reviewNote}</div>}
                        {s.reviewedByName && <div className="input-hint">بواسطة {s.reviewedByName}</div>}
                      </td>
                      <td>
                        {s.status === 'PENDING' ? (
                          <div className="table-action-btns">
                            <button type="button" className="btn-approve" disabled={busyId === s.id} onClick={() => setApproveTarget(s)}>
                              <FiCheck aria-hidden="true" /> <span>تفعيل</span>
                            </button>
                            <button type="button" className="btn-reject" disabled={busyId === s.id} onClick={() => { setReason(''); setReasonTarget({ sub: s, action: 'reject' }); }}>
                              <FiX aria-hidden="true" /> <span>رفض</span>
                            </button>
                          </div>
                        ) : active ? (
                          <button type="button" className="btn-reject" disabled={busyId === s.id} onClick={() => { setReason(''); setReasonTarget({ sub: s, action: 'revoke' }); }}>
                            <FiSlash aria-hidden="true" /> <span>إلغاء الاشتراك</span>
                          </button>
                        ) : (
                          <span className="action-completed-text">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {requests.totalPages > 1 && (
            <nav className="af-pager" aria-label="صفحات الطلبات">
              <button type="button" onClick={() => goToPage(Math.max(1, page - 1))} disabled={page <= 1}>السابق</button>
              <span>صفحة {page} من {requests.totalPages}</span>
              <button type="button" onClick={() => goToPage(Math.min(requests.totalPages, page + 1))} disabled={page >= requests.totalPages}>التالي</button>
            </nav>
          )}
        </section>
      )}

      {view === 'plans' && (
        <section className="admin-card-section">
          <div className="section-header">
            <div>
              <h3 className="section-title">الباقات</h3>
              <p className="section-desc">
                حدد السعر بالدولار؛ يراه المستقلون بالجنيه حسب سعر الصرف الحالي
                {rate ? ` (${fmt(rate)} ج.س للدولار)` : ''}. تظهر المزايا في بطاقة الباقة بنفس الترتيب.
              </p>
            </div>
            <button type="button" className="modal-primary-btn" onClick={() => openEditor(null)}>
              <FiPlus aria-hidden="true" /> باقة جديدة
            </button>
          </div>

          {!rate && plansState === 'ready' && (
            <div className="af-callout af-callout--warn" role="status">
              لم يُحدَّد سعر الدولار بعد، لذلك لا يمكن للمستقلين الاشتراك. حدده من «سعر الصرف والأسعار».
            </div>
          )}

          {plansState === 'loading' && <p className="af-muted">جارٍ التحميل...</p>}
          {plansState === 'error' && <p className="af-muted">تعذر تحميل الباقات. <button type="button" className="af-link" onClick={loadPlans}>إعادة المحاولة</button></p>}

          {plansState === 'ready' && (
            <div className="af-plans">
              {plans.map((p) => (
                <article key={p.id} className={`af-plan${p.isHighlighted ? ' is-highlighted' : ''}${p.isActive ? '' : ' is-hidden'}`}>
                  <header>
                    <div>
                      <h4>{p.name} {p.isHighlighted && <span className="af-pill af-pill--info"><FiStar aria-hidden="true" /> مميزة</span>}</h4>
                      <span className="af-muted">{p.durationMonths} شهر · ترتيب {p.sortOrder}{p.isActive ? '' : ' · مخفية'}</span>
                    </div>
                    <div className="af-plan__price">
                      <strong>${fmt(p.priceUsd)}</strong>
                      <span>{p.price ? `${fmt(p.price)} ج.س` : '—'}</span>
                    </div>
                  </header>
                  <ul>
                    {p.benefits.map((b) => <li key={b}><FiCheck aria-hidden="true" /> {b}</li>)}
                  </ul>
                  <footer>
                    <span className="af-muted">{fmt(p.subscriptionsCount)} اشتراك</span>
                    <div className="table-action-btns">
                      <button type="button" className="af-icon-btn" onClick={() => openEditor(p)}><FiEdit2 aria-hidden="true" /> تعديل</button>
                      <button type="button" className="af-icon-btn" onClick={() => togglePlan(p, { isActive: !p.isActive }, p.isActive ? 'تم إخفاء الباقة.' : 'تم إظهار الباقة.')}>
                        {p.isActive ? 'إخفاء' : 'إظهار'}
                      </button>
                      <button type="button" className="af-icon-btn is-danger" onClick={() => setDeleteTarget(p)} aria-label={`حذف ${p.name}`}><FiTrash2 aria-hidden="true" /></button>
                    </div>
                  </footer>
                </article>
              ))}
              {plans.length === 0 && <p className="af-muted">لا توجد باقات. أضف باقة جديدة.</p>}
            </div>
          )}
        </section>
      )}

      {/* Reject / revoke reason */}
      {reasonTarget && (
        <div className="admin-modal-backdrop" onClick={() => busyId === null && setReasonTarget(null)}>
          <div className="admin-modal-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="af-reason-title">
            <div className="modal-header">
              <h3 id="af-reason-title">{reasonTarget.action === 'reject' ? 'رفض طلب الاشتراك' : 'إلغاء اشتراك ساري'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setReasonTarget(null)} disabled={busyId !== null} aria-label="إغلاق"><FiX /></button>
            </div>
            <form onSubmit={submitReason} className="modal-form">
              {reasonTarget.action === 'revoke' && (
                <p className="af-callout af-callout--warn">
                  تُسحب المدة المتبقية من هذا الاشتراك فقط ({reasonTarget.sub.planName})، وتبقى أي فترة أخرى مدفوعة. الاسترداد المالي يتم خارج المنصة.
                </p>
              )}
              <div className="form-group">
                <label className="form-label" htmlFor="af-reason">السبب (سيظهر للمستقل):</label>
                <textarea id="af-reason" rows="3" className="modal-textarea" value={reason} maxLength={2000} onChange={(e) => setReason(e.target.value)} required
                  placeholder={reasonTarget.action === 'reject' ? 'مثال: لم نجد تحويلاً بهذا الرقم، يرجى التأكد وإرسال طلب جديد.' : 'مثال: تم استرداد المبلغ بناءً على طلبك.'} />
              </div>
              <div className="modal-actions">
                <button type="submit" className="modal-danger-btn" disabled={busyId !== null || reason.trim().length < 3}>
                  <FiX aria-hidden="true" /> <span>{busyId !== null ? 'جارٍ التنفيذ...' : 'تأكيد'}</span>
                </button>
                <button type="button" className="modal-secondary-btn" disabled={busyId !== null} onClick={() => setReasonTarget(null)}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Plan editor */}
      {editor && (
        <div className="admin-modal-backdrop" onClick={() => !savingPlan && setEditor(null)}>
          <div className="admin-modal-dialog af-editor" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="af-editor-title">
            <div className="modal-header">
              <h3 id="af-editor-title">{editor.id ? 'تعديل الباقة' : 'باقة جديدة'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setEditor(null)} disabled={savingPlan} aria-label="إغلاق"><FiX /></button>
            </div>
            <form onSubmit={savePlan} className="modal-form">
              <div className="af-editor__row">
                <label className="af-field">
                  <span>اسم الباقة</span>
                  <input type="text" value={editor.name} maxLength={100} onChange={(e) => setField('name', e.target.value)} placeholder="مثال: 6 أشهر" />
                </label>
                <label className="af-field af-field--sm">
                  <span>المدة (أشهر)</span>
                  <input type="number" min="1" max="36" dir="ltr" value={editor.durationMonths} onChange={(e) => setField('durationMonths', e.target.value)} />
                </label>
              </div>
              <div className="af-editor__row">
                <label className="af-field">
                  <span>السعر بالدولار</span>
                  <div className="af-affix">
                    <input type="text" inputMode="decimal" dir="ltr" value={editor.priceUsd} onChange={(e) => setField('priceUsd', e.target.value)} placeholder="25" />
                    <em>$</em>
                  </div>
                  <small>
                    {rate && Number(editor.priceUsd) > 0
                      ? `يراه المستقل: ${fmt(Math.round(Number(editor.priceUsd) * rate))} ج.س${Number(editor.durationMonths) > 1 ? ` (${fmt(Math.round((Number(editor.priceUsd) * rate) / Number(editor.durationMonths)))} ج.س شهرياً)` : ''}`
                      : 'يُحسب بالجنيه حسب سعر الصرف الحالي.'}
                  </small>
                </label>
                <label className="af-field af-field--sm">
                  <span>الترتيب</span>
                  <input type="number" min="0" max="1000" dir="ltr" value={editor.sortOrder} onChange={(e) => setField('sortOrder', e.target.value)} />
                </label>
              </div>

              <fieldset className="af-benefits">
                <legend>المزايا ({editor.benefits.filter((b) => b.trim()).length}/{MAX_BENEFITS})</legend>
                {editor.benefits.map((b, i) => (
                  <div key={i} className="af-benefit">
                    <input type="text" value={b} maxLength={150} onChange={(e) => setBenefit(i, e.target.value)} placeholder="مثال: علامة التوثيق الزرقاء بجانب اسمك" aria-label={`الميزة ${i + 1}`} />
                    <button type="button" onClick={() => moveBenefit(i, -1)} disabled={i === 0} aria-label="أعلى"><FiArrowUp /></button>
                    <button type="button" onClick={() => moveBenefit(i, 1)} disabled={i === editor.benefits.length - 1} aria-label="أسفل"><FiArrowDown /></button>
                    <button type="button" onClick={() => removeBenefit(i)} aria-label="حذف الميزة"><FiTrash2 /></button>
                  </div>
                ))}
                <button type="button" className="af-link" onClick={addBenefit} disabled={editor.benefits.length >= MAX_BENEFITS}><FiPlus aria-hidden="true" /> إضافة ميزة</button>
              </fieldset>

              <div className="af-editor__toggles">
                <label><input type="checkbox" checked={editor.isHighlighted} onChange={(e) => setField('isHighlighted', e.target.checked)} /> إبرازها كـ«الأكثر اختياراً»</label>
                <label><input type="checkbox" checked={editor.isActive} onChange={(e) => setField('isActive', e.target.checked)} /> ظاهرة للمستقلين</label>
              </div>

              {editorError && <p className="af-error">{editorError}</p>}
              <p className="af-muted af-editor__note"><FeaturedBadge size={14} /> تغيير السعر لا يؤثر على الطلبات المرسلة سابقاً؛ يُثبَّت المبلغ عند إرسال الطلب.</p>

              <div className="modal-actions">
                <button type="submit" className="modal-primary-btn" disabled={savingPlan || Boolean(editorError)}>{savingPlan ? 'جارٍ الحفظ...' : 'حفظ الباقة'}</button>
                <button type="button" className="modal-secondary-btn" disabled={savingPlan} onClick={() => setEditor(null)}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(approveTarget)}
        title="تفعيل الاشتراك"
        message={approveTarget ? `هل تأكدت من وصول ${fmt(approveTarget.amount)} ج.س (رقم العملية ${approveTarget.transactionReference})؟ سيُفعَّل اشتراك ${approveTarget.freelancerName} لمدة ${approveTarget.durationMonths} شهر.` : ''}
        confirmText="تفعيل"
        cancelText="تراجع"
        type="success"
        onConfirm={approve}
        onCancel={() => setApproveTarget(null)}
      />
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="حذف الباقة"
        message={deleteTarget ? (deleteTarget.subscriptionsCount > 0
          ? `للباقة «${deleteTarget.name}» اشتراكات سابقة، لذلك ستُخفى بدلاً من حذفها حفاظاً على السجل.`
          : `سيتم حذف الباقة «${deleteTarget.name}» نهائياً.`) : ''}
        confirmText="متابعة"
        cancelText="تراجع"
        type="danger"
        onConfirm={deletePlan}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
