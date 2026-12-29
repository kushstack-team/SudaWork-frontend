import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiShare2, FiTrendingUp, FiMessageCircle } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import { usePlatform } from '../../context/platform';
import { api } from '../../services/api';
import './Careers.css';

const FALLBACK_WHATSAPP_PHONE = '+260798552460';

export default function Careers() {
  const { settings: platformSettings } = usePlatform();
  const [fetchedPhone, setFetchedPhone] = useState('');

  useEffect(() => {
    if (!platformSettings?.contact_info?.phone) {
      api.settings.getPublic()
        .then((data) => {
          if (data?.contact_info?.phone) {
            setFetchedPhone(data.contact_info.phone);
          }
        })
        .catch(() => {});
    }
  }, [platformSettings]);

  const supportPhone = platformSettings?.contact_info?.phone || fetchedPhone || FALLBACK_WHATSAPP_PHONE;
  const whatsappDigits = String(supportPhone).replace(/\D/g, '').replace(/^00/, '');
  const whatsappText = encodeURIComponent('مرحباً، أرغب في التعاون مع سوداوورك في مجال التسويق.');
  const whatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}?text=${whatsappText}` : '';

  return (
    <div className="careers-page" dir="rtl">
      <div className="careers-container">
        <div className="careers-header">
          <span className="careers-badge">التعاون التسويقي</span>
          <h1 className="careers-title">فرص التسويق في سوداوورك</h1>
          <p className="careers-subtitle">
            نركّز حالياً على التعاون في مجال التسويق فقط. إذا كنت تستطيع التسويق لنا، أو لديك حسابات على منصات التواصل الاجتماعي ويمكنك تحقيق مشاهدات، يسعدنا تواصلك معنا عبر واتساب.
          </p>
        </div>

        <div className="careers-values-grid">
          <div className="value-card">
            <div className="value-icon"><FiShare2 /></div>
            <h3>حضور على التواصل الاجتماعي</h3>
            <p>إذا كانت لديك حسابات أو صفحات نشطة على منصات التواصل الاجتماعي ويمكنك الترويج للمنصة.</p>
          </div>

          <div className="value-card">
            <div className="value-icon"><FiTrendingUp /></div>
            <h3>تحقيق مشاهدات ووصول</h3>
            <p>إذا كنت قادراً على إنتاج محتوى يجلب مشاهدات حقيقية ويصل إلى العملاء والمستقلين.</p>
          </div>

          <div className="value-card">
            <div className="value-icon"><FiMessageCircle /></div>
            <h3>تواصل مباشر ومرن</h3>
            <p>تواصل معنا مباشرة عبر واتساب لمشاركة حساباتك أو خطتك التسويقية والاتفاق على تفاصيل التعاون.</p>
          </div>
        </div>

        <div className="openings-card">
          <h2>الفرص الحالية: التسويق فقط</h2>
          <p className="openings-subtitle">
            لا نقوم بالتوظيف في مجالات أخرى حالياً سوى التسويق. إذا كان بإمكانك التسويق لسوداوورك أو لديك جمهور ومشاهدات على السوشيال ميديا، تواصل معنا مباشرة عبر واتساب.
          </p>

          <div className="openings-notice-box">
            <FaWhatsapp className="notice-whatsapp-icon" aria-hidden="true" />
            <div className="openings-notice-body">
              <h4>تواصل معنا عبر واتساب</h4>
              <p>
                أرسل لنا رسالة مباشرة عبر واتساب واذكر حساباتك على منصات التواصل الاجتماعي أو كيف يمكنك مساعدتنا في التسويق وتحقيق المشاهدات.
              </p>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="careers-whatsapp-btn"
                >
                  <FaWhatsapp className="whatsapp-btn-icon" aria-hidden="true" />
                  <span>تواصل عبر واتساب</span>
                </a>
              )}
              <span className="careers-phone-number" dir="ltr">
                {supportPhone}
              </span>
            </div>
          </div>

          <div className="freelance-alternative-box">
            <h4>هل أنت مستقل محترف وتبحث عن مشاريع؟</h4>
            <p>
              لا حاجة لانتظار شواغر داخلية! يمكنك التسجيل كمستقل على منصة سوداوورك والبدء فوراً في تقديم عروضك على مئات المشاريع التقنية والإبداعية.
            </p>
            <Link to="/role-selection" className="join-freelancers-cta">
              سجّل كمستقل الآن وابدأ العمل &larr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
