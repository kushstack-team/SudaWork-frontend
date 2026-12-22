import { useEffect, useState } from 'react';
import { FiLock, FiRotateCcw, FiX } from 'react-icons/fi';
import { CLOSE_REASONS } from '../../constants/projectStatuses';
import '../../components/common/ConfirmModal/ConfirmModal.css';
import './ProjectLifecycleModals.css';

// Escape closes, and the page behind does not scroll, while a dialog is open.
const useDialog = (open, busy, onCancel) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, busy, onCancel]);
};

function Dialog({ titleId, title, icon, busy, onCancel, children }) {
  return (
    <div className="confirm-modal-overlay" onClick={!busy ? onCancel : undefined} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="confirm-modal-box lifecycle-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="confirm-modal-close" onClick={onCancel} disabled={busy} aria-label="إغلاق">
          <FiX />
        </button>
        <div className="confirm-modal-header">
          <div className="confirm-icon-wrapper info">{icon}</div>
          <h3 id={titleId} className="confirm-modal-title">{title}</h3>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * Close a project before hiring. Asks why (required), with a short note for
 * "other". Proposals and conversations are kept; the project can be reopened.
 */
export function CloseProjectModal({ project, busy, error, onConfirm, onCancel }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState('');
  useDialog(Boolean(project), busy, onCancel);
  if (!project) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!reason) return setLocalError('اختر سبب إغلاق المشروع.');
    if (reason === 'OTHER' && !note.trim()) return setLocalError('اكتب السبب باختصار.');
    setLocalError('');
    onConfirm({ reason, note: reason === 'OTHER' ? note.trim() : undefined });
  };

  const count = project.proposalsCount;
  return (
    <Dialog titleId="close-project-title" title="إغلاق المشروع" icon={<FiLock className="confirm-icon info" />} busy={busy} onCancel={onCancel}>
      <form onSubmit={submit}>
        <div className="confirm-modal-body">
          <p className="confirm-modal-message">
            سيختفي «{project.title}» من سوق المشاريع ويتوقف عن استقبال عروض جديدة.
            {count > 0 ? ` العروض المقدمة (${count}) والمحادثات تبقى محفوظة، ويمكنك قبول أحدها أو إعادة فتح المشروع لاحقاً.` : ' يمكنك إعادة فتحه لاحقاً.'}
          </p>

          <fieldset className="lifecycle-reasons">
            <legend>سبب الإغلاق *</legend>
            {CLOSE_REASONS.map((r) => (
              <label key={r.id} className={`lifecycle-reason${reason === r.id ? ' is-selected' : ''}`}>
                <input type="radio" name="close-reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} disabled={busy} />
                <span>{r.label}</span>
              </label>
            ))}
          </fieldset>

          {reason === 'OTHER' && (
            <div className="lifecycle-field">
              <label htmlFor="close-note">اكتب السبب *</label>
              <textarea id="close-note" rows="2" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} disabled={busy} />
            </div>
          )}

          {(localError || error) && <p className="lifecycle-error" role="alert">{localError || error}</p>}
        </div>
        <div className="confirm-modal-actions">
          <button type="submit" className="btn-confirm warning" disabled={busy}>{busy ? 'جاري الإغلاق...' : 'إغلاق المشروع'}</button>
          <button type="button" className="btn-cancel" onClick={onCancel} disabled={busy}>تراجع</button>
        </div>
      </form>
    </Dialog>
  );
}

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Reopen a closed project. A deadline that has passed must be replaced,
 * otherwise the project would be open yet hidden from freelancers.
 */
export function ReopenProjectModal({ project, busy, error, onConfirm, onCancel }) {
  const [deadline, setDeadline] = useState('');
  const [localError, setLocalError] = useState('');
  useDialog(Boolean(project), busy, onCancel);
  if (!project) return null;

  const needsDeadline = project.deadlinePassed;
  const backToReview = project.reopenStatus === 'PENDING_REVIEW';
  const backToRejected = project.reopenStatus === 'REJECTED';

  const submit = (e) => {
    e.preventDefault();
    if (needsDeadline && !deadline) return setLocalError('انتهى الموعد السابق. اختر موعداً جديداً.');
    setLocalError('');
    // End of the chosen day, so "today + 1" is not already past in another time zone.
    onConfirm(deadline ? { deadline: new Date(`${deadline}T23:59:59`).toISOString() } : {});
  };

  return (
    <Dialog titleId="reopen-project-title" title="إعادة فتح المشروع" icon={<FiRotateCcw className="confirm-icon info" />} busy={busy} onCancel={onCancel}>
      <form onSubmit={submit}>
        <div className="confirm-modal-body">
          <p className="confirm-modal-message">
            {backToReview
              ? `سيعود «${project.title}» إلى مراجعة الإدارة، ثم يظهر للمستقلين بعد الموافقة.`
              : backToRejected
                ? `سيعود «${project.title}» إلى حالة «مرفوض». عدّله بعد ذلك لإعادة إرساله للمراجعة.`
                : `سيعود «${project.title}» إلى سوق المشاريع ويستقبل العروض من جديد، وتبقى العروض السابقة قائمة.`}
          </p>
          <div className="lifecycle-field">
            <label htmlFor="reopen-deadline">
              {needsDeadline ? 'موعد التسليم الجديد *' : 'موعد تسليم جديد (اختياري)'}
            </label>
            <input id="reopen-deadline" type="date" min={tomorrow()} value={deadline} onChange={(e) => setDeadline(e.target.value)} disabled={busy} required={needsDeadline} />
            {!needsDeadline && project.deadline && <small>الموعد الحالي: {project.deadline}</small>}
          </div>
          {(localError || error) && <p className="lifecycle-error" role="alert">{localError || error}</p>}
        </div>
        <div className="confirm-modal-actions">
          <button type="submit" className="btn-confirm success" disabled={busy}>{busy ? 'جاري الفتح...' : 'إعادة فتح المشروع'}</button>
          <button type="button" className="btn-cancel" onClick={onCancel} disabled={busy}>تراجع</button>
        </div>
      </form>
    </Dialog>
  );
}
