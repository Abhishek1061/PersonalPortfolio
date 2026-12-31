const PROFILE_URL = "./data/profile.json";
const GENERATED_PROJECTS_URL = "./data/projects.generated.json";
const ANALYTICS_CONFIG_URL = "./data/analytics-config.json";
const ANALYTICS_EXCLUSION_KEY = "portfolio-exclude-own-visits";
const ANALYTICS_SESSION_KEY = "portfolio-anonymous-session";

const state = {
  profile: null,
  contactEndpoint: null,
  contactFrame: null,
  contactRequestId: null,
  contactTimeout: null,
  contactProgressTimer: null
};

const el = {
  brandName: document.querySelector("#brand-name"),
  name: document.querySelector("#name"),
  headline: document.querySelector("#headline"),
  tagline: document.querySelector("#tagline"),
  location: document.querySelector("#location"),
  emailLink: document.querySelector("#email-link"),
  phoneNumber: document.querySelector("#phone-number"),
  summary: document.querySelector("#summary-text"),
  resumeLink: document.querySelector("#resume-link"),
  githubLink: document.querySelector("#github-link"),
  linkedinLink: document.querySelector("#linkedin-link"),
  leetcodeLink: document.querySelector("#leetcode-link"),
  hackerrankLink: document.querySelector("#hackerrank-link"),
  contactMailLink: document.querySelector("#contact-mail-link"),
  contactLinkedinLink: document.querySelector("#contact-linkedin-link"),
  contactForm: document.querySelector("#contact-form"),
  contactFormStatus: document.querySelector("#contact-form-status"),
  footerName: document.querySelector("#footer-name"),
  footerYear: document.querySelector("#footer-year"),
  themeToggle: document.querySelector("#theme-toggle"),
  nav: document.querySelector("#site-nav"),
  navMenuToggle: document.querySelector("#nav-menu-toggle"),
  copyEmailButton: document.querySelector("#copy-email-button"),
  projectSearch: document.querySelector("#project-search"),
  projectSearchToggle: document.querySelector("#project-search-toggle"),
  projectSearchInput: document.querySelector("#project-search-input"),
  projectSearchClear: document.querySelector("#project-search-clear"),
  projectResults: document.querySelector("#project-results"),
  projectEmpty: document.querySelector("#project-empty"),
  metricsGrid: document.querySelector("#metrics-grid"),
  achievementList: document.querySelector("#achievement-list"),
  timeline: document.querySelector("#experience-timeline"),
  skillsGrid: document.querySelector("#skills-grid"),
  featuredProjects: document.querySelector("#featured-projects"),
  liveProjects: document.querySelector("#live-projects"),
  moreProjectsSection: document.querySelector("#more-projects-section"),
  analyticsNotice: document.querySelector("#analytics-notice"),
  certificationList: document.querySelector("#certification-list"),
  educationList: document.querySelector("#education-list"),
  awardList: document.querySelector("#award-list")
};

document.addEventListener("DOMContentLoaded", init);

