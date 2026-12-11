import Link from "next/link";
import { getExperience, getMeta, getProjects } from "@/lib/db";
import { isAdmin } from "@/lib/session";
import { ProjectGrid } from "@/components/ProjectGrid";

export const dynamic = "force-dynamic";

export default async function Home() {
  const meta = getMeta();
  const projects = getProjects();
  const experiences = getExperience();
  const admin = await isAdmin();
  const name = meta.name || "Nico Carlson";

  return (
    <>
      <header className="top-nav">
        <div className="container nav-inner">
          <a href="#" className="brand-logo">
            <span className="brand-dot" />
            {name}
          </a>
          <nav className="nav-links">
            <a href="#bio">Bio</a>
            <a href="#projects">Projects</a>
            <a href="#experience">Experience</a>
            <a href="#stack">Tech Stack</a>
            <Link href="/admin" className="nav-admin-btn">
              {admin ? "Admin (signed in)" : "Admin login"}
            </Link>
          </nav>
        </div>
      </header>

      <main className="container bento-layout">
        <section id="bio" className="module bio-module">
          <div className="bio-grid">
            <div className="bio-avatar-wrap">
              {meta.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={meta.avatar_url} alt="Profile portrait" className="bio-avatar" />
              ) : (
                <div className="bio-avatar-placeholder">
                  {name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                </div>
              )}
            </div>
            <div className="bio-content">
              <div className="status-pill">
                <span className="pulse-dot" /> {meta.location || "Kalispell, MT"}
              </div>
              <h1>{name}</h1>
              <p className="headline">{meta.headline}</p>
              <p className="bio-paragraph">{meta.bio}</p>
              <div className="action-bar">
                {meta.github && (
                  <a href={meta.github} target="_blank" rel="noopener noreferrer" className="btn btn-navy">
                    GitHub profile ↗
                  </a>
                )}
                {meta.linkedin && (
                  <a href={meta.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                    LinkedIn ↗
                  </a>
                )}
                {meta.email && (
                  <a href={`mailto:${meta.email}`} className="btn btn-outline">
                    {meta.email}
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="projects" className="module-group">
          <div className="section-banner">
            <div>
              <span className="section-kicker">Interactive modules</span>
              <h2>Projects & repositories</h2>
            </div>
            <p className="section-hint">
              Select a project to open it full screen, with its live demo when it has one.
            </p>
          </div>
          <ProjectGrid projects={projects} />
        </section>

        <section id="stack" className="module-group">
          <div className="section-banner">
            <div>
              <span className="section-kicker">Systems and tooling</span>
              <h2>Technical stack & certifications</h2>
            </div>
          </div>
          <div className="stack-grid">
            <div className="module stack-card">
              <h3>Languages</h3>
              <p>{meta.lang_list}</p>
            </div>
            <div className="module stack-card">
              <h3>Databases & tools</h3>
              <p>{meta.tools_list}</p>
            </div>
            <div className="module stack-card">
              <h3>Platforms & systems</h3>
              <p>{meta.sys_list}</p>
            </div>
            <div className="module stack-card highlight-warm">
              <h3>Education & certifications</h3>
              <p><strong>{meta.education}</strong></p>
              <p className="cert-line">{meta.certs}</p>
            </div>
          </div>
        </section>

        <section id="experience" className="module-group">
          <div className="section-banner">
            <div>
              <span className="section-kicker">Career timeline</span>
              <h2>Professional experience</h2>
            </div>
          </div>
          <div className="exp-list">
            {experiences.map((x) => (
              <div className="module exp-card" key={x.id}>
                <div className="exp-header">
                  <div>
                    <h3>{x.role}</h3>
                    <span className="exp-org">{x.organization}</span>
                  </div>
                  <span className="exp-period">{x.period}</span>
                </div>
                <div className="exp-details">{x.details}</div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>{name} · {meta.location}</span>
          <span>Self-hosted on Ubuntu Server · <Link href="/admin">Admin</Link></span>
        </div>
      </footer>
    </>
  );
}
