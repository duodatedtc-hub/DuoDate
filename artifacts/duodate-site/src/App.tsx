import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Heart, Menu, MessageCircle, Search, Share2, Users, X, Sparkles, UserRound } from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { LEGAL_DOCS, type LegalDoc } from '../../mobile/data/legalContent';

const BASE = import.meta.env.BASE_URL;
const logo = `${BASE}brand/duodate-logo.jpg`;
const brandIcon = `${BASE}brand/favicon.png`;
const siteDescription = 'DuoDate is a social network designed for duos — couples, friends and groups.';

function Meta({ title, description, path }: { title: string; description: string; path: string }) {
  useEffect(() => {
    document.title = title;
    const upsert = (selector: string, attribute: string, value: string, content: string) => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, value);
        document.head.appendChild(element);
      }
      element.content = content;
    };
    upsert('meta[name="description"]', 'name', 'description', description);
    upsert('meta[property="og:title"]', 'property', 'og:title', title);
    upsert('meta[property="og:description"]', 'property', 'og:description', description);
    upsert('meta[property="og:type"]', 'property', 'og:type', 'website');
    upsert('meta[property="og:image"]', 'property', 'og:image', new URL(`${BASE}brand/duodate-logo.jpg`, window.location.origin).href);
    upsert('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsert('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    upsert('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = new URL(`${BASE}${path.replace(/^\//, '')}`, window.location.origin).href;
  }, [title, description, path]);
  return null;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  return (
    <header className="topbar">
      <div className="container navrow">
        <Link href="/" aria-label="DuoDate home" onClick={close}><img className="brand-logo" src={logo} alt="DuoDate" /></Link>
        <nav className={`navlinks${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
          <a href="#about" onClick={close}>What is DuoDate?</a>
          <a href="#features" onClick={close}>Features</a>
          <a href="#download" onClick={close}>Coming soon</a>
        </nav>
        <a className="nav-cta" href="#download">Get the updates <ArrowRight size={16} /></a>
        <button className="menu-toggle" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <Link href="/" aria-label="DuoDate home"><img className="footer-logo" src={logo} alt="DuoDate" /></Link>
          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#about">About</a><a href="#features">Features</a><a href="#download">Coming soon</a>
            <Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link>
            <a href="mailto:support@duodate.app">Contact DuoDate</a>
          </nav>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} DuoDate</span><span>Made for meeting life together.</span></div>
      </div>
    </footer>
  );
}

function Home() {
  return (
    <main className="site">
      <Meta title="DuoDate — Double the Connection." description={siteDescription} path="/" />
      <section className="hero" aria-labelledby="hero-title">
        <Header />
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> A social network for duos</div>
            <h1 className="display" id="hero-title">Double the <em>Connection.</em></h1>
            <p className="hero-description">{siteDescription}</p>
            <div className="hero-actions">
              <a className="button-primary" href="#about">Meet DuoDate <ArrowDown size={16} /></a>
              <a className="text-link" href="#features">Explore what’s inside <ArrowRight size={16} /></a>
            </div>
            <p className="hero-note">For adults looking to make more of their social lives.</p>
          </div>
          <div className="hero-visual" aria-label="Illustration of the DuoDate social app">
            <div className="visual-glow" /><div className="orbit" />
            <div className="phone">
              <div className="phone-top"><span className="phone-brand"><img src={brandIcon} alt="" /> DuoDate</span><span aria-hidden="true">•••</span></div>
              <div className="phone-content">
                <p className="phone-greeting">A little more together</p>
                <h2 className="phone-title">Find your<br />kind of people.</h2>
                <div className="match-card"><span className="match-badge">A good vibe</span><span className="match-person">Sam &amp; Alex<small>Easygoing · Weekend explorers</small></span></div>
                <p className="phone-prompt">More duos you might click with</p>
                <div className="mini-profiles"><div className="mini-profile"><span className="mini-avatar" />Jamie &amp; Lee</div><div className="mini-profile"><span className="mini-avatar" />Chris &amp; Pat</div></div>
              </div>
            </div>
            <div className="float-card one"><span className="float-icon"><Heart size={18} /></span><span><strong>Better together</strong><small>Connection, shared</small></span></div>
            <div className="float-card two"><span className="float-icon orange"><MessageCircle size={17} /></span><span><strong>Start with a hello</strong><small>Conversation made easy</small></span></div>
          </div>
        </div>
      </section>

      <div className="ticker" aria-label="DuoDate is for couples, friends and groups">
        <div className="container ticker-inner"><span><i /> COUPLES</span><span><i /> FRIENDS</span><span><i /> GROUPS</span><span><i /> SOCIAL CONNECTION</span></div>
      </div>

      <section className="section who-section" id="about">
        <div className="container who-grid">
          <div className="who-copy">
            <span className="eyebrow">More people, more possibility</span>
            <h2 className="display">Good things<br />happen in twos.</h2>
            <p>DuoDate brings duos together in one welcoming social space. Build a shared profile, meet people who feel like your kind of crowd, and turn a first hello into plans worth making.</p>
            <ul className="who-list">
              <li><span className="check"><Users size={14} /></span><span><strong>Couples</strong> looking to meet other couples and make social plans.</span></li>
              <li><span className="check"><UserRound size={14} /></span><span><strong>Friends</strong> who want to explore, connect and find new people together.</span></li>
              <li><span className="check"><Sparkles size={14} /></span><span><strong>Groups</strong> who believe the best moments are shared.</span></li>
            </ul>
          </div>
          <div className="duo-art" aria-label="Abstract illustration of two people meeting">
            <div className="art-note">Better <span>together</span></div>
            <div className="pair-figures"><div className="person" /><div className="person second" /></div>
            <span className="art-caption">Your people are out there</span>
          </div>
        </div>
      </section>

      <section className="section features-section" id="features">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">A social life, shared</span>
            <h2 className="display">The connection<br />goes both ways.</h2>
            <p>Everything you need to find your people, get talking and share the moments that bring you closer.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card"><span className="feature-number">01 / YOUR DUO</span><span className="feature-icon"><Users size={20} /></span><h3>Duo profiles</h3><p>Create a profile that represents you together, with shared details and interests.</p></article>
            <article className="feature-card"><span className="feature-number">02 / YOUR PEOPLE</span><span className="feature-icon"><Search size={20} /></span><h3>Discovery &amp; matching</h3><p>Explore other duos and find connections that feel right for your shared social life.</p></article>
            <article className="feature-card"><span className="feature-number">03 / YOUR CHAT</span><span className="feature-icon"><MessageCircle size={20} /></span><h3>Messaging</h3><p>Start a conversation with the people you connect with, and see where it goes.</p></article>
            <article className="feature-card"><span className="feature-number">04 / YOUR MOMENTS</span><span className="feature-icon"><Share2 size={20} /></span><h3>Social posts</h3><p>Share posts from your duo and keep up with the moments your community shares.</p></article>
          </div>
        </div>
      </section>

      <section className="manifesto">
        <div className="container manifesto-inner">
          <div><span className="manifesto-tag">The DuoDate idea</span><h2>Not just who you meet.<br />Who you meet them with.</h2></div>
          <p className="manifesto-copy"><strong>Connection is better when it’s shared.</strong> DuoDate is built around the people you already choose to do life with — so discovering new connections can feel more natural, more social and more you.</p>
        </div>
      </section>

      <section className="download-section" id="download">
        <div className="container">
          <div className="download-panel">
            <div className="download-content">
              <span className="eyebrow">Your next chapter starts together</span>
              <h2 className="display">Download the App</h2>
              <p>DuoDate is getting ready to meet you. App store links will appear here when the apps are available. Until then, say hello and we’ll keep you in the loop.</p>
              <div className="coming-pill" role="status"><i /> Coming Soon</div>
              <p className="download-footnote">DuoDate is not yet available to download. No store listings are live.</p>
              <p className="download-footnote">Questions? Contact DuoDate at <a href="mailto:support@duodate.app" style={{ color: 'white', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>support@duodate.app</a>.</p>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}

function LegalPage({ doc }: { doc: LegalDoc }) {
  const otherSlug = doc.slug === 'privacy' ? 'terms' : 'privacy';
  const otherTitle = doc.slug === 'privacy' ? 'Terms & Conditions' : 'Privacy Policy';
  return (
    <div className="site legal-shell">
      <Meta title={`${doc.title} | DuoDate`} description={doc.intro} path={`/${doc.slug}`} />
      <header className="legal-header"><div className="container">
        <Link href="/" aria-label="DuoDate home"><img className="brand-logo" src={logo} alt="DuoDate" /></Link>
        <Link className="legal-back" href="/"><ArrowLeft size={16} /> Back to DuoDate</Link>
      </div></header>
      <main className="legal-main"><div className="container legal-wrap">
        <aside className="legal-aside" aria-label="Legal documents"><h2>Legal</h2><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link></aside>
        <article className="legal-document">
          <div className="eyebrow">DuoDate · Legal</div>
          <h1>{doc.title}</h1>
          <p className="legal-subtitle">{doc.subtitle}</p>
          <p className="legal-date">Last updated {doc.lastUpdated}</p>
          <p className="legal-intro">{doc.intro}</p>
          {doc.sections.map((section) => (
            <section className="legal-section" key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.body.split('support@duodate.app').map((part, index, parts) => (
                <span key={`${section.heading}-${index}`}>{part}{index < parts.length - 1 && <a className="legal-contact" href="mailto:support@duodate.app">support@duodate.app</a>}</span>
              ))}</p>
            </section>
          ))}
          <p style={{ marginTop: 34, color: '#766e82', fontSize: 13 }}>Also see our <Link className="legal-contact" href={`/${otherSlug}`}>{otherTitle}</Link>, or <a className="legal-contact" href="mailto:support@duodate.app">contact DuoDate</a>.</p>
        </article>
      </div></main>
      <Footer />
    </div>
  );
}

function NotFoundPage() {
  return <div className="site not-found"><Meta title="Page not found | DuoDate" description="The page you were looking for could not be found." path="/404" /><div><img className="brand-logo" style={{ margin: '0 auto 24px' }} src={logo} alt="DuoDate" /><h1>Lost your duo?</h1><p>This page doesn’t seem to be here.</p><Link className="button-primary" href="/">Back to DuoDate <ArrowRight size={16} /></Link></div></div>;
}

function Router() {
  const [, setLocation] = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [setLocation]);
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/privacy">{() => <LegalPage doc={LEGAL_DOCS.privacy} />}</Route>
    <Route path="/terms">{() => <LegalPage doc={LEGAL_DOCS.terms} />}</Route>
    <Route component={NotFoundPage} />
  </Switch>;
}

function App() {
  return <WouterRouter base={BASE.replace(/\/$/, '')}><Router /></WouterRouter>;
}

export default App;