function applyTheme(isDark) {
  document.body.classList.toggle("theme-dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = isDark ? "#090b12" : "#f5f1e8";
}

function setupThemeToggle() {
  const savedTheme = localStorage.getItem("portfolio-theme");
  const shouldUseDark = savedTheme !== "light";
  applyTheme(shouldUseDark);

  if (el.themeToggle) {
    updateThemeButtonLabel();
    el.themeToggle.addEventListener("click", () => {
      const isDark = !document.body.classList.contains("theme-dark");
      applyTheme(isDark);
      localStorage.setItem("portfolio-theme", isDark ? "dark" : "light");
      updateThemeButtonLabel();
    });
  }
}

function updateThemeButtonLabel() {
  if (!el.themeToggle) return;

  const isDark = document.body.classList.contains("theme-dark");
  const icon = el.themeToggle.querySelector(".theme-toggle-icon");
  const text = el.themeToggle.querySelector(".theme-toggle-text");
  el.themeToggle.setAttribute("aria-pressed", String(isDark));
  el.themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  if (icon) icon.textContent = isDark ? "☀" : "☾";
  if (text) text.textContent = isDark ? "Light" : "Dark";
}

function setupNavigationMenu() {
  if (!el.nav || !el.navMenuToggle) return;
  const closeMenu = () => {
    el.nav.classList.remove("is-open");
    el.navMenuToggle.setAttribute("aria-expanded", "false");
    el.navMenuToggle.setAttribute("aria-label", "Open navigation menu");
  };

  el.navMenuToggle.addEventListener("click", () => {
    const willOpen = !el.nav.classList.contains("is-open");
    el.nav.classList.toggle("is-open", willOpen);
    el.navMenuToggle.setAttribute("aria-expanded", String(willOpen));
    el.navMenuToggle.setAttribute("aria-label", willOpen ? "Close navigation menu" : "Open navigation menu");
    if (willOpen) {
      const trigger = el.navMenuToggle.getBoundingClientRect();
      const menu = el.nav.getBoundingClientRect();
      const originX = Math.max(16, Math.min(menu.width - 16, trigger.left + trigger.width / 2 - menu.left));
      el.nav.style.setProperty("--menu-origin-x", `${originX}px`);
      el.nav.querySelector("a.active")?.focus({ preventScroll: true });
    }
  });

  el.nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("pointerdown", (event) => {
    if (!el.nav.contains(event.target) && !el.navMenuToggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  window.addEventListener("resize", closeMenu, { passive: true });
}

function setupProjectSearch() {
  if (!el.projectSearch || !el.projectSearchInput || !el.projectSearchToggle) return;
  el.projectSearchToggle.addEventListener("click", () => {
    const isOpen = el.projectSearch.classList.toggle("is-open");
    el.projectSearchToggle.setAttribute("aria-expanded", String(isOpen));
    el.projectSearchInput.tabIndex = isOpen ? 0 : -1;
    if (isOpen) el.projectSearchInput.focus();
  });

  el.projectSearchInput.addEventListener("input", () => {
    if (el.projectSearchClear) el.projectSearchClear.hidden = !el.projectSearchInput.value;
    applyProjectSearch();
  });
  el.projectSearchClear?.addEventListener("click", () => {
    el.projectSearchInput.value = "";
    el.projectSearchClear.hidden = true;
    applyProjectSearch();
    el.projectSearchInput.focus();
  });
  el.projectSearchInput.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (el.projectSearchInput.value) {
      el.projectSearchInput.value = "";
      if (el.projectSearchClear) el.projectSearchClear.hidden = true;
      applyProjectSearch();
    } else {
      el.projectSearch.classList.remove("is-open");
      el.projectSearchToggle.setAttribute("aria-expanded", "false");
      el.projectSearchInput.tabIndex = -1;
      el.projectSearchToggle.focus();
    }
  });
}

function applyProjectSearch() {
  const query = String(el.projectSearchInput?.value ?? "").trim().toLowerCase();
  const cards = [...document.querySelectorAll("#featured-projects .project-card, #live-projects .project-card")];
  let visibleCount = 0;
  cards.forEach((card) => {
    const matches = !query || card.textContent.toLowerCase().includes(query);
    card.hidden = !matches;
    if (matches) visibleCount += 1;
  });

  if (el.projectEmpty) el.projectEmpty.hidden = !query || visibleCount > 0;
  if (el.projectResults) {
    el.projectResults.textContent = query
      ? `${visibleCount} ${visibleCount === 1 ? "project" : "projects"} found for “${el.projectSearchInput.value.trim()}”`
      : cards.length ? `${cards.length} projects · browse by technology` : "Browse selected work";
  }
}

function setupMagneticButtons() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".hero-ctas .btn-primary, .header-contact, .contact-actions .btn-primary").forEach((button) => {
    button.classList.add("magnetic-button");
    button.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.12;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.15;
      button.style.setProperty("--mag-x", `${Math.max(-7, Math.min(7, x))}px`);
      button.style.setProperty("--mag-y", `${Math.max(-6, Math.min(6, y))}px`);
    });
    button.addEventListener("pointerleave", () => {
      button.style.setProperty("--mag-x", "0px");
      button.style.setProperty("--mag-y", "0px");
    });
  });
}

function setupHoldToCopy() {
  const button = el.copyEmailButton;
  if (!button) return;
  const label = button.querySelector(".copy-email-label");
  const status = button.querySelector(".copy-email-status");
  const holdDuration = 850;
  let holdTimer = 0;
  let releaseTimer = 0;
  let completed = false;

  const resetHold = () => {
    button.classList.remove("is-holding");
    window.clearTimeout(holdTimer);
    holdTimer = 0;
    if (!completed && status) status.textContent = "";
  };
  const startHold = (event) => {
    if (event.type === "keydown" && event.repeat) return;
    if (event.type === "pointerdown" && event.pointerType === "mouse" && event.button !== 0) return;
    window.clearTimeout(releaseTimer);
    completed = false;
    button.classList.add("is-holding");
    if (status) status.textContent = "Keep holding to copy your email address.";
    holdTimer = window.setTimeout(async () => {
      completed = true;
      button.classList.remove("is-holding");
      button.classList.add("is-copied");
      const email = el.emailLink?.textContent.trim();
      try {
        if (!email || !navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(email);
        if (label) label.textContent = "Email copied";
        if (status) status.textContent = "Email address copied to clipboard.";
      } catch {
        if (label) label.textContent = "Copy unavailable";
        if (status) status.textContent = "Clipboard access is unavailable. Use the email link above.";
      }
      releaseTimer = window.setTimeout(() => {
        button.classList.remove("is-copied");
        if (label) label.textContent = "Hold to copy email";
        if (status) status.textContent = "";
      }, 2400);
    }, holdDuration);
  };

  button.addEventListener("pointerdown", (event) => {
    startHold(event);
    if (event.pointerType !== "mouse") button.setPointerCapture?.(event.pointerId);
  });
  button.addEventListener("pointerup", resetHold);
  button.addEventListener("pointercancel", resetHold);
  button.addEventListener("pointerleave", (event) => {
    if (event.buttons) resetHold();
  });
  button.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") startHold(event);
  });
  button.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") resetHold();
  });
  button.addEventListener("blur", resetHold);
}

