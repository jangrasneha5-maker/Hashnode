import { useEffect, useState } from 'react';
import { getAvatarColor, getInitials, isSafeUrl } from '../../utils/formatters';

export const Avatar = ({ name = '', src = '', size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const sizeClass =
    size === 'sm' ? 'avatar-sm' : size === 'lg' ? 'avatar-lg' : 'avatar-md';

  if (src && isSafeUrl(src) && !imgError) {
    return (
      <img
        src={src}
        alt={`${name || 'User'} avatar`}
        className={`avatar ${sizeClass}`}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span
      className={`avatar ${sizeClass}`}
      style={{ backgroundColor: getAvatarColor(name) }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
};

export default Avatar;
