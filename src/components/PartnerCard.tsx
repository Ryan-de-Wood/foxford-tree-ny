import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { openExternalLink } from '../services/telegram';

interface Props {
  title: string;
  logoUrl?: string | null;
  websiteUrl?: string | null;
}

export default function PartnerCard({ title, logoUrl, websiteUrl }: Props) {
  const [imgError, setImgError] = useState(false);
  const initials = title.slice(0, 2).toUpperCase();

  const handleClick = () => {
    if (websiteUrl) openExternalLink(websiteUrl);
  };

  return (
    <div className="partner-card">
      {logoUrl && !imgError ? (
        <img
          src={logoUrl}
          alt={title}
          className="partner-card__logo"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="partner-card__fallback">{initials}</div>
      )}
      <span style={{ flex: 1, fontWeight: 600 }}>{title}</span>
      {websiteUrl && (
        <button className="icon-btn" onClick={handleClick} aria-label={`Сайт ${title}`}>
          <ExternalLink size={18} />
        </button>
      )}
    </div>
  );
}