function setupProjectSaving() {
  [el.featuredProjects, el.liveProjects].forEach((grid) => grid?.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-project-save]") : null;
    if (!button) return;
    const key = button.dataset.projectSave;
    const saved = getSavedProjects();
    const isSaved = saved.includes(key);
    const nextSaved = isSaved ? saved.filter((item) => item !== key) : [...saved, key];
    try {
      localStorage.setItem("portfolio-saved-projects", JSON.stringify(nextSaved));
    } catch (error) {
      console.info("Could not save this project in browser storage.", error);
    }
    setSavedButtonState(button, !isSaved);
  }));
}

function getSavedProjects() {
  try {
    const saved = JSON.parse(localStorage.getItem("portfolio-saved-projects") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function setSavedButtonState(button, isSaved) {
  button.setAttribute("aria-pressed", String(isSaved));
  button.setAttribute("aria-label", `${isSaved ? "Remove" : "Save"} ${button.dataset.projectName} ${isSaved ? "from" : "to"} saved projects`);
  button.title = isSaved ? "Remove from saved projects" : "Save project";
  button.classList.toggle("is-saved", isSaved);
}

function renderProjectSaveButton(projectKey, projectName) {
  const key = String(projectKey ?? projectName);
  const isSaved = getSavedProjects().includes(key);
  const safeName = escapeHtml(projectName);
  return `<button class="project-save${isSaved ? " is-saved" : ""}" type="button" data-project-save="${escapeHtml(key)}" data-project-name="${safeName}" aria-pressed="${isSaved}" aria-label="${isSaved ? "Remove" : "Save"} ${safeName} ${isSaved ? "from" : "to"} saved projects" title="${isSaved ? "Remove from saved projects" : "Save project"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 5.5-8.8 11-8.8 11s-8.8-5.5-8.8-11a4.8 4.8 0 0 1 8.8-2.5 4.8 4.8 0 0 1 8.8 2.5Z"></path></svg></button>`;
}

function bindVelocityTilt(root) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.querySelectorAll(".project-card, .skill-card").forEach((card) => {
    if (card.dataset.tiltBound) return;
    card.dataset.tiltBound = "true";
    let previousX = 0;
    let previousY = 0;
    let previousTime = 0;
    card.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      const now = performance.now();
      const elapsed = previousTime ? Math.max(8, now - previousTime) : 16;
      const velocityX = previousTime ? Math.max(-2.6, Math.min(2.6, (event.clientX - previousX) / elapsed)) : 0;
      const velocityY = previousTime ? Math.max(-2.6, Math.min(2.6, (event.clientY - previousY) / elapsed)) : 0;
      const pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      const pointerY = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--tilt-x", `${Math.max(-7, Math.min(7, pointerX * 5 + velocityX * 1.4))}deg`);
      card.style.setProperty("--tilt-y", `${Math.max(-6, Math.min(6, pointerY * -4 - velocityY * 1.1))}deg`);
      previousX = event.clientX;
      previousY = event.clientY;
      previousTime = now;
    });
    card.addEventListener("pointerleave", () => {
      previousTime = 0;
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}

async function init() {
  setFooterYear();
  setupThemeToggle();
  setupRevealObserver();
  setupScrollEffects();
  setupContactForm();
  setupNavigationMenu();
  setupProjectSearch();
  setupMagneticButtons();
  setupHoldToCopy();
  setupProjectSaving();


  try {
    const profile = await fetchJson(PROFILE_URL);
    state.profile = profile;
    renderProfile(profile);
    renderBaseMetrics(profile);
    renderAchievements(profile.achievements);
    renderExperience(profile.experience);
    renderSkills(profile.skills);
    renderFeaturedProjects(profile.projects);
    renderCertifications(profile.certifications);
    renderAwards(profile.awards ?? []);
    renderEducation(profile.education);
  } catch (error) {
    console.error("Profile data error:", error);
    return;
  }

  await loadSelectedProjects();
  await initializeAnonymousAnalytics();
}

async function loadSelectedProjects() {
  try {
    const projectData = await fetchJson(GENERATED_PROJECTS_URL);
    renderSelectedGithubProjects(projectData.projects ?? []);
  } catch (error) {
    console.error("Generated projects error:", error);
    el.moreProjectsSection.hidden = true;
  }
}

async function initializeAnonymousAnalytics() {
  rememberOwnerExclusionChoice();

  try {
    const config = await fetchJson(ANALYTICS_CONFIG_URL);
    const endpoint = String(config.endpoint ?? "").trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/.test(endpoint)) return;

    state.contactEndpoint = endpoint;
    el.analyticsNotice.hidden = false;
    if (isOwnerExcludedFromAnalytics()) return;
    submitAnonymousVisit(endpoint);
  } catch (error) {
    console.info("Anonymous analytics is not configured yet.");
  }
}

function setupContactForm() {
  if (!el.contactForm) return;
  el.contactForm.addEventListener("submit", handleContactSubmit);
  window.addEventListener("message", handleContactResponse);
}

async function handleContactSubmit(event) {
  event.preventDefault();
  if (!el.contactForm.reportValidity() || state.contactRequestId || el.contactForm.querySelector('button[type="submit"]')?.disabled) return;

  setContactFormBusy(true, "Sending your message…");

  try {
    const endpoint = state.contactEndpoint || await getContactEndpoint();
    if (!endpoint) throw new Error("Contact form endpoint is unavailable.");

    const requestIdField = el.contactForm.querySelector('[name="request_id"]');
    const requestId = requestIdField.value || (typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2).padEnd(16, "0")}`);
    state.contactRequestId = requestId;
    requestIdField.value = requestId;

    if (!state.contactFrame) {
      state.contactFrame = document.createElement("iframe");
      state.contactFrame.name = "portfolio-contact-response";
      state.contactFrame.title = "Contact form response";
      state.contactFrame.hidden = true;
      document.body.append(state.contactFrame);
    }

    el.contactForm.method = "POST";
    el.contactForm.action = endpoint;
    el.contactForm.target = state.contactFrame.name;
    state.contactTimeout = window.setTimeout(() => {
      finishContactRequest(false, "Could not confirm delivery. Please try again or use the email link below.");
    }, 12000);
    el.contactForm.submit();
  } catch (error) {
    console.error("Contact form error:", error);
    finishContactRequest(false, "Could not send your message. Please try again or use the email link below.");
  }
}

async function getContactEndpoint() {
  const config = await fetchJson(ANALYTICS_CONFIG_URL);
  const endpoint = String(config.endpoint ?? "").trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/.test(endpoint)) {
    throw new Error("The configured Apps Script endpoint is not valid.");
  }
  state.contactEndpoint = endpoint;
  return endpoint;
}

function handleContactResponse(event) {
  const isGoogleResponseOrigin = event.origin === "https://script.google.com" ||
    /^https:\/\/(?:[a-z0-9-]+\.)*googleusercontent\.com$/i.test(event.origin);
  if (!isGoogleResponseOrigin || !state.contactRequestId) return;
  const response = event.data;
  if (!response || response.type !== "portfolio-contact-response" || response.requestId !== state.contactRequestId) return;

  if (response.status === "recorded" || response.status === "duplicate") {
    el.contactForm.reset();
    finishContactRequest(true, "Thanks — your message was sent. I’ll be in touch.");
    return;
  }

  finishContactRequest(false, "Could not send your message. Please try again or use the email link below.");
}

function setContactFormBusy(isBusy, message = "") {
  if (!el.contactForm) return;
  const submitButton = el.contactForm.querySelector('button[type="submit"]');
  if (el.contactFormStatus && isBusy) {
    el.contactFormStatus.classList.remove("is-success", "is-error");
  }
  if (submitButton) {
    submitButton.disabled = isBusy;
    submitButton.setAttribute("aria-busy", String(isBusy));
    submitButton.classList.toggle("is-submitting", isBusy);
    if (isBusy) {
      window.clearInterval(state.contactProgressTimer);
      submitButton.style.setProperty("--submit-progress", "4%");
      state.contactProgressTimer = window.setInterval(() => {
        const current = Number.parseFloat(submitButton.style.getPropertyValue("--submit-progress")) || 4;
        submitButton.style.setProperty("--submit-progress", `${Math.min(91, current + 5)}%`);
      }, 500);
    } else {
      window.clearInterval(state.contactProgressTimer);
      state.contactProgressTimer = null;
      if (!submitButton.classList.contains("is-complete")) submitButton.style.setProperty("--submit-progress", "0%");
    }
    submitButton.firstChild.textContent = isBusy ? "Sending… " : "Send message ";
  }
  if (el.contactFormStatus) el.contactFormStatus.textContent = message;
}

function finishContactRequest(success, message) {
  if (state.contactTimeout) window.clearTimeout(state.contactTimeout);
  state.contactTimeout = null;
  state.contactRequestId = null;
  const submitButton = el.contactForm?.querySelector('button[type="submit"]');
  if (success && submitButton) {
    submitButton.classList.add("is-complete");
    submitButton.style.setProperty("--submit-progress", "100%");
  }
  setContactFormBusy(false, message);
  if (submitButton) window.setTimeout(() => {
    submitButton.classList.remove("is-complete");
    submitButton.style.setProperty("--submit-progress", "0%");
  }, success ? 700 : 0);
  if (el.contactFormStatus) {
    el.contactFormStatus.classList.toggle("is-success", success);
    el.contactFormStatus.classList.toggle("is-error", !success);
  }
}

function rememberOwnerExclusionChoice() {
  const url = new URL(window.location.href);
  const excludeVisits = url.searchParams.get("excludeVisits") === "1";
  const includeVisits = url.searchParams.get("includeVisits") === "1";
  if (!excludeVisits && !includeVisits) return;

  try {
    if (excludeVisits) {
      localStorage.setItem(ANALYTICS_EXCLUSION_KEY, "true");
    } else {
      localStorage.removeItem(ANALYTICS_EXCLUSION_KEY);
    }
  } catch (error) {
    console.info("Could not save the local analytics preference.");
  }

  url.searchParams.delete("excludeVisits");
  url.searchParams.delete("includeVisits");
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

function isOwnerExcludedFromAnalytics() {
  try {
    return localStorage.getItem(ANALYTICS_EXCLUSION_KEY) === "true";
  } catch (error) {
    return false;
  }
}

function getAnonymousSessionId() {
  try {
    let sessionId = sessionStorage.getItem(ANALYTICS_SESSION_KEY);
    if (!sessionId) {
      sessionId = typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
      sessionStorage.setItem(ANALYTICS_SESSION_KEY, sessionId);
    }
    return sessionId;
  } catch (error) {
    return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
  }
}

function submitAnonymousVisit(endpoint) {
  let referrer = "direct";
  if (document.referrer) {
    try {
      referrer = new URL(document.referrer).hostname;
    } catch (error) {
      referrer = "external";
    }
  }

  const viewportWidth = window.innerWidth;
  const device = viewportWidth <= 720 ? "mobile" : viewportWidth <= 1024 ? "tablet" : "desktop";
  const frameName = "portfolio-analytics-frame";
  let frame = document.querySelector(`iframe[name="${frameName}"]`);
  if (!frame) {
    frame = document.createElement("iframe");
    frame.name = frameName;
    frame.title = "Anonymous visit logger";
    frame.hidden = true;
    document.body.append(frame);
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = endpoint;
  form.target = frameName;
  form.hidden = true;

  const fields = {
    visit_id: getAnonymousSessionId(),
    page: window.location.pathname || "/",
    referrer,
    device
  };
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  });

  document.body.append(form);
  form.submit();
  form.remove();
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  return response.json();
}

function renderProfile(profile) {
  document.title = `${profile.name} | Software Engineer`;
  el.brandName.textContent = profile.name.split(" ")[0];
  el.name.textContent = profile.name;
  el.headline.textContent = profile.headline;
  el.tagline.textContent = profile.tagline;
  el.location.textContent = profile.location;
  el.phoneNumber.textContent = profile.phone;
  el.summary.textContent = profile.summary;
  el.footerName.textContent = profile.name;

  el.emailLink.textContent = profile.email;
  el.emailLink.href = `mailto:${profile.email}`;
  el.resumeLink.href = profile.resumeFile;
  el.resumeLink.setAttribute("download", "");

  el.githubLink.href = profile.social.github;
  el.linkedinLink.href = profile.social.linkedin;
  el.leetcodeLink.href = profile.social.leetcode;
  el.hackerrankLink.href = profile.social.hackerrank;

  const gmailSubject = encodeURIComponent(`Opportunity for ${profile.name}`);
  const gmailTo = encodeURIComponent(profile.email);
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${gmailTo}&su=${gmailSubject}`;

  el.contactMailLink.href = gmailUrl;
  el.contactMailLink.target = "_blank";
  el.contactMailLink.rel = "noopener noreferrer";
  el.contactLinkedinLink.href = profile.social.linkedin;
}

function renderBaseMetrics(profile) {
  const firstRole = profile.experience[0];
  const years = yearsSince(firstRole.startDate);

  const cards = [
    {
      value: `${years}+`,
      label: "Years as a Software Engineer",
      detail: "Joined LTM as a Graduate Engineer in June 2024, then moved into Software Engineering."
    },
    {
      value: "21",
      label: "Application Components",
      detail: "Own upgrades and maintenance across 21 Corporate Actions components."
    },
    {
      value: "25%",
      label: "UI Performance Improvement",
      detail: "Angular migration improved Corporate Actions UI performance by 25%, without production regressions."
    },
    {
      value: "4,400+",
      label: "Deprecated Lines Removed",
      detail: "Refactored 25+ Java classes and removed 4,400+ deprecated lines safely."
    },
    {
      value: "20+",
      label: "Components Secured",
      detail: "Resolved security findings across 20+ components with Snyk, Checkmarx, and CVM."
    }
  ];

  el.metricsGrid.innerHTML = cards
    .map(
      (card, index) => `
        <details class="metric-card panel" style="--card-index:${index}">
          <summary class="metric-summary">
            <span class="metric-face-front">
              <span class="metric-value">${escapeHtml(card.value)}</span>
              <span class="metric-label">${escapeHtml(card.label)}</span>
              <span class="metric-expand" aria-hidden="true">+</span>
            </span>
          </summary>
          <div class="metric-detail">
            <div class="metric-detail-head">
              <span class="metric-detail-kicker">WHY IT MATTERS</span>
              <button class="metric-close" type="button" aria-label="Close ${escapeHtml(card.label)} significance">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <p class="metric-back-content">${escapeHtml(card.detail)}</p>
          </div>
        </details>
      `
    )
    .join("");

  el.metricsGrid.querySelectorAll(".metric-close").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".metric-card");
      const summary = card?.querySelector(".metric-summary");
      if (!card || !summary) return;
      card.open = false;
      summary.focus({ preventScroll: true });
    });
  });

  el.metricsGrid.querySelectorAll(".metric-card").forEach((card) => {
    card.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch" && card.open) card.open = false;
    });
    card.addEventListener("focusout", (event) => {
      if (card.open && !card.contains(event.relatedTarget)) card.open = false;
    });
  });
}

