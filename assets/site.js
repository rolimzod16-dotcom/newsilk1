/* Silk Trails — site core: i18n + language switcher + page transitions */

(function () {
  "use strict";

  /* ========== i18n ========== */
  const SUPPORTED = ["en", "ru", "tj", "uz"];
  const STORAGE_KEY = "silktrails.lang";
  const DEFAULT_LANG = "en";

  const I18N = {
    loaded: {},
    basePath: detectBasePath(),
    baseLangPath: function (lang) { return this.basePath + "locales/" + lang + ".json"; }
  };

  function detectBasePath() {
    // If the page is at /pages/foo.html or /foo.html, base ends with /
    const p = window.location.pathname;
    if (/\/pages\/[^\/]+\.html?$/.test(p)) return p.replace(/\/pages\/[^\/]+\.html?$/, "/");
    return p.replace(/[^\/]*$/, "");
  }

  function getStoredLang() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v && SUPPORTED.indexOf(v) !== -1) return v;
    } catch (e) {}
    return null;
  }

  function detectBrowserLang() {
    const nav = navigator.language || navigator.userLanguage || "";
    const short = nav.toLowerCase().split("-")[0];
    return SUPPORTED.indexOf(short) !== -1 ? short : DEFAULT_LANG;
  }

  async function loadLang(lang) {
    if (I18N.loaded[lang]) return I18N.loaded[lang];
    const url = I18N.baseLangPath(lang);
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error("Failed to load " + url);
    const data = await res.json();
    I18N.loaded[lang] = data;
    return data;
  }

  function get(obj, path) {
    if (!obj) return undefined;
    const parts = path.split(".");
    let cur = obj;
    for (let i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function interpolate(str, vars) {
    if (!str || !vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] != null ? vars[k] : "{" + k + "}";
    });
  }

  function applyTranslations(lang, dict) {
    I18N.current = { lang: lang, dict: dict };

    // <html lang + dir>
    const html = document.documentElement;
    html.setAttribute("lang", lang);
    html.setAttribute("dir", "ltr");

    // data-i18n="key"
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      const v = get(dict, key);
      if (v != null) el.textContent = v;
    });

    // data-i18n-html="key" (for embedded tags)
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-html");
      const v = get(dict, key);
      if (v != null) el.innerHTML = v;
    });

    // data-i18n-attr="attr:key"
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      const spec = el.getAttribute("data-i18n-attr"); // "attr:key"
      const colon = spec.indexOf(":");
      if (colon < 0) return;
      const attr = spec.slice(0, colon);
      const key = spec.slice(colon + 1);
      const v = get(dict, key);
      if (v != null) el.setAttribute(attr, v);
    });

    // data-i18n-ph="key" — placeholder
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-ph");
      const v = get(dict, key);
      if (v != null) el.setAttribute("placeholder", v);
    });

    // data-i18n-aria="key"
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-aria");
      const v = get(dict, key);
      if (v != null) el.setAttribute("aria-label", v);
    });

    // Update language switcher label
    document.querySelectorAll("[data-lang-current]").forEach(function (el) {
      const code = el.getAttribute("data-lang-current");
      el.textContent = code;
    });

    document.querySelectorAll("[data-lang-option]").forEach(function (el) {
      if (el.getAttribute("data-lang-option") === lang) el.classList.add("active");
      else el.classList.remove("active");
    });

    // Update <title> if present
    if (dict.site && dict.site.name) {
      const pageTitle = document.body.getAttribute("data-page-title");
      if (pageTitle) {
        document.title = pageTitle + " · " + dict.site.name;
      } else if (dict.site.name) {
        document.title = dict.site.name;
      }
    }

    // Dispatch event for page-specific JS
    document.dispatchEvent(new CustomEvent("i18n:applied", { detail: { lang: lang, dict: dict } }));
  }

  async function setLang(lang, opts) {
    opts = opts || {};
    if (SUPPORTED.indexOf(lang) === -1) lang = DEFAULT_LANG;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    const dict = await loadLang(lang);
    applyTranslations(lang, dict);
    // Update <html lang> for CSS font fallback if needed
    document.documentElement.setAttribute("data-lang", lang);
    if (!opts.skipReload) {
      // nothing else — text is applied live
    }
  }

  /* ========== Header (transparent -> solid on scroll) ========== */
  function initHeader() {
    const header = document.getElementById("main-header");
    const stickyCta = document.getElementById("sticky-cta");
    const heroBg = document.querySelector(".hero-bg");

    function setHeader(scrolled) {
      if (!header) return;
      if (scrolled) {
        header.style.background = "rgba(251,246,234,.96)";
        header.style.backdropFilter = "blur(12px)";
        header.style.boxShadow = "0 1px 0 rgba(0,0,0,.05), 0 8px 24px -16px rgba(20,18,14,.1)";
        header.dataset.scrolled = "1";
      } else {
        header.style.background = "transparent";
        header.style.backdropFilter = "none";
        header.style.boxShadow = "none";
        delete header.dataset.scrolled;
      }
    }
    setHeader(false);

    function onScroll() {
      const y = window.scrollY;
      setHeader(y > 60);
      if (stickyCta) {
        if (y > window.innerHeight * 0.7) {
          stickyCta.style.opacity = "1";
          stickyCta.style.pointerEvents = "auto";
        } else {
          stickyCta.style.opacity = "0";
          stickyCta.style.pointerEvents = "none";
        }
      }
      if (heroBg && y < window.innerHeight) {
        heroBg.style.transform = "translateY(" + (y * 0.25) + "px) scale(1.04)";
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ========== Reveal animations ========== */
  function initReveal() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("active"); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("active");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  }

  /* ========== Mobile menu ========== */
  function initMobileMenu() {
    const btn = document.getElementById("menu-btn");
    const menu = document.getElementById("mobile-menu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () { menu.classList.toggle("hidden"); });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { menu.classList.add("hidden"); });
    });
  }

  /* ========== Language switcher ========== */
  function initLangSwitch() {
    document.querySelectorAll(".lang-switch").forEach(function (sw) {
      const trigger = sw.querySelector(".lang-trigger");
      if (trigger) {
        trigger.addEventListener("click", function (e) {
          e.stopPropagation();
          sw.classList.toggle("open");
        });
      }
    });
    document.addEventListener("click", function () {
      document.querySelectorAll(".lang-switch.open").forEach(function (el) { el.classList.remove("open"); });
    });
    document.querySelectorAll("[data-lang-option]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        const lang = el.getAttribute("data-lang-option");
        setLang(lang);
        document.querySelectorAll(".lang-switch.open").forEach(function (s) { s.classList.remove("open"); });
      });
    });
  }

  /* ========== Filter chips (tours) ========== */
  function initTourFilters() {
    const buttons = document.querySelectorAll("[data-filter]");
    const cards = document.querySelectorAll(".tour-card");
    const empty = document.getElementById("empty-filters");
    if (!buttons.length || !cards.length) return;
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) { b.classList.remove("chip-active"); });
        btn.classList.add("chip-active");
        const f = btn.getAttribute("data-filter");
        let shown = 0;
        cards.forEach(function (c) {
          const tags = (c.getAttribute("data-tags") || "").split(" ");
          const match = (f === "all") || tags.indexOf(f) !== -1;
          c.style.display = match ? "" : "none";
          if (match) shown++;
        });
        if (empty) empty.classList.toggle("hidden", shown !== 0);
      });
    });
  }

  /* ========== Tour book buttons (pre-select on form) ========== */
  function initBookButtons() {
    document.querySelectorAll("[data-book-tour]").forEach(function (a) {
      a.addEventListener("click", function () {
        const sel = document.getElementById("tour-select");
        if (sel) {
          const t = a.getAttribute("data-book-tour");
          for (let i = 0; i < sel.options.length; i++) {
            if (sel.options[i].value === t || sel.options[i].text === t) {
              sel.value = sel.options[i].value;
              break;
            }
          }
        }
      });
    });
  }

  /* ========== Forms ========== */
  function initForms() {
    document.querySelectorAll("form[data-form]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (form.reportValidity && !form.reportValidity()) return;
        const data = Object.fromEntries(new FormData(form).entries());
        console.log("[SilkTrails] Lead:", data);
        form.querySelectorAll("input, select, textarea, button").forEach(function (el) { el.disabled = true; });
        const ok = form.parentElement.querySelector("[data-form-success]");
        if (ok) ok.classList.remove("hidden");
        form.classList.add("hidden");
      });
    });
  }

  /* ========== FAQ: only one open at a time (optional) ========== */
  function initFaq() {
    document.querySelectorAll("details[data-faq-group]").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (!d.open) return;
        document.querySelectorAll("details[data-faq-group]").forEach(function (other) {
          if (other !== d && other.open) other.open = false;
        });
      });
    });
  }

  /* ========== Page transitions ========== */
  function initPageTransitions() {
    document.querySelectorAll("a[data-link]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        // Respect modifier keys, external, etc.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const href = a.getAttribute("href");
        if (!href || href.indexOf("#") === 0 || a.target === "_blank") return;
        e.preventDefault();
        const page = document.querySelector(".page");
        if (page) {
          page.classList.add("is-leaving");
          setTimeout(function () { window.location.href = href; }, 220);
        } else {
          window.location.href = href;
        }
      });
    });
  }

  /* ========== Init ========== */
  async function init() {
    initHeader();
    initReveal();
    initMobileMenu();
    initLangSwitch();
    initTourFilters();
    initBookButtons();
    initForms();
    initFaq();
    initPageTransitions();

    const lang = getStoredLang() || detectBrowserLang();
    try {
      await setLang(lang);
    } catch (e) {
      console.error("[SilkTrails] i18n init failed:", e);
      document.documentElement.setAttribute("data-lang", "en");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* ========== Expose ========== */
  window.SilkTrails = {
    setLang: setLang,
    loadLang: loadLang,
    getLang: function () { return (I18N.current && I18N.current.lang) || DEFAULT_LANG; },
    t: function (key) { return get(I18N.current && I18N.current.dict, key); },
    SUPPORTED: SUPPORTED
  };
})();
