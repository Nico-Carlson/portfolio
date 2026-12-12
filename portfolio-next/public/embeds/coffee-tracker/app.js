"use strict";

(() => {
  const STORAGE_KEY = "field-notes-coffee-v1";
  const methods = [
    { name: "Pour over", grams: 15, water: 225, temp: 202, grind: "Medium-fine", bloom: 45, seconds: 180 },
    { name: "French press", grams: 30, water: 450, temp: 200, grind: "Coarse", bloom: 30, seconds: 240 },
    { name: "AeroPress", grams: 15, water: 200, temp: 195, grind: "Medium-fine", bloom: 0, seconds: 120 },
    { name: "Espresso", grams: 18, water: 36, temp: 200, grind: "Fine", bloom: 0, seconds: 30 },
    { name: "Moka pot", grams: 20, water: 200, temp: 205, grind: "Fine", bloom: 0, seconds: 240 },
    { name: "Cold brew", grams: 60, water: 600, temp: 100, grind: "Coarse", bloom: 0, seconds: 720 },
    { name: "Automatic drip", grams: 30, water: 500, temp: 200, grind: "Medium", bloom: 0, seconds: 300 },
  ];
  const coffeeSeed = [
    ["Yirgacheffe Kochere", "Ridgeline Roasters", "Light", "Washed", "Jasmine, bergamot, lemon tea."],
    ["Guji Natural", "Foxglove Coffee", "Light", "Natural", "Blueberry jam, floral, sweet finish."],
    ["Huila Pink Bourbon", "Alder & Ash", "Light", "Washed", "Red apple, honey, clean acidity."],
    ["Kiambu AA", "Tin Roof Roasting", "Medium", "Washed", "Blackcurrant, brown sugar."],
    ["Cerrado Dulce", "Mesa Verde Coffee", "Medium", "Natural", "Milk chocolate, hazelnut, low acid."],
    ["Antigua Reserve", "Copper Kettle", "Medium", "Washed", "Cocoa, orange zest, round body."],
    ["Sumatra Mandheling", "Northgate Roasters", "Dark", "Wet-hulled", "Earthy, dark chocolate, heavy body."],
    ["Honey Process Tarrazu", "Bluebird Coffee Co.", "Medium", "Honey", "Caramel, stone fruit, silky."],
    ["Rwanda Nyamasheke", "Harbor Lane Roasters", "Light", "Washed", "Red berry, black tea."],
    ["Colombia Decaf", "Quiet Hours Coffee", "Medium", "Washed", "Toffee, almond, soft."],
    ["Panama Geisha Lot 7", "Foxglove Coffee", "Light", "Washed", "Peach, jasmine, very delicate."],
    ["House Blend", "Copper Kettle", "Dark", "Washed", "Smoky, bittersweet, good for milk."],
  ];
  const notePools = {
    5: ["Dialed in. Sweet and clear.", "Best cup this week.", "Would brew exactly this again."],
    4: ["Really good, slightly bright.", "Clean and balanced."],
    3: ["Fine, a bit flat.", "Okay, probably under-extracted."],
    2: ["Bitter and harsh, ground too fine.", "Thin and sour."],
    1: ["Drain pour, channeled badly."],
  };
  const roastProfile = {
    Light: { rating: 4.2, grinds: ["Medium-fine", "Medium"], temp: 205 },
    Medium: { rating: 3.8, grinds: ["Medium", "Medium-coarse"], temp: 200 },
    Dark: { rating: 3.3, grinds: ["Medium-coarse", "Coarse"], temp: 195 },
  };
  const roastColors = { Light: "#e5c27c", Medium: "#b47b50", Dark: "#665047" };
  const main = document.querySelector("#main-content");
  const toast = document.querySelector("#toast");
  const coffeeDialog = document.querySelector("#coffee-dialog");
  const confirmDialog = document.querySelector("#confirm-dialog");
  let activeTab = "overview";
  let editingBrewId = null;
  let toastTimer;
  let filterCoffee = "all";
  let filterMethod = "all";
  let filterText = "";
  let storageAvailable = true;

  function makeDemoData() {
    const coffees = coffeeSeed.map(([name, roaster, roast, process, notes], index) => ({
      id: `coffee-${index + 1}`, name, roaster, roast, process, notes, sample: true,
    }));
    const baseToday = new Date();
    baseToday.setHours(12, 0, 0, 0);
    const methodCycle = [0, 0, 0, 0, 1, 2, 3, 4, 5, 6];
    const brews = Array.from({ length: 60 }, (_, i) => {
      const coffeeIndex = (i * 7 + 3) % coffees.length;
      const coffee = coffees[coffeeIndex];
      const profile = roastProfile[coffee.roast];
      const brewDate = new Date(baseToday);
      brewDate.setDate(brewDate.getDate() - ((i * 13 + 5) % 90));
      const grams = 15 + ((i * 7 + 3) % 6);
      const rating = Math.max(1, Math.min(5, Math.round(profile.rating + (((i * 11) % 21) - 10) / 10)));
      const method = methods[methodCycle[i % methodCycle.length]];
      return {
        id: `brew-${i + 1}`,
        coffeeId: coffee.id,
        method: method.name,
        date: dateInputValue(brewDate),
        grams,
        water: Math.round(grams * (150 + ((i * 17) % 21)) / 10),
        temp: profile.temp + ((i * 5) % 5) - 2,
        grind: profile.grinds[(i * 3) % profile.grinds.length],
        bloom: 30 + ((i * 7) % 16),
        seconds: 150 + ((i * 13) % 91),
        rating,
        notes: notePools[rating][i % notePools[rating].length],
        sample: true,
      };
    });
    return { coffees, brews };
  }

  function dateInputValue(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const demo = makeDemoData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
        return demo;
      }
      const data = JSON.parse(saved);
      if (!Array.isArray(data.coffees) || !Array.isArray(data.brews)) throw new Error("Saved coffee data has an unexpected format.");
      return data;
    } catch (error) {
      storageAvailable = false;
      console.error("Could not load coffee tracker data from local storage.", error);
      return makeDemoData();
    }
  }

  let data = loadData();

  function saveData(message) {
    if (!storageAvailable) {
      showToast("Saved data could not be read; changes are only temporary in this session.");
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (message) showToast(message);
    } catch (error) {
      storageAvailable = false;
      console.error("Could not save coffee tracker data to local storage.", error);
      showToast("Could not save changes in this browser. Check storage availability.");
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, options);
  }

  function getCoffee(coffeeId) {
    return data.coffees.find((coffee) => coffee.id === coffeeId);
  }

  function getMethod(name) {
    return methods.find((method) => method.name === name) || methods[0];
  }

  function getFilteredBrews() {
    return [...data.brews]
      .filter((brew) => filterCoffee === "all" || brew.coffeeId === filterCoffee)
      .filter((brew) => filterMethod === "all" || brew.method === filterMethod)
      .filter((brew) => {
        const coffee = getCoffee(brew.coffeeId);
        const searchable = `${coffee?.name || ""} ${coffee?.roaster || ""} ${brew.notes || ""} ${brew.method}`.toLowerCase();
        return searchable.includes(filterText.toLowerCase());
      })
      .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  }

  function stars(rating) {
    const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
    return `<span class="rating" aria-label="${safeRating} out of 5 stars">${"★".repeat(safeRating)}${"☆".repeat(5 - safeRating)}</span>`;
  }

  function brewRow(brew) {
    const coffee = getCoffee(brew.coffeeId);
    if (!coffee) return "";
    return `<article class="brew-row">
      <div>
        <h3 class="brew-title">${escapeHtml(coffee.name)}${brew.sample ? ' <span class="sample-badge">SAMPLE</span>' : ""}</h3>
        <div class="brew-meta">${escapeHtml(brew.method)} · ${formatDate(brew.date)}<br>${escapeHtml(brew.grams)} g coffee / ${escapeHtml(brew.water)} g water · ${escapeHtml(brew.temp)}°F · ${escapeHtml(brew.grind)}</div>
        ${brew.notes ? `<p class="brew-notes">${escapeHtml(brew.notes)}</p>` : ""}
      </div>
      <div class="brew-side">${stars(brew.rating)}
        <div class="row-actions"><button data-action="edit-brew" data-id="${escapeHtml(brew.id)}">Edit</button><button data-action="delete-brew" data-id="${escapeHtml(brew.id)}">Delete</button></div>
      </div>
    </article>`;
  }

  function optionsForCoffee(selected = "") {
    return data.coffees.map((coffee) => `<option value="${escapeHtml(coffee.id)}" ${coffee.id === selected ? "selected" : ""}>${escapeHtml(coffee.name)}</option>`).join("");
  }

  function renderBrewForm() {
    const editing = data.brews.find((brew) => brew.id === editingBrewId);
    const method = getMethod(editing?.method || methods[0].name);
    const coffeeId = editing?.coffeeId || data.coffees[0]?.id || "";
    return `<section class="panel">
      <div class="panel-head"><div><p class="eyebrow">${editing ? "EDIT YOUR NOTES" : "BREW SOMETHING GOOD"}</p><h2>${editing ? "Update this brew" : "Log a brew"}</h2></div></div>
      <form class="brew-form" id="brew-form">
        <div class="form-grid">
          <label class="field-wide">Coffee<select name="coffeeId" required>${optionsForCoffee(coffeeId)}</select></label>
          <label class="field-wide">Brew method<select name="method">${methods.map((item) => `<option ${item.name === method.name ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}</select></label>
          <label>Date<input name="date" type="date" required value="${escapeHtml(editing?.date || dateInputValue(new Date()))}"></label>
          <label>Rating<select name="rating">${[5, 4, 3, 2, 1].map((rating) => `<option value="${rating}" ${Number(editing?.rating ?? 4) === rating ? "selected" : ""}>${rating} ${rating === 1 ? "star" : "stars"}</option>`).join("")}</select></label>
          <label>Coffee (g)<input name="grams" type="number" min="1" max="200" required value="${escapeHtml(editing?.grams ?? method.grams)}"></label>
          <label>Water (g)<input name="water" type="number" min="1" max="2000" required value="${escapeHtml(editing?.water ?? method.water)}"></label>
          <label>Water temp (°F)<input name="temp" type="number" min="32" max="212" required value="${escapeHtml(editing?.temp ?? method.temp)}"></label>
          <label>Grind size<input name="grind" required maxlength="40" value="${escapeHtml(editing?.grind ?? method.grind)}"></label>
          <label>Bloom (sec)<input name="bloom" type="number" min="0" max="600" value="${escapeHtml(editing?.bloom ?? method.bloom)}"></label>
          <label>Total time (sec)<input name="seconds" type="number" min="1" max="7200" required value="${escapeHtml(editing?.seconds ?? method.seconds)}"></label>
          <label class="field-wide">Tasting notes<textarea name="notes" maxlength="240" rows="2" placeholder="How did it taste?">${escapeHtml(editing?.notes || "")}</textarea></label>
        </div>
        <div class="form-actions"><span class="form-help">Recipes are starting points — make them yours.</span>
          <div>${editing ? '<button type="button" class="button button-quiet" data-action="cancel-edit">Cancel</button> ' : ""}<button class="button button-dark" type="submit">${editing ? "Save brew" : "Save tasting notes"}</button></div>
        </div>
      </form>
    </section>`;
  }

  function renderOverview() {
    const average = data.brews.length ? data.brews.reduce((sum, brew) => sum + Number(brew.rating), 0) / data.brews.length : 0;
    const sampleCount = data.brews.filter((brew) => brew.sample).length;
    const last30 = new Date();
    last30.setDate(last30.getDate() - 30);
    const recentCount = data.brews.filter((brew) => new Date(`${brew.date}T12:00:00`) >= last30).length;
    const latest = getFilteredBrews().slice(0, 5);
    return `<div class="page-heading"><div><p class="eyebrow">A LITTLE MORE INTENTION IN EVERY CUP</p><h1>Your coffee, in focus.</h1><p>${sampleCount ? `${sampleCount} sample brews are ready to explore; sample entries are marked.` : "A personal record of what you brew and what you love."}</p></div><div class="date-label">${new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div></div>
      <div class="stat-grid">
        <div class="stat-card"><span class="stat-label">Total brews</span><strong class="stat-value">${data.brews.length}</strong><div class="stat-caption">Every cup has a story</div></div>
        <div class="stat-card"><span class="stat-label">Average rating</span><strong class="stat-value">${average ? average.toFixed(1) : "—"}<small style="font:12px sans-serif;color:#77766a"> / 5</small></strong><div class="stat-caption">Across all your notes</div></div>
        <div class="stat-card"><span class="stat-label">Coffee shelf</span><strong class="stat-value">${data.coffees.length}</strong><div class="stat-caption">Beans to explore</div></div>
        <div class="stat-card"><span class="stat-label">Last 30 days</span><strong class="stat-value">${recentCount}</strong><div class="stat-caption">Brews in the past month</div></div>
      </div>
      <div class="overview-grid">
        ${renderBrewForm()}
        <section class="panel"><div class="panel-head"><div><p class="eyebrow">RECENT TASTINGS</p><h2>From your journal</h2></div><button class="text-button" data-tab="history">All brews →</button></div>
          <div class="history-list">${latest.length ? latest.map(brewRow).join("") : '<div class="empty-state">No brews yet. Log your first cup to get started.</div>'}</div>
        </section>
      </div>`;
  }

  function renderShelf() {
    const cards = data.coffees.map((coffee) => {
      const count = data.brews.filter((brew) => brew.coffeeId === coffee.id).length;
      return `<article class="coffee-card">
        <div class="coffee-origin">${escapeHtml(coffee.process)} process · ${escapeHtml(coffee.roast)} roast ${coffee.sample ? '<span class="sample-badge">SAMPLE</span>' : ""}</div>
        <h3>${escapeHtml(coffee.name)}</h3>
        <div class="coffee-roaster">${escapeHtml(coffee.roaster)}</div>
        <p class="coffee-notes">${escapeHtml(coffee.notes || "No tasting notes yet.")}</p>
        <div class="coffee-card-foot"><span class="roast-chip" style="background:${roastColors[coffee.roast] || "#ded8cb"};color:${coffee.roast === "Dark" ? "white" : "#282821"}">${escapeHtml(coffee.roast)} roast</span>
          <div class="coffee-actions"><button data-action="use-coffee" data-id="${escapeHtml(coffee.id)}">Brew (${count})</button><button data-action="delete-coffee" data-id="${escapeHtml(coffee.id)}">Remove</button></div>
        </div>
      </article>`;
    }).join("");
    return `<div class="page-heading"><div><p class="eyebrow">BEANS, ORIGINS & LITTLE DISCOVERIES</p><h1>Your coffee shelf.</h1><p>${data.coffees.length} coffees in your collection. Keep track of what's open and what to try next.</p></div><button class="button button-dark" data-action="add-coffee">＋ Add coffee</button></div>
      <div class="shelf-grid">${cards || '<div class="panel empty-state">Your shelf is empty. Add a coffee to start your collection.</div>'}</div>`;
  }

  function renderHistory() {
    const brews = getFilteredBrews();
    const coffeeOptions = `<option value="all">All coffees</option>${data.coffees.map((coffee) => `<option value="${escapeHtml(coffee.id)}" ${filterCoffee === coffee.id ? "selected" : ""}>${escapeHtml(coffee.name)}</option>`).join("")}`;
    const methodOptions = `<option value="all">All methods</option>${methods.map((method) => `<option value="${escapeHtml(method.name)}" ${filterMethod === method.name ? "selected" : ""}>${escapeHtml(method.name)}</option>`).join("")}`;
    return `<div class="page-heading"><div><p class="eyebrow">EVERY RECIPE, EVERY RESULT</p><h1>Brew history.</h1><p>Look back, compare recipes, and find your next favorite cup.</p></div></div>
      <section class="panel"><div class="panel-head"><div><p class="eyebrow">TASTING JOURNAL</p><h2>${brews.length} ${brews.length === 1 ? "brew" : "brews"}</h2></div>
        <div class="history-tools"><input id="history-search" type="search" placeholder="Search coffees or notes" value="${escapeHtml(filterText)}" aria-label="Search brew history"><select id="coffee-filter" aria-label="Filter by coffee">${coffeeOptions}</select><select id="method-filter" aria-label="Filter by method">${methodOptions}</select></div>
      </div><div class="history-list">${brews.length ? brews.map(brewRow).join("") : '<div class="empty-state">No brews match those filters.</div>'}</div></section>`;
  }

  function render() {
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === activeTab));
    document.querySelector("#shelf-count").textContent = `(${data.coffees.length})`;
    main.innerHTML = activeTab === "shelf" ? renderShelf() : activeTab === "history" ? renderHistory() : renderOverview();
  }

  function applyMethodDefaults(methodName, form) {
    const selected = getMethod(methodName);
    for (const [field, value] of Object.entries({ grams: selected.grams, water: selected.water, temp: selected.temp, grind: selected.grind, bloom: selected.bloom, seconds: selected.seconds })) {
      const input = form.elements.namedItem(field);
      if (input) input.value = value;
    }
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-tab], [data-action]") : null;
    if (!target) return;
    if (target.dataset.tab) {
      activeTab = target.dataset.tab;
      editingBrewId = null;
      render();
      return;
    }
    const id = target.dataset.id;
    switch (target.dataset.action) {
      case "new-brew":
        activeTab = "overview";
        editingBrewId = null;
        render();
        main.querySelector("#brew-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
        main.querySelector('[name="coffeeId"]')?.focus({ preventScroll: true });
        break;
      case "add-coffee":
        coffeeDialog.showModal();
        break;
      case "close-dialog":
        coffeeDialog.close();
        break;
      case "use-coffee":
        activeTab = "overview";
        editingBrewId = null;
        render();
        main.querySelector('[name="coffeeId"]').value = id;
        main.querySelector("#brew-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
        main.querySelector('[name="method"]')?.focus({ preventScroll: true });
        break;
      case "edit-brew":
        activeTab = "overview";
        editingBrewId = id;
        render();
        main.querySelector("#brew-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
        break;
      case "cancel-edit":
        editingBrewId = null;
        render();
        break;
      case "delete-brew":
        if (confirm("Delete this brew from your history?")) {
          data.brews = data.brews.filter((brew) => brew.id !== id);
          saveData("Brew removed from your history.");
          render();
        }
        break;
      case "delete-coffee":
        if (confirm("Remove this coffee and its brew history?")) {
          data.coffees = data.coffees.filter((coffee) => coffee.id !== id);
          data.brews = data.brews.filter((brew) => brew.coffeeId !== id);
          saveData("Coffee removed from your shelf.");
          render();
        }
        break;
      case "reset-demo":
        confirmDialog.showModal();
        break;
    }
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    if (target.name === "method" && target.form?.id === "brew-form") applyMethodDefaults(target.value, target.form);
    if (target.id === "coffee-filter") { filterCoffee = target.value; render(); }
    if (target.id === "method-filter") { filterMethod = target.value; render(); }
  });

  document.addEventListener("input", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.id === "history-search") {
      const start = target.selectionStart;
      filterText = target.value;
      render();
      const replacement = main.querySelector("#history-search");
      replacement?.focus();
      replacement?.setSelectionRange(start, start);
    }
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.id === "coffee-form") {
      event.preventDefault();
      const fields = new FormData(form);
      const name = String(fields.get("name") || "").trim();
      if (!name) return;
      if (data.coffees.some((coffee) => coffee.name.toLowerCase() === name.toLowerCase())) {
        showToast("A coffee with that name is already on your shelf.");
        return;
      }
      data.coffees.push({
        id: `coffee-${Date.now()}`,
        name,
        roaster: String(fields.get("roaster") || "").trim(),
        roast: String(fields.get("roast") || "Medium"),
        process: String(fields.get("process") || "").trim(),
        notes: String(fields.get("notes") || "").trim(),
      });
      saveData("Coffee added to your shelf.");
      coffeeDialog.close();
      form.reset();
      activeTab = "shelf";
      render();
      return;
    }
    if (form.id === "brew-form") {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form);
      const entry = {
        coffeeId: String(fields.get("coffeeId")),
        method: String(fields.get("method")),
        date: String(fields.get("date")),
        rating: Number(fields.get("rating")),
        grams: Number(fields.get("grams")),
        water: Number(fields.get("water")),
        temp: Number(fields.get("temp")),
        grind: String(fields.get("grind")).trim(),
        bloom: Number(fields.get("bloom") || 0),
        seconds: Number(fields.get("seconds")),
        notes: String(fields.get("notes") || "").trim(),
      };
      if (!getCoffee(entry.coffeeId) || !getMethod(entry.method) || !Number.isInteger(entry.rating) || entry.rating < 1 || entry.rating > 5) {
        showToast("Please choose a valid coffee, method, and rating.");
        return;
      }
      if (editingBrewId) {
        const index = data.brews.findIndex((brew) => brew.id === editingBrewId);
        if (index >= 0) data.brews[index] = { ...data.brews[index], ...entry };
        saveData("Brew details updated.");
      } else {
        data.brews.push({ ...entry, id: `brew-${Date.now()}` });
        saveData("Brew added to your journal.");
      }
      editingBrewId = null;
      render();
    }
  });

  confirmDialog.addEventListener("close", () => {
    if (confirmDialog.returnValue !== "restore") return;
    data = makeDemoData();
    storageAvailable = true;
    activeTab = "overview";
    editingBrewId = null;
    saveData("Demo data restored.");
    render();
  });

  render();
  if (!storageAvailable) showToast("Saved data could not be read; this session's changes will not persist.");
})();