function renderAchievements(achievements) {
  el.achievementList.innerHTML = achievements
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
}

function renderExperience(experienceList) {
  el.timeline.innerHTML = experienceList
    .map((job) => {
      const bullets = job.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
      const dateLabel = job.period || `${formatDate(job.startDate)} - ${job.endDate}`;
      return `
        <article class="timeline-item panel">
          <span class="timeline-node" aria-hidden="true"></span>
          <div class="timeline-head">
            <p class="timeline-role">${escapeHtml(job.title)} | ${escapeHtml(job.company)}</p>
            <span class="timeline-meta">${escapeHtml(dateLabel)}</span>
          </div>
          ${job.duration ? `<p class="timeline-duration">${escapeHtml(job.duration)}</p>` : ""}
          <p class="timeline-meta">${escapeHtml(job.domain)}</p>
          <ul class="list">${bullets}</ul>
        </article>
      `;
    })
    .join("");
}

function renderSkills(skills) {
  const entries = Object.entries(skills);
  el.skillsGrid.innerHTML = entries
    .map(([category, values]) => {
      const chips = values.map((skill) => {
        const label = escapeHtml(skill);
        const mark = skillMark(skill);
        const icon = skillIcon(skill);
        return `
          <span class="skill-logo" role="img" tabindex="0" aria-label="${label}">
            ${icon ? `<img class="skill-logo-image" src="assets/tech/${icon}.svg" alt="" loading="lazy" decoding="async" />` : `<span class="skill-logo-mark" aria-hidden="true">${escapeHtml(mark)}</span>`}
            <span class="skill-logo-name">${label}</span>
          </span>`;
      }).join("");
      return `
        <article class="skill-card panel">
          <h3>${escapeHtml(category)}</h3>
          <div class="skill-logo-grid">${chips}</div>
        </article>
      `;
    })
    .join("");
  bindVelocityTilt(el.skillsGrid);
}

