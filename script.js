const PROFILE_URL = "./data/profile.json";
const GENERATED_PROJECTS_URL = "./data/projects.generated.json";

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
  avatar: document.querySelector("#profile-avatar"),
  footerName: document.querySelector("#footer-name"),
  footerYear: document.querySelector("#footer-year"),
  themeToggle: document.querySelector("#theme-toggle"),
  metricsGrid: document.querySelector("#metrics-grid"),
  achievementList: document.querySelector("#achievement-list"),
  timeline: document.querySelector("#experience-timeline"),
  skillsGrid: document.querySelector("#skills-grid"),
  featuredProjects: document.querySelector("#featured-projects"),
  liveProjects: document.querySelector("#live-projects"),
  repoStatus: document.querySelector("#repo-status"),
  certificationList: document.querySelector("#certification-list"),
  educationList: document.querySelector("#education-list")
};

document.addEventListener("DOMContentLoaded", init);

function applyTheme(isDark) {
  document.body.classList.toggle("theme-dark", isDark);
  document.documentElement.style.backgroundColor = isDark ? "#0b0f14" : "";
  document.body.style.background = isDark
    ? "linear-gradient(180deg, #0b0f14 0%, #111821 100%)"
    : "";
  document.body.style.color = isDark ? "#f2f7ff" : "";
  document.body.style.setProperty("--bg", isDark ? "#0b0f14" : "#f6f9fc");
  document.body.style.setProperty("--surface", isDark ? "#121821" : "#ffffff");
  document.body.style.setProperty("--surface-soft", isDark ? "#171f2a" : "#f1f6fb");
  document.body.style.setProperty("--text-strong", isDark ? "#f2f7ff" : "#10233f");
  document.body.style.setProperty("--text", isDark ? "#dfe9f5" : "#29405f");
  document.body.style.setProperty("--muted", isDark ? "#a7b4c4" : "#6e7f99");
  document.body.style.setProperty("--primary", isDark ? "#7ecbff" : "#0b8fd9");
  document.body.style.setProperty("--accent", isDark ? "#ffb46d" : "#f97316");
  document.body.style.setProperty("--line", isDark ? "rgba(255,255,255,0.08)" : "#d8e4f0");
}

function setupThemeToggle() {
  const savedTheme = localStorage.getItem("portfolio-theme");
  const shouldUseDark = savedTheme === "dark";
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

  if (icon) icon.textContent = isDark ? "☀️" : "🌙";
  if (text) text.textContent = isDark ? "Light" : "Dark";
}

async function init() {
  setFooterYear();
  setupThemeToggle();
  setupRevealObserver();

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
    el.repoStatus.textContent =
      "Could not load local profile data. Please check data/profile.json.";
    return;
  }

  await loadSelectedProjects();
}

async function loadSelectedProjects() {
  try {
    const projectData = await fetchJson(GENERATED_PROJECTS_URL);
    renderSelectedGithubProjects(projectData.projects ?? []);

    if (projectData.lastScannedAt) {
      const scannedDate = formatDate(projectData.lastScannedAt);
      const selectedCount = projectData.selectedRepositoryCount ?? projectData.projects?.length ?? 0;
      el.repoStatus.textContent = `Last project scan: ${scannedDate}. ${selectedCount} GitHub project${selectedCount === 1 ? "" : "s"} selected.`;
    } else {
      el.repoStatus.textContent = "The first AI project scan will appear here after the GitHub Actions workflow runs.";
    }
  } catch (error) {
    console.error("Generated projects error:", error);
    el.repoStatus.textContent =
      "Selected GitHub projects are temporarily unavailable. Highlighted projects are still shown above.";
  }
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
      const projectType = project.name.includes("Analytics")
        ? "Data & Streaming"
        : project.name.includes("Bank")
          ? "FinTech"
          : project.name.includes("Event")
            ? "Business Workflow"
            : "Full-Stack";

      return `
        <article class="project-card panel premium-card">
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

function renderSelectedGithubProjects(projects) {
  if (!Array.isArray(projects) || projects.length === 0) {
    el.liveProjects.innerHTML = `
      <article class="project-empty panel">
        <h3>No additional repositories selected yet</h3>
        <p>A focused selection will appear here after the first successful project scan.</p>
      </article>
    `;
    return;
  }

  el.liveProjects.innerHTML = projects
    .map((project) => {
      const technologies = Array.isArray(project.technologies) ? project.technologies : [];
      const tags = technologies.map((technology) => `<span class="chip">${escapeHtml(technology)}</span>`).join("");
      const updated = project.updatedAt ? formatDate(project.updatedAt) : "Recently updated";
      const demoLink = project.homepage
        ? `<a class="project-link" href="${escapeHtml(project.homepage)}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>`
        : "";

      return `
        <article class="project-card panel premium-card">
          <div class="project-head">
            <span class="project-type">AI-selected</span>
            <div class="project-links">
              ${demoLink}
              <a class="project-link" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">Repository ↗</a>
            </div>
          </div>
          <h3>${escapeHtml(project.name)}</h3>
          <p class="project-description">${escapeHtml(project.description)}</p>
          ${tags ? `<div class="chip-list">${tags}</div>` : ""}
          <div class="project-meta">
            <span>${escapeHtml(project.language || "Mixed")} · Updated ${escapeHtml(updated)}</span>
            <span class="impact-pill">Portfolio fit</span>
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
    node.style.transitionDelay = `${index * 70}ms`;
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
