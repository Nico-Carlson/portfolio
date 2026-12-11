"use client";

import { useState, type ReactNode } from "react";

type Tab = { id: string; label: string; panel: ReactNode };

export function Tabs({ tabs, initial }: { tabs: Tab[]; initial: string }) {
  const [active, setActive] = useState(tabs.some((t) => t.id === initial) ? initial : tabs[0].id);

  function select(id: string) {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    url.searchParams.delete("edit");
    url.searchParams.delete("editExp");
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="admin-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active === t.id}
            className={`tab-btn${active === t.id ? " active" : ""}`}
            onClick={() => select(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" className={`tab-panel${active === t.id ? " active" : ""}`}>
          {t.panel}
        </div>
      ))}
    </>
  );
}