function renderFeaturedProjects(projects) {
  el.featuredProjects.innerHTML = projects
    .map((project) => {
      const tags = project.tech.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join("");
      const projectType = project.category || (project.name.includes("Analytics")
        ? "Data & Streaming"
        : project.name.includes("Bank")
          ? "FinTech"
          : project.name.includes("Event")
            ? "Business Workflow"
            : "Full-Stack");
      const image = project.image || getProjectArtwork(project.name);
      const imageAlt = project.imageAlt || `Illustration for ${project.name}`;

      return `
        <article class="project-card panel premium-card">
          <img class="project-image" src="${escapeHtml(image)}" alt="${escapeHtml(imageAlt)}" loading="lazy" decoding="async" />
          <div class="project-head">
            <span class="project-type">${escapeHtml(projectType)}</span>
            <a class="project-link" href="${escapeHtml(project.repo)}" target="_blank" rel="noopener noreferrer">Open project ↗</a>
          </div>
          <h3>${escapeHtml(project.name)}</h3>
          <p class="project-description">${escapeHtml(project.description)}</p>
          <div class="chip-list">${tags}</div>
          <div class="project-meta">
            <span>${escapeHtml(project.period)}</span>
            <span class="impact-pill">Featured</span>
            ${renderProjectSaveButton(project.repo, project.name)}
          </div>
        </article>
      `;
    })
    .join("");
  el.featuredProjects.setAttribute("aria-busy", "false");
  bindVelocityTilt(el.featuredProjects);
  applyProjectSearch();
}

