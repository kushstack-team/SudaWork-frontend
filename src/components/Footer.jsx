import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';
import { FaInstagram, FaLinkedin, FaFacebook } from 'react-icons/fa6';
import { FiChevronDown } from 'react-icons/fi';

const FOOTER_SECTIONS = [
  {
    id: 'clients',
    title: 'لأصحاب الأعمال',
    links: [
      { label: 'كيف توظف على سوداوورك', href: '/how-it-works' },
      { label: 'تصفح المستقلين والمحترفين', href: '/freelancers' },
      { label: 'نشر مشروع جديد', href: '/post-project' },
      { label: 'إدارة المشاريع والعقود', href: '/client/projects' },
      { label: 'نظام الدفع الآمن والضمان', href: '/how-it-works' },
    ],
  },
  {
    id: 'freelancers',
    title: 'للمستقلين والمحترفين',
    links: [
      { label: 'كيف تعمل وتكسب أرباحك', href: '/how-it-works' },
      { label: 'تصفح المشاريع المفتوحة', href: '/projects' },
      { label: 'عروضي المقدمة', href: '/freelancer/proposals' },
      { label: 'محفظة الأرباح وسحب الأموال', href: '/freelancer/wallet' },
      { label: 'التسجيل كمستقل الآن', href: '/role-selection' },
    ],
  },
  {
    id: 'categories',
    title: 'التصنيفات والخدمات',
    links: [
      { label: 'البرمجة وتكنولوجيا المعلومات', href: '/projects?search=برمجة' },
      { label: 'التصميم والإبداع الفني', href: '/projects?search=تصميم' },
      { label: 'التسويق الرقمي والمبيعات', href: '/projects?search=تسويق' },
      { label: 'الكتابة والترجمة وصناعة المحتوى', href: '/projects?search=كتابة' },
      { label: 'جميع تصنيفات الأعمال', href: '/categories' },
    ],
  },
  {
    id: 'company',
    title: 'سوداوورك والمساعدة',
    links: [
      { label: 'عن سوداوورك (SudaWork)', href: '#about', isWhyModal: true },
      { label: 'مركز المساعدة والدعم الفني', href: '/help' },
      { label: 'كيف يضمن الموقع حقوقك', href: '/how-it-works' },
      { label: 'فرص التوظيف والمهن', href: '/careers' },
      { label: 'الشروط والأحكام القانونية', href: '/terms' },
      { label: 'سياسة الخصوصية والأمان', href: '/privacy' },
    ],
  },
];

const Footer = () => {
  const [openSections, setOpenSections] = useState({});

  const toggleSection = (id) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleScrollTop = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth',
    });
  };

  return (
    <footer className="footer" dir="rtl">
      <div className="footer-container">
        {/* Upwork-grade 4-Column Grid on Desktop / Accordion on Mobile */}
        <div className="footer-columns">
          {FOOTER_SECTIONS.map((section) => {
            const isOpen = Boolean(openSections[section.id]);
            return (
              <div 
                key={section.id} 
                className={`footer-col ${isOpen ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  className="footer-accordion-header"
                  onClick={() => toggleSection(section.id)}
                  aria-expanded={isOpen}
                >
                  <h3 className="footer-col-title">{section.title}</h3>
                  <FiChevronDown className="footer-accordion-chevron" aria-hidden="true" />
                </button>

                <ul className="footer-links-list">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith('/') ? (
                        <Link to={link.href} onClick={handleScrollTop}>{link.label}</Link>
                      ) : (
                        <a
                          href={link.href}
                          onClick={(e) => {
                            if (link.isWhyModal) {
                              e.preventDefault();
                              window.dispatchEvent(new CustomEvent('sudawork:open-why'));
                            }
                          }}
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Upwork-style Middle Section: Social Media Icons */}
        <div className="footer-social-row">
          <div className="footer-social-section">
            <span className="socials-label">تابعنا على:</span>
            <div className="footer-social-icons">
              <a
                href="https://www.linkedin.com/company/sudawork"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <FaLinkedin />
              </a>
              <a
                href="https://www.facebook.com/people/SudaWork/61597474663006/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <FaFacebook />
              </a>
              <a
                href="https://www.instagram.com/sudawork.sd/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <FaInstagram />
              </a>
            </div>
          </div>
        </div>

        {/* Upwork-style Bottom Section: Copyright & Legal Links */}
        <div className="footer-bottom-row">
          <p className="footer-copyright">
            © {new Date().getFullYear()} سوداوورك (SudaWork Inc.) — المنصة السودانية الأولى للعمل الحر والضمان البنكي. جميع الحقوق محفوظة.
          </p>

          <div className="footer-legal-links">
            <Link to="/terms" onClick={handleScrollTop}>شروط الاستخدام</Link>
            <span className="legal-dot">•</span>
            <Link to="/privacy" onClick={handleScrollTop}>سياسة الخصوصية</Link>
            <span className="legal-dot">•</span>
            <Link to="/how-it-works" onClick={handleScrollTop}>الضمان والأمان</Link>
            <span className="legal-dot">•</span>
            <Link to="/help" onClick={handleScrollTop}>مركز المساعدة</Link>
            <span className="legal-dot">•</span>
            <Link to="/careers" onClick={handleScrollTop}>الوظائف</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
