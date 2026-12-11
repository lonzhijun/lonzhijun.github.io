// Resume PDF link check: opens the file directly once uploaded to assets/resume.pdf;
// if not uploaded yet, shows a clean notice instead of a dead 404 screen.
function showResumeNotice() {
  const existing = document.querySelector(".resume-notice");
  if (existing) existing.remove();
  const box = document.createElement("div");
  box.className = "resume-notice";
  box.setAttribute("role", "status");
  box.innerHTML =
    '<div>简历 PDF 尚未上传到站点目录。如需完整简历，请直接发邮件至 <a href="mailto:ryanlonn555@gmail.com">ryanlonn555@gmail.com</a>。</div>' +
    '<button type="button" aria-label="关闭提示">×</button>';
  box.querySelector("button").addEventListener("click", () => box.remove());
  document.body.append(box);
  window.setTimeout(() => box.remove(), 6500);
}

for (const link of document.querySelectorAll("[data-resume-link]")) {
  link.addEventListener("click", async (event) => {
    const href = link.getAttribute("href");
    if (!href) return;
    event.preventDefault();
    try {
      const res = await fetch(href, { method: "HEAD" });
      if (res.ok) {
        window.location.href = href;
        return;
      }
    } catch {
      // Fall through to graceful notice
    }
    showResumeNotice();
  });
}

// Navigation remains usable without JavaScript; highlight the current section when available.
if ("IntersectionObserver" in window) {
  const links = [...document.querySelectorAll('.bar-nav a[href^="#"]')];
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          links.forEach((link) => {
            const active = link.hash === "#" + entry.target.id;
            link.classList.toggle("active-nav", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        }
      });
    },
    { rootMargin: "-15% 0px -60% 0px" }
  );
  links.forEach((link) => {
    const section = document.querySelector(link.hash);
    if (section) observer.observe(section);
  });
}

// One-click email copy inside Contact section
for (const btn of document.querySelectorAll("[data-copy-email]")) {
  btn.addEventListener("click", async () => {
    const email = btn.getAttribute("data-copy-email");
    if (!email) return;
    const original = btn.textContent;
    try {
      await navigator.clipboard.writeText(email);
      btn.textContent = "已复制邮箱 ✓";
    } catch {
      btn.textContent = email;
    }
    window.setTimeout(() => {
      btn.textContent = original;
    }, 2200);
  });
}

// In-page WeChat QR modal: keeps user on the page with Esc, backdrop, and close button
const qrModal = document.getElementById("wechat-modal");
if (qrModal) {
  let lastTrigger = null;
  const closeBtn = qrModal.querySelector(".qr-modal-close");
  const openModal = (trigger) => {
    lastTrigger = trigger || document.activeElement;
    qrModal.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn?.focus();
  };
  const closeModal = () => {
    if (qrModal.hidden) return;
    qrModal.hidden = true;
    document.body.style.overflow = "";
    lastTrigger?.focus();
  };
  for (const trigger of document.querySelectorAll("[data-open-qr]")) {
    trigger.addEventListener("click", () => openModal(trigger));
  }
  for (const closer of qrModal.querySelectorAll("[data-close-qr]")) {
    closer.addEventListener("click", closeModal);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !qrModal.hidden) closeModal();
  });
}