function getProjectArtwork(projectName) {
  const name = String(projectName ?? "").toLowerCase();
  if (name.includes("event")) return "assets/projects/event-management.svg";
  if (name.includes("bank")) return "assets/projects/digital-banking.svg";
  if (name.includes("analytics") || name.includes("stream")) return "assets/projects/customer-analytics.svg";
  if (name.includes("commerce") || name.includes("architecture") || name.includes("microservice")) {
    return "assets/projects/commerce-architecture.svg";
  }
  return "assets/projects/project-cover.svg";
}

function renderSelectedGithubProjects(projects) {
  if (!Array.isArray(projects) || projects.length === 0) {
    el.moreProjectsSection.hidden = true;
    el.liveProjects.setAttribute("aria-busy", "false");
    applyProjectSearch();
    return;
  }

  el.moreProjectsSection.hidden = false;

  el.liveProjects.innerHTML = projects
    .map((project) => {
      const technologies = Array.isArray(project.technologies) ? project.technologies : [];
      const tags = technologies.map((technology) => `<span class="chip">${escapeHtml(technology)}</span>`).join("");
      const image = project.image || getProjectArtwork(project.name);
      const imageAlt = project.imageAlt || `Illustration for ${project.name}`;
      const demoLink = project.homepage
        ? `<a class="project-link" href="${escapeHtml(project.homepage)}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>`
        : "";

      return `
        <article class="project-card panel premium-card">
          <img class="project-image" src="${escapeHtml(image)}" alt="${escapeHtml(imageAlt)}" loading="lazy" decoding="async" />
          <div class="project-head">
            <span class="project-type">Project</span>
            <div class="project-links">
              ${demoLink}
              <a class="project-link" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">Repository ↗</a>
            </div>
          </div>
          <h3>${escapeHtml(project.name)}</h3>
          <p class="project-description">${escapeHtml(project.description)}</p>
          ${tags ? `<div class="chip-list">${tags}</div>` : ""}
          <div class="project-meta">
            <span>${escapeHtml(project.language || "Mixed")}</span>
            <span class="impact-pill">GitHub</span>
            ${renderProjectSaveButton(project.url, project.name)}
          </div>
        </article>
      `;
    })
    .join("");
  el.liveProjects.setAttribute("aria-busy", "false");
  bindVelocityTilt(el.liveProjects);
  applyProjectSearch();
}

