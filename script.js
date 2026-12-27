const PROFILE_URL = "./data/profile.json";
const GENERATED_PROJECTS_URL = "./data/projects.generated.json";
const ANALYTICS_CONFIG_URL = "./data/analytics-config.json";
const ANALYTICS_EXCLUSION_KEY = "portfolio-exclude-own-visits";
const ANALYTICS_SESSION_KEY = "portfolio-anonymous-session";

const state = {
  profile: null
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
  footerName: document.querySelector("#footer-name"),
  footerYear: document.querySelector("#footer-year"),
  themeToggle: document.querySelector("#theme-toggle"),
  metricsGrid: document.querySelector("#metrics-grid"),
  achievementList: document.querySelector("#achievement-list"),
  timeline: document.querySelector("#experience-timeline"),
  skillsGrid: document.querySelector("#skills-grid"),
  featuredProjects: document.querySelector("#featured-projects"),
  liveProjects: document.querySelector("#live-projects"),
  moreProjectsSection: document.querySelector("#more-projects-section"),
  analyticsNotice: document.querySelector("#analytics-notice"),
  certificationList: document.querySelector("#certification-list"),
  educationList: document.querySelector("#education-list")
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
  if (icon) icon.textContent = isDark ? "☀" : "☾";
  if (text) text.textContent = isDark ? "Light" : "Dark";
}

async function init() {
  setFooterYear();
  setupThemeToggle();
  setupRevealObserver();
  setupScrollEffects();


  try {
    const profile = await fetchJson(PROFILE_URL);
    state.profile = profile;
    renderProfile(profile);
    renderBaseMetrics(profile);
    renderAchievements(profile.achievements);
    renderExperience(profile.experience);
    renderSkills(profile.skills);
    renderFeaturedProjects(profile.projects);
    renderCertifications(profile.certifications, profile.awards ?? []);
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
    if (!endpoint.startsWith("https://script.google.com/macros/s/")) return;

    el.analyticsNotice.hidden = false;
    if (isOwnerExcludedFromAnalytics()) return;
    submitAnonymousVisit(endpoint);
  } catch (error) {
    console.info("Anonymous analytics is not configured yet.");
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
    { value: `${years}+`, label: "Years Experience" },
    { value: "21", label: "Application Components" },
    { value: "25%", label: "UI Performance Improvement" },
    { value: "2,400+", label: "Deprecated Lines Removed" }
  ];

  el.metricsGrid.innerHTML = cards
    .map(
      (card) => `
        <article class="metric-card panel">
          <span class="metric-value">${card.value}</span>
          <span class="metric-label">${card.label}</span>
        </article>
      `
    )
    .join("");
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
      const dateLabel = `${formatDate(job.startDate)} - ${job.endDate}`;
      return `
        <article class="timeline-item panel">
          <div class="timeline-head">
            <p class="timeline-role">${escapeHtml(job.title)} | ${escapeHtml(job.company)}</p>
            <span class="timeline-meta">${escapeHtml(dateLabel)}</span>
          </div>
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
      const chips = values.map((skill) => `<span class="chip">${escapeHtml(skill)}</span>`).join("");
      return `
        <article class="skill-card panel">
          <h3>${escapeHtml(category)}</h3>
          <div class="chip-list">${chips}</div>
        </article>
      `;
    })
    .join("");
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
          </div>
        </article>
      `;
    })
    .join("");
}

function getProjectArtwork(projectName) {
  const name = String(projectName ?? "").toLowerCase();
  if (name.includes("event")) return "assets/projects/event-venue.jpg";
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
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCertifications(certifications, awards = []) {
  el.certificationList.innerHTML = [...certifications, ...awards]
    .map((cert) => `<li><strong>${escapeHtml(cert.title)}</strong> - ${escapeHtml(cert.issuer)} (${escapeHtml(cert.date)})</li>`)
    .join("");
}

function renderEducation(educationList) {
  el.educationList.innerHTML = educationList
    .map(
      (item) =>
        `<li><strong>${escapeHtml(item.school)}</strong><br>${escapeHtml(item.degree)}<br>${escapeHtml(item.score)}<br>${escapeHtml(item.period)}</li>`
    )
    .join("");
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
