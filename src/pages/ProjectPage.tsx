import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Award } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import BottomNavigation from '../components/BottomNavigation';
import Countdown from '../components/Countdown';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';
import { fetchCampaignStatus } from '../services/api';
import { supabase } from '../services/supabase';
import { openExternalLink } from '../services/telegram';
import { contentConfig } from '../config/contentConfig';
import { campaignConfig } from '../config/campaignConfig';
import type { CampaignStatusResponse } from '../types/campaign';
import partnerLogo from '../../logo.png';

interface Partner {
  id: string;
  title: string;
  logo_url: string | null;
  website_url: string | null;
}

export default function ProjectPage() {
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState<CampaignStatusResponse | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const camp = await fetchCampaignStatus();
      setCampaign(camp);
      const { data } = await supabase.from('partners').select('*').eq('is_active', true).order('sort_order');
      setPartners(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const partnerWebsite = partners.find((partner) => partner.website_url)?.website_url ?? null;

  return (
    <>
      <AppHeader onHelp={() => navigate('/rules')} />
      <main className="app-main page-project">
        <div className="section">
          {loading ? (
            <LoadingSkeleton height={120} lines={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <>
              <h1 className="page-title"><span style={{ color: '#25262e' }}>О проекте</span></h1>
              <div className="card project-description mb-4">
                <p style={{ whiteSpace: 'pre-line' }}>{contentConfig.projectDescription.replace('. Напиши свою цель', '.\n\nНапиши свою цель')}</p>
              </div>

              <div className="card project-countdown mb-4 text-center">
                {campaign?.phase === 'results_published' ? (
                  <>
                    <Award size={32} color="var(--color-gold)" style={{ margin: '0 auto var(--space-2)' }} aria-hidden />
                    <h2 style={{ fontSize: '1.125rem', marginBottom: 'var(--space-3)' }}>Результаты опубликованы</h2>
                    {campaignConfig.resultsUrl && (
                      <button
                        className="btn btn-primary"
                        onClick={() => openExternalLink(campaignConfig.resultsUrl)}
                      >
                        <ExternalLink size={18} />
                        Смотреть результаты
                      </button>
                    )}
                  </>
                ) : campaign?.submissionsOpen ? (
                  <>
                    <h2 style={{ fontSize: '1.125rem', marginBottom: 'var(--space-3)' }}>
                      {contentConfig.countdownLabel}
                    </h2>
                    <Countdown
                      secondsLeft={Math.max(0, Math.floor((new Date(campaign.submissionDeadline).getTime() - campaign.serverNow) / 1000))}
                    />
                  </>
                ) : campaign && !campaign.submissionsOpen ? (
                  <>
                    <h2 style={{ fontSize: '1.125rem', marginBottom: 'var(--space-3)' }}>
                      До объявления результатов
                    </h2>
                    <Countdown
                      secondsLeft={Math.max(0, Math.floor((new Date(campaign.winnersAnnouncementDate).getTime() - campaign.serverNow) / 1000))}
                    />
                  </>
                ) : null}
              </div>

              <h2 className="section-title partner-logo-heading"><span style={{ color: '#25262e', display: 'block', textAlign: 'center' }}>Партнёр проекта</span></h2>
              <div className="partner-logo-block">
                <div className="partner-logo-media">
                  <img
                    className="partner-logo-card"
                    src={partnerLogo}
                    alt="Логотипы Лайкзон и Ozon"
                  />
                </div>
                {partnerWebsite && (
                  <button
                    className="btn btn-secondary partner-logo-link"
                    onClick={() => openExternalLink(partnerWebsite)}
                  >
                    <ExternalLink size={17} />
                    Перейти
                  </button>
                )}
              </div>

              <div className="card partner-story mt-4">
                <h2>{contentConfig.partnerTitle}</h2>
                <p>{contentConfig.partnerDescription}</p>
              </div>
            </>
          )}
        </div>
      </main>
      <BottomNavigation />
    </>
  );
}