function renderCertifications(certifications) {
  el.certificationList.innerHTML = certifications
    .map((cert, index) => `
      <li class="credential-entry">
        <span class="credential-badge credential-badge--${index % 2 ? "teal" : "gold"}" aria-hidden="true"><span>${index === 0 ? "JAVA" : "DEV"}</span></span>
        <span><strong>${escapeHtml(cert.title)}</strong><span class="credential-detail">${escapeHtml(cert.issuer)} · ${escapeHtml(cert.date)}</span></span>
      </li>`)
    .join("");
}

function renderAwards(awards) {
  el.awardList.innerHTML = awards
    .map((award) => `
      <li class="credential-entry">
        <span class="award-badge" aria-hidden="true"><span>★</span></span>
        <span><strong>${escapeHtml(award.title)}</strong><span class="credential-detail">${escapeHtml(award.issuer)} · ${escapeHtml(award.date)}</span></span>
      </li>`)
    .join("");
}

function renderEducation(educationList) {
  el.educationList.innerHTML = educationList
    .map(
      (item, index) => `
        <li class="education-entry">
          <span class="education-node" aria-hidden="true">0${index + 1}</span>
          <span><strong>${escapeHtml(item.school)}</strong><span class="credential-detail">${escapeHtml(item.degree)}</span><span class="credential-detail">${escapeHtml(item.score)} · ${escapeHtml(item.period)}</span></span>
        </li>`
    )
    .join("");
}