// Homepage borderless staggered “目录” menu & contrast polarity on scroll
const tocWrap = document.querySelector("[data-toc]");
if (tocWrap) {
  const tocToggle = tocWrap.querySelector("[data-toc-toggle]");
  const tocMenu = document.getElementById("toc-menu");
  const tocLinks = [...tocWrap.querySelectorAll("[data-toc-link]")];
  const isOpen = () => tocWrap.classList.contains("is-open");
  const setOpen = (open, restoreFocus = false) => {
    if (!tocToggle || !tocMenu) return;
    tocWrap.classList.toggle("is-open", open);
    tocToggle.setAttribute("aria-expanded", String(open));
    tocMenu.setAttribute("aria-hidden", String(!open));
    for (const link of tocLinks) link.tabIndex = open ? 0 : -1;
    if (!open && restoreFocus) tocToggle.focus();
  };
  tocToggle?.addEventListener("click", () => setOpen(!isOpen()));
  for (const link of tocLinks) {
    link.addEventListener("click", () => setOpen(false));
  }
  document.addEventListener("click", (event) => {
    if (isOpen() && !tocWrap.contains(event.target)) {
      setOpen(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) setOpen(false, true);
  });

  // Switch “目录” polarity between white-on-blue (hero/closing) and dark-on-paper
  const blueSections = [...document.querySelectorAll(".hero, .closing")];
  let polarityRaf = 0;
  const syncPolarity = () => {
    polarityRaf = 0;
    if (!tocToggle) return;
    const rect = tocToggle.getBoundingClientRect();
    const y = rect.top + rect.height * 0.5;
    const overBlue = blueSections.some((sec) => {
      const r = sec.getBoundingClientRect();
      return y >= r.top && y <= r.bottom;
    });
    tocWrap.classList.toggle("is-on-paper", !overBlue);
  };
  const schedulePolarity = () => {
    if (!polarityRaf) polarityRaf = requestAnimationFrame(syncPolarity);
  };
  window.addEventListener("scroll", schedulePolarity, { passive: true });
  window.addEventListener("resize", schedulePolarity, { passive: true });
  syncPolarity();
}

// Site-wide persistent bottom-right Braille elevator cue: paired UP & DOWN floor-by-floor stepping with independent contrast polarity
const scrollElevator = document.querySelector("[data-scroll-elevator]");
if (scrollElevator) {
  const isCase = document.body.classList.contains("case");
  const upBtn = scrollElevator.querySelector("[data-scroll-up]");
  const downBtn = scrollElevator.querySelector("[data-scroll-down]");
  const blueSurfaces = [...document.querySelectorAll(".hero, .closing, .case-hero")];
  let cueRaf = 0;
  let plannedTargetY = null;
  let plannedUntil = 0;
  let isAtEnd = false;

  const syncButtonPolarity = (btn) => {
    if (!btn || btn.classList.contains("is-gone")) return;
    const rect = btn.getBoundingClientRect();
    const fallbackRect = scrollElevator.getBoundingClientRect();
    const midY =
      rect.height > 4
        ? rect.top + rect.height * 0.5
        : fallbackRect.height > 4
          ? fallbackRect.top + fallbackRect.height * 0.5
          : window.innerHeight - 64;
    const overBlue = blueSurfaces.some((sec) => {
      const r = sec.getBoundingClientRect();
      return midY >= r.top && midY <= r.bottom;
    });
    btn.classList.toggle("is-on-paper", !overBlue);
  };

  const syncElevator = () => {
    cueRaf = 0;
    const doc = document.documentElement;
    const maxY = Math.max(0, doc.scrollHeight - window.innerHeight);
    const nonScrollable = maxY <= 24;
    const topThreshold = Math.min(isCase ? 40 : 64, Math.max(10, Math.round(maxY * 0.12)));
    const endThreshold = Math.min(isCase ? 48 : 110, Math.max(10, Math.round(maxY * 0.14)));
    const atTop = nonScrollable || window.scrollY <= topThreshold;
    const atEnd = nonScrollable || (maxY - window.scrollY) <= endThreshold;
    isAtEnd = !nonScrollable && atEnd;

    scrollElevator.classList.toggle("is-at-top", atTop);
    scrollElevator.classList.toggle("is-at-end", atEnd);

    if (upBtn) {
      upBtn.classList.toggle("is-gone", atTop);
      upBtn.setAttribute("aria-hidden", String(atTop));
      const upLabel = isAtEnd ? "回到顶部" : "向上一屏";
      upBtn.setAttribute("aria-label", upLabel);
      upBtn.setAttribute("title", upLabel);
      upBtn.tabIndex = atTop ? -1 : 0;
      syncButtonPolarity(upBtn);
    }
    if (downBtn) {
      downBtn.classList.toggle("is-gone", atEnd);
      downBtn.setAttribute("aria-hidden", String(atEnd));
      downBtn.setAttribute("title", "向下一屏");
      downBtn.tabIndex = atEnd ? -1 : 0;
      syncButtonPolarity(downBtn);
    }
  };

  const scheduleElevatorSync = () => {
    if (!cueRaf) cueRaf = requestAnimationFrame(syncElevator);
  };

  const computeReadingStops = () => {
    const vh = window.innerHeight;
    const maxY = Math.max(0, document.documentElement.scrollHeight - vh);
    const roundedMax = Math.round(maxY);
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const raw = [0];

    if (isCase) {
      // Detail pages: frame the chapter workspace, active panel/visual (when needed), and next-project footer
      const dirList = document.querySelector(".live-dir-list");
      const stage = document.querySelector(".live-stage");
      const activePanel = document.querySelector('.live-panel:not([hidden])');
      const activeVisual = activePanel?.querySelector(".stage-visual, .browser-shell");
      const stacked = window.innerWidth <= 1100;

      let dirStopY = null;
      if (dirList) {
        const dr = dirList.getBoundingClientRect();
        if (dr.height > 0) {
          dirStopY = Math.round(clamp(window.scrollY + dr.top - clamp(vh * 0.035, 16, 30), 0, maxY));
          raw.push(dirStopY);
        }
      }

      if (stage) {
        const sr = stage.getBoundingClientRect();
        if (sr.height > 0) {
          const stageTop = window.scrollY + sr.top;
          const stageBottom = stageTop + sr.height;
          const stageFitsFromDir = dirStopY !== null && stageBottom <= dirStopY + vh - 12;
          if (stacked) {
            raw.push(Math.round(clamp(stageTop - clamp(vh * 0.04, 18, 36), 0, maxY)));
            if (activeVisual) {
              const vr = activeVisual.getBoundingClientRect();
              if (vr.height > 0) {
                const vTop = window.scrollY + vr.top;
                const vY = vr.height <= vh * 0.88 ? vTop - (vh - vr.height) * 0.5 : vTop - clamp(vh * 0.04, 16, 32);
                raw.push(Math.round(clamp(vY, 0, maxY)));
              }
            }
          } else if (!stageFitsFromDir) {
            const sY = sr.height <= vh * 0.9 ? stageTop - (vh - sr.height) * 0.5 : stageTop - clamp(vh * 0.045, 20, 40);
            raw.push(Math.round(clamp(sY, 0, maxY)));
          }
        }
      }
    } else {
      // Homepage: each section & project plate is composed as one complete screen
      const specs = [
        { sel: "#intro", mode: "center", pad: clamp(vh * 0.06, 32, 56) },
        { sel: "#project-kuplo", mode: "center", pad: clamp(vh * 0.025, 14, 28) },
        { sel: "#project-inventory", mode: "center", pad: clamp(vh * 0.025, 14, 28) },
        { sel: "#project-talkwtf", mode: "center", pad: clamp(vh * 0.025, 14, 28) },
        { sel: "#about", mode: "center", pad: clamp(vh * 0.05, 28, 52) },
        { sel: "#contact", mode: "content-top", pad: clamp(vh * 0.075, 44, 76) }
      ];

      for (const spec of specs) {
        const el = document.querySelector(spec.sel);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0) continue;
        const absTop = window.scrollY + rect.top;
        const style = getComputedStyle(el);
        const pt = parseFloat(style.paddingTop) || 0;
        const pb = parseFloat(style.paddingBottom) || 0;
        let y = absTop - spec.pad;

        if (spec.mode === "center") {
          const contentTop = absTop + pt;
          const contentH = Math.max(0, rect.height - pt - pb);
          if (contentH > 0 && contentH <= vh * 0.9) {
            y = contentTop - (vh - contentH) * 0.5;
          } else {
            y = contentTop - spec.pad;
          }
        } else if (spec.mode === "content-top") {
          y = absTop + pt - spec.pad;
        }

        raw.push(Math.round(clamp(y, 0, maxY)));
      }
    }

    raw.push(roundedMax);
    raw.sort((a, b) => a - b);

    const minGap = isCase
      ? Math.min(200, Math.max(135, Math.round(vh * 0.18)))
      : Math.min(200, Math.round(vh * 0.26));
    const endMerge = isCase
      ? Math.min(130, Math.max(96, Math.round(vh * 0.14)))
      : Math.min(120, Math.round(vh * 0.16));
    const stops = [0];
    for (const y of raw) {
      const prev = stops[stops.length - 1];
      if (y === roundedMax) {
        if (y - prev < endMerge && stops.length > 1) stops[stops.length - 1] = y;
        else if (y > prev) stops.push(y);
      } else if (y - prev >= minGap) {
        stops.push(y);
      }
    }
    return { stops, maxY: roundedMax, vh };
  };

  const clearPlanned = () => {
    plannedTargetY = null;
    plannedUntil = 0;
  };
  window.addEventListener("wheel", clearPlanned, { passive: true });
  window.addEventListener("touchstart", clearPlanned, { passive: true });

  const smoothTo = (y, duration) => {
    const dist = Math.abs(y - window.scrollY);
    const dur = duration ?? Math.max(0.52, Math.min(1.05, 0.44 + dist / 1400));
    plannedTargetY = y;
    plannedUntil = Date.now() + Math.round(dur * 1000) + 120;
    if (window.__lenis && typeof window.__lenis.scrollTo === "function") {
      window.__lenis.scrollTo(y, { duration: dur });
    } else {
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const stepFloor = (direction) => {
    const { stops, maxY, vh } = computeReadingStops();
    const activePlan = plannedTargetY !== null && Date.now() < plannedUntil;
    const baseY = activePlan ? plannedTargetY : window.scrollY;
    const eps = isCase ? Math.min(36, Math.max(12, Math.round(maxY * 0.08))) : 52;
    const edgeSnap = isCase ? Math.min(48, Math.max(12, Math.round(maxY * 0.1))) : 90;

    if (direction > 0) {
      let targetY = maxY;
      for (const stopY of stops) {
        if (stopY > baseY + eps) {
          targetY = stopY;
          break;
        }
      }
      if (targetY - baseY > vh * 1.28) {
        targetY = Math.min(maxY, Math.round(baseY + vh * 0.82));
      }
      if (maxY - targetY <= edgeSnap) targetY = maxY;
      smoothTo(targetY);
    } else {
      let targetY = 0;
      for (let i = stops.length - 1; i >= 0; i--) {
        if (stops[i] < baseY - eps) {
          targetY = stops[i];
          break;
        }
      }
      if (baseY - targetY > vh * 1.28) {
        targetY = Math.max(0, Math.round(baseY - vh * 0.82));
      }
      if (targetY <= edgeSnap) targetY = 0;
      smoothTo(targetY);
    }
  };

  upBtn?.addEventListener("click", () => {
    if (isAtEnd) {
      const dur = Math.max(0.68, Math.min(1.35, 0.55 + window.scrollY / 2400));
      smoothTo(0, dur);
      return;
    }
    stepFloor(-1);
  });
  downBtn?.addEventListener("click", () => stepFloor(1));

  scrollElevator.addEventListener("transitionend", scheduleElevatorSync);
  window.addEventListener("scroll", scheduleElevatorSync, { passive: true });
  window.addEventListener("resize", scheduleElevatorSync, { passive: true });
  window.addEventListener("load", scheduleElevatorSync, { once: true });
  for (const tab of document.querySelectorAll('[data-case-switcher] [role="tab"], [data-step-prev], [data-step-next]')) {
    tab.addEventListener("click", () => {
      clearPlanned();
      requestAnimationFrame(syncElevator);
      window.setTimeout(syncElevator, 140);
    });
  }
  syncElevator();
}

// Each project has an independent chapter switcher.
for (const switcher of document.querySelectorAll("[data-case-switcher]")) {
  const tabs = [...switcher.querySelectorAll('[role="tab"]')];
  const panels = [...switcher.querySelectorAll('[role="tabpanel"]')];
  const prevBtn = switcher.querySelector("[data-step-prev]");
  const nextBtn = switcher.querySelector("[data-step-next]");
  const counter = switcher.querySelector("[data-step-counter]");
  let activeIndex = Math.max(0, tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"));

  const activate = (index, shouldFocus = false) => {
    if (index < 0 || index >= tabs.length) return;
    const changed = index !== activeIndex;
    activeIndex = index;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && shouldFocus) tab.focus();
    });
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
    });
    if (changed) {
      const image = panels[index].querySelector("img");
      if (image) image.loading = "eager";
    }
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === tabs.length - 1;
    if (counter) {
      const pad = (n) => String(n).padStart(2, "0");
      counter.textContent = `${pad(index + 1)} / ${pad(tabs.length)}`;
    }
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activate(i));
    tab.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        activate((i + 1) % tabs.length, true);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        activate((i - 1 + tabs.length) % tabs.length, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        activate(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        activate(tabs.length - 1, true);
      }
    });
  });

  const stepChapter = (offset) => {
    activate(activeIndex + offset);
    panels[activeIndex].focus({ preventScroll: true });
    panels[activeIndex].scrollIntoView({ block: "start" });
  };
  if (prevBtn) prevBtn.addEventListener("click", () => stepChapter(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => stepChapter(1));
  activate(activeIndex);
}

