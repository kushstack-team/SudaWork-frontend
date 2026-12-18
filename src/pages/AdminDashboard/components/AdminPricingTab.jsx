import { useEffect, useState } from 'react';
import { FiAlertTriangle, FiRefreshCw, FiSave, FiInfo } from 'react-icons/fi';
import { api } from '../../../services/api';
import { formatDateTime } from '../../../utils/formatters';
import ConfirmModal from '../../../components/common/ConfirmModal/ConfirmModal';
import './AdminFeatured.css';

const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const toNumber = (v) => {
  const n = Number(String(v).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : NaN;
};

/**
 * Exchange rate (SDG per 1 USD) and the platform minimum for project budgets
 * and bids, in USD. Users only ever see SDG: when the rate changes, the server
 * reprices unagreed amounts (open/pending projects and pending bids) in one
 * transaction. Agreed contracts and money already paid never change.
 */
export default function AdminPricingTab({ onSuccess, onError, onSaved }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading');
  const [rate, setRate] = useState('');
  const [minUsd, setMinUsd] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setState('loading');
    try {
      const d = await api.admin.pricing();
      setData(d);
      setRate(d.usdRate ? String(d.usdRate) : '');
      setMinUsd(String(d.minProjectBudgetUsd ?? 50));
      setState('ready');
    } catch {
      setState('error');
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const rateNum = toNumber(rate);
  const minNum = toNumber(minUsd);
  const error = !rate ? 'أدخل سعر الدولار بالجنيه.'
    : !(rateNum > 0) ? 'سعر الدولار يجب أن يكون رقماً أكبر من صفر.'
      : !(minNum >= 0) ? 'الحد الأدنى يجب أن يكون صفراً أو أكثر.'
        : '';
  const previewSdg = !error ? Math.round(minNum * rateNum) : null;
  const changed = data && (rateNum !== Number(data.usdRate) || minNum !== Number(data.minProjectBudgetUsd));
  const rateChanged = data && rateNum !== Number(data.usdRate);
  const pct = data?.usdRate && rateChanged && rateNum > 0 ? ((rateNum - data.usdRate) / data.usdRate) * 100 : null;

  const save = async () => {
    setSaving(true);
    try {
      const result = await api.admin.savePricing({ usdRate: rateNum, minProjectBudgetUsd: minNum });
      setConfirm(false);
      const { projects = 0, proposals = 0 } = result.repriced || {};
      onSuccess?.(rateChanged && data.usdRate
        ? `تم حفظ السعر وتحديث ${fmt(projects)} مشروع و${fmt(proposals)} عرض بالسعر الجديد.`
        : 'تم حفظ إعدادات التسعير.');
      onSaved?.();
      load();
    } catch (err) {
      setConfirm(false);
      onError?.(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (state === 'loading') return <div className="admin-tab-content"><p className="af-muted">جارٍ التحميل...</p></div>;
  if (state === 'error') {
    return (
      <div className="admin-tab-content">
        <p className="af-muted">تعذر تحميل إعدادات التسعير. <button type="button" className="af-link" onClick={load}><FiRefreshCw /> إعادة المحاولة</button></p>
      </div>
    );
  }

  return (
    <div className="admin-tab-content">
      <section className="admin-card-section">
        <div className="section-header">
          <div>
            <h3 className="section-title">سعر الصرف والحد الأدنى للأسعار</h3>
            <p className="section-desc">
              تُحفظ الميزانيات والعروض غير المتفق عليها بالدولار، وتُعرض للمستخدمين بالجنيه حسب السعر الذي تحدده هنا.
              عند تغيير السعر تتحدث تلقائياً؛ أما العقود والمبالغ المدفوعة فلا تتغير.
            </p>
          </div>
        </div>

        {!data.usdRate && (
          <div className="af-callout af-callout--warn" role="status">
            <FiAlertTriangle aria-hidden="true" />
            <span>لم يُحدَّد سعر الدولار بعد: لا يُطبَّق حد أدنى للأسعار، ولا يمكن الاشتراك في برنامج المستقل المميز حتى تحدده.</span>
          </div>
        )}

        <div className="af-pricing-grid">
          <label className="af-field">
            <span>سعر 1 دولار أمريكي بالجنيه السوداني</span>
            <div className="af-affix">
              <input type="text" inputMode="decimal" dir="ltr" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="13000" />
              <em>ج.س</em>
            </div>
            {data.usdRate ? (
              <small>
                السعر الحالي: {fmt(data.usdRate)} ج.س{data.rateUpdatedAt ? ` · آخر تحديث ${formatDateTime(data.rateUpdatedAt)}` : ''}
                {pct !== null && <b className={pct > 0 ? 'af-up' : 'af-down'}> ({pct > 0 ? '+' : ''}{pct.toFixed(1)}%)</b>}
              </small>
            ) : <small>مثال: 13000</small>}
          </label>

          <label className="af-field">
            <span>الحد الأدنى لميزانية المشروع والعرض (بالدولار)</span>
            <div className="af-affix">
              <input type="text" inputMode="decimal" dir="ltr" value={minUsd} onChange={(e) => setMinUsd(e.target.value)} placeholder="50" />
              <em>$</em>
            </div>
            <small>ضع 0 لإلغاء الحد الأدنى.</small>
          </label>

          <div className="af-preview" aria-live="polite">
            <span>يظهر للمستخدمين كحد أدنى</span>
            <strong>{previewSdg === null ? '—' : previewSdg === 0 ? 'لا يوجد حد أدنى' : `${fmt(previewSdg)} ج.س`}</strong>
            <small>لا يرى المستخدمون الدولار أبداً.</small>
          </div>
        </div>

        {rateChanged && data.usdRate > 0 && (
          <div className="af-callout" role="status">
            <FiInfo aria-hidden="true" />
            <span>
              سيُعاد تسعير {fmt(data.affected.projects)} مشروع (بانتظار المراجعة أو مفتوح أو مرفوض) و{fmt(data.affected.proposals)} عرض معلّق
              بنسبة تغيّر السعر. لن تتأثر العقود القائمة.
            </span>
          </div>
        )}

        {error && <p className="af-error"><FiAlertTriangle aria-hidden="true" /> {error}</p>}

        <div className="af-actions">
          <button type="button" className="modal-primary-btn" disabled={Boolean(error) || !changed || saving} onClick={() => setConfirm(true)}>
            <FiSave aria-hidden="true" /> حفظ
          </button>
        </div>
      </section>

      <ConfirmModal
        isOpen={confirm}
        title="تأكيد تحديث التسعير"
        message={rateChanged && data.usdRate
          ? `سيتغير سعر الدولار من ${fmt(data.usdRate)} إلى ${fmt(rateNum)} ج.س، وتتحدث ميزانيات المشاريع المفتوحة والعروض المعلّقة تلقائياً. هل تريد المتابعة؟`
          : `سيُحفظ السعر ${fmt(rateNum)} ج.س للدولار والحد الأدنى ${fmt(minNum)} دولار (${fmt(previewSdg)} ج.س). هل تريد المتابعة؟`}
        confirmText="حفظ وتطبيق"
        cancelText="تراجع"
        type="warning"
        isLoading={saving}
        onConfirm={save}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
