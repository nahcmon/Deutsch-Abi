/* =========================================================
   Drei Lektüren — app logic
   Loads one of three Markdown summaries, renders it, builds a
   per-book table of contents, and themes the page by book.
   ========================================================= */
(function () {
  "use strict";

  const BOOKS = [
    {
      id: "corpus-delicti",
      file: "Corpus_Delicti_Zusammenfassung.md",
      title: "Corpus Delicti",
      author: "Juli Zeh",
      eyebrow: "Dystopischer Roman · 2009",
    },
    {
      id: "woyzeck",
      file: "Woyzeck_Zusammenfassung.md",
      title: "Woyzeck",
      author: "Georg Büchner",
      eyebrow: "Dramenfragment · 1836/37",
    },
    {
      id: "der-trafikant",
      file: "der-trafikant-zusammenfassung.md",
      title: "Der Trafikant",
      author: "Robert Seethaler",
      eyebrow: "Entwicklungsroman · 2012",
    },
  ];

  const byId = (id) => BOOKS.find((b) => b.id === id);
  const cache = new Map();

  const root = document.documentElement;
  const contentEl = document.getElementById("content");
  const tocPanel = document.getElementById("toc-list");
  const tocToggle = document.querySelector(".toc__toggle");
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const toTopBtn = document.querySelector(".to-top");
  const footNext = document.querySelector(".foot__next");

  let current = null;
  let spy = null;

  if (window.marked && typeof window.marked.setOptions === "function") {
    window.marked.setOptions({ gfm: true, breaks: false });
  }

  /* ---- load + render a book ---------------------------------- */
  async function fetchBook(book) {
    if (cache.has(book.id)) return cache.get(book.id);
    const res = await fetch(book.file, { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const md = await res.text();
    const html = window.marked.parse(md);
    cache.set(book.id, html);
    return html;
  }

  async function loadBook(id, { push = true } = {}) {
    const book = byId(id);
    if (!book) return loadBook(BOOKS[0].id, { push: false });
    if (current === id && contentEl.dataset.ready === "1") return;
    current = id;

    root.dataset.book = id;
    setActiveTab(id);
    setFooterNext(id);

    contentEl.setAttribute("aria-busy", "true");
    contentEl.dataset.ready = "0";

    let html;
    try {
      html = await fetchBook(book);
    } catch (err) {
      contentEl.innerHTML =
        '<p class="loading">Diese Zusammenfassung lässt sich gerade nicht laden. ' +
        "Bitte lade die Seite neu — beim lokalen Öffnen muss die Seite über einen " +
        "kleinen Webserver laufen (z. B. <code>python3 -m http.server</code>).</p>";
      contentEl.setAttribute("aria-busy", "false");
      return;
    }

    contentEl.classList.add("is-entering");
    contentEl.innerHTML = html;
    decorate(book);
    buildToc();
    contentEl.dataset.ready = "1";
    contentEl.setAttribute("aria-busy", "false");
    document.title = book.title + " · Drei Lektüren";

    // trigger entrance transition on next frame
    requestAnimationFrame(() => contentEl.classList.remove("is-entering"));

    window.scrollTo({ top: 0, behavior: "auto" });
    if (push) {
      if (location.hash.slice(1) !== id) history.pushState(null, "", "#" + id);
    }
    collapseToc();
  }

  /* ---- decorate the rendered markdown ------------------------ */
  function decorate(book) {
    const h1 = contentEl.querySelector("h1");
    if (h1) {
      const eyebrow = document.createElement("p");
      eyebrow.className = "book-eyebrow";
      eyebrow.textContent = book.eyebrow;
      h1.parentNode.insertBefore(eyebrow, h1);
    }
    contentEl.querySelectorAll("h2").forEach((h) => {
      const t = h.textContent || "";
      if (t.includes("Wichtige Zitate")) h.classList.add("is-quotes");
      if (t.includes("Auf einen Blick")) h.classList.add("is-lernzettel");
    });
  }

  /* ---- table of contents ------------------------------------- */
  function buildToc() {
    if (spy) { spy.disconnect(); spy = null; }
    tocPanel.innerHTML = "";
    const heads = Array.from(contentEl.querySelectorAll("h2"));

    heads.forEach((h, i) => {
      const id = "sec-" + i;
      h.id = id;
      const link = document.createElement("button");
      link.type = "button";
      link.className = "toc__link";
      link.dataset.target = id;
      link.innerHTML =
        '<span class="toc__num">' +
        String(i + 1).padStart(2, "0") +
        "</span><span>" +
        escapeHtml(h.textContent || "") +
        "</span>";
      link.addEventListener("click", () => {
        const target = document.getElementById(id);
        if (target) target.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" });
        collapseToc();
      });
      tocPanel.appendChild(link);
    });

    setupScrollSpy(heads);
  }

  function setupScrollSpy(heads) {
    if (!("IntersectionObserver" in window) || !heads.length) return;
    const links = new Map(
      Array.from(tocPanel.querySelectorAll(".toc__link")).map((l) => [l.dataset.target, l])
    );
    const visible = new Set();
    spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        });
        // first heading (in document order) currently in the activation band
        let activeId = null;
        for (const h of heads) {
          if (visible.has(h.id)) { activeId = h.id; break; }
        }
        links.forEach((l) => l.classList.remove("is-active"));
        if (activeId && links.has(activeId)) links.get(activeId).classList.add("is-active");
      },
      { rootMargin: "-22% 0px -68% 0px", threshold: 0 }
    );
    heads.forEach((h) => spy.observe(h));
  }

  /* ---- tabs / footer / chrome -------------------------------- */
  function setActiveTab(id) {
    tabs.forEach((t) => {
      const on = t.dataset.goto === id;
      t.setAttribute("aria-current", on ? "page" : "false");
    });
  }

  function setFooterNext(id) {
    const idx = BOOKS.findIndex((b) => b.id === id);
    const next = BOOKS[(idx + 1) % BOOKS.length];
    footNext.dataset.goto = next.id;
    footNext.textContent = next.title + " — " + next.author;
  }

  function collapseToc() {
    if (window.matchMedia("(min-width: 960px)").matches) return;
    tocPanel.classList.remove("is-open");
    if (tocToggle) tocToggle.setAttribute("aria-expanded", "false");
  }

  /* ---- helpers ----------------------------------------------- */
  function syncTopbarHeight() {
    const tb = document.querySelector(".topbar");
    if (tb) root.style.setProperty("--topbar-h", tb.offsetHeight + "px");
  }
  function prefersReduced() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  /* ---- events ------------------------------------------------ */
  tabs.forEach((t) =>
    t.addEventListener("click", () => loadBook(t.dataset.goto))
  );

  if (tocToggle) {
    tocToggle.addEventListener("click", () => {
      const open = tocPanel.classList.toggle("is-open");
      tocToggle.setAttribute("aria-expanded", String(open));
    });
  }

  footNext.addEventListener("click", () => {
    if (footNext.dataset.goto) loadBook(footNext.dataset.goto);
  });

  document.querySelector(".brand").addEventListener("click", (e) => {
    e.preventDefault();
    loadBook(BOOKS[0].id);
  });

  toTopBtn.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: prefersReduced() ? "auto" : "smooth" })
  );

  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        toTopBtn.hidden = window.scrollY < 560;
        ticking = false;
      });
    },
    { passive: true }
  );

  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (byId(id)) loadBook(id, { push: false });
  });

  /* ---- keep --topbar-h in sync with the real header height --- */
  syncTopbarHeight();
  if ("ResizeObserver" in window) {
    new ResizeObserver(syncTopbarHeight).observe(document.querySelector(".topbar"));
  } else {
    window.addEventListener("resize", syncTopbarHeight, { passive: true });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTopbarHeight);

  /* ---- boot -------------------------------------------------- */
  const startId = byId(location.hash.slice(1)) ? location.hash.slice(1) : BOOKS[0].id;
  if (!byId(location.hash.slice(1))) history.replaceState(null, "", "#" + startId);
  loadBook(startId, { push: false });
})();
