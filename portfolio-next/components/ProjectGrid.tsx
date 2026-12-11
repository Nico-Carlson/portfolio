"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

export function ProjectGrid({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState<Project | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  function openProject(p: Project, el: HTMLElement) {
    lastFocus.current = el;
    setOpen(p);
  }

  function close() {
    setOpen(null);
    lastFocus.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <div className="projects-grid">
        {projects.map((p) => (
          <article
            key={p.id}
            className="module project-card"
            tabIndex={0}
            role="button"
            aria-label={`Expand project ${p.title}`}
            onClick={(e) => openProject(p, e.currentTarget)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openProject(p, e.currentTarget);
              }
            }}
          >
            <div className="card-top">
              <span className="module-badge">{p.embed_url ? "Interactive Embed" : "Repository Module"}</span>
              <span className="expand-icon">⛶ Expand</span>
            </div>
            <h3>{p.title}</h3>
            <p className="card-subtitle">{p.subtitle}</p>
            <div className="tag-row">
              {p.tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
                .map((t) => (
                  <span className="tech-tag" key={t}>{t}</span>
                ))}
            </div>
          </article>
        ))}
      </div>

      {open && (
        <div
          className="overlay-backdrop active"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="expanded-module" role="dialog" aria-modal="true" aria-labelledby="exp-title">
            <div className="expanded-topbar">
              <div className="expanded-title-group">
                <span className="expanded-kicker">{open.tags}</span>
                <h2 id="exp-title">{open.title}</h2>
              </div>
              <div className="expanded-controls">
                {open.github_url && (
                  <a href={open.github_url} target="_blank" rel="noopener noreferrer" className="btn btn-navy btn-sm">
                    View source on GitHub ↗
                  </a>
                )}
                <button ref={closeRef} className="btn-close-module" onClick={close} aria-label="Close project">
                  × Close [Esc]
                </button>
              </div>
            </div>

            <div className={`expanded-split${open.embed_url ? "" : " no-embed-layout"}`}>
              {open.embed_url && (
                <div className="expanded-viewport">
                  <iframe
                    src={open.embed_url}
                    title={`${open.title} demo`}
                    sandbox="allow-scripts allow-same-origin allow-forms"
                    allow="clipboard-read; clipboard-write"
                  />
                </div>
              )}
              <aside className="expanded-sidebar">
                <h3>Overview & architecture</h3>
                <p className="sidebar-lead">{open.subtitle}</p>
                <hr className="warm-divider" />
                <div className="sidebar-body">{open.description}</div>
              </aside>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
