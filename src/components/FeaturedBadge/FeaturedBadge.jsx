import './FeaturedBadge.css';

const TITLE = 'مستقل مميز — عضو في برنامج التوثيق';

/**
 * Blue verification mark for freelancers with an active featured-program
 * subscription. A scalloped seal with a check, drawn inline so it stays sharp
 * at every size and needs no request. `size` is in px; `label` adds the text.
 *
 * The seal takes `color`; the check takes --featured-badge-check (white by
 * default). On a white seal, set the check to the background colour, or it
 * disappears into the seal.
 */
export default function FeaturedBadge({ size = 16, label = false, className = '' }) {
  return (
    <span
      className={`featured-badge${label ? ' featured-badge--label' : ''} ${className}`.trim()}
      title={TITLE}
      aria-label={TITLE}
      role="img"
    >
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M22.5 12c0-1.58-.88-2.95-2.16-3.62.46-1.39.2-2.97-.87-4.03-1.07-1.07-2.64-1.32-4.03-.87C14.77 2.2 13.4 1.32 12 1.32S9.23 2.2 8.56 3.48c-1.39-.45-2.97-.2-4.03.87-1.07 1.06-1.32 2.64-.87 4.03C2.38 9.05 1.5 10.42 1.5 12s.88 2.95 2.16 3.62c-.45 1.39-.2 2.97.87 4.03 1.06 1.07 2.64 1.32 4.03.87.67 1.28 2.04 2.16 3.44 2.16s2.77-.88 3.44-2.16c1.39.45 2.97.2 4.03-.87 1.07-1.06 1.32-2.64.87-4.03 1.28-.67 2.16-2.04 2.16-3.62z"
        />
        <path fill="none" className="featured-badge__check" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.6 12.3l3 3 5.8-6.2" />
      </svg>
      {label && <span className="featured-badge__text">مستقل مميز</span>}
    </span>
  );
}
