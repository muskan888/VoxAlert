"use client";
import React from "react";
import Link from "next/link";
import "./landing.css";

export const LandingPage = () => (
  <>
    <div className="canvas">
      <div className="reg-dots">
        <span style={{ left: 48, top: 108 }} />
        <span style={{ right: 48, top: 108 }} />
        <span style={{ left: 48, bottom: -6 }} />
        <span style={{ right: 48, bottom: -6 }} />
        <span style={{ left: "50%", top: 108, transform: "translateX(-50%)" }} />
      </div>

      <nav className="lp-top">
        <Link className="lp-brand" href="/">
          <BrandMark id="nav" />
          <span>VoxAlert</span>
        </Link>
        <div className="lp-nav-links">
          <Link className="active" href="/">Home</Link>
          <a href="#features">Features</a>
          <a href="#integrations">Integrations</a>
          <a href="#how">How it works</a>
          <a href="#">Blog</a>
        </div>
        <div className="lp-nav-cta">
          <Link href="/app" className="lp-btn lp-btn-ghost">Login</Link>
          <Link href="/app" className="lp-btn lp-btn-brand">Get started</Link>
        </div>
      </nav>

      <div className="lp-container">
        <div className="lp-hero">
          <div className="lp-hero-text">
            <span className="lp-pill"><span className="lp-dot" /> Real-time complaint intelligence</span>
            <h1>Catch the next crisis <em>before it trends.</em></h1>
            <p className="lp-lead">VoxAlert reads every customer complaint across every channel, finds the patterns, and tells you which team should act — in hours, not weeks.</p>
            <div className="lp-hero-ctas">
              <Link href="/app" className="lp-btn lp-btn-dark">
                See it in action
                <span className="lp-arrow"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></span>
              </Link>
              <a href="#features" className="lp-btn lp-btn-light">Watch 90-second demo</a>
            </div>
          </div>
          <div className="lp-hero-art">
            <svg className="lp-lines" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <pattern id="dots-bg" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#0a0a0a" fillOpacity="0.06"/></pattern>
              </defs>
              <rect width="600" height="600" fill="url(#dots-bg)" rx="24"/>
              <g fill="none" stroke="#9a958e" strokeWidth="1.2" strokeDasharray="4 4">
                <path d="M90 110 L300 300"/><path d="M120 280 L300 300"/><path d="M70 460 L300 300"/>
                <path d="M510 90 L300 300"/><path d="M540 270 L300 300"/><path d="M510 470 L300 300"/><path d="M300 540 L300 300"/>
              </g>
              <g>
                <circle r="3.5" fill="#6366f1"><animateMotion dur="2.6s" repeatCount="indefinite" path="M90 110 L300 300"/></circle>
                <circle r="3.5" fill="#6366f1"><animateMotion dur="3.1s" repeatCount="indefinite" path="M510 90 L300 300"/></circle>
                <circle r="3.5" fill="#16a34a"><animateMotion dur="3.4s" repeatCount="indefinite" path="M300 300 L540 270"/></circle>
                <circle r="3.5" fill="#d97706"><animateMotion dur="2.9s" repeatCount="indefinite" path="M300 300 L70 460"/></circle>
              </g>
            </svg>
            <div className="lp-orb"><div className="lp-orb-core" /></div>
            <div className="lp-node" style={{ left: "2%", top: "12%" }}><span className="lp-ico">Zd</span><span className="lp-meta"><span className="lp-node-title">Zendesk</span><span className="lp-node-label">12,408 tickets</span></span></div>
            <div className="lp-node" style={{ left: "2%", top: "44%" }}><span className="lp-ico">Tp</span><span className="lp-meta"><span className="lp-node-title">Trustpilot</span><span className="lp-node-label">847 reviews</span></span></div>
            <div className="lp-node" style={{ left: "0%", top: "74%" }}><span className="lp-ico">AS</span><span className="lp-meta"><span className="lp-node-title">App Store</span><span className="lp-node-label">1,204 reviews</span></span></div>
            <div className="lp-node" style={{ right: "2%", top: "8%" }}><span className="lp-ico" style={{ background: "#eef0ff", color: "#4f46e5" }}>Eng</span><span className="lp-meta"><span className="lp-node-title">Engineering</span><span className="lp-node-label">2 active themes</span></span></div>
            <div className="lp-node" style={{ right: "0%", top: "42%" }}><span className="lp-ico" style={{ background: "#faf5ff", color: "#7e22ce" }}>Pay</span><span className="lp-meta"><span className="lp-node-title">Payments Ops</span><span className="lp-node-label">1 critical</span></span></div>
            <div className="lp-node" style={{ right: "2%", top: "76%" }}><span className="lp-ico" style={{ background: "#f0fdf4", color: "#16a34a" }}>CS</span><span className="lp-meta"><span className="lp-node-title">Customer Success</span><span className="lp-node-label">3 themes</span></span></div>
            <span className="lp-tag" style={{ left: "32%", top: "22%" }}>+110%</span>
            <span className="lp-tag lp-tag-light" style={{ right: "32%", top: "24%" }}>Refund delay</span>
            <span className="lp-tag" style={{ left: "35%", bottom: "16%", background: "#dc2626" }}>Critical</span>
            <span className="lp-face-bubble" style={{ left: "38%", top: "38%", backgroundImage: "url('https://i.pravatar.cc/80?img=20')" }} />
            <span className="lp-face-bubble" style={{ right: "38%", top: "60%", backgroundImage: "url('https://i.pravatar.cc/80?img=33')" }} />
            <span className="lp-face-bubble" style={{ left: "48%", bottom: "22%", backgroundImage: "url('https://i.pravatar.cc/80?img=51')" }} />
            <div className="lp-node" style={{ left: "50%", bottom: "-2%", transform: "translateX(-50%)" }}>
              <span className="lp-ico" style={{ background: "#fef2f2", color: "#b91c1c" }}>!</span>
              <span className="lp-meta"><span className="lp-node-title">Slack alert posted</span><span className="lp-node-label">#voxalert-critical · 8 min ago</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* Feature blocks */}
      <div className="lp-container" id="features">
        <FeatureBlock pill="Detect" title="Find the pattern in 10,000 complaints."
          desc="VoxAlert auto-themes every signal — tickets, reviews, calls, social posts — into the recurring problems that actually matter. No tagging rules to maintain."
          bullets={["Auto-clustering across 12+ channels", "Week-over-week trend + velocity", "Severity scoring based on language, channel, and customer value"]}
          cta="Explore themes →" art={<DetectArt />} />
      </div>
      <div className="lp-div-line" />
      <div className="lp-container">
        <FeatureBlock flip pill="Diagnose" title="Root cause hints, in plain English."
          desc={<>Don&apos;t just see that refunds spiked. See <em style={{ fontFamily: "var(--serif)", color: "var(--ink)" }}>why</em> — which orders, which payment method, which DC, which date range. VoxAlert tells you what to fix.</>}
          bullets={["Cohort detection (date, channel, region, payment, SKU)", "Confidence score with cited complaints", "One-click drafts: customer reply, Slack alert, Jira ticket, exec brief"]}
          cta="See an example →" art={<DiagnoseArt />} />
      </div>
      <div className="lp-div-line" />
      <div className="lp-container">
        <FeatureBlock pill="Dispatch" title="Routes itself to the right team."
          desc="Login bugs go to Engineering. Refund storms go to Payments Ops. Regulator-grade complaints go to Legal. VoxAlert assigns, alerts, and tracks the work until it's resolved."
          bullets={["Auto-routing by theme, severity & workspace", "Native Slack, Jira & Linear integrations", "SLAs, escalations, and weekly digest baked in"]}
          cta="View routing →" art={<DispatchArt />} />
      </div>
      <div className="lp-div-line" />

      {/* How it works */}
      <div className="lp-container" id="how">
        <div style={{ padding: "80px 0 0" }}>
          <div className="lp-section-head" style={{ textAlign: "center", margin: "0 auto" }}>
            <span className="lp-pill"><span className="lp-dot" /> How it works</span>
            <h2 style={{ margin: "22px auto 12px" }}>From signal to <em>resolution</em> in four steps.</h2>
            <p style={{ margin: "0 auto" }}>No tagging. No dashboards to babysit. VoxAlert listens, learns, and routes automatically.</p>
          </div>
          <div className="lp-steps">
            {[
              { num: "01", title: "Connect your channels", desc: "Zendesk, Intercom, Trustpilot, App Store, Reddit, call transcripts — 12+ sources in two clicks." },
              { num: "02", title: "VoxAlert learns the themes", desc: "Auto-clusters complaints into the patterns that matter for your business." },
              { num: "03", title: "Detect what's getting worse", desc: "Volume, velocity, severity, root cause — surfaced before customers churn or reviews tank." },
              { num: "04", title: "Route, alert, resolve", desc: "The right team gets a Slack ping, a Jira ticket, and an AI-drafted reply. You watch it close." },
            ].map(s => (
              <div key={s.num} className="lp-step"><span className="lp-num">{s.num}</span><h4>{s.title}</h4><p>{s.desc}</p></div>
            ))}
          </div>
        </div>
      </div>

      {/* Integrations */}
      <div className="lp-container" id="integrations">
        <div style={{ padding: "60px 0 100px" }}>
          <div className="lp-section-head" style={{ textAlign: "center", margin: "0 auto 36px" }}>
            <span className="lp-pill"><span className="lp-dot" /> Integrations</span>
            <h2 style={{ margin: "22px auto 12px" }}>Wherever customers complain, <em>we&apos;re listening.</em></h2>
            <p style={{ margin: "0 auto" }}>The more sources you connect, the sharper the signal.</p>
          </div>
          <div className="lp-chip-cloud" style={{ justifyContent: "center", maxWidth: 920, margin: "0 auto" }}>
            {[
              { logo: "Zd", name: "Zendesk", live: true }, { logo: "Ic", name: "Intercom", live: true },
              { logo: "Tp", name: "Trustpilot", live: true }, { logo: "AS", name: "App Store", live: true },
              { logo: "G", name: "Google Reviews", live: true }, { logo: "@", name: "Gmail", live: true },
              { logo: "BB", name: "BBB", live: true }, { logo: "𝕏", name: "Twitter / X" },
              { logo: "Rd", name: "Reddit", live: true }, { logo: "Sl", name: "Slack", live: true },
              { logo: "Jr", name: "Jira", live: true }, { logo: "Ln", name: "Linear" },
              { logo: "☏", name: "Call transcripts", live: true }, { logo: "Sv", name: "Survey responses", live: true },
              { logo: "Sf", name: "Salesforce" }, { logo: "Hs", name: "HubSpot" },
            ].map(c => (
              <span key={c.name} className={`lp-int-chip${c.live ? " live" : ""}`}><span className="lp-logo">{c.logo}</span>{c.name}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="lp-container">
        <div className="lp-final-cta">
          <h2>Hear what your customers <em>aren&apos;t telling support.</em></h2>
          <p>Connect one channel. See your first theme in under three minutes.</p>
          <Link href="/app" className="lp-btn lp-btn-dark">
            Launch the demo
            <span className="lp-arrow"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></span>
          </Link>
        </div>
      </div>
    </div>

    {/* Footer */}
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="lp-foot-grid">
          <div className="lp-foot-brand">
            <Link className="lp-brand" href="/" style={{ color: "white" }}>
              <BrandMark id="foot" />
              <span>VoxAlert</span>
            </Link>
            <p>The early-warning system that turns customer complaints into action — before churn, bad reviews, or regulators do it for you.</p>
          </div>
          {[
            { title: "Product", items: ["Features", "Integrations", "Pricing", "Changelog", "Roadmap"] },
            { title: "Solutions", items: ["Healthcare", "E-commerce", "Travel", "Fintech", "SaaS"] },
            { title: "Company", items: ["About", "Careers", "Customers", "Press kit", "Contact"] },
            { title: "Resources", items: ["Docs", "API reference", "Security", "SOC 2 report", "Status"] },
          ].map(col => (
            <div key={col.title}>
              <h5>{col.title}</h5>
              <ul>{col.items.map(i => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="lp-foot-bot">
          <span>&copy; 2026 VoxAlert, Inc. All rights reserved.</span>
          <span>Privacy · Terms · DPA</span>
        </div>
      </div>
    </footer>
  </>
);

const BrandMark = ({ id }: { id: string }) => (
  <svg className="lp-brand-mark" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><linearGradient id={`vx-mark-${id}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#818cf8"/><stop offset="1" stopColor="#4338ca"/></linearGradient></defs>
    <rect width="32" height="32" rx="8" fill={`url(#vx-mark-${id})`}/>
    <g fill="white">
      <rect x="6.5" y="18" width="2.5" height="6" rx="1.25"/><rect x="11" y="14" width="2.5" height="10" rx="1.25"/>
      <rect x="15.25" y="9" width="2.5" height="15" rx="1.25"/><rect x="19.5" y="14" width="2.5" height="10" rx="1.25"/>
      <rect x="24" y="18" width="2.5" height="6" rx="1.25"/>
    </g>
    <circle cx="16.5" cy="5.25" r="2.5" fill="#fb923c"/>
  </svg>
);

const CheckIcon = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7"/></svg>;

const FeatureBlock = ({ pill, title, desc, bullets, cta, art, flip }: {
  pill: string; title: string; desc: React.ReactNode; bullets: string[]; cta: string; art: React.ReactNode; flip?: boolean;
}) => (
  <div className={`lp-feature-block${flip ? " flip" : ""}`}>
    <div className="lp-feature-text">
      <span className="lp-pill"><span className="lp-dot" /> {pill}</span>
      <h3>{title}</h3>
      <p>{desc}</p>
      <ul className="lp-bullets">
        {bullets.map(b => <li key={b}><span className="lp-check"><CheckIcon /></span>{b}</li>)}
      </ul>
      <Link href="/app" className="lp-btn lp-btn-light">{cta}</Link>
    </div>
    <div className="lp-feature-art">{art}</div>
  </div>
);

const DetectArt = () => (
  <div className="lp-mock">
    <div className="lp-mock-header">
      <span className="lp-mock-title"><span style={{ width: 22, height: 22, borderRadius: 6, background: "var(--brand-soft)", color: "var(--brand)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 600 }}>T</span>Themes · this week</span>
      <span className="lp-badge gray">23 themes</span>
    </div>
    <div className="lp-mock-row head"><span>Theme</span><span style={{ textAlign: "right" }}>Volume</span><span>Trend</span><span>Sev</span></div>
    {[
      { name: "Apple Pay refund delay", vol: "294", badge: "red", trend: "↑ 56%", sev: "high" },
      { name: "Login failure — iOS 18.4", vol: "412", badge: "red", trend: "↑ 110%", sev: "high" },
      { name: "EC 261 refund SLA breached", vol: "321", badge: "red", trend: "↑ 45%", sev: "high" },
      { name: "Slow support response", vol: "214", badge: "amber", trend: "↑ 18%", sev: "med" },
      { name: "Damaged on arrival — fragile", vol: "98", badge: "amber", trend: "↑ 15%", sev: "med" },
      { name: "Discount stacking confusion", vol: "76", badge: "green", trend: "↓ 3%", sev: "low" },
    ].map(r => (
      <div key={r.name} className="lp-mock-row">
        <span className="lp-name">{r.name}</span>
        <span className="lp-vol">{r.vol}</span>
        <span><span className={`lp-badge ${r.badge}`}>{r.trend}</span></span>
        <span><span className={`lp-sev-dot ${r.sev}`} /></span>
      </div>
    ))}
    <div style={{ position: "absolute", right: -12, top: "38%", background: "var(--ink)", color: "white", fontSize: 11.5, padding: "7px 11px", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,.12)", fontFamily: "var(--mono)", letterSpacing: 0.2 }}>↑ Rising fastest</div>
  </div>
);

const DiagnoseArt = () => (
  <>
    <div className="lp-draft-card">
      <div className="lp-draft-head">
        <span className="lp-l"><span className="lp-sparkle"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8M5.6 18.4l2.8-2.8m7.2-7.2 2.8-2.8"/></svg></span> Suspected root cause</span>
        <span className="lp-badge indigo">86% confidence</span>
      </div>
      <div className="lp-draft-body">
        94% of affected orders used <b>Apple Pay between May 10–14</b>. Stripe webhook drop on <code style={{ background: "#f5f5f4", padding: "1px 5px", borderRadius: 4, fontSize: 11.5 }}>charge.refunded</code> suspected. No card-on-file refunds affected.
        <div style={{ height: 1, background: "var(--line)", margin: "14px 0" }} />
        <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 8 }}>Recommended action</div>
        Escalate to <b>Payments Ops</b>. Volume accelerating — expected to cross 500 in 36h.
      </div>
      <div className="lp-draft-foot">
        <span>Generated from 294 matching complaints</span>
        <span style={{ display: "flex", gap: 6 }}>
          <span className="lp-badge gray">Regenerate</span>
          <span className="lp-badge indigo" style={{ color: "var(--brand-deep)" }}>Escalate</span>
        </span>
      </div>
    </div>
    <div style={{ position: "absolute", left: -24, bottom: -20, background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 14px", boxShadow: "0 16px 40px rgba(0,0,0,.08)", display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: "#dc2626", boxShadow: "0 0 0 4px rgba(220,38,38,.15)" }} />
      <div><b>Critical alert</b> · 8 min ago<br/><span style={{ color: "var(--muted)", fontSize: 11.5 }}>Crossed 250 complaints</span></div>
    </div>
  </>
);

const DispatchArt = () => (
  <>
    <div className="lp-mock" style={{ padding: 14 }}>
      {[
        { color: "#dc2626", sev: "CRITICAL", sevClass: "red", cat: "Travel", time: "26 min ago", title: "EC 261 refund SLA breached", sub: <>Routed to <b>Legal</b> · 212 cancellations exposed</> },
        { color: "#d97706", sev: "HIGH", sevClass: "amber", cat: "Healthcare", time: "1 hr ago", title: "Login failure spike — iOS only", sub: <>Routed to <b>Engineering</b> · +110% w/w</> },
        { color: "#0ea5e9", sev: "MEDIUM", sevClass: "", cat: "E-commerce", time: "3 hr ago", title: "Trustpilot velocity rising", sub: <>Routed to <b>Customer Success</b></> },
      ].map((a, i) => (
        <div key={i} style={{ display: "flex", gap: 0, border: "1px solid var(--line)", borderRadius: 10, overflow: "hidden", marginBottom: i < 2 ? 10 : 0 }}>
          <div style={{ width: 4, background: a.color }} />
          <div style={{ flex: 1, padding: "12px 14px" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
              <span className={`lp-badge ${a.sevClass}`} style={a.sevClass === "" ? { background: "#eff6ff", color: "#1d4ed8" } : undefined}>{a.sev}</span>
              <span className="lp-badge gray">{a.cat}</span>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--muted)" }}>{a.time}</span>
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>{a.title}</div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", lineHeight: 1.5 }}>{a.sub}</div>
          </div>
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", right: -16, top: -16, background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: "10px 14px", boxShadow: "0 12px 30px rgba(0,0,0,.08)", display: "flex", alignItems: "center", gap: 10, maxWidth: 260 }}>
      <span style={{ width: 24, height: 24, borderRadius: 6, background: "#4a154b", color: "white", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, fontFamily: "var(--mono)" }}>#</span>
      <div style={{ fontSize: 12 }}><b>Posted to #voxalert-critical</b><br/><span style={{ color: "var(--muted)", fontSize: 11 }}>2 reactions · 1 reply</span></div>
    </div>
  </>
);
