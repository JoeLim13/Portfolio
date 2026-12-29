import Experience from "../components/Experience";
import { about, profile, projects, services, site } from "./content";

const NAV = [
  ["Intro", "#hero"],
  ["About", "#about"],
  ["Projects", "#cases"],
  ["Skills", "#services"],
  ["Profile", "#profile"],
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  sameAs: site.socials.map(([, href]) => href),
};

// Ink-bleed edge: displace, blur, re-threshold, then add fine grain.
function InkFilter({ id, scale, blur, grain }) {
  return (
    <filter id={id} x="-2%" y="-10%" width="104%" height="120%">
      <feTurbulence type="turbulence" baseFrequency={id === "ink-sm" ? 0.08 : 0.04} numOctaves="2" result="wave" />
      <feDisplacementMap in="SourceGraphic" in2="wave" scale={scale} xChannelSelector="R" yChannelSelector="G" />
      <feGaussianBlur stdDeviation={blur} />
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 5 -2" result="round" />
      <feTurbulence type="turbulence" baseFrequency="1.2" numOctaves="2" result="grain" />
      <feDisplacementMap in="round" in2="grain" scale={grain} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  );
}

function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M50 2c4 6 6 14 6 24l40 25v9L56 49l-2 27 15 12v7l-19-6-19 6v-7l15-12-2-27L4 60v-9l40-25c0-10 2-18 6-24z" />
    </svg>
  );
}

function Link({ href, children, className = "" }) {
  const external = href.startsWith("http");
  return (
    <a className={`link ${className}`} href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
      {children}
    </a>
  );
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <svg className="filters" aria-hidden="true">
        <InkFilter id="ink-sm" scale={1} blur={0.3} grain={0.8} />
        <InkFilter id="ink-md" scale={2.2} blur={0.6} grain={1.4} />
        <InkFilter id="ink-lg" scale={5} blur={1.8} grain={3} />
      </svg>

      <Experience />

      <header className="start-project"><Link href={`mailto:${site.email}`}>Start a project</Link></header>

      <main>
        <section id="hero" className="hero">
          <div className="hero-head grid">
            <Mark className="hero-logo" />
            <p className="hero-name" data-lines>{site.name}<br />Portfolio</p>
            <div className="hero-infos">
              <p data-lines>{site.role}</p>
              <p data-lines>Building agents, products and interfaces with precision.</p>
            </div>
          </div>
          <h1 className="giant" data-ink>{site.name}</h1>
          <div className="hero-bottom">
            <span data-lines>(Scroll)</span>
            <span data-lines>/01</span>
          </div>
        </section>

        <section id="about" className="about">
          <div className="about-top grid">
            <span className="a">/02</span>
            <h2 className="b">About</h2>
            <p className="c">Every detail, from protocol to pixel.</p>
          </div>
          <p className="headline" data-lines>{about.headline}</p>

          <div className="showreel grid">
            <p className="sticky">Showreel<br />(2021 — 2026)</p>
            <button className="tv" id="tv" type="button" aria-label="Play showreel">
              <video src="/media/showreel-preview.mp4" poster="/media/showreel.jpg" muted loop playsInline preload="metadata" tabIndex={-1} />
              <span className="tv-cta" aria-hidden="true">
                <span>{[0, 1, 2, 3].map((n) => <i key={n}>Play showreel</i>)}</span>
              </span>
            </button>
          </div>

          <div className="details" data-pin>
            <div className="focus grid">
              <span className="sticky a">/03</span>
              <h2 className="sticky b">Focus</h2>
              <div className="c">
                {about.focus.map((text) => <p key={text} data-lines>{text}</p>)}
              </div>
            </div>
            <div className="recognitions grid">
              <h2 className="sticky b">Recognitions</h2>
              <dl className="c">
                {about.recognitions.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            </div>
            <div className="shade" />
          </div>
        </section>

        <section id="cases" aria-label="Projects">
          {projects.map((p) => (
            <article className="case" key={p.slug}>
              <picture>
                <source media="(width < 768px)" srcSet={p.imageSmall} />
                <img className="case-image" src={p.image} alt="" loading="lazy" decoding="async" />
              </picture>
              <h2 className="case-name">{p.name}</h2>
              <div className="shots" data-name={p.name}>
                {p.shots.map((src, i) => (
                  <button key={src} type="button" data-shot={src} aria-label={`Preview image ${i + 1} of ${p.name}`}>
                    <img src={src} alt="" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
              <dl className="case-infos">
                <div><dt>Role</dt><dd>{p.role}</dd></div>
                <div><dt>Year</dt><dd>{p.year}</dd></div>
                <div><dt>Company</dt><dd>{p.company}</dd></div>
              </dl>
              {p.url && <p className="case-link"><Link href={p.url}>See live<span className="sr-only">: {p.name}</span></Link></p>}
            </article>
          ))}
          {/* a mouse and touch view of the buttons above, so hidden from assistive tech */}
          <div className="viewer" aria-hidden="true">
            <div className="viewer-stage">
              <div className="viewer-frame" />
              <div className="viewer-bar">
                <span className="viewer-count" />
                <div className="viewer-strip" />
                <div className="viewer-close"><button className="link" type="button" tabIndex={-1}>Close</button></div>
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="services" data-pin>
          <div className="services-top grid">
            <h2 className="a">Skills</h2>
            <p className="b">Every technical layer of a product</p>
            <span className="c">/04</span>
          </div>
          <ul>
            {services.map((s) => <li key={s} data-chars>{s}</li>)}
          </ul>
          <div className="shade" />
        </section>

        <section id="profile" className="profile" data-pin>
          <img className="profile-photo" src="/media/portrait.jpg" alt={`Portrait of ${site.name}`} loading="lazy" />
          <div className="profile-top grid">
            <span className="a">/05</span>
            <span className="b">{site.name}</span>
            <h2 className="c">The engineer</h2>
          </div>
          <p className="headline" data-lines>{profile.headline}</p>
          <ul className="profile-lines">
            {profile.lines.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <div className="shade" />
        </section>
      </main>

      <footer id="contact" className="footer">
        <div className="footer-top grid">
          <span className="a">/06</span>
          <h2 className="b">Contact</h2>
          <span className="c">{site.name}</span>
        </div>
        <div className="footer-contact headline grid">
          <p className="b" data-lines>Got a project in mind?<br />Let&apos;s build it together.</p>
          <span className="a">E:</span>
          <Link className="b email" href={`mailto:${site.email}`}>{site.email}</Link>
        </div>
        <div className="footer-main">
          <hr />
          <div className="grid">
            <Mark className="footer-logo" />
            <nav className="b" aria-label="Sections">
              {NAV.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
            </nav>
            <nav className="c" aria-label="Profiles and resume">
              {site.socials.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
              <Link href="/Resume_LimEanHan.pdf">Resume</Link>
            </nav>
          </div>
          <p className="giant" data-ink aria-hidden="true">{site.name}</p>
          <div className="credits grid">
            <span className="a">Design after <Link href="https://propagande.studio/">Propagande</Link></span>
            <span className="b">Built with Next.js</span>
            <span className="c">©{site.name} 2026</span>
            <Link className="d" href="#hero">Back to top</Link>
          </div>
        </div>
      </footer>

      <dialog id="showreel" aria-label="Showreel">
        <video src="/media/showreel.mp4" controls playsInline preload="none" />
        <form method="dialog"><button>Back to site</button></form>
      </dialog>
    </>
  );
}
