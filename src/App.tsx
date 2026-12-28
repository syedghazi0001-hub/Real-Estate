import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { AppBootstrapData, Property, UserRole } from './types';
import { DEFAULT_BRANCHES, DEFAULT_PROPERTIES, DEFAULT_SITE_CONTENT } from './data/defaultData';
import { checkSession, fetchBootstrap } from './lib/api';
import { computeStorageSummary } from './lib/storageRouter';
import { Navbar } from './components/Navbar';
import { IntroMarquee } from './components/IntroMarquee';
import { HeroSlideshow } from './components/HeroSlideshow';
import { StatsStrip } from './components/StatsStrip';
import { StickyShowcase } from './components/StickyShowcase';
import { PropertyGrid } from './components/PropertyGrid';
import { BranchesSection } from './components/BranchesSection';
import { PropertyDetailView } from './components/PropertyDetailView';
import { InquiryModal } from './components/InquiryModal';
import { Footer } from './components/Footer';
import { PanelLogin } from './components/panels/PanelLogin';
import { OwnerPanel } from './components/panels/OwnerPanel';
import { DeveloperPanel } from './components/panels/DeveloperPanel';

export default function App() {
  const [path, setPath] = useState(window.location.pathname || '/');
  const [data, setData] = useState<AppBootstrapData>({
    mode: 'local',
    siteContent: DEFAULT_SITE_CONTENT,
    branches: DEFAULT_BRANCHES,
    properties: DEFAULT_PROPERTIES,
    storage: computeStorageSummary(DEFAULT_PROPERTIES)
  });
  const [sessionRole, setSessionRole] = useState<UserRole | null>(null);
  const [modalState, setModalState] = useState<{ open: boolean; property?: Property | null; roomContext?: string }>({
    open: false
  });

  const refreshData = useCallback(async () => {
    const boot = await fetchBootstrap();
    setData(boot);
    const sess = await checkSession(boot.mode);
    setSessionRole(sess.authenticated ? sess.role : null);
  }, []);

  useEffect(() => {
    refreshData();
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [refreshData]);

  const navigate = (to: string) => {
    if (to === window.location.pathname) return;
    window.history.pushState({}, '', to);
    setPath(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openInquiry = (property?: Property | null, roomContext?: string) => {
    setModalState({ open: true, property: property || null, roomContext });
  };

  if (path === '/dev-panel') {
    if (sessionRole !== 'dev') {
      return (
        <PanelLogin
          mode={data.mode}
          role="dev"
          brandName={data.siteContent.brandName}
          onSuccess={refreshData}
          onBackHome={() => navigate('/')}
        />
      );
    }
    return (
      <DeveloperPanel
        mode={data.mode}
        content={data.siteContent}
        branches={data.branches}
        properties={data.properties}
        storage={data.storage}
        onDataChange={refreshData}
        onBackHome={() => navigate('/')}
        onLoggedOut={() => { setSessionRole(null); navigate('/'); }}
      />
    );
  }

  if (path === '/control') {
    if (!sessionRole) {
      return (
        <PanelLogin
          mode={data.mode}
          role="owner"
          brandName={data.siteContent.brandName}
          onSuccess={refreshData}
          onBackHome={() => navigate('/')}
        />
      );
    }
    return (
      <OwnerPanel
        mode={data.mode}
        content={data.siteContent}
        branches={data.branches}
        properties={data.properties}
        onBackHome={() => navigate('/')}
        onLoggedOut={() => { setSessionRole(null); navigate('/'); }}
      />
    );
  }

  if (path.startsWith('/property/')) {
    const slug = path.replace('/property/', '').trim();
    const property = data.properties.find((p) => p.slug === slug || p.id === slug);
    const branch = property ? data.branches.find((b) => b.id === property.branchId) : undefined;
    return (
      <>
        <Navbar
          content={data.siteContent}
          solid
          onNavigate={navigate}
          onOpenInquiry={() => openInquiry(property)}
        />
        {property ? (
          <PropertyDetailView
            content={data.siteContent}
            property={property}
            branch={branch}
            onBack={() => navigate('/')}
            onInquire={(p, room) => openInquiry(p, room)}
          />
        ) : (
          <div className="wrap" style={{ padding: '140px 24px 80px', textAlign: 'center' }}>
            <h1 className="display-h2">Property not found</h1>
            <button className="btn btn--primary" style={{ marginTop: 20 }} onClick={() => navigate('/')}>Back Home</button>
          </div>
        )}
        <Footer content={data.siteContent} onNavigate={navigate} onOpenInquiry={() => openInquiry(property)} />
        {modalState.open && (
          <InquiryModal
            mode={data.mode}
            content={data.siteContent}
            branches={data.branches}
            property={modalState.property}
            roomContext={modalState.roomContext}
            onClose={() => setModalState({ open: false })}
          />
        )}
      </>
    );
  }

  return (
    <>
      <Navbar
        content={data.siteContent}
        onNavigate={navigate}
        onOpenInquiry={() => openInquiry()}
      />

      <main>
        <IntroMarquee
          properties={data.properties}
          brandName={data.siteContent.brandName}
          onSelectProperty={(p) => navigate(`/property/${p.slug || p.id}`)}
          onScrollToHero={() => document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' })}
        />

        <HeroSlideshow
          content={data.siteContent}
          onExplore={() => document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth' })}
          onWhatsapp={() => openInquiry()}
        />

        <StatsStrip stats={data.siteContent.stats} />

        <StickyShowcase
          content={data.siteContent}
          properties={data.properties}
          branches={data.branches}
          onViewProperty={(p) => navigate(`/property/${p.slug || p.id}`)}
          onInquireProperty={(p) => openInquiry(p)}
        />

        <PropertyGrid
          content={data.siteContent}
          properties={data.properties}
          branches={data.branches}
          onViewProperty={(p) => navigate(`/property/${p.slug || p.id}`)}
          onInquireProperty={(p) => openInquiry(p)}
        />

        <BranchesSection content={data.siteContent} branches={data.branches} />

        <section className="section section--dark">
          <div className="wrap" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 28 }}>
            <div style={{ maxWidth: 620 }}>
              <span className="eyebrow eyebrow--light">{data.siteContent.ctaBandEyebrow}</span>
              <h2 className="display-h2">{data.siteContent.ctaBandTitle}</h2>
              <p style={{ color: 'var(--dark-muted)', margin: '14px 0 0' }}>
                {data.siteContent.ctaBandDescription}
              </p>
            </div>
            <button className="btn btn--accent btn--reactive" onClick={() => openInquiry()}>
              <MessageCircle size={17} />
              {data.siteContent.ctaBandButton}
            </button>
          </div>
        </section>
      </main>

      <Footer content={data.siteContent} onNavigate={navigate} onOpenInquiry={() => openInquiry()} />

      {modalState.open && (
        <InquiryModal
          mode={data.mode}
          content={data.siteContent}
          branches={data.branches}
          property={modalState.property}
          roomContext={modalState.roomContext}
          onClose={() => setModalState({ open: false })}
        />
      )}
    </>
  );
}
