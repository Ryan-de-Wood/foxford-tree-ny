import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, Sparkles } from 'lucide-react';
import BottomNavigation from '../components/BottomNavigation';
import ChristmasTree from '../components/ChristmasTree';
import Countdown from '../components/Countdown';
import GreetingCounter from '../components/GreetingCounter';
import WishBottomSheet from '../components/WishBottomSheet';
import ErrorState from '../components/ErrorState';
import { fetchPublicWishes, fetchMyWish, fetchCampaignStatus } from '../services/api';
import { hapticImpact } from '../services/telegram';
import { contentConfig } from '../config/contentConfig';
import { campaignConfig } from '../config/campaignConfig';
import { useAuth } from '../features/auth/AuthContext';
import type { PublicWish, MyWish, CampaignStatusResponse } from '../types/campaign';

export default function TreePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [wishes, setWishes] = useState<PublicWish[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [myWish, setMyWish] = useState<MyWish | null>(null);
  const [campaign, setCampaign] = useState<CampaignStatusResponse | null>(null);
  const [selectedWish, setSelectedWish] = useState<PublicWish | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [pub, camp] = await Promise.all([fetchPublicWishes(), fetchCampaignStatus()]);
      setWishes(pub.wishes);
      setCount(pub.approvedCount);
      setCampaign(camp);
      try {
        setMyWish(await fetchMyWish());
      } catch {
        setMyWish(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOrnamentClick = (wish: PublicWish) => {
    hapticImpact('light');
    setSelectedWish(wish);
    setSheetOpen(true);
  };

  const hasActiveWish = !!myWish || user?.hasActiveWish;

  return (
    <>
      <main className="app-main page-home page-tree">
        <section className="home-tree-section">
          <div className="tree-page-title">
            <h1>Ёлка желаний<br />2027</h1>
            <p>Напиши желание на шарике и повесь его на нашу большую ёлку</p>
          </div>
          <div className="home-section-heading">
            <GreetingCounter value={count} />
          </div>
          {loading ? (
            <div className="tree-container skeleton" />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : (
            <ChristmasTree
              wishes={wishes}
              myWish={myWish}
              onOrnamentClick={handleOrnamentClick}
              onEmptySlotClick={() => navigate('/create')}
            />
          )}
        </section>

        {campaign && (
          <section className="home-countdown card">
            <p className="eyebrow">{contentConfig.countdownLabel}</p>
            {campaign.submissionsOpen ? (
              <Countdown secondsLeft={Math.max(0, Math.floor((new Date(campaign.submissionDeadline).getTime() - campaign.serverNow) / 1000))} />
            ) : (
              <p className="text-muted">Приём желаний завершён</p>
            )}
          </section>
        )}

        <section className="home-action section text-center">
          <h2>{hasActiveWish ? 'Твой шар уже ждёт' : contentConfig.welcomeQuestion}</h2>
          <p className="text-muted mb-4">{hasActiveWish ? 'Проверь его статус и оформление.' : contentConfig.welcomeHint}</p>
          {hasActiveWish ? (
            <button className="btn btn-primary" onClick={() => navigate('/my-wish')}>
              <Sparkles size={18} />
              {contentConfig.viewMyBall}
            </button>
          ) : campaign?.submissionsOpen ? (
            <button className="btn btn-primary" onClick={() => navigate('/create')}>
              <Sprout size={18} />
              {contentConfig.createBtn}
            </button>
          ) : null}
        </section>
      </main>
      <BottomNavigation />
      <WishBottomSheet wish={selectedWish} open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
