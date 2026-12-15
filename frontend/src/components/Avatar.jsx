import { useState } from 'react';

export default function Avatar({ src, name = 'User', className = '' }) {
  const [failedSource, setFailedSource] = useState(null);
  const origin = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
  const url = src ? (/^(https?:|blob:|data:)/i.test(src) ? src : `${origin}/${src.replace(/^\/+/, '')}`) : '';
  return <span className={`profile-avatar ${className}`}>
    {url && failedSource !== url ? <img src={url} alt={`${name}'s profile`} onError={() => setFailedSource(url)} /> : <span role="img" aria-label={`${name}'s profile`}>{name.trim().charAt(0).toUpperCase() || 'U'}</span>}
  </span>;
}
