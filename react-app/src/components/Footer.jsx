import './Footer.css';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-container">
        <div className="footer-main">
          <p className="sub-eyebrow">NISHUVILLE / CONTACT</p>
          <h2 id="footer-heading">Let's Connect.</h2>
          <p>Have a project idea, music recommendation or just want to say hello?</p>
          {/* Original site uses a placeholder address; replace before launch. */}
          <section id="contact">
          <a className="footer-contact sound-nav" href="mailto:sainischalreddyashamgari@gmail.com">
            Get in touch ↗
          </a>
          </section>
        </div>
        <div className="footer-bottom">
          <p>© 2026 Nishuville</p>
          <p>Made in Sydney</p>
        </div>
      </div>
    </footer>
  );
}
