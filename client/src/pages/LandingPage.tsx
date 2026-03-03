import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function LandingPage() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('visible'), i * 80);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));

    const nav = document.getElementById('navbar');
    const onScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); observer.disconnect(); };
  }, []);

  return (
    <div style={{ background: '#FAFAF7', color: '#2E2B25', lineHeight: 1.6 }}>
      <style>{`
        nav#navbar { position:fixed;top:0;left:0;right:0;z-index:100;padding:1.25rem 0;background:rgba(250,250,247,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-bottom:1px solid transparent;transition:all 0.4s ease; }
        nav#navbar.scrolled { border-bottom-color:#E8E5DD; }
        .nav-c { max-width:1200px;margin:0 auto;padding:0 2rem;display:flex;align-items:center;justify-content:space-between; }
        .logo { display:flex;align-items:center;gap:0.75rem;color:#2E2B25; }
        .logo-icon { width:36px;height:36px;background:#6B7C4E;border-radius:8px;display:flex;align-items:center;justify-content:center;transition:transform 0.3s; }
        .logo:hover .logo-icon { transform:rotate(-5deg) scale(1.05); }
        .logo-text { font-family:'Cormorant Garamond',Georgia,serif;font-size:1.35rem;font-weight:600;letter-spacing:-0.02em; }
        .nav-links { display:flex;align-items:center;gap:2.5rem;list-style:none; }
        .nav-links a { color:#5C5647;font-size:0.875rem;font-weight:500;position:relative;transition:color 0.3s; }
        .nav-links a::after { content:'';position:absolute;bottom:-4px;left:0;right:0;height:1px;background:#6B7C4E;transform:scaleX(0);transform-origin:right;transition:transform 0.3s; }
        .nav-links a:hover { color:#2E2B25; }
        .nav-links a:hover::after { transform:scaleX(1);transform-origin:left; }
        .nav-cta { display:inline-flex;align-items:center;gap:0.5rem;padding:0.6rem 1.5rem;background:#2E2B25;color:#FAFAF7 !important;border-radius:100px;font-size:0.85rem;font-weight:500;transition:all 0.3s; }
        .nav-cta::after { display:none !important; }
        .nav-cta:hover { background:#6B7C4E;transform:translateY(-1px);box-shadow:0 4px 16px rgba(107,124,78,0.25); }
        .container { max-width:1200px;margin:0 auto;padding:0 2rem; }
        .hero { padding:10rem 0 6rem;position:relative;overflow:hidden; }
        .hero::before { content:'';position:absolute;top:0;right:-10%;width:60%;height:100%;background:radial-gradient(ellipse at center,rgba(107,124,78,0.06) 0%,transparent 70%);pointer-events:none; }
        .hero-content { max-width:720px;animation:fadeUp 1s cubic-bezier(0.22,1,0.36,1) forwards; }
        .hero-eyebrow { display:inline-flex;align-items:center;gap:0.6rem;font-size:0.8rem;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;color:#6B7C4E;margin-bottom:1.5rem;animation:fadeUp 0.8s 0.2s cubic-bezier(0.22,1,0.36,1) both; }
        .hero-eyebrow::before { content:'';width:28px;height:1px;background:#6B7C4E;animation:growLine 0.6s 0.5s ease both; }
        .hero h1 { font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(2.8rem,5.5vw,4.5rem);font-weight:500;line-height:1.1;letter-spacing:-0.03em;color:#1A1815;margin-bottom:1.5rem;animation:fadeUp 0.8s 0.3s cubic-bezier(0.22,1,0.36,1) both; }
        .hero h1 em { font-style:italic;color:#6B7C4E; }
        .hero-desc { font-size:1.15rem;line-height:1.7;color:#5C5647;max-width:560px;margin-bottom:2.5rem;animation:fadeUp 0.8s 0.4s cubic-bezier(0.22,1,0.36,1) both; }
        .hero-actions { display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;animation:fadeUp 0.8s 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .btn-p { display:inline-flex;align-items:center;gap:0.6rem;padding:0.9rem 2rem;background:#2E2B25;color:#FAFAF7;border:none;border-radius:100px;font-size:0.95rem;font-weight:500;font-family:inherit;transition:all 0.35s; }
        .btn-p:hover { background:#6B7C4E;transform:translateY(-2px);box-shadow:0 8px 30px rgba(107,124,78,0.3); }
        .btn-s { display:inline-flex;align-items:center;gap:0.5rem;padding:0.9rem 1.75rem;background:transparent;color:#2E2B25;border:1px solid #E8E5DD;border-radius:100px;font-size:0.95rem;font-weight:500;font-family:inherit;transition:all 0.3s; }
        .btn-s:hover { border-color:#C4BFB3;background:#F5F4EF; }
        .mockup { background:#F5F4EF;border:1px solid #E8E5DD;border-radius:16px;padding:2rem;position:relative;overflow:hidden;margin-top:5rem;animation:fadeUp 1s 0.7s cubic-bezier(0.22,1,0.36,1) both; }
        .mockup::before { content:'';position:absolute;top:0;left:0;right:0;height:44px;background:#FAFAF7;border-bottom:1px solid #E8E5DD;border-radius:16px 16px 0 0; }
        .mockup-dots { position:absolute;top:14px;left:18px;display:flex;gap:6px;z-index:1; }
        .mockup-dots span { width:10px;height:10px;border-radius:50%;background:#E8E5DD; }
        .mockup-dots span:nth-child(1){background:#E8A0A0;} .mockup-dots span:nth-child(2){background:#E8D4A0;} .mockup-dots span:nth-child(3){background:#A0C8A0;}
        .mockup-grid { margin-top:44px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:1.25rem; }
        .mc { background:#FAFAF7;border:1px solid #E8E5DD;border-radius:10px;padding:1.5rem; }
        .mc-l { font-size:0.7rem;text-transform:uppercase;letter-spacing:0.1em;color:#8A8475;margin-bottom:0.5rem; }
        .mc-v { font-family:'Cormorant Garamond',Georgia,serif;font-size:1.8rem;font-weight:600; }
        .mc-c { font-size:0.8rem;font-weight:500;margin-top:0.35rem; }
        .mc-c.up{color:#6B7C4E;} .mc-c.dn{color:#B85C5C;}
        .sec-hdr { text-align:center;max-width:600px;margin:0 auto 4.5rem; }
        .sec-eye { display:inline-flex;align-items:center;gap:0.5rem;font-size:0.75rem;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;color:#6B7C4E;margin-bottom:1rem; }
        .sec-eye::before,.sec-eye::after { content:'';width:20px;height:1px;background:#6B7C4E;opacity:0.4; }
        .sec-t { font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(2rem,3.5vw,2.8rem);font-weight:500;line-height:1.15;letter-spacing:-0.025em;color:#1A1815;margin-bottom:1rem; }
        .sec-sub { font-size:1.05rem;color:#8A8475;line-height:1.65; }
        .features { padding:7rem 0; }
        .fg { display:grid;grid-template-columns:repeat(3,1fr);gap:1.5rem; }
        .fc { background:#F5F4EF;border:1px solid #E8E5DD;border-radius:14px;padding:2.25rem;transition:all 0.4s;position:relative;overflow:hidden; }
        .fc::after { content:'';position:absolute;top:0;left:0;right:0;height:2px;background:#6B7C4E;transform:scaleX(0);transform-origin:left;transition:transform 0.4s; }
        .fc:hover { transform:translateY(-4px);box-shadow:0 12px 40px rgba(0,0,0,0.06);border-color:#C4BFB3; }
        .fc:hover::after { transform:scaleX(1); }
        .fc-icon { width:48px;height:48px;background:#FAFAF7;border:1px solid #E8E5DD;border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:1.5rem;transition:all 0.3s;color:#6B7C4E; }
        .fc:hover .fc-icon { background:#6B7C4E;border-color:#6B7C4E;color:white; }
        .fc-t { font-family:'Cormorant Garamond',Georgia,serif;font-size:1.25rem;font-weight:600;margin-bottom:0.6rem; }
        .fc-d { font-size:0.9rem;color:#8A8475;line-height:1.65; }
        .pricing { padding:7rem 0; }
        .pg { display:grid;grid-template-columns:repeat(3,1fr);gap:1.5rem;align-items:start; }
        .pc { background:#F5F4EF;border:1px solid #E8E5DD;border-radius:16px;padding:2.5rem;position:relative;transition:all 0.4s; }
        .pc:hover { transform:translateY(-4px);box-shadow:0 16px 50px rgba(0,0,0,0.07); }
        .pc.feat { background:#2E2B25;border-color:#2E2B25;color:#FAFAF7; }
        .pc.feat .pl,.pc.feat .pp,.pc.feat .ppd,.pc.feat .pd { color:rgba(250,250,247,0.9); }
        .pc.feat .pp { color:#FAFAF7; }
        .pbadge { position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:#6B7C4E;color:white;font-size:0.7rem;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;padding:0.35rem 1rem;border-radius:100px; }
        .pl { font-size:0.8rem;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#8A8475;margin-bottom:1.25rem; }
        .pp { font-family:'Cormorant Garamond',Georgia,serif;font-size:3rem;font-weight:600;line-height:1; }
        .pp span { font-size:1rem;font-weight:400;opacity:0.6; }
        .ppd { font-size:0.85rem;color:#8A8475;margin-top:0.25rem;margin-bottom:1.5rem; }
        .pd { font-size:0.9rem;color:#8A8475;line-height:1.6;margin-bottom:2rem;padding-bottom:2rem;border-bottom:1px solid #E8E5DD; }
        .pc.feat .pd { border-bottom-color:rgba(255,255,255,0.1); }
        .pf { list-style:none;margin-bottom:2rem; }
        .pf li { display:flex;align-items:flex-start;gap:0.75rem;font-size:0.9rem;color:#5C5647;padding:0.45rem 0; }
        .pc.feat .pf li { color:rgba(250,250,247,0.85); }
        .pcta { display:block;text-align:center;padding:0.85rem 2rem;border-radius:100px;font-size:0.9rem;font-weight:500;font-family:inherit;transition:all 0.3s; }
        .pc:not(.feat) .pcta { background:#FAFAF7;color:#2E2B25;border:1px solid #E8E5DD; }
        .pc:not(.feat) .pcta:hover { background:#2E2B25;color:#FAFAF7;border-color:#2E2B25; }
        .pc.feat .pcta { background:#6B7C4E;color:white;border:1px solid #6B7C4E; }
        .pc.feat .pcta:hover { background:#8A9E68;border-color:#8A9E68; }
        .cta-sec { padding:8rem 0;text-align:center;position:relative; }
        .cta-sec::before { content:'';position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:600px;height:600px;background:radial-gradient(circle,rgba(107,124,78,0.06) 0%,transparent 70%);pointer-events:none; }
        footer { padding:4rem 0 2.5rem;border-top:1px solid #E8E5DD; }
        .ft-top { display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:3rem;margin-bottom:3rem; }
        .ft-h { font-size:0.75rem;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#5C5647;margin-bottom:1rem; }
        .ft-links { list-style:none; }
        .ft-links li { margin-bottom:0.6rem; }
        .ft-links a { font-size:0.9rem;color:#8A8475;transition:color 0.3s; }
        .ft-links a:hover { color:#6B7C4E; }
        .ft-btm { display:flex;align-items:center;justify-content:space-between;padding-top:2rem;border-top:1px solid #E8E5DD; }
        .ft-copy { font-size:0.8rem;color:#C4BFB3; }
        .ft-legal { display:flex;gap:1.5rem; }
        .ft-legal a { font-size:0.8rem;color:#C4BFB3;transition:color 0.3s; }
        .ft-legal a:hover { color:#5C5647; }
        .trusted { padding:4rem 0;border-top:1px solid #E8E5DD; }
        .trusted-label { text-align:center;font-size:0.75rem;text-transform:uppercase;letter-spacing:0.15em;font-weight:600;color:#C4BFB3;margin-bottom:2rem; }
        .trusted-logos { display:flex;align-items:center;justify-content:center;gap:3.5rem;flex-wrap:wrap; }
        .trusted-logo { font-family:'Cormorant Garamond',Georgia,serif;font-size:1.2rem;font-weight:600;color:#C4BFB3;transition:color 0.3s; }
        .trusted-logo:hover { color:#5C5647; }
        .hiw { padding:7rem 0;background:#F5F4EF;border-top:1px solid #E8E5DD;border-bottom:1px solid #E8E5DD; }
        .steps { display:grid;grid-template-columns:repeat(3,1fr);gap:2rem;position:relative; }
        .step { text-align:center;position:relative; }
        .step-n { width:64px;height:64px;background:#FAFAF7;border:2px solid #E8E5DD;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',Georgia,serif;font-size:1.4rem;font-weight:600;color:#6B7C4E;margin:0 auto 1.5rem;transition:all 0.3s;position:relative;z-index:1; }
        .step:hover .step-n { background:#6B7C4E;color:white;border-color:#6B7C4E;transform:scale(1.1); }
        .step-t { font-family:'Cormorant Garamond',Georgia,serif;font-size:1.3rem;font-weight:600;margin-bottom:0.5rem; }
        .step-d { font-size:0.9rem;color:#8A8475;line-height:1.65;max-width:280px;margin:0 auto; }
        .test { padding:7rem 0;background:#F5F4EF;border-top:1px solid #E8E5DD;border-bottom:1px solid #E8E5DD; }
        .tg { display:grid;grid-template-columns:repeat(2,1fr);gap:1.5rem; }
        .tc { background:#FAFAF7;border:1px solid #E8E5DD;border-radius:14px;padding:2.5rem;transition:all 0.3s; }
        .tc:hover { box-shadow:0 8px 30px rgba(0,0,0,0.04); }
        .tc-stars { display:flex;gap:3px;margin-bottom:1.25rem;color:#C4A44E; }
        .tc-text { font-family:'Cormorant Garamond',Georgia,serif;font-size:1.15rem;font-style:italic;line-height:1.65;margin-bottom:1.5rem; }
        .tc-author { display:flex;align-items:center;gap:0.75rem; }
        .tc-av { width:42px;height:42px;background:#E8E5DD;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:1rem;color:#5C5647; }
        .tc-name { font-size:0.9rem;font-weight:600; }
        .tc-role { font-size:0.8rem;color:#8A8475; }
        @media(max-width:1024px) { .fg,.pg,.steps{grid-template-columns:repeat(2,1fr);} .ft-top{grid-template-columns:1fr 1fr;} }
        @media(max-width:768px) { .nav-links{display:none;} .fg,.pg,.steps,.tg{grid-template-columns:1fr;} .mockup-grid{grid-template-columns:1fr;} .ft-top{grid-template-columns:1fr;gap:2rem;} .ft-btm{flex-direction:column;gap:1rem;text-align:center;} .pc.feat{order:-1;} }
      `}</style>

      {/* Nav */}
      <nav id="navbar">
        <div className="nav-c">
          <Link to="/" className="logo">
            <div className="logo-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:'white'}}><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div>
            <span className="logo-text">Harvest Ledger</span>
          </Link>
          <ul className="nav-links">
            <li><a href="#features">Features</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#pricing">Pricing</a></li>
            <li><a href="#testimonials">Testimonials</a></li>
            <li><Link to="/app" className="nav-cta">Open Dashboard</Link></li>
          </ul>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="hero-eyebrow">Agricultural Financial Intelligence</div>
            <h1>The ledger your <em>land</em> deserves</h1>
            <p className="hero-desc">Precision financial management built for agricultural enterprises. Track every acre's performance, optimize seasonal cash flows, and make data-driven decisions that grow your bottom line.</p>
            <div className="hero-actions">
              <Link to="/app" className="btn-p">Start Free Trial <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg></Link>
              <a href="#how-it-works" className="btn-s">See How It Works</a>
            </div>
          </div>
          <div className="mockup">
            <div className="mockup-dots"><span/><span/><span/></div>
            <div className="mockup-grid">
              <div className="mc"><div className="mc-l">Total Revenue</div><div className="mc-v">$2.4M</div><div className="mc-c up">↑ 12.3% vs last season</div></div>
              <div className="mc"><div className="mc-l">Operating Costs</div><div className="mc-v">$1.1M</div><div className="mc-c dn">↓ 4.7% optimized</div></div>
              <div className="mc"><div className="mc-l">Net Margin</div><div className="mc-v">54.2%</div><div className="mc-c up">↑ 8.1% improvement</div></div>
              <div className="mc" style={{gridColumn:'1/-1',height:200,position:'relative'}}>
                <div className="mc-l">Seasonal Cash Flow — 12 Month Overview</div>
                <svg style={{width:'100%',height:140}} viewBox="0 0 800 140" preserveAspectRatio="none">
                  <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgba(107,124,78,0.2)"/><stop offset="100%" stopColor="rgba(107,124,78,0)"/></linearGradient></defs>
                  <path d="M0,120 C50,110 100,90 150,85 C200,80 250,50 300,45 C350,40 400,60 450,55 C500,50 550,30 600,25 C650,20 700,35 750,30 L800,25 L800,140 L0,140 Z" fill="url(#cg)"/>
                  <path d="M0,120 C50,110 100,90 150,85 C200,80 250,50 300,45 C350,40 400,60 450,55 C500,50 550,30 600,25 C650,20 700,35 750,30 L800,25" fill="none" stroke="#6B7C4E" strokeWidth="2.5"/>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted */}
      <section className="trusted">
        <div className="container">
          <div className="trusted-label">Trusted by leading agricultural enterprises</div>
          <div className="trusted-logos">
            {["Greenfield Farms","Valley Harvest Co.","AgriTrust Capital","Prairie Holdings","Evergreen Estates"].map(n=><span key={n} className="trusted-logo">{n}</span>)}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features" id="features">
        <div className="container">
          <div className="sec-hdr animate-on-scroll"><div className="sec-eye">Capabilities</div><h2 className="sec-t">Built for the complexity of agricultural finance</h2><p className="sec-sub">Every feature designed around the unique rhythms of farming — seasonal cycles, commodity markets, and multi-entity operations.</p></div>
          <div className="fg">
            {[
              {t:"Smart Ledger",d:"Auto-categorize transactions with AI that understands agricultural expense codes, FSA programs, and seasonal patterns.",icon:"M3 3h18v18H3zM3 9h18M9 21V9"},
              {t:"Seasonal Analytics",d:"Visualize cash flow across planting, growing, and harvest seasons. Compare year-over-year performance by crop and field.",icon:"M22 12h-4l-3 9L9 3l-3 9H2"},
              {t:"Compliance Ready",d:"Generate USDA, FSA, and tax-ready reports instantly. Stay audit-proof with automatic documentation trails.",icon:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"},
              {t:"Real-Time Tracking",d:"Monitor expenses, revenue, and margins in real-time across all entities, fields, and operations from a single dashboard.",icon:"M12 12m-10 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2"},
              {t:"Multi-Entity Support",d:"Manage multiple farms, LLCs, and partnerships under one roof with consolidated or individual entity reporting.",icon:"M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 7m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M20 8v6M23 11h-6"},
              {t:"Commodity Integration",d:"Live commodity pricing feeds, futures contract tracking, and basis calculations built directly into your financial workflow.",icon:"M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"},
            ].map(f=><div key={f.t} className="fc animate-on-scroll">
              <div className="fc-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={f.icon}/></svg></div>
              <h3 className="fc-t">{f.t}</h3><p className="fc-d">{f.d}</p>
            </div>)}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="hiw" id="how-it-works">
        <div className="container">
          <div className="sec-hdr animate-on-scroll"><div className="sec-eye">Process</div><h2 className="sec-t">Up and running in minutes</h2><p className="sec-sub">No complex onboarding. Connect your accounts and start seeing insights on day one.</p></div>
          <div className="steps">
            {[{n:"1",t:"Connect Accounts",d:"Link your bank accounts, credit lines, and commodity accounts with secure, encrypted connections."},{n:"2",t:"Auto-Categorize",d:"Our AI classifies every transaction by crop, field, season, and expense type — no manual entry required."},{n:"3",t:"Grow Smarter",d:"Access real-time dashboards, seasonal forecasts, and actionable insights to maximize profitability."}].map(s=>
              <div key={s.n} className="step animate-on-scroll"><div className="step-n">{s.n}</div><h3 className="step-t">{s.t}</h3><p className="step-d">{s.d}</p></div>
            )}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="pricing" id="pricing">
        <div className="container">
          <div className="sec-hdr animate-on-scroll"><div className="sec-eye">Pricing</div><h2 className="sec-t">Plans that scale with your harvest</h2><p className="sec-sub">Start free, upgrade when you're ready. No hidden fees, no long-term commitments.</p></div>
          <div className="pg">
            {[
              {name:"Starter",price:"$49",period:"Billed annually, or $59 monthly",desc:"Perfect for single-entity farms looking to modernize their financial tracking.",features:["1 farm entity","Smart Ledger with AI categorization","Seasonal cash flow reports","Bank account integration","Email support"],cta:"Get Started"},
              {name:"Professional",price:"$149",period:"Billed annually, or $179 monthly",desc:"Built for growing operations that need advanced analytics and multi-entity management.",features:["Up to 5 farm entities","Everything in Starter","Commodity price integration","USDA & FSA compliance reports","Crop-by-crop profitability","Priority support"],cta:"Start Free Trial",featured:true},
              {name:"Enterprise",price:"Custom",period:"Tailored to your operation",desc:"For large-scale agricultural enterprises with complex multi-entity and multi-state operations.",features:["Unlimited entities","Everything in Professional","Custom API integrations","Dedicated account manager","SSO & advanced security","On-site onboarding"],cta:"Contact Sales"},
            ].map(p=><div key={p.name} className={`pc animate-on-scroll ${p.featured?'feat':''}`}>
              {p.featured&&<div className="pbadge">Most Popular</div>}
              <div className="pl">{p.name}</div>
              <div className="pp">{p.price}{p.price!=="Custom"&&<span>/mo</span>}</div>
              <div className="ppd">{p.period}</div>
              <p className="pd">{p.desc}</p>
              <ul className="pf">{p.features.map(f=><li key={f}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{color:'#6B7C4E',flexShrink:0,marginTop:2}}><polyline points="20 6 9 17 4 12"/></svg>{f}</li>)}</ul>
              <Link to="/app" className="pcta">{p.cta}</Link>
            </div>)}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="test" id="testimonials">
        <div className="container">
          <div className="sec-hdr animate-on-scroll"><div className="sec-eye">Testimonials</div><h2 className="sec-t">What operators are saying</h2></div>
          <div className="tg">
            {[
              {text:"Harvest Ledger transformed how we manage finances across our 12,000-acre operation. The seasonal analytics alone saved us $340K in the first year.",name:"James Richardson",role:"CFO, Richardson Family Farms — Iowa",av:"JR"},
              {text:"Finally, software that understands ag finance. The auto-categorization is shockingly accurate, and compliance reporting that used to take weeks now takes minutes.",name:"Sarah Mitchell",role:"Owner, Mitchell Grain & Livestock — Nebraska",av:"SM"},
              {text:"We run a complex operation with partnerships across three states. Harvest Ledger's multi-entity support gives us a single source of truth.",name:"David Whitfield",role:"Managing Partner, Whitfield Agricultural Group — Kansas",av:"DW"},
              {text:"The commodity integration is a game-changer. Having real-time futures and basis tracking alongside our P&L means unprecedented precision.",name:"Linda Park",role:"Director of Finance, Horizon Ag Holdings — Montana",av:"LP"},
            ].map(t=><div key={t.av} className="tc animate-on-scroll">
              <div className="tc-stars">{"★★★★★".split("").map((_,i)=><span key={i}>★</span>)}</div>
              <p className="tc-text">"{t.text}"</p>
              <div className="tc-author"><div className="tc-av">{t.av}</div><div><div className="tc-name">{t.name}</div><div className="tc-role">{t.role}</div></div></div>
            </div>)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-sec">
        <div className="container animate-on-scroll">
          <h2 className="sec-t">Ready to modernize your <em style={{fontStyle:'italic',color:'#6B7C4E'}}>farm's finances?</em></h2>
          <p className="sec-sub" style={{maxWidth:480,margin:'0 auto 2.5rem'}}>Join thousands of agricultural operations that trust Harvest Ledger. Start your 14-day free trial — no credit card required.</p>
          <div style={{display:'flex',justifyContent:'center',gap:'1.25rem',flexWrap:'wrap'}}>
            <Link to="/app" className="btn-p">Start Your Free Trial <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg></Link>
            <a href="#" className="btn-s">Schedule a Demo</a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <div className="container">
          <div className="ft-top">
            <div>
              <Link to="/" className="logo" style={{marginBottom:'0.5rem'}}><div className="logo-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:'white'}}><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg></div><span className="logo-text">Harvest Ledger</span></Link>
              <p style={{fontSize:'0.9rem',color:'#8A8475',lineHeight:1.65,marginTop:'0.75rem',maxWidth:280}}>The definitive financial intelligence platform for agricultural enterprises of every scale.</p>
            </div>
            <div><h4 className="ft-h">Product</h4><ul className="ft-links"><li><a href="#features">Features</a></li><li><a href="#pricing">Pricing</a></li><li><a href="#">Integrations</a></li><li><a href="#">API Docs</a></li><li><a href="#">Changelog</a></li></ul></div>
            <div><h4 className="ft-h">Company</h4><ul className="ft-links"><li><a href="#">About</a></li><li><a href="#">Blog</a></li><li><a href="#">Careers</a></li><li><a href="#">Contact</a></li></ul></div>
            <div><h4 className="ft-h">Resources</h4><ul className="ft-links"><li><a href="#">Help Center</a></li><li><a href="#">Webinars</a></li><li><a href="#">Case Studies</a></li><li><a href="#">Farm Finance Guide</a></li></ul></div>
          </div>
          <div className="ft-btm">
            <div className="ft-copy">© 2026 Harvest Ledger. All rights reserved.</div>
            <div className="ft-legal"><a href="#">Privacy Policy</a><a href="#">Terms of Service</a><a href="#">Security</a></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
