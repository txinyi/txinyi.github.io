/* ═══════════════════════════════════════════════════════
   shared.js — Common functionality for all editions
   ═══════════════════════════════════════════════════════ */

/** Display the formatted edition date in the masthead. */
function initEditionDate() {
  const el = document.getElementById("edition-date");
  if (!el) return;
  el.textContent = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Wire up crossfade page-transition between Professional ↔ Personal.
 *
 * Uses [data-page] on the main wrapper and [data-nav-target] on the nav link
 * to automatically determine arrival/departure identities.
 */
function initPageTransition() {
  const page = document.querySelector("[data-page]");
  const link = document.querySelector("[data-nav-target]");
  if (!page || !link) return;

  const departsAs  = page.dataset.page;
  const arrivesFrom = link.dataset.navTarget;
  const reduced    = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const source     = new URLSearchParams(window.location.search).get("from");
  let navigating   = false;

  function clearArrival() {
    if (typeof gsap !== "undefined") {
      gsap.set(page, { clearProps: "opacity,visibility,transform" });
    }
    document.documentElement.classList.remove("is-arriving");
    const url = new URL(window.location.href);
    url.searchParams.delete("from");
    window.history.replaceState({}, "", url.href);
  }

  function navigate(href) {
    if (navigating) return;
    navigating = true;

    const dest = new URL(href, window.location.href);
    dest.searchParams.set("from", departsAs);

    if (typeof gsap === "undefined" || reduced) {
      window.location.assign(dest.href);
      return;
    }

    gsap.to(page, {
      duration: 0.24,
      autoAlpha: 0,
      y: -6,
      ease: "power1.in",
      onComplete: () => window.location.assign(dest.href),
    });
  }

  link.addEventListener("click", (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(link.href);
  });

  if (source === arrivesFrom) {
    if (typeof gsap !== "undefined" && !reduced) {
      gsap.fromTo(
        page,
        { autoAlpha: 0, y: 10 },
        { duration: 0.34, autoAlpha: 1, y: 0, ease: "power2.out", onComplete: clearArrival }
      );
    } else {
      clearArrival();
    }
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      clearArrival();
      navigating = false;
    }
  });
}

/**
 * Animate .paper-reveal elements on scroll via IntersectionObserver + GSAP.
 *
 * Child elements matched by [data-stagger] on the reveal target are
 * staggered in after the parent reveals.
 *
 * @param {Function} [onReveal] – Optional callback(target, timeline) for
 *   per-section extras (e.g. typing animations). Called with (null, null) in
 *   the no-IntersectionObserver fallback path.
 */
function initScrollReveal(onReveal) {
  if (
    typeof gsap === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) return;

  const targets = gsap.utils.toArray(".paper-reveal");
  gsap.set(targets, { autoAlpha: 0, y: 18 });

  if (!("IntersectionObserver" in window)) {
    gsap.to(targets, {
      autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.08,
      ease: "power2.out", clearProps: "opacity,visibility,transform",
    });
    if (onReveal) onReveal(null, null);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);

        const sel = entry.target.dataset.stagger;
        const children = sel ? Array.from(entry.target.querySelectorAll(sel)) : [];
        if (children.length) gsap.set(children, { autoAlpha: 0, y: 12 });

        const tl = gsap.timeline();
        tl.to(entry.target, {
          autoAlpha: 1, y: 0, duration: 0.55,
          ease: "power2.out", clearProps: "opacity,visibility,transform",
        });

        if (children.length) {
          tl.to(children, {
            autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.065,
            ease: "power2.out", clearProps: "opacity,visibility,transform",
          }, "-=0.12");
        }

        if (onReveal) onReveal(entry.target, tl);
      });
    },
    { threshold: 0.12 }
  );

  targets.forEach((t) => observer.observe(t));
}

/** Type the masthead deck when its scroll reveal begins. */
function initMastheadTyping() {
  const masthead = document.querySelector(".paper-masthead");
  const deck = masthead?.querySelector(".paper-deck");
  let playDeckTyping;

  if (
    deck &&
    typeof gsap !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const deckText = deck.textContent;
    const deckChars = [];
    const frag = document.createDocumentFragment();

    deck.setAttribute("aria-label", deckText);

    Array.from(deckText).forEach((ch) => {
      const span = document.createElement("span");
      span.className = "typing-char";
      span.setAttribute("aria-hidden", "true");
      span.textContent = ch;
      deckChars.push(span);
      frag.appendChild(span);
    });

    const caret = document.createElement("span");
    caret.className = "typing-caret";
    caret.setAttribute("aria-hidden", "true");
    frag.appendChild(caret);
    deck.replaceChildren(frag);
    gsap.set(deckChars, { autoAlpha: 0 });

    playDeckTyping = () => {
      gsap.to(deckChars, {
        autoAlpha: 1, duration: 0.01, stagger: 0.035, ease: "none",
        onComplete: () => caret.remove(),
      });
    };
  }

  initScrollReveal((target, tl) => {
    if (!playDeckTyping) return;
    if (target === masthead && tl) {
      tl.call(playDeckTyping, [], "-=0.08");
    } else if (target === null) {
      gsap.delayedCall(0.45, playDeckTyping);
    }
  });
}