function skillMark(skill) {
  const normalized = String(skill).toLowerCase();
  const marks = {
    "spring mvc": "MVC",
    "spring security": "SEC",
    "spring data jpa": "JPA",
    "rest apis": "REST",
    microservices: "MS",
    "event-driven architecture": "EDA",
    jwt: "JWT",
    sql: "SQL",
    "urbancode": "UC",
    harness: "HRN",
    "appdynamics": "AD",
    autosys: "AS",
    "cvm remediation": "CVM",
    snyk: "SN",
    checkmarx: "CX",
    "github copilot": "CP",
    claude: "AI",
    "agile / scrum": "AG"
  };
  if (marks[normalized]) return marks[normalized];
  return String(skill).replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "TECH";
}

function skillIcon(skill) {
  const name = String(skill).toLowerCase();
  const icons = {
    "java 11 / 17 / 21": "java",
    python: "python",
    javascript: "javascript",
    typescript: "typescript",
    "spring boot 3 / 4": "spring",
    hibernate: "hibernate",
    angular: "angular",
    html5: "html5",
    css3: "css3",
    bootstrap: "bootstrap",
    mysql: "mysql",
    "apache kafka": "kafka",
    docker: "docker",
    kubernetes: "kubernetes",
    jenkins: "jenkins",
    "elk stack": "elasticsearch",
    sonarqube: "sonarqube",
    junit: "junit",
    postman: "postman",
    git: "git",
    github: "github",
    bitbucket: "bitbucket",
    maven: "maven",
    bash: "bash",
    jira: "jira",
    confluence: "confluence"
  };
  return icons[name] ?? "";
}

function setupRevealObserver() {
  const revealDirections = ["reveal--left", "reveal--right", "", "reveal--right", "reveal--left", ""];
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15
    }
  );

  document.querySelectorAll(".reveal").forEach((node, index) => {
    const direction = revealDirections[index % revealDirections.length];
    if (direction) node.classList.add(direction);
    node.style.transitionDelay = `${(index % 3) * 75}ms`;
    observer.observe(node);
  });

  const navLinks = document.querySelectorAll(".site-nav a");
  const sectionTargets = document.querySelectorAll("main section[id]");

  const setActiveNavLink = (id) => {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", isActive);
      if (isActive && el.nav) {
        el.nav.style.setProperty("--pill-left", `${link.offsetLeft}px`);
        el.nav.style.setProperty("--pill-width", `${link.offsetWidth}px`);
      }
    });
  };

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href")?.replace("#", "");
      if (targetId) {
        setActiveNavLink(targetId);
      }
    });
  });

  const updateActiveNavOnScroll = () => {
    let activeId = "about";
    const viewTop = window.innerHeight * 0.28;

    sectionTargets.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= viewTop && rect.bottom >= viewTop) {
        activeId = section.getAttribute("id");
      }
    });

    setActiveNavLink(activeId);
  };

  updateActiveNavOnScroll();
  window.addEventListener("scroll", updateActiveNavOnScroll, { passive: true });
  window.addEventListener("resize", updateActiveNavOnScroll, { passive: true });
}

function setupScrollEffects() {
  const header = document.querySelector(".site-header");
  const profileCard = document.querySelector(".hero-side");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let framePending = false;

  const updateScrollState = () => {
    framePending = false;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
    document.documentElement.style.setProperty("--scroll-progress", `${progress}%`);
    const sceneShift = motionPreference.matches ? 0 : window.scrollY * -0.09;
    const energyTurn = motionPreference.matches ? 0 : progress * 0.24;
    document.documentElement.style.setProperty("--scene-shift", `${sceneShift}px`);
    document.documentElement.style.setProperty("--energy-turn", `${energyTurn}deg`);
    header?.classList.toggle("is-scrolled", window.scrollY > 18);
  };

  const requestScrollUpdate = () => {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateScrollState);
  };

  requestScrollUpdate();
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });

  if (!profileCard || motionPreference.matches) return;

  profileCard.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const bounds = profileCard.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    profileCard.style.setProperty("--tilt-x", `${horizontal * 2.6}deg`);
    profileCard.style.setProperty("--tilt-y", `${vertical * -2.1}deg`);
  });

  profileCard.addEventListener("pointerleave", () => {
    profileCard.style.setProperty("--tilt-x", "0deg");
    profileCard.style.setProperty("--tilt-y", "0deg");
  });
}

function setFooterYear() {
  el.footerYear.textContent = String(new Date().getFullYear());
}

function yearsSince(startDate) {
  const start = new Date(startDate);
  const now = new Date();
  const months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  return Math.max(0, Math.floor(months / 12));
}

function formatDate(rawDate) {
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    return rawDate;
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short"
  }).format(date);
}

function escapeHtml(input) {
  const safeText = String(input ?? "");

  return safeText
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
