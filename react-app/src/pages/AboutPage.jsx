
import { Link } from 'react-router-dom';
import './AboutPage.css';

const interests = [
  {
    number: '01',
    title: 'Software',
    description:
      'I enjoy building useful things, solving interesting problems and exploring how technology can turn ideas into something tangible.'
  },
  {
    number: '02',
    title: 'Music',
    description:
      'Guitar, singing, songwriting and production. Music is a big part of my life, both in what I listen to and what I want to create.'
  },
  {
    number: '03',
    title: 'Sports',
    description:
      'Basketball and cricket, especially the strategy, statistics and decisions that shape what happens on the court or field.'
  },
  {
    number: '04',
    title: 'Beyond the screen',
    description:
      'I like working on things that combine creativity, analytical thinking and have a willingness to keep learning.'
  }
];

export default function AboutPage() {
  return (
    <main className="page-container interior-page about-page">
      <header className="interior-heading about-heading">
        <p className="sub-eyebrow">
          03 / BEHIND THE SCENES
        </p>

        <h1>
          About
          <span
            className="heading-dot"
            aria-hidden="true"
          />
        </h1>

        <p>
          A little about the person behind Nishuville.
        </p>
      </header>

      <section
        className="about-intro"
        aria-labelledby="about-intro-title"
      >
        <div className="about-main-copy">
          <p className="about-section-label">
            THE PERSON
          </p>

          <h2 id="about-intro-title">
            Hey, I'm Sai (or Nishu).
          </h2>

          <p>
            I'm a computer science graduate based in Sydney.
            I enjoy building software, playing music, and
            finding interesting problems in sports and data.
          </p>

          <p>
            Nishuville is where those interests come
            together. It's partly a portfolio and partly a 
            place where I give music opinions nobody asked for.
          </p>
        </div>

        <aside
          className="about-sidebar"
          aria-label="Quick facts"
        >
          <p className="about-section-label">
            AT A GLANCE
          </p>

          <div className="about-fact">
            <span>BASED IN</span>
            <strong>Sydney, Australia</strong>
          </div>

          <div className="about-fact">
            <span>EDUCATION</span>
            <strong>
              Computer Science
              <small>University of New South Wales</small>
            </strong>
          </div>

          <div className="about-fact">
            <span>INTERESTS</span>
            <strong>
              Software / Music / Sports
            </strong>
          </div>
        </aside>
      </section>

      <section
        className="about-interests"
        aria-labelledby="about-interests-title"
      >
        <div className="about-section-heading">
          <p className="about-section-label">
            DIFFERENT SIDES
          </p>

          <h2 id="about-interests-title">
            What I'm into.
          </h2>
        </div>

        <div className="about-interests-grid">
          {interests.map((interest) => (
            <article
              className="about-interest"
              key={interest.number}
            >
              <span className="about-interest-number">
                / {interest.number}
              </span>

              <h3>{interest.title}</h3>

              <p>{interest.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="about-links"
        aria-labelledby="about-links-title"
      >
        <div>
          <p className="about-section-label">
            EXPLORE MORE
          </p>

          <h2 id="about-links-title">
            There's more to see.
          </h2>

          <p>
            The projects and records probably tell you
            more about me than another paragraph could.
          </p>
        </div>

        <div className="about-link-list">
          <Link
            to="/projects"
            className="about-link sound-nav"
          >
            <span>Explore my projects</span>
            <span aria-hidden="true">↗</span>
          </Link>

          <Link
            to="/listening-room"
            className="about-link sound-nav"
          >
            <span>Visit the Listening Room</span>
            <span aria-hidden="true">↗</span>
          </Link>

          <a
            href="https://github.com/sashamgari25"
            target="_blank"
            rel="noopener noreferrer"
            className="about-link sound-nav"
          >
            <span>GitHub</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>
    </main>
  );
}
