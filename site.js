// Keep the interaction study across a project visit and its return link.
const workStudy = new URLSearchParams(location.search).get("work");
if (workStudy === "c" || workStudy === "motion") {
  if (workStudy === "motion") delete document.documentElement.dataset.workStudy;
  else document.documentElement.dataset.workStudy = workStudy;
  for (const link of document.querySelectorAll(".proj h3 a, .read-case, .product-preview, .case-hero .bar a, .case-next-link")) {
    const target = new URL(link.href);
    if (target.origin !== location.origin) continue;
    target.searchParams.set("work", workStudy);
    link.href = target.href;
  }
}

// Theme controller: follows OS/browser prefers-color-scheme by default,
// allows instant Light/Dark manual override, and re-syncs with OS when toggled back to match.
(() => {
  const STORAGE_KEY = "theme";
  const mqDark = window.matchMedia("(prefers-color-scheme: dark)");
  const toggles = [...document.querySelectorAll("[data-theme-toggle]")];
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const readSaved = () => {
    try {
      const val = window.localStorage.getItem(STORAGE_KEY);
      return val === "dark" || val === "light" ? val : null;
    } catch {
      return null;
    }
  };

  const writeSaved = (val) => {
    try {
      if (val) window.localStorage.setItem(STORAGE_KEY, val);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted iframes
    }
  };

  const resolveTheme = () => readSaved() || (mqDark.matches ? "dark" : "light");

  const applyTheme = (theme, emit = true) => {
    const isDark = theme === "dark";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    if (themeMeta) {
      const darkBar = document.body.classList.contains("case") ? "#f4f4f5" : "#0e0e10";
      themeMeta.setAttribute("content", isDark ? darkBar : "#111113");
    }
    for (const btn of toggles) {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", isDark ? "切换为浅色模式" : "切换为深色模式");
      const label = btn.querySelector("[data-theme-label]");
      if (label) label.textContent = isDark ? "浅色" : "深色";
    }
    if (emit) window.dispatchEvent(new Event("themechange"));
  };

  applyTheme(resolveTheme(), false);

  for (const btn of toggles) {
    btn.addEventListener("click", () => {
      const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      const system = mqDark.matches ? "dark" : "light";
      // Clear manual override when user switches back to match OS/browser appearance
      writeSaved(next === system ? null : next);
      applyTheme(next, true);
    });
  }

  mqDark.addEventListener("change", (event) => {
    if (!readSaved()) {
      applyTheme(event.matches ? "dark" : "light", true);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      applyTheme(resolveTheme(), true);
    }
  });
})();

// Resume PDF link check: opens the file directly once uploaded to assets/resume.pdf;
// if not uploaded yet, shows a clean notice instead of a dead 404 screen.
function showResumeNotice() {
  const existing = document.querySelector(".resume-notice");
  if (existing) existing.remove();
  const box = document.createElement("div");
  box.className = "resume-notice";
  box.setAttribute("role", "status");
  box.innerHTML =
    '<div>如需简历，请发邮件至 <a href="mailto:ryanlonn555@gmail.com">ryanlonn555@gmail.com</a>。</div>' +
    '<button type="button" aria-label="关闭提示">×</button>';
  box.querySelector("button").addEventListener("click", () => box.remove());
  document.body.append(box);
  window.setTimeout(() => box.remove(), 6500);
}

