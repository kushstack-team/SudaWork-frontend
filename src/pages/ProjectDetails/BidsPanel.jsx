import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FiX, FiTrendingDown, FiTrendingUp, FiBarChart2, FiUsers } from 'react-icons/fi';
import FeaturedBadge from '../../components/FeaturedBadge/FeaturedBadge';
import RatingBadge from '../../components/RatingBadge/RatingBadge';
import { ErrorState, CardListSkeleton } from '../../components/common';
import useApiData from '../../hooks/useApiData';
import { api } from '../../services/api';
import { getErrorMessage } from '../../utils/errorHandler';
import defaultAvatar from '../../assets/default-avatar.svg';
import './BidsPanel.css';

const sdg = (n) => (n === null || n === undefined ? '—' : `${Number(n).toLocaleString('en-US')} ج.س`);
const STATUS = { PENDING: 'معلق', ACCEPTED: 'مقبول', REJECTED: 'مستبعد' };

/**
 * Every bid on a project with its price and delivery time: a featured
 * freelancer benefit. Cover letters stay private to the client. The server
 * decides who may see this (403 FEATURED_REQUIRED otherwise).
 */
export default function BidsPanel({ projectId, onClose, onUpgrade }) {
  const { data, loading, error, reload } = useApiData(() => api.projects.bids(projectId), [projectId]);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const needsUpgrade = error?.code === 'FEATURED_REQUIRED';

  return (
    <div className="bids-panel-backdrop" onClick={onClose}>
      <aside className="bids-panel" role="dialog" aria-modal="true" aria-labelledby="bids-panel-title" onClick={(e) => e.stopPropagation()}>
        <header className="bids-panel__head">
          <div>
            <h3 id="bids-panel-title">العروض المقدمة على المشروع</h3>
            <span className="bids-panel__perk"><FeaturedBadge size={14} /> ميزة المستقل المميز</span>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="إغلاق"><FiX /></button>
        </header>

        <div className="bids-panel__body">
          {loading ? (
            <CardListSkeleton count={3} withAvatar />
          ) : needsUpgrade ? (
            <div className="bids-panel__upgrade">
              <p>انتهى اشتراكك في برنامج المستقل المميز. جدّد اشتراكك لعرض العروض الأخرى.</p>
              <button type="button" className="bids-panel__upgrade-btn" onClick={onUpgrade}>عرض الباقات</button>
            </div>
          ) : error ? (
            <ErrorState title="تعذر تحميل العروض" description={getErrorMessage(error)} onRetry={reload} />
          ) : (
            <>
              <div className="bids-summary" aria-label="ملخص العروض">
                <div><FiUsers /><span>عدد العروض</span><strong>{data.summary.count}</strong></div>
                <div><FiTrendingDown /><span>أقل عرض</span><strong>{sdg(data.summary.lowest)}</strong></div>
                <div><FiBarChart2 /><span>المتوسط</span><strong>{sdg(data.summary.average)}</strong></div>
                <div><FiTrendingUp /><span>أعلى عرض</span><strong>{sdg(data.summary.highest)}</strong></div>
              </div>

              {data.bids.length === 0 ? (
                <p className="bids-panel__empty">لا توجد عروض على هذا المشروع بعد. كن أول من يقدّم.</p>
              ) : (
                <ol className="bids-list">
                  {data.bids.map((b) => (
                    <li key={b.id} className={`bid-row${b.isFeatured ? ' bid-row--featured' : ''}${b.isMine ? ' bid-row--mine' : ''}`}>
                      <img src={b.freelancerPhoto || defaultAvatar} alt="" className="bid-row__avatar" />
                      <div className="bid-row__who">
                        <span className="bid-row__name">
                          <Link to={`/freelancers/${b.freelancerId}`}>{b.freelancerName}</Link>
                          {b.isFeatured && <FeaturedBadge size={15} />}
                          {b.isMine && <span className="bid-row__mine">عرضك</span>}
                        </span>
                        <span className="bid-row__title">{b.freelancerTitle}</span>
                        <RatingBadge rating={b.freelancerRating} count={b.freelancerReviews} size="sm" />
                      </div>
                      <div className="bid-row__terms">
                        <strong>{sdg(b.bidAmount)}</strong>
                        <span>{b.deliveryTime} يوم</span>
                        {b.rawStatus !== 'PENDING' && <span className="bid-row__status">{STATUS[b.rawStatus] || b.status}</span>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              <p className="bids-panel__note">تظهر الأسعار ومدد التسليم فقط؛ رسائل العروض خاصة بصاحب المشروع.</p>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
