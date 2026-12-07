import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import BottomNavigation from '../components/BottomNavigation';
import Accordion from '../components/Accordion';
import { rulesItems, faqItems } from '../config/faqConfig';
import { campaignConfig } from '../config/campaignConfig';
import { openExternalLink } from '../services/telegram';

export default function RulesPage() {
  const navigate = useNavigate();

  return (
    <>
      <AppHeader onHelp={() => navigate('/about')} />
      <main className="app-main page-rules">
        <div className="section">
          <h1 className="page-title"><span style={{ color: '#25262e' }}>Правила и частые вопросы</span></h1>

          <h2 className="section-title"><span style={{ color: '#25262e' }}>Правила</span></h2>
          <div className="card mb-5">
            <ol style={{ paddingLeft: 'var(--space-5)', lineHeight: 1.8 }}>
              {rulesItems.map((rule, i) => (
                <li key={i} style={{ marginBottom: 'var(--space-1)' }}>{rule}</li>
              ))}
            </ol>
            {campaignConfig.fullRulesUrl && (
              <button
                className="btn btn-secondary btn-sm mt-4"
                onClick={() => openExternalLink(campaignConfig.fullRulesUrl)}
              >
                <ExternalLink size={16} />
                Открыть полные правила
              </button>
            )}
          </div>

          <h2 className="section-title"><span style={{ color: '#25262e' }}>Частые вопросы</span></h2>
          <div className="card">
            {faqItems.map((item, i) => (
              <Accordion key={i} title={item.question}>
                <p>{item.answer}</p>
              </Accordion>
            ))}
          </div>
        </div>
      </main>
      <BottomNavigation />
    </>
  );
}