for (const link of document.querySelectorAll("[data-resume-link]")) {
  link.addEventListener("click", async (event) => {
    const href = link.dataset.resumeLink;
    if (!href) return;
    event.preventDefault();
    try {
      const res = await fetch(href, { method: "HEAD", cache: "no-store" });
      if (res.ok && !res.headers.get("content-type")?.includes("text/html")) {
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
if ("IntersectionObserver" in window && !document.querySelector("[data-snap-node]")) {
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
  const label = btn.querySelector("[data-copy-label]") || btn;
  const original = label.textContent;
  let resetTimer;
  btn.addEventListener("click", async () => {
    const email = btn.getAttribute("data-copy-email");
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      label.textContent = "复制成功";
    } catch {
      label.textContent = "复制失败";
    }
    clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      label.textContent = original;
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

// Homepage expanded horizontal top bar contrast polarity (zero-reflow via cached blue section offsets)
const homeBar = document.querySelector("[data-home-bar]");
if (homeBar) {
  const closing = document.querySelector(".closing [data-reveal]") || document.querySelector(".closing");
  let barRaf = 0;

  // Use the live boundary as the responsive grid settles after a resize.
  const updateBar = () => {
    barRaf = 0;
    const bar = homeBar.getBoundingClientRect();
    const onPaper = !closing || closing.getBoundingClientRect().top > bar.top + bar.height / 2;
    homeBar.classList.toggle("is-on-paper", onPaper);
  };
  const scheduleBar = () => {
    if (!barRaf) barRaf = requestAnimationFrame(updateBar);
  };

  window.addEventListener("scroll", scheduleBar, { passive: true });
  window.addEventListener("resize", scheduleBar, { passive: true });
  new ResizeObserver(scheduleBar).observe(document.body);
  updateBar();
}

// Homepage passive active-nav tracking + smooth anchor / back-to-top actions
const snapNodes = [...document.querySelectorAll("[data-snap-node]")];
if (snapNodes.length) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const navLinks = [...document.querySelectorAll('.home-bar .bar-nav a[href^="#"]')];
  const closingNode = document.querySelector(".closing[data-snap-node]");
  const backTopBtns = [...document.querySelectorAll("[data-back-to-top]")];

  const setActiveNode = (node) => {
    const target = node?.getAttribute("data-nav-target") || "";
    for (const link of navLinks) {
      const active = Boolean(target) && link.hash === target;
      link.classList.toggle("active-nav", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };

  if ("IntersectionObserver" in window) {
    // Only the section crossing the viewport center controls the navigation.
    const nodeObserver = new IntersectionObserver(
      (entries) => {
        const current = entries.find(entry => entry.isIntersecting);
        if (current) setActiveNode(current.target);
      },
      { rootMargin: "-49% 0px -49% 0px" }
    );
    for (const node of snapNodes) nodeObserver.observe(node);
  }
  setActiveNode(snapNodes[0]);

  // Align #contact nav click to the .closing snap container top edge
  for (const link of document.querySelectorAll('.home-bar a[href="#contact"]')) {
    link.addEventListener("click", (event) => {
      if (!closingNode) return;
      event.preventDefault();
      closingNode.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
    });
  }

  // Closing page "回到顶页" button
  for (const btn of backTopBtns) {
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
  }
}

// Ableton Live-style interactive chapter directory switcher on detail pages
for (const switcher of document.querySelectorAll("[data-case-switcher]")) {
  const tabs = [...switcher.querySelectorAll('[role="tab"]')];
  const panels = [...switcher.querySelectorAll('[role="tabpanel"]')];
  const prevBtn = switcher.querySelector("[data-step-prev]");
  const nextBtn = switcher.querySelector("[data-step-next]");
  const counter = switcher.querySelector("[data-step-counter]");
  let activeIndex = Math.max(0, tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"));

  const activate = (index, shouldFocus = false) => {
    if (index < 0 || index >= tabs.length) return;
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
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const columns = getComputedStyle(tab.parentElement).gridTemplateColumns.split(" ").length;
        const column = i % columns;
        const last = column + Math.floor((tabs.length - 1 - column) / columns) * columns;
        const next = i + (event.key === "ArrowDown" ? columns : -columns);
        activate(next < 0 ? last : next >= tabs.length ? column : next, true);
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        activate((i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        activate(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        activate(tabs.length - 1, true);
      }
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", () => activate(activeIndex - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => activate(activeIndex + 1));
  const linkedTab = tabs.findIndex(tab => tab.id && location.hash === "#" + tab.id);
  activate(linkedTab >= 0 ? linkedTab : activeIndex);
}

// Selecting a branch changes allocation only. These values are illustrative.
for (const lab of document.querySelectorAll(".stock-lab")) {
  const options = [...lab.querySelectorAll("[data-branch]")];
  const total = options.reduce((sum, el) => sum + Number(el.dataset.qty), 0);
  lab.querySelector("strong").textContent = total;
  for (const option of options) {
    option.addEventListener("click", () => {
      for (const button of options) button.setAttribute("aria-pressed", String(button === option));
      const { branch, qty } = option.dataset;
      lab.querySelector("output").textContent =
        `${branch} 可用 ${qty} 张，${Number(qty) >= 1 ? "可以发货" : "无法发货"}`;
    });
  }
}

// Product tour. Playback is opt-in and stops when the reader leaves the chapter.
for (const tour of document.querySelectorAll(".kuplo-tour, .inventory-tour, .yuki-tour")) {
  const screen = tour.querySelector(".tour-screen");
  const slides = [...screen.querySelectorAll("[data-zoom-src]")];
  const info = tour.querySelector(".tour-info");
  const play = tour.querySelector("[data-tour-play]");
  let current = 0;
  let timer = null;

  function showSlide(step) {
    const focused = document.activeElement === slides[current];
    slides[current].hidden = true;
    current = (current + step + slides.length) % slides.length;
    const slide = slides[current];
    slide.hidden = false;
    if (focused) slide.focus({preventScroll:true});
    const pad = n => String(n).padStart(2, "0");
    info.querySelector(".tour-count").textContent = pad(current + 1) + " / " + pad(slides.length);
    info.querySelector("strong").textContent = slide.querySelector("img").alt;
    const description = info.querySelector("p");
    if (description) description.textContent = slide.dataset.zoomCaption;
  }
  function setPlaying(on) {
    clearInterval(timer);
    timer = on ? setInterval(() => showSlide(1), 5000) : null;
    info.setAttribute("aria-live", on ? "off" : "polite");
    play.setAttribute("aria-label", on ? "暂停轮播" : "播放轮播");
    play.querySelector("path").setAttribute("d", on ? "M3 2h4v12H3zM9 2h4v12H9z" : "M4 2L14 8L4 14Z");
  }
  function move(step) {
    setPlaying(false);
    showSlide(step);
  }
  play.addEventListener("click", () => setPlaying(timer === null));
  tour.querySelector("[data-tour-prev]").addEventListener("click", () => move(-1));
  tour.querySelector("[data-tour-next]").addEventListener("click", () => move(1));
  tour.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  screen.addEventListener("focusin", () => setPlaying(false));
  screen.addEventListener("click", () => setPlaying(false));
  let start;
  screen.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  screen.addEventListener("touchend", event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
      if (event.cancelable) event.preventDefault();
      move(dx < 0 ? 1 : -1);
    }
    start = null;
  }, {passive:false});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPlaying(false);
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) setPlaying(false);
  }).observe(screen);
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
    const zoomUrl = trigger.getAttribute("data-zoom-src");
    const prefetchZoom = () => warmSingleImage(zoomUrl);
    trigger.addEventListener("pointerenter", prefetchZoom, { once: true, passive: true });
    trigger.addEventListener("focusin", prefetchZoom, { once: true });
    trigger.addEventListener("click", () => {
      const panel = trigger.closest('[role="tabpanel"]');
      const inlineImg = trigger.querySelector("img") || panel?.querySelector("img");
      const previewSrc = inlineImg?.currentSrc || inlineImg?.getAttribute("src") || "";
      openLightboxFromData({
        src: zoomUrl,
        previewSrc,
        alt: trigger.getAttribute("data-zoom-alt") || "",
        caption: trigger.getAttribute("data-zoom-caption") || trigger.getAttribute("data-zoom-alt") || "",
        trigger
      });
    });
  }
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
  if (!document.documentElement.dataset.workStudy) warmImageCache(belowFoldImgs);
  for (const card of workCards) {
    const leadUrl = card.getAttribute("data-prefetch-lead");
    const warmLead = () => warmSingleImage(leadUrl);
    card.addEventListener("pointerenter", warmLead, { once: true, passive: true });
    card.addEventListener("focusin", warmLead, { once: true });
  }
}

// ==========================================================================
// Apple.com.cn-grade CJK phrase-level line breaking
// Ensures Chinese words, numbers+units, short quotes, and punctuation never
// split awkwardly across lines, and prevents 1-character orphan line endings.
// ==========================================================================
(() => {
  const CJK_RE = /[\u3400-\u9fff]/;
  const CLOSING_PUNCT_RE = /^[，。、：；！？》」』”）】…—·,.!?;:)\]↗↓→]+$/;
  const OPENING_PUNCT_RE = /^[《「『“（【(\[]+$/;
  const TRAILING_PARTICLE_RE = /^(?:的|了|着|过|地|得|们|里|中|后|前|时|内|上|下|吗|呢|吧)$/;
  const LEADING_SINGLE_RE = /^(?:不|没|再|还|也|都|就|最|更|很|把|被|给|让|从|按|在|用|先|仅|只|能|会|要|想|去|来|看|找|发|回|写|算|查|改|加|减|拆|补|漏|少|多|大|小|新|旧|高|低|长|短|好|坏|真|假|各|每|某|全|半|一|两|三|四|五|六|七|八|九|十|我|你|他|它|她|这|那|哪)$/;

  // Modern-Chinese & domain compounds that ICU's default dictionary tends to split
  const PROTECTED_PHRASES = [
    "卖不卖得动", "布里斯班", "澳大利亚", "发号施令", "一两个月", "发不出货", "配对口令",
    "马上生效", "多仓库存", "终审把关", "有没有货", "有没有", "从一开始", "一个人", "一大段",
    "几句话", "短消息", "都没货", "都没人", "更好读", "收押金", "人话", "定好", "没人",
    "龙致君", "墨尔本", "小红书", "二维码", "平面图", "调货单",
    "扫码枪", "工作台", "工作流", "值班台", "值班长", "收件箱", "传话筒", "复读机",
    "浏览器", "计算器", "快捷键", "控制权", "判断层", "确定性", "海运费", "消费税",
    "零售价", "引流款", "正常款", "利润款", "尺寸表", "查询页", "设置页", "拟人化",
    "机器味", "短视频", "大白话", "退押金", "扫一扫", "长宽高", "总调度", "一箱装",
    "两三条", "两三个", "好几个", "好几遍", "几十个", "右上角", "对不上", "用不了",
    "用不惯", "走不通", "跑起来", "做出来", "写清楚", "用起来", "停下来", "看中了",
    "加进来", "一份份", "一个个", "哪一单", "有多难", "多仓库",
    "大件", "博主", "电商", "网店", "门店", "文档", "开源", "源码", "编程", "路由",
    "本机", "断网", "客服", "微信", "光标", "实时", "润色", "芯片", "内置", "工位",
    "分仓", "分箱", "库龄", "展厅", "导购", "自提", "盘点", "装车", "扫码", "条码",
    "外州", "跨州", "仓储", "档位", "页面", "标红", "漏扫", "漏箱", "漏发", "补齐",
    "配货", "配对", "原话", "在途", "调拨", "手动", "线下", "拟人", "话术", "群聊",
    "到店", "发帖", "链路", "高频", "终审", "去重", "巡检", "定时", "语义", "客诉",
    "待办", "一键", "热键", "拆分", "排查", "官网", "靠谱", "读取", "读懂", "长段",
    "邀约", "剪辑", "月度", "此前", "长按", "顶页", "点开", "出错", "产出", "硬扛",
    "理顺", "难事", "派发", "亲手", "做成", "做过", "两份", "三仓", "三层", "多难",
    "查清", "根因", "靠人", "发货", "有货", "没货", "写入", "调用", "回看", "表情",
    "算准", "算错", "改错", "卖完", "换掉", "撤掉", "补上", "打单", "车次", "每件",
    "哪件", "每箱", "几箱", "多箱", "一楼", "二楼", "多仓", "库存", "查询", "系统",
    "规则", "品牌", "内容", "合作", "私信", "值班", "助手", "模型", "语音", "听写",
    "口述", "翻译", "打字", "说话", "工具", "软件", "项目", "方法", "体验", "流程",
    "标准", "环节", "口径", "底座", "边界", "实证", "履历", "总览", "直达", "联系",
    "简历", "作品", "画进", "写进", "接上", "占着", "对着", "标出", "列出", "转告",
    "转回", "排好", "收回", "剪成", "放了", "多久", "不乱", "不累", "才累", "只记",
    "只扣", "只发", "只看", "只让", "先把", "再把", "可把", "我把", "它会", "也会",
    "就会", "才会", "还能", "就能", "才能", "也能", "都能", "都会", "都在", "都是",
    "都没", "不用", "不能", "不会", "不要", "不是", "不再", "一律", "马上", "从头",
    "哪家", "哪里", "哪些", "哪个", "这套", "这个", "这些", "这本", "这里", "那个",
    "那些", "一本", "一条", "一张", "一套", "一份", "一段", "一句", "一遍", "一眼",
    "一下", "一个", "一样", "一边", "一查", "一看", "一直", "一起", "一一", "一边",
    "逐条", "手工", "人工", "普通", "官方", "技术", "支持", "确认", "允许", "修改",
    "生效", "避开", "切换", "打印", "找到", "推动", "知道", "发现", "遇到", "涉及",
    "包含", "预留", "同步", "解决", "跟着", "转向", "打造", "代替", "选好", "正在",
    "连接", "说出", "需求", "对话", "关掉", "选用", "服务", "场合", "纪要", "邮件",
    "说明", "保留", "用词", "添加", "改为", "运行", "外壳", "下载", "电脑", "安装",
    "里面", "旁边", "左边", "右边", "之间", "以内", "以上", "左右", "团队", "消耗",
    "事情", "本身", "往往", "而是", "账目", "重复", "动作", "只能", "习惯", "钻进",
    "现场", "长期", "真正", "独立", "负责", "海外", "本地", "各州", "所有", "全部",
    "部分", "核心", "关键", "基础", "通用", "正式", "干净", "自然", "稳定", "统一",
    "分开", "家具", "订单", "商品", "销量", "成本", "运费", "毛利", "汇率", "折扣",
    "空间", "体积", "售价", "定价", "押金", "退款", "改期", "取消", "报价", "预约",
    "档期", "拍摄", "素材", "视频", "图片", "文字", "英文", "口语", "事实", "条件",
    "范围", "安全", "验证", "邮箱", "地址", "备注", "来意", "即可", "聊聊", "识别",
    "打开", "关闭", "复制", "查看", "理解", "判断", "决定", "处理", "安排", "协调",
    "提醒", "核对", "检查", "评估", "起草", "整理", "挑选", "邀请", "发布", "交付",
    "推进", "回应", "回复", "发送", "分流", "调度", "掌控", "全局", "约束", "输出",
    "串联", "延伸", "驱动", "承接", "专注", "制定", "完整", "经历", "一线",
    "运营", "工作", "处理", "后来", "曾在", "我叫",
    "核销码", "达人池", "划线价", "独立站", "转化率", "客单价", "复购率", "履约率",
    "冷启动", "红人营销", "广告投放", "海外增长", "零错价", "零预算", "三级分销",
    "双语官网", "黑五大促", "交互式", "说明书", "净空间", "近两年", "两三年", "增长卡点", "直接能用"
  ].sort((a, b) => b.length - a.length);

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const PROTECTED_RE = new RegExp(
    "(“[^“”]{1,6}”" +
      "|\\d[\\d,+.]*\\s*(?:份|个|路|条|项|次|单|件|箱|州|仓|层|天内|天|月|年|步|款|种|倍|分钟|多个|多条|左右|及以上|以上|%|库龄|分箱)" +
      "|" +
      PROTECTED_PHRASES.map(escapeRe).join("|") +
      ")",
    "g"
  );

  const segmenter =
    typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("zh-CN", { granularity: "word" })
      : null;

  const tokenizeCjk = (text) => {
    const raw = [];
    let last = 0;
    PROTECTED_RE.lastIndex = 0;
    let match;
    while ((match = PROTECTED_RE.exec(text)) !== null) {
      if (match.index > last) {
        const chunk = text.slice(last, match.index);
        if (segmenter) {
          for (const seg of segmenter.segment(chunk)) raw.push(seg.segment);
        } else {
          raw.push(chunk);
        }
      }
      raw.push(match[0]);
      last = match.index + match[0].length;
    }
    if (last < text.length) {
      const tail = text.slice(last);
      if (segmenter) {
        for (const seg of segmenter.segment(tail)) raw.push(seg.segment);
      } else {
        raw.push(tail);
      }
    }

    // Pass 1: Opening punctuation binds to the following token (避尾)
    const pass1 = [];
    for (let i = 0; i < raw.length; i++) {
      const tok = raw[i];
      if (OPENING_PUNCT_RE.test(tok) && i + 1 < raw.length && !/^\s+$/.test(raw[i + 1])) {
        raw[i + 1] = tok + raw[i + 1];
      } else {
        pass1.push(tok);
      }
    }

    // Pass 2: Closing punctuation & trailing particles bind to the preceding token (避头 + 虚词粘连)
    const pass2 = [];
    for (let i = 0; i < pass1.length; i++) {
      const tok = pass1[i];
      if (pass2.length > 0 && !/^\s+$/.test(pass2[pass2.length - 1])) {
        if (CLOSING_PUNCT_RE.test(tok)) {
          pass2[pass2.length - 1] += tok;
          continue;
        }
        if (
          TRAILING_PARTICLE_RE.test(tok) &&
          CJK_RE.test(pass2[pass2.length - 1]) &&
          pass2[pass2.length - 1].length <= 4
        ) {
          pass2[pass2.length - 1] += tok;
          continue;
        }
      }
      pass2.push(tok);
    }

    // Pass 3: Merge lonely 1-char leading function words with adjacent short CJK tokens
    const pass3 = [];
    for (let i = 0; i < pass2.length; i++) {
      const tok = pass2[i];
      if (
        LEADING_SINGLE_RE.test(tok) &&
        i + 1 < pass2.length &&
        CJK_RE.test(pass2[i + 1]) &&
        pass2[i + 1].length <= 2
      ) {
        pass3.push(tok + pass2[i + 1]);
        i++;
      } else {
        pass3.push(tok);
      }
    }

    // Pass 4: Anti-orphan tail protection (避孤字) — never end a block with a 1-char Chinese stub
    if (pass3.length >= 2) {
      const lastTok = pass3[pass3.length - 1];
      const prevTok = pass3[pass3.length - 2];
      const cjkCount = (lastTok.match(/[\u3400-\u9fff]/g) || []).length;
      if (
        cjkCount === 1 &&
        !/^\s+$/.test(prevTok) &&
        prevTok.length + lastTok.length <= 6
      ) {
        pass3[pass3.length - 2] = prevTok + lastTok;
        pass3.pop();
      }
    }

    return pass3;
  };

  const applyMiddleDotChunks = (el) => {
    if (el.dataset.cjkFormatted) return;
    const text = el.textContent || "";
    if (!text.includes("·")) return;
    const parts = text.split(/\s*·\s*/);
    el.textContent = "";
    parts.forEach((part, idx) => {
      const span = document.createElement("span");
      span.className = "nw";
      span.textContent = part.trim();
      el.append(span);
      if (idx < parts.length - 1) {
        el.append(document.createTextNode(" · "));
      }
    });
    el.dataset.cjkFormatted = "1";
  };

  const applyCjkPhrasing = (root) => {
    if (root.dataset.cjkFormatted) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest("code, pre, script, style, .nw, .intro-line-1, .intro-line-2, [aria-hidden='true']")) {
          return NodeFilter.FILTER_REJECT;
        }
        return CJK_RE.test(node.nodeValue || "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (const textNode of nodes) {
      const tokens = tokenizeCjk(textNode.nodeValue || "");
      if (tokens.length <= 1) continue;
      const frag = document.createDocumentFragment();
      tokens.forEach((tok, idx) => {
        if (/^\s+$/.test(tok)) {
          frag.append(document.createTextNode(tok));
          return;
        }
        if (tok.length >= 2 && (CJK_RE.test(tok) || /[，。、：；！？》」』”）】…—]/.test(tok))) {
          const span = document.createElement("span");
          span.className = "nw";
          span.textContent = tok;
          frag.append(span);
        } else {
          frag.append(document.createTextNode(tok));
        }
        if (idx < tokens.length - 1 && !/^\s+$/.test(tokens[idx + 1])) {
          frag.append(document.createElement("wbr"));
        }
      });
      textNode.parentNode?.replaceChild(frag, textNode);
    }
    root.dataset.cjkFormatted = "1";
  };

  // Middle-dot metadata lines: break only at " · ", never inside a metric phrase
  for (const el of document.querySelectorAll(".proj-proof, .case-scope, .case-context, .intro-aside-top p, .footer-col-focus p:first-of-type")) {
    if ((el.textContent || "").includes("·") && el.children.length === 0) {
      applyMiddleDotChunks(el);
    }
  }

  // All Chinese prose, subtitles, headings, and relational links
  const proseSelector = [
    "main p",
    "main h2",
    "main h3",
    ".hub-desc",
    ".hub-role",
    ".proj-role",
    ".proj-thread",
    ".case-lede",
    ".case-rel-note",
    ".case-rel-other",
    ".case-next-title",
    ".footer p",
    ".qr-modal-caption"
  ].join(", ");

  for (const el of document.querySelectorAll(proseSelector)) {
    applyCjkPhrasing(el);
  }
})();

// Only the page content follows an edge pull. Scroll position, fixed controls,
// dialogs and page colors stay under browser control.
(() => {
  // A transformed main would capture the fixed footer and drag it offscreen.
  // Let the platform handle both edges on the reveal layout.
  if (document.querySelector('.closing [data-reveal]')) return;
  const content = document.querySelectorAll('body > :is(.case-hero, main, .case-next)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = 56; // smaller than the 64px edge extensions in site.css
  let offset = 0;
  let frame = 0;
  let finger = null;
  let wheel = null;

  function paint(value) {
    offset = value;
    for (const element of content) {
      element.style.transform = value ? `translate3d(0,${value}px,0)` : '';
    }
  }

  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
    finger = null;
    wheel = null;
    if (offset) paint(0);
  }

  function atEdge(direction) {
    const end = document.documentElement.scrollHeight - innerHeight;
    return direction > 0 ? scrollY <= 1 : scrollY >= end - 1;
  }

  function disabled() {
    return reduced.matches || document.body.style.overflow === 'hidden';
  }

  // Once released, return monotonically to rest.
  function release() {
    cancelAnimationFrame(frame);
    if (!offset) return;
    const from = offset;
    const start = performance.now();
    function tick(now) {
      const t = Math.max(0, now - start) / 150;
      const remaining = from * (1 - t) ** 3;
      if (t >= 1 || Math.abs(remaining) < .1) {
        paint(0);
        frame = 0;
        return;
      }
      paint(remaining);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  // Coalesce wheel samples into one pull. Render only on animation frames,
  // never start a competing return animation between two wheel samples.
  function followWheel(now) {
    const elapsed = Math.max(0, now - wheel.rendered);
    wheel.rendered = now;
    const target = limit * Math.tanh(wheel.distance / 180);
    paint(offset + (target - offset) * (1 - Math.exp(-elapsed / 16)));
    if (wheel.released || now - wheel.last > 36) {
      wheel.released = true;
      release();
    } else {
      frame = requestAnimationFrame(followWheel);
    }
  }

  window.addEventListener('wheel', event => {
    if (disabled() || event.ctrlKey || finger) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const dy = -event.deltaY * unit;
    if (!dy || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (!atEdge(dy) || dy * offset < 0) {
      cancel();
      return;
    }

    const now = performance.now();
    const magnitude = Math.abs(dy);
    // A deliberate new swipe may follow the last weak momentum samples
    // without a long pause. Only rearm it after the page has settled.
    const freshSwipe = wheel && !frame && magnitude >= Math.max(10, wheel.previous * 3);
    if (!wheel || now - wheel.last > 90 || freshSwipe) {
      if (magnitude < 1) return;
      cancelAnimationFrame(frame);
      wheel = {distance: 0, peak: 0, last: now, rendered: now, released: false};
      frame = requestAnimationFrame(followWheel);
    }
    wheel.last = now;
    wheel.previous = magnitude;
    // Compare against the gesture peak, not the preceding sample: a noisy
    // deceleration tail must not restart the pull after release.
    if (wheel.released) return;
    if (magnitude < wheel.peak * .65) {
      wheel.released = true;
      return;
    }
    wheel.peak = Math.max(wheel.peak, magnitude);
    wheel.distance += dy;
  }, {passive:true});

  window.addEventListener('touchstart', event => {
    cancel();
    if (disabled() || event.touches.length !== 1) return;
    const {clientX,clientY} = event.touches[0];
    finger = {x:clientX, y:clientY, pull:0};
  }, {passive:true});

  window.addEventListener('touchmove', event => {
    if (!finger) return;
    if (disabled() || event.touches.length !== 1) return cancel();
    const {clientX,clientY} = event.touches[0];
    const dy = clientY - finger.y;
    const dx = clientX - finger.x;
    finger.x = clientX;
    finger.y = clientY;
    if (!dy || Math.abs(dx) > Math.abs(dy)) return;
    // A small change of direction while holding a pull should unwind it
    // continuously. Native scrolling away from the edge still cancels it.
    const next = finger.pull + dy;
    if (!atEdge(finger.pull || dy) || next * finger.pull < 0) {
      finger.pull = 0;
      if (offset) paint(0);
      return;
    }
    finger.pull = next;
    paint(limit * Math.tanh(finger.pull / 150));
  }, {passive:true});

  function endTouch() {
    if (!finger) return;
    finger = null;
    release();
  }
  window.addEventListener('touchend', endTouch, {passive:true});
  window.addEventListener('touchcancel', endTouch, {passive:true});
  window.addEventListener('scroll', () => {
    if (offset && !atEdge(offset)) cancel();
  }, {passive:true});
  window.addEventListener('pagehide', cancel);
  reduced.addEventListener('change', cancel);
})();
