// script.js
document.addEventListener("DOMContentLoaded", () => {
  const overlay = document.getElementById("project-overlay");
  const closeBtn = document.getElementById("exp-close");
  const titleEl = document.getElementById("exp-title");
  const tagsEl = document.getElementById("exp-tags");
  const subtitleEl = document.getElementById("exp-subtitle");
  const descEl = document.getElementById("exp-description");
  const githubBtn = document.getElementById("exp-github");
  const iframeEl = document.getElementById("exp-iframe");
  const viewportWrap = document.getElementById("exp-viewport-wrap");
  const splitWrap = document.querySelector(".expanded-split");
  const cards = document.querySelectorAll(".project-card");

  function openProjectModule(card) {
    const title = card.dataset.title || "";
    const subtitle = card.dataset.subtitle || "";
    const tags = card.dataset.tags || "";
    const github = card.dataset.github || "";
    const embed = (card.dataset.embed || "").trim();
    const desc = card.dataset.description || "";

    titleEl.textContent = title;
    tagsEl.textContent = tags;
    subtitleEl.textContent = subtitle;
    descEl.textContent = desc;

    if (github) {
      githubBtn.href = github;
      githubBtn.style.display = "inline-flex";
    } else {
      githubBtn.style.display = "none";
    }

    if (embed) {
      iframeEl.src = embed;
      viewportWrap.style.display = "block";
      splitWrap.classList.remove("no-embed-layout");
    } else {
      iframeEl.src = "about:blank";
      viewportWrap.style.display = "none";
      splitWrap.classList.add("no-embed-layout");
    }

    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeProjectModule() {
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
    iframeEl.src = "about:blank";
    document.body.style.overflow = "";
  }

  cards.forEach((card) => {
    card.addEventListener("click", () => openProjectModule(card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProjectModule(card);
      }
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", closeProjectModule);

  if (overlay) {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeProjectModule();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay && overlay.classList.contains("active")) {
      closeProjectModule();
    }
  });
});
