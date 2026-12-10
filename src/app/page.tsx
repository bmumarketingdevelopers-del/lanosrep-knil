import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Globe2, Link as LinkIcon, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <main className="home-shell">
      <header className="home-header">
        <Link className="brand-lockup" href="/"><span className="brand-glyph">p.</span><span>the promise-links</span></Link>
        <nav><a href="#how-it-works">How it works</a><Link href="/admin/login">Sign in <ArrowUpRight size={14} /></Link></nav>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> YOUR CORNER OF THE INTERNET</p>
          <h1>All the things<br />you are, <em>in one place.</em></h1>
          <p className="hero-description">A tiny home for all your big ideas. Gather your links, your work, your favorite places — and share one little URL with the world.</p>
          <div className="hero-actions"><Link href="/admin/login" className="primary-button">Make it yours <ArrowRight size={17} /></Link><a className="text-button" href="#how-it-works">Take a little tour <ArrowRight size={15} /></a></div>
          <div className="hero-social-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>K</span></div><p>Made for people who do<br />a little bit of everything.</p></div>
        </div>

        <div className="hero-visual">
          <div className="floating-note note-top"><Sparkles size={15} /><span>all your good stuff</span></div>
          <div className="mock-phone">
            <div className="mock-phone-notch" />
            <div className="mock-phone-inner">
              <div className="mock-profile-art"><div className="art-sun" /><div className="art-person"><span /></div></div>
              <span className="mock-handle">@julesmakes</span>
              <h2>Jules Martin</h2>
              <p>Designer, plant person<br />& collector of little joys.</p>
              <div className="mock-link-stack">{["A little bit of everything", "My latest work", "Come say hello"].map((label, index) => <div className="mock-link" key={label}><span className="mock-link-icon">{index === 1 ? <LinkIcon size={15} /> : index === 2 ? <Globe2 size={15} /> : <Sparkles size={15} />}</span><span>{label}</span><ArrowUpRight size={14} /></div>)}</div>
              <div className="mock-social-row"><span>ig</span><span>in</span><span>✳</span></div>
              <p className="mock-footer">a little home by <strong>the promise-links</strong></p>
            </div>
          </div>
          <div className="floating-note note-bottom"><span className="note-check"><Check size={13} /></span><span>one link. all of you.</span></div>
          <div className="visual-spark visual-spark-one">✳</div><div className="visual-spark visual-spark-two">✳</div>
        </div>
      </section>

      <section id="how-it-works" className="home-features">
        <div className="features-intro"><p className="eyebrow">SMALL, BUT MIGHTY</p><h2>Everything in its<br />right little place.</h2></div>
        <div className="feature-grid">
          <article><span className="feature-icon feature-icon-peach"><LinkIcon size={19} /></span><h3>One link, many doors</h3><p>Your portfolio, your socials, your side project. Give everything a spot without giving everyone a long list.</p></article>
          <article><span className="feature-icon feature-icon-lilac"><Sparkles size={19} /></span><h3>Feels like you</h3><p>Pick a soft palette, a type style, and a photo that feels right. No design degree required.</p></article>
          <article><span className="feature-icon feature-icon-green"><Globe2 size={19} /></span><h3>Yours to share</h3><p>Make one memorable page, then put your personal URL anywhere you want to be found.</p></article>
        </div>
      </section>
      <footer className="home-footer"><Link className="brand-lockup" href="/"><span className="brand-glyph">p.</span><span>the promise-links</span></Link><span>Made for your many little worlds.</span><Link href="/admin/login">Your private space <ArrowRight size={14} /></Link></footer>
    </main>
  );
}