// Image cache warmer with decode() so switching tabs or opening lightbox never flickers
const warmedImages = new Set();
const warmSingleImage = (url) => {
  if (!url || warmedImages.has(url)) return;
  warmedImages.add(url);
  const preload = new Image();
  preload.decoding = "async";
  preload.src = url;
  if (typeof preload.decode === "function") {
    preload.decode().catch(() => {});
  }
};

const warmImageCache = (urls, immediate = false) => {
  const unique = [...new Set(urls.filter((u) => u && !warmedImages.has(u)))];
  if (!unique.length) return;
  const run = () => {
    for (const url of unique) warmSingleImage(url);
  };
  if (immediate) {
    run();
  } else if ("requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 900 });
  } else {
    window.setTimeout(run, 180);
  }
};

// In-page image lightbox for project & case study screenshots (instant preview -> seamless hi-res swap)
const imgLightbox = document.getElementById("img-lightbox");
let openLightboxFromData = null;

if (imgLightbox) {
  const lbImg = imgLightbox.querySelector("[data-lightbox-img]");
  const lbCaption = imgLightbox.querySelector("[data-lightbox-caption]");
  const lbClose = imgLightbox.querySelector(".img-lightbox-close");
  let lastZoomTrigger = null;
  let activeZoomToken = 0;

  openLightboxFromData = ({ src, previewSrc, alt, caption, trigger }) => {
    if (!src || !lbImg) return;
    lastZoomTrigger = trigger || document.activeElement;
    imgLightbox.classList.toggle("is-theme-cover", !!trigger?.hasAttribute("data-zoom-dark-src"));
    const token = ++activeZoomToken;

    lbImg.alt = alt || "";
    if (lbCaption) lbCaption.textContent = caption || alt || "";
    imgLightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lbClose?.focus();

    // Immediately show already-cached preview so the lightbox never flashes blank
    if (previewSrc && previewSrc !== src) {
      lbImg.src = previewSrc;
      lbImg.classList.add("is-upgrading");
      const hiRes = new Image();
      hiRes.decoding = "async";
      hiRes.src = src;
      const applyHiRes = () => {
        if (token !== activeZoomToken || imgLightbox.hidden) return;
        lbImg.src = src;
        lbImg.classList.remove("is-upgrading");
      };
      if (hiRes.complete && hiRes.naturalWidth > 0) {
        applyHiRes();
      } else if (typeof hiRes.decode === "function") {
        hiRes.decode().then(applyHiRes).catch(applyHiRes);
      } else {
        hiRes.addEventListener("load", applyHiRes, { once: true });
        hiRes.addEventListener("error", () => lbImg.classList.remove("is-upgrading"), { once: true });
      }
    } else {
      lbImg.classList.remove("is-upgrading");
      lbImg.src = src;
    }
  };

  const closeLightbox = () => {
    if (imgLightbox.hidden) return;
    activeZoomToken++;
    imgLightbox.hidden = true;
    lbImg?.classList.remove("is-upgrading");
    document.body.style.overflow = "";
    lastZoomTrigger?.focus();
  };

  for (const trigger of document.querySelectorAll("[data-zoom-src]")) {
    const getZoomUrl = () => {
      const darkSrc = trigger.getAttribute("data-zoom-dark-src");
      return darkSrc && (document.documentElement.dataset.theme
        ? document.documentElement.dataset.theme === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches)
        ? darkSrc : trigger.getAttribute("data-zoom-src");
    };
    const prefetchZoom = () => warmSingleImage(getZoomUrl());
    trigger.addEventListener("pointerenter", prefetchZoom, { once: true, passive: true });
    trigger.addEventListener("focusin", prefetchZoom, { once: true });
    trigger.addEventListener("click", () => {
      const panel = trigger.closest('[role="tabpanel"]');
      const inlineImg = trigger.querySelector("img") || panel?.querySelector("img");
      const previewSrc = inlineImg?.currentSrc || inlineImg?.getAttribute("src") || "";
      openLightboxFromData({
        src: getZoomUrl(),
        previewSrc,
        alt: trigger.getAttribute("data-zoom-alt") || "",
        caption: trigger.getAttribute("data-zoom-caption") || trigger.getAttribute("data-zoom-alt") || "",
        trigger
      });
    });
  }
  const syncCoverTheme = () => {
    if (imgLightbox.hidden || !lastZoomTrigger?.hasAttribute("data-zoom-dark-src")) return;
    openLightboxFromData({
      src: lastZoomTrigger.getAttribute((document.documentElement.dataset.theme
        ? document.documentElement.dataset.theme === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches) ? "data-zoom-dark-src" : "data-zoom-src"),
      alt: lbImg.alt,
      caption: lbCaption?.textContent,
      trigger: lastZoomTrigger
    });
  };
  window.addEventListener("portfolio-theme-change", syncCoverTheme);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncCoverTheme);
  for (const closer of imgLightbox.querySelectorAll("[data-close-lightbox]")) {
    closer.addEventListener("click", closeLightbox);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !imgLightbox.hidden) closeLightbox();
  });
}

// Immediately warm sibling hidden tab images on detail pages during idle time (don't wait for slow font window.load)
const hiddenTabImgs = [...document.querySelectorAll('.case [data-case-switcher] [role="tabpanel"][hidden] img')]
  .map((el) => el.getAttribute("src"));
if (hiddenTabImgs.length) {
  warmImageCache(hiddenTabImgs);
}

// Homepage: warm below-the-fold project cards & detail lead screenshot on hover/focus intent
const workCards = [...document.querySelectorAll(".proj[data-prefetch-lead]")];
if (workCards.length) {
  const belowFoldImgs = [...document.querySelectorAll('.proj img[loading="lazy"]')]
    .map((el) => el.getAttribute("src"));
  warmImageCache(belowFoldImgs);
  for (const card of workCards) {
    const leadUrl = card.getAttribute("data-prefetch-lead");
    const warmLead = () => warmSingleImage(leadUrl);
    card.addEventListener("pointerenter", warmLead, { once: true, passive: true });
    card.addEventListener("focusin", warmLead, { once: true });
  }
}
