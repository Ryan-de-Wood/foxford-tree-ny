import { HelpCircle, TreePine, X } from 'lucide-react';
import { campaignConfig } from '../config/campaignConfig';

interface Props {
  onHelp?: () => void;
  onClose?: () => void;
  showClose?: boolean;
}

export default function AppHeader({ onHelp, onClose, showClose }: Props) {
  return (
    <header className="app-header" role="banner">
      <div className="app-header__logo">
        <TreePine className="app-header__logo-icon" color="#7FA8CC" strokeWidth={2.5} aria-hidden />
        <span>{campaignConfig.campaignTitle}</span>
      </div>
      <div className="app-header__actions">
        {onHelp && (
          <button className="icon-btn" onClick={onHelp} aria-label="Как это работает?">
            <HelpCircle size={22} />
          </button>
        )}
        {showClose && onClose && (
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <X size={22} />
          </button>
        )}
      </div>
    </header>
  );
}
