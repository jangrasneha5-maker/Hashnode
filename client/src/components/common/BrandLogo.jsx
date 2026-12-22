export const BrandLogo = ({ light = false, size = 30 }) => (
  <span className={`brand-link ${light ? 'brand-light' : ''}`}>
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      fill="none"
      className="brand-mark"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <rect
        width="36"
        height="36"
        rx="10"
        fill={light ? '#FFFFFF' : '#16161A'}
      />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="9.25"
        stroke="#4338CA"
        strokeOpacity={light ? '0.2' : '0.45'}
        strokeWidth="1.5"
      />
      <path
        d="M18 8.2L26.5 13.1V22.9L18 27.8L9.5 22.9V13.1L18 8.2Z"
        stroke={light ? '#16161A' : '#E0E7FF'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="3.4" fill={light ? '#4338CA' : '#6366F1'} />
    </svg>
    <span className="brand-wordmark">
      Hashnode<span className="brand-dot">.</span>
    </span>
  </span>
);

export default BrandLogo;
