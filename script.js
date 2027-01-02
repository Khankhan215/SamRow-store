import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  increment,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

/* Existing public Firebase web configuration — preserved for compatibility. */
const firebaseConfig = {
  apiKey: "AIzaSyD5Y7R6b4G9a7I_l42coVAOWIuLrp1thxM",
  authDomain: "samrow-store.firebaseapp.com",
  projectId: "samrow-store",
  storageBucket: "samrow-store.firebasestorage.app",
  messagingSenderId: "1002276806455",
  appId: "1:1002276806455:web:5f0eadd2b86164f10c44b2"
};

const ADMIN_UID = "9M5mFxdHaQY0k3TIeRqbXewqdvj1";
const CONTACT_EMAIL = "rowaimahmad1@gmail.com";

let db = null;
let auth = null;
let firebaseInitError = null;
try {
  const firebaseApp = initializeApp(firebaseConfig);
  db = getFirestore(firebaseApp);
  auth = getAuth(firebaseApp);
} catch (error) {
  firebaseInitError = error;
  console.error("Firebase initialization failed:", error);
}

const $ = id => document.getElementById(id);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

const ICONS = {
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
  details: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  tag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 13 13 20l-9-9V4h7l9 9z"/><circle cx="8.5" cy="8.5" r="1"/></svg>',
  external: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></svg>'
};

const els = {
  menuBtn: $("menuBtn"),
  menuPanel: $("menuPanel"),
  menuShade: $("menuShade"),
  desktopOwnerBtn: $("desktopOwnerBtn"),
  desktopLogoutBtn: $("desktopLogoutBtn"),
  dashboardLogoutBtn: $("dashboardLogoutBtn"),
  desktopThemeBtn: $("desktopThemeBtn"),
  refreshBtn: $("refreshBtn"),
  ownerPage: $("ownerPage"),
  adminPanel: $("adminPanel"),
  loginPanel: $("loginPanel"),
  loginForm: $("loginForm"),
  loginEmail: $("loginEmail"),
  loginPassword: $("loginPassword"),
  loginMessage: $("loginMessage"),
  ownerTotalApps: $("ownerTotalApps"),
  ownerTotalDownloads: $("ownerTotalDownloads"),
  ownerCategories: $("ownerCategories"),
  ownerList: $("ownerList"),
  ownerListCount: $("ownerListCount"),
  appForm: $("appForm"),
  appName: $("appName"),
  appVersion: $("appVersion"),
  appSize: $("appSize"),
  appCategory: $("appCategory"),
  appDescription: $("appDescription"),
  appLink: $("appLink"),
  appIconUrl: $("appIconUrl"),
  iconPreview: $("iconPreview"),
  iconPreviewText: $("iconPreviewText"),
  appScreenshotsUrls: $("appScreenshotsUrls"),
  screenshotPreview: $("screenshotPreview"),
  saveBtn: $("saveBtn"),
  cancelEdit: $("cancelEdit"),
  formTitle: $("formTitle"),
  formMessage: $("formMessage"),
  searchInput: $("searchInput"),
  clearSearchBtn: $("clearSearchBtn"),
  sortSelect: $("sortSelect"),
  categoryBar: $("categoryBar"),
  appCount: $("appCount"),
  appList: $("appList"),
  totalApps: $("totalApps"),
  totalDownloads: $("totalDownloads"),
  totalCategories: $("totalCategories"),
  loadingState: $("loadingState"),
  errorState: $("errorState"),
  errorMessage: $("errorMessage"),
  retryBtn: $("retryBtn"),
  emptyState: $("emptyState"),
  emptyStateTitle: $("emptyStateTitle"),
  emptyStateMessage: $("emptyStateMessage"),
  resetFiltersBtn: $("resetFiltersBtn"),
  detailsPage: $("detailsPage"),
  detailsContent: $("detailsContent"),
  backToApps: $("backToApps"),
  toast: $("toast"),
  scrollProgress: $("scrollProgress"),
  copyEmailBtn: $("copyEmailBtn"),
  discoverBtn: $("discoverBtn"),
  exploreBtn: $("exploreBtn")
};

let allApps = [];
let currentUser = null;
let editingId = null;
let selectedCategory = "All";
let sortMode = "featured";
let currentDetailsId = null;
let unsubscribeApps = null;
let toastTimer = null;
let toastHideTimer = null;
let menuTimer = null;
let loading = true;

const isAdmin = () => Boolean(currentUser && currentUser.uid === ADMIN_UID);

/* ================= Utilities ================= */
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function validExternalUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function normalizeDriveImage(url) {
  if (!url) return "";
  const value = String(url).trim();
  let match = value.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (!match) match = value.match(/[?&]id=([^&]+)/);
  if (match && match[1]) return `https://drive.google.com/uc?export=view&id=${match[1]}`;
  return value;
}

function normalizeDownloadLink(url) {
  if (!url) return "";
  const value = String(url).trim();
  let match = value.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (!match) match = value.match(/[?&]id=([^&]+)/);
  if (match && match[1]) return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  return value;
}

function getScreenshots(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    return value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
  }
  return [];
}

function appInitials(name) {
  return String(name || "SR").trim().slice(0, 2).toUpperCase();
}

function categoryOf(app) {
  return String(app.category || "Other").trim() || "Other";
}

function timestampOf(app) {
  const value = app.createdAt;
  if (value && typeof value.toMillis === "function") return value.toMillis();
  const parsed = new Date(value || 0).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function createAppIcon(app, extraClass = "") {
  const wrapper = document.createElement("div");
  wrapper.className = `app-icon ${extraClass}`.trim();
  const fallback = document.createElement("span");
  fallback.textContent = appInitials(app.name);
  wrapper.appendChild(fallback);
  const imageUrl = normalizeDriveImage(app.iconUrl || app.icon || "");
  if (imageUrl && validExternalUrl(imageUrl)) {
    const image = document.createElement("img");
    image.alt = `${app.name || "App"} icon`;
    image.loading = "lazy";
    image.decoding = "async";
    image.src = imageUrl;
    image.onerror = () => {
      image.remove();
      fallback.style.display = "block";
    };
    fallback.style.display = "none";
    wrapper.appendChild(image);
  }
  return wrapper;
}

/* ================= Toast and states ================= */
function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  clearTimeout(toastHideTimer);
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  els.toast.classList.toggle("error", isError);
  requestAnimationFrame(() => els.toast.classList.add("show"));
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("show");
    toastHideTimer = setTimeout(() => els.toast.classList.add("hidden"), 350);
  }, 3200);
}

function setLoading(show) {
  loading = show;
  els.loadingState.classList.toggle("hidden", !show);
  if (show) {
    els.appList.innerHTML = "";
    els.emptyState.classList.add("hidden");
    els.errorState.classList.add("hidden");
  }
}

function showError(message) {
  setLoading(false);
  els.appList.innerHTML = "";
  els.emptyState.classList.add("hidden");
  els.errorState.classList.remove("hidden");
  els.errorMessage.textContent = message || "Check your connection and try again.";
}

/* ================= Theme ================= */
function savedTheme() {
  try { return localStorage.getItem("samrow-theme"); } catch { return null; }
}

function applyTheme(light, persist = true) {
  document.body.classList.toggle("light", light);
  if (persist) {
    try { localStorage.setItem("samrow-theme", light ? "light" : "dark"); } catch {}
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", light ? "#f4f7fb" : "#070b16");
  els.desktopThemeBtn.setAttribute("aria-pressed", String(light));
  const label = els.desktopThemeBtn.querySelector(".label");
  if (label) label.textContent = light ? "Dark mode" : "Light mode";
}

els.desktopThemeBtn.addEventListener("click", () => applyTheme(!document.body.classList.contains("light")));
applyTheme(savedTheme() === "light", false);

/* ================= Mobile drawer ================= */
function openMenu() {
  if (isDesktop()) return;
  clearTimeout(menuTimer);
  els.menuPanel.classList.remove("hidden");
  els.menuShade.classList.remove("hidden");
  requestAnimationFrame(() => {
    els.menuPanel.classList.add("open");
    els.menuShade.classList.add("open");
  });
  els.menuBtn.classList.add("active");
  els.menuBtn.setAttribute("aria-expanded", "true");
  els.menuBtn.setAttribute("aria-label", "Close menu");
}

function closeMenu(restoreFocus = false) {
  if (isDesktop()) return;
  els.menuPanel.classList.remove("open");
  els.menuShade.classList.remove("open");
  els.menuBtn.classList.remove("active");
  els.menuBtn.setAttribute("aria-expanded", "false");
  els.menuBtn.setAttribute("aria-label", "Open menu");
  clearTimeout(menuTimer);
  menuTimer = setTimeout(() => {
    els.menuPanel.classList.add("hidden");
    els.menuShade.classList.add("hidden");
  }, 450);
  if (restoreFocus) els.menuBtn.focus();
}

els.menuBtn.addEventListener("click", () => {
  els.menuPanel.classList.contains("open") ? closeMenu(true) : openMenu();
});
els.menuShade.addEventListener("click", () => closeMenu(true));

/* ================= Scroll reveal ================= */
let revealObserver = null;
if ("IntersectionObserver" in window) {
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -35px 0px" });
}

function observeReveals(scope = document) {
  $$(".reveal:not(.in)", scope).forEach(element => {
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add("in");
  });
}

/* ================= Navigation and pages ================= */
const pageMap = {
  apps: "appsPage",
  about: "aboutPage",
  privacy: "privacyPage",
  contact: "contactPage",
  owner: "ownerPage",
  detailsPage: "detailsPage"
};
const pageTitles = {
  apps: "SAMROW STORE — Your Apps. One Place.",
  about: "About — SAMROW STORE",
  privacy: "Privacy Policy — SAMROW STORE",
  contact: "Contact — SAMROW STORE",
  owner: "Owner Dashboard — SAMROW STORE",
  detailsPage: "App Details — SAMROW STORE"
};

function showPage(pageId, { scroll = true } = {}) {
  const targetId = pageMap[pageId] || pageId;
  Object.values(pageMap).forEach(id => {
    const page = $(id);
    if (page) page.classList.add("hidden");
  });
  const target = $(targetId);
  if (target) target.classList.remove("hidden");
  if (target) observeReveals(target);

  const onApps = pageId === "apps";
  $("hero").classList.toggle("hidden", !onApps);
  $("stats").classList.toggle("hidden", !onApps);
  const statsNote = document.querySelector(".stats-note");
  if (statsNote) statsNote.classList.toggle("hidden", !onApps);

  const activePage = pageId === "detailsPage" ? "apps" : pageId;
  $$("[data-page]").forEach(link => {
    link.classList.toggle("active", link.dataset.page === activePage);
  });

  if (pageId === "owner") {
    els.adminPanel.classList.toggle("hidden", !isAdmin());
    els.loginPanel.classList.toggle("hidden", isAdmin());
  }

  document.title = pageTitles[pageId] || pageTitles.apps;
  if (scroll) window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
}

$$("[data-page]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    closeMenu();
    showPage(link.dataset.page);
  });
});

["brandHome", "brandSide", "footerHome"].forEach(id => {
  const element = $(id);
  if (element) element.addEventListener("click", event => {
    event.preventDefault();
    closeMenu();
    showPage("apps");
  });
});

els.backToApps.addEventListener("click", () => showPage("apps"));
els.discoverBtn.addEventListener("click", () => showPage("about"));
els.exploreBtn.addEventListener("click", event => {
  event.preventDefault();
  showPage("apps", { scroll: false });
  setTimeout(() => {
    $("appSection").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, reducedMotion ? 0 : 80);
});

function openOwnerArea() {
  closeMenu();
  showPage("owner");
  if (!isAdmin()) {
    setTimeout(() => els.loginEmail.focus(), reducedMotion ? 0 : 120);
  }
}

els.desktopOwnerBtn.addEventListener("click", openOwnerArea);

/* ================= Real statistics ================= */
function animateCount(element, target) {
  if (!element) return;
  const current = Number(element.dataset.value || 0);
  element.dataset.value = target;
  if (element._countFrame) cancelAnimationFrame(element._countFrame);
  if (reducedMotion || current === target) {
    element.textContent = Number(target).toLocaleString();
    return;
  }
  const start = performance.now();
  const duration = 750;
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = Math.round(current + (target - current) * eased).toLocaleString();
    if (progress < 1) element._countFrame = requestAnimationFrame(tick);
    else element._countFrame = null;
  }
  element._countFrame = requestAnimationFrame(tick);
}

function catalogTotals() {
  const downloads = allApps.reduce((sum, app) => sum + Number(app.downloads || 0), 0);
  const categories = new Set(allApps.map(categoryOf)).size;
  return { apps: allApps.length, downloads, categories };
}

function updateStats() {
  const totals = catalogTotals();
  animateCount(els.totalApps, totals.apps);
  animateCount(els.totalDownloads, totals.downloads);
  animateCount(els.totalCategories, totals.categories);
  els.ownerTotalApps.textContent = totals.apps.toLocaleString();
  els.ownerTotalDownloads.textContent = totals.downloads.toLocaleString();
  els.ownerCategories.textContent = totals.categories.toLocaleString();
}

/* ================= Categories, search and sorting ================= */
function renderCategories() {
  const categories = ["All", ...new Set(allApps.map(categoryOf))].sort((a, b) => {
    if (a === "All") return -1;
    if (b === "All") return 1;
    return a.localeCompare(b);
  });
  if (!categories.includes(selectedCategory)) selectedCategory = "All";
  els.categoryBar.innerHTML = "";
  categories.forEach(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-chip" + (category === selectedCategory ? " active" : "");
    button.dataset.category = category;
    button.innerHTML = (category === "All" ? ICONS.grid : ICONS.tag) + `<span>${safeText(category === "All" ? "All apps" : category)}</span>`;
    button.addEventListener("click", () => {
      selectedCategory = category;
      renderCategories();
      renderApps();
    });
    els.categoryBar.appendChild(button);
  });
}

function sortedApps(apps) {
  const result = [...apps];
  if (sortMode === "name-asc") result.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  if (sortMode === "name-desc") result.sort((a, b) => String(b.name || "").localeCompare(String(a.name || "")));
  if (sortMode === "downloads") result.sort((a, b) => Number(b.downloads || 0) - Number(a.downloads || 0));
  if (sortMode === "newest") result.sort((a, b) => timestampOf(b) - timestampOf(a));
  return result;
}

function resetFilters() {
  selectedCategory = "All";
  sortMode = "featured";
  els.searchInput.value = "";
  els.sortSelect.value = "featured";
  renderCategories();
  renderApps();
  els.searchInput.focus();
}

function renderApps() {
  if (loading || !els.errorState.classList.contains("hidden")) return;
  const search = els.searchInput.value.trim().toLowerCase();
  els.clearSearchBtn.classList.toggle("hidden", !search);
  const filtered = sortedApps(allApps.filter(app => {
    const matchesSearch = [app.name, app.description, categoryOf(app), app.version]
      .join(" ").toLowerCase().includes(search);
    const matchesCategory = selectedCategory === "All" || categoryOf(app) === selectedCategory;
    return matchesSearch && matchesCategory;
  }));

  els.appCount.textContent = `${filtered.length} ${filtered.length === 1 ? "App" : "Apps"}`;
  els.appList.innerHTML = "";
  if (!filtered.length) {
    const filtersActive = Boolean(search) || selectedCategory !== "All";
    els.emptyStateTitle.textContent = allApps.length ? "No matching apps" : "No apps available yet";
    els.emptyStateMessage.textContent = allApps.length
      ? "Try a different search or category."
      : "The owner has not added any apps to the catalog yet.";
    els.resetFiltersBtn.classList.toggle("hidden", !filtersActive);
    els.emptyState.classList.remove("hidden");
    return;
  }
  els.emptyState.classList.add("hidden");

  filtered.forEach((app, index) => {
    const card = document.createElement("article");
    card.className = "app-card";
    card.style.animationDelay = `${Math.min(index * 55, 330)}ms`;

    const top = document.createElement("div");
    top.className = "card-top";
    top.title = "View app details";
    top.setAttribute("role", "button");
    top.tabIndex = 0;
    top.setAttribute("aria-label", `View ${app.name || "app"} details`);
    const openCard = () => openDetails(app.id);
    top.addEventListener("click", openCard);
    top.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openCard();
      }
    });
    top.appendChild(createAppIcon(app));

    const titleWrap = document.createElement("div");
    titleWrap.className = "card-title";
    const name = document.createElement("h3");
    name.textContent = app.name || "Unnamed App";
    const version = document.createElement("p");
    version.textContent = `Version ${app.version || "N/A"}`;
    titleWrap.append(name, version);
    top.appendChild(titleWrap);

    const meta = document.createElement("div");
    meta.className = "card-meta";
    [categoryOf(app), app.size || "Size N/A", `${Number(app.downloads || 0).toLocaleString()} downloads`]
      .forEach(value => {
        const pill = document.createElement("span");
        pill.className = "meta-pill";
        pill.textContent = value;
        meta.appendChild(pill);
      });

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const details = document.createElement("button");
    details.className = "details-btn";
    details.type = "button";
    details.innerHTML = ICONS.details + "<span>Details</span>";
    details.addEventListener("click", () => openDetails(app.id));
    actions.appendChild(details);

    const download = document.createElement("a");
    download.className = "download-btn";
    const downloadUrl = normalizeDownloadLink(app.downloadLink || "");
    if (validExternalUrl(downloadUrl)) {
      download.href = downloadUrl;
      download.target = "_blank";
      download.rel = "noopener noreferrer";
      download.innerHTML = ICONS.download + "<span>Download APK</span>";
      download.addEventListener("click", () => countDownload(app.id));
    } else {
      download.classList.add("is-disabled");
      download.setAttribute("aria-disabled", "true");
      download.tabIndex = 0;
      download.innerHTML = ICONS.external + "<span>Link unavailable</span>";
      const unavailable = event => {
        event.preventDefault();
        showToast("This app does not have a valid download link.", true);
      };
      download.addEventListener("click", unavailable);
      download.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") unavailable(event);
      });
    }
    actions.appendChild(download);

    if (isAdmin()) {
      const manage = document.createElement("button");
      manage.className = "manage-btn";
      manage.type = "button";
      manage.innerHTML = ICONS.edit + "<span>Edit</span>";
      manage.addEventListener("click", () => startEdit(app));
      actions.appendChild(manage);

      const deleteButton = document.createElement("button");
      deleteButton.className = "manage-btn delete-btn";
      deleteButton.type = "button";
      deleteButton.innerHTML = ICONS.trash + "<span>Delete</span>";
      deleteButton.addEventListener("click", () => deleteApp(app, deleteButton));
      actions.appendChild(deleteButton);
    }

    card.append(top, meta);
    if (app.description) {
      const description = document.createElement("p");
      description.className = "card-description";
      description.textContent = app.description;
      card.appendChild(description);
    }
    card.appendChild(actions);
    els.appList.appendChild(card);
  });
}

/* ================= App details and downloads ================= */
function openDetails(appId) {
  const app = allApps.find(item => item.id === appId);
  if (!app) {
    showToast("This app is no longer available.", true);
    return;
  }
  currentDetailsId = app.id;
  els.detailsContent.innerHTML = "";

  const header = document.createElement("div");
  header.className = "detail-header reveal";
  header.appendChild(createAppIcon(app));
  const info = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = app.name || "App";
  const version = document.createElement("p");
  version.className = "muted";
  version.textContent = `Version ${app.version || "N/A"} • ${app.size || "Size unknown"}`;
  const meta = document.createElement("div");
  meta.className = "detail-meta";
  [categoryOf(app), `${Number(app.downloads || 0).toLocaleString()} downloads`].forEach(value => {
    const pill = document.createElement("span");
    pill.className = "meta-pill";
    pill.textContent = value;
    meta.appendChild(pill);
  });
  info.append(title, version, meta);
  header.appendChild(info);
  els.detailsContent.appendChild(header);

  const description = document.createElement("p");
  description.className = "reveal";
  description.style.setProperty("--d", "80ms");
  description.textContent = app.description || "No description provided.";
  els.detailsContent.appendChild(description);

  const screenshots = getScreenshots(app.screenshots)
    .map(normalizeDriveImage)
    .filter(validExternalUrl);
  if (screenshots.length) {
    const gallery = document.createElement("div");
    gallery.className = "detail-screenshots reveal";
    gallery.style.setProperty("--d", "140ms");
    screenshots.forEach((url, index) => {
      const link = document.createElement("a");
      link.className = "gallery-item";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `Open ${app.name || "app"} screenshot ${index + 1}`);
      const image = document.createElement("img");
      image.src = url;
      image.alt = `${app.name || "App"} screenshot ${index + 1}`;
      image.loading = "lazy";
      image.decoding = "async";
      image.onerror = () => link.remove();
      link.appendChild(image);
      gallery.appendChild(link);
    });
    els.detailsContent.appendChild(gallery);
  }

  const actions = document.createElement("div");
  actions.className = "detail-actions reveal";
  actions.style.setProperty("--d", "200ms");
  const download = document.createElement("a");
  download.className = "download-btn detail-download";
  const downloadUrl = normalizeDownloadLink(app.downloadLink || "");
  if (validExternalUrl(downloadUrl)) {
    download.href = downloadUrl;
    download.target = "_blank";
    download.rel = "noopener noreferrer";
    download.innerHTML = ICONS.download + "<span>Download APK</span>";
    download.addEventListener("click", () => countDownload(app.id));
  } else {
    download.classList.add("is-disabled");
    download.setAttribute("aria-disabled", "true");
    download.tabIndex = 0;
    download.innerHTML = ICONS.external + "<span>Link unavailable</span>";
    const unavailable = event => {
      event.preventDefault();
      showToast("This app does not have a valid download link.", true);
    };
    download.addEventListener("click", unavailable);
    download.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") unavailable(event);
    });
  }
  actions.appendChild(download);
  els.detailsContent.appendChild(actions);

  const note = document.createElement("p");
  note.className = "download-note reveal";
  note.textContent = "Downloads open in a new tab. Google Drive and direct APK links are supported.";
  els.detailsContent.appendChild(note);

  observeReveals(els.detailsContent);
  showPage("detailsPage");
  document.title = `${app.name || "App"} — SAMROW STORE`;
}

async function countDownload(appId) {
  if (!db) return;
  try {
    await updateDoc(doc(db, "apps", appId), { downloads: increment(1) });
  } catch (error) {
    console.warn("Download count could not be updated:", error);
    showToast("Download opened, but the counter could not be updated.", true);
  }
}

/* ================= Owner dashboard ================= */
function renderOwnerList() {
  els.ownerList.innerHTML = "";
  if (!isAdmin()) {
    els.ownerListCount.textContent = "Private";
    return;
  }
  els.ownerListCount.textContent = `${allApps.length} ${allApps.length === 1 ? "app" : "apps"}`;
  if (!allApps.length) {
    const empty = document.createElement("div");
    empty.className = "owner-empty";
    empty.textContent = loading ? "Loading catalog..." : "No apps have been added yet.";
    els.ownerList.appendChild(empty);
    return;
  }
  allApps.forEach(app => {
    const row = document.createElement("div");
    row.className = "owner-row";
    row.appendChild(createAppIcon(app));
    const info = document.createElement("div");
    info.className = "owner-row-info";
    const name = document.createElement("h4");
    name.textContent = app.name || "Unnamed App";
    const meta = document.createElement("p");
    meta.textContent = `Version ${app.version || "N/A"} • ${categoryOf(app)} • ${Number(app.downloads || 0).toLocaleString()} downloads`;
    info.append(name, meta);
    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "owner-row-actions";
    const edit = document.createElement("button");
    edit.className = "manage-btn";
    edit.type = "button";
    edit.innerHTML = ICONS.edit + "<span>Edit</span>";
    edit.addEventListener("click", () => startEdit(app));
    const remove = document.createElement("button");
    remove.className = "manage-btn delete-btn";
    remove.type = "button";
    remove.innerHTML = ICONS.trash + "<span>Delete</span>";
    remove.addEventListener("click", () => deleteApp(app, remove));
    actions.append(edit, remove);
    row.appendChild(actions);
    els.ownerList.appendChild(row);
  });
}

function renderOwnerDashboard() {
  updateStats();
  renderOwnerList();
}

function showAdminState() {
  const admin = isAdmin();
  els.desktopLogoutBtn.classList.toggle("hidden", !admin);
  els.dashboardLogoutBtn.classList.toggle("hidden", !admin);
  const ownerLabel = els.desktopOwnerBtn.querySelector(".label");
  if (ownerLabel) ownerLabel.textContent = admin ? "Owner dashboard" : "Owner login";
  els.adminPanel.classList.toggle("hidden", !admin);
  els.loginPanel.classList.toggle("hidden", admin || els.ownerPage.classList.contains("hidden"));
  if (!loading) renderApps();
  renderOwnerDashboard();
}

function startEdit(app) {
  if (!isAdmin()) {
    showToast("Owner login required.", true);
    return;
  }
  editingId = app.id;
  showPage("owner");
  els.adminPanel.classList.remove("hidden");
  els.loginPanel.classList.add("hidden");
  els.formTitle.textContent = "Edit App";
  els.saveBtn.querySelector(".label").textContent = "Save Changes";
  els.cancelEdit.classList.remove("hidden");
  els.appName.value = app.name || "";
  els.appVersion.value = app.version || "";
  els.appSize.value = app.size || "";
  els.appCategory.value = categoryOf(app) === "Other" ? "" : categoryOf(app);
  els.appDescription.value = app.description || "";
  els.appLink.value = app.downloadLink || "";
  els.appIconUrl.value = app.iconUrl || app.icon || "";
  els.appScreenshotsUrls.value = getScreenshots(app.screenshots).join("\n");
  updateIconPreview();
  updateScreenshotPreview();
  setTimeout(() => {
    els.adminPanel.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    els.appName.focus({ preventScroll: true });
  }, reducedMotion ? 0 : 100);
}

function resetForm() {
  editingId = null;
  els.appForm.reset();
  els.formTitle.textContent = "Add New App";
  els.saveBtn.querySelector(".label").textContent = "Add App";
  els.cancelEdit.classList.add("hidden");
  els.formMessage.textContent = "";
  els.formMessage.style.color = "";
  els.iconPreview.classList.add("hidden");
  els.iconPreviewText.classList.remove("hidden");
  els.screenshotPreview.innerHTML = "";
}

els.cancelEdit.addEventListener("click", resetForm);

function updateIconPreview() {
  const url = normalizeDriveImage(els.appIconUrl.value);
  if (!url || !validExternalUrl(url)) {
    els.iconPreview.classList.add("hidden");
    els.iconPreviewText.classList.remove("hidden");
    return;
  }
  els.iconPreview.src = url;
  els.iconPreview.classList.remove("hidden");
  els.iconPreviewText.classList.add("hidden");
  els.iconPreview.onerror = () => {
    els.iconPreview.classList.add("hidden");
    els.iconPreviewText.classList.remove("hidden");
  };
}

function updateScreenshotPreview() {
  els.screenshotPreview.innerHTML = "";
  getScreenshots(els.appScreenshotsUrls.value).slice(0, 5).forEach(value => {
    const url = normalizeDriveImage(value);
    if (!validExternalUrl(url)) return;
    const image = document.createElement("img");
    image.src = url;
    image.alt = "Screenshot preview";
    image.loading = "lazy";
    image.decoding = "async";
    image.onerror = () => image.remove();
    els.screenshotPreview.appendChild(image);
  });
}

els.appIconUrl.addEventListener("input", updateIconPreview);
els.appScreenshotsUrls.addEventListener("input", updateScreenshotPreview);

els.appForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!isAdmin() || !db) {
    showToast("Owner login required.", true);
    return;
  }
  const name = els.appName.value.trim();
  const downloadLink = els.appLink.value.trim();
  const iconUrl = els.appIconUrl.value.trim();
  const screenshots = getScreenshots(els.appScreenshotsUrls.value).slice(0, 5);
  const message = (text, error = true) => {
    els.formMessage.style.color = error ? "var(--danger)" : "var(--accent)";
    els.formMessage.textContent = text;
  };
  if (!name || !validExternalUrl(downloadLink)) {
    message("Enter an app name and a valid download link.");
    return;
  }
  if (iconUrl && !validExternalUrl(iconUrl)) {
    message("Please enter a valid icon image URL.");
    return;
  }
  if (screenshots.some(url => !validExternalUrl(normalizeDriveImage(url)))) {
    message("One or more screenshot links are invalid.");
    return;
  }

  const wasEditing = Boolean(editingId);
  const appData = {
    name,
    version: els.appVersion.value.trim(),
    size: els.appSize.value.trim(),
    category: els.appCategory.value.trim() || "Other",
    description: els.appDescription.value.trim(),
    downloadLink,
    iconUrl,
    screenshots,
    updatedAt: serverTimestamp()
  };
  els.saveBtn.disabled = true;
  els.saveBtn.querySelector(".label").textContent = "Saving...";
  message("", false);
  try {
    if (wasEditing) {
      await updateDoc(doc(db, "apps", editingId), appData);
      showToast(`"${name}" updated.`);
    } else {
      await addDoc(collection(db, "apps"), {
        ...appData,
        downloads: 0,
        createdAt: serverTimestamp()
      });
      showToast(`"${name}" added to the catalog.`);
    }
    resetForm();
  } catch (error) {
    console.error("Save failed:", error);
    message("Save failed. Check your connection, login and Firestore rules.");
  } finally {
    els.saveBtn.disabled = false;
    els.saveBtn.querySelector(".label").textContent = editingId ? "Save Changes" : "Add App";
  }
});

async function deleteApp(app, button) {
  if (!isAdmin() || !db) {
    showToast("Owner login required.", true);
    return;
  }
  const appName = app.name || "this app";
  const confirmed = window.confirm(`Delete "${appName}" from SAMROW STORE?\n\nThis removes the website listing. The APK file in Google Drive will not be deleted.`);
  if (!confirmed) return;
  button.disabled = true;
  const label = button.querySelector("span");
  if (label) label.textContent = "Deleting...";
  try {
    await deleteDoc(doc(db, "apps", app.id));
    if (editingId === app.id) resetForm();
    if (currentDetailsId === app.id) {
      currentDetailsId = null;
      showPage("apps");
    }
    showToast(`"${appName}" deleted.`);
  } catch (error) {
    console.error("Delete failed:", error);
    button.disabled = false;
    if (label) label.textContent = "Delete";
    showToast("Delete failed. Check your login and Firestore rules.", true);
  }
}

/* ================= Authentication ================= */
async function logout() {
  if (!auth) return;
  try {
    await signOut(auth);
    showToast("You have been logged out.");
  } catch (error) {
    console.warn("Logout failed:", error);
    showToast("Logout failed. Please try again.", true);
  }
}

els.desktopLogoutBtn.addEventListener("click", logout);
els.dashboardLogoutBtn.addEventListener("click", logout);

els.loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!auth) {
    els.loginMessage.textContent = "Authentication is unavailable. Please try again later.";
    return;
  }
  const button = els.loginForm.querySelector(".primary-btn");
  const label = button.querySelector(".label");
  const original = label.textContent;
  button.disabled = true;
  label.textContent = "Signing in...";
  els.loginMessage.textContent = "";
  try {
    await signInWithEmailAndPassword(auth, els.loginEmail.value.trim(), els.loginPassword.value);
    els.loginForm.reset();
    showPage("owner");
    showToast("Welcome back, Owner.");
  } catch (error) {
    console.warn("Login failed:", error);
    els.loginMessage.style.color = "var(--danger)";
    els.loginMessage.textContent = "Login failed. Check your email, password and owner account.";
  } finally {
    button.disabled = false;
    label.textContent = original;
  }
});

if (auth) {
  onAuthStateChanged(auth, user => {
    currentUser = user;
    showAdminState();
  });
}

/* ================= Firestore live catalog ================= */
function subscribeApps() {
  if (!db) {
    showError("Firebase could not be initialized. Please check the configuration and try again.");
    return;
  }
  if (unsubscribeApps) unsubscribeApps();
  setLoading(true);
  unsubscribeApps = onSnapshot(
    collection(db, "apps"),
    snapshot => {
      allApps = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      setLoading(false);
      els.errorState.classList.add("hidden");
      if (currentDetailsId && !allApps.some(app => app.id === currentDetailsId)) {
        currentDetailsId = null;
        showPage("apps");
      }
      updateStats();
      renderCategories();
      renderApps();
      renderOwnerDashboard();
    },
    error => {
      console.error("Apps could not be loaded:", error);
      showError("The catalog could not be loaded. Check your connection and Firestore rules.");
    }
  );
}

function refreshApps() {
  if (!db) {
    subscribeApps();
    return;
  }
  els.refreshBtn.classList.add("is-refreshing");
  subscribeApps();
  setTimeout(() => els.refreshBtn.classList.remove("is-refreshing"), 1200);
}

els.refreshBtn.addEventListener("click", refreshApps);
els.retryBtn.addEventListener("click", refreshApps);

/* ================= Search, filters and contact ================= */
els.searchInput.addEventListener("input", renderApps);
els.clearSearchBtn.addEventListener("click", () => {
  els.searchInput.value = "";
  renderApps();
  els.searchInput.focus();
});
els.sortSelect.addEventListener("change", () => {
  sortMode = els.sortSelect.value;
  renderApps();
});
els.resetFiltersBtn.addEventListener("click", resetFilters);

els.copyEmailBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(CONTACT_EMAIL);
    showToast("Email copied to clipboard.");
  } catch {
    const area = document.createElement("textarea");
    area.value = CONTACT_EMAIL;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    showToast(copied ? "Email copied to clipboard." : "Copy failed. Please use the email link.", !copied);
  }
});

/* ================= Scroll UI and lightweight parallax ================= */
let scrollTicking = false;
function updateScrollUI() {
  const docElement = document.documentElement;
  const scrollTop = window.scrollY || docElement.scrollTop || 0;
  const max = docElement.scrollHeight - docElement.clientHeight;
  const progress = max > 0 ? (scrollTop / max) * 100 : 0;
  els.scrollProgress.style.width = `${progress}%`;
  document.body.classList.toggle("scrolled", scrollTop > 8);
}
window.addEventListener("scroll", () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    updateScrollUI();
    scrollTicking = false;
  });
}, { passive: true });
updateScrollUI();

const heroElement = $("hero");
if (heroElement && !reducedMotion && window.matchMedia("(pointer: fine)").matches) {
  let parallaxFrame = null;
  heroElement.addEventListener("pointermove", event => {
    if (parallaxFrame) return;
    parallaxFrame = requestAnimationFrame(() => {
      const rect = heroElement.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      heroElement.style.setProperty("--hero-x", `${(x * 8).toFixed(2)}px`);
      heroElement.style.setProperty("--hero-y", `${(y * 8).toFixed(2)}px`);
      parallaxFrame = null;
    });
  });
  heroElement.addEventListener("pointerleave", () => {
    heroElement.style.setProperty("--hero-x", "0px");
    heroElement.style.setProperty("--hero-y", "0px");
  });
}

/* ================= Keyboard and button feedback ================= */
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    showPage("apps");
    setTimeout(() => els.searchInput.focus(), reducedMotion ? 0 : 200);
  }
  if (event.key === "Escape" && els.menuPanel.classList.contains("open")) closeMenu(true);
});

if (!reducedMotion) {
  document.addEventListener("pointerdown", event => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest("button, a.btn, a.download-btn, a.hero-cta, a.hero-ghost");
    if (!trigger || trigger.disabled || trigger.getAttribute("aria-disabled") === "true") return;
    const rect = trigger.getBoundingClientRect();
    const ripple = document.createElement("span");
    const size = Math.max(rect.width, rect.height) * 1.5;
    ripple.className = "control-ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    trigger.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  });
}

window.addEventListener("resize", () => {
  if (isDesktop()) {
    els.menuPanel.classList.remove("hidden", "open");
    els.menuShade.classList.add("hidden");
    els.menuShade.classList.remove("open");
    els.menuBtn.classList.remove("active");
    els.menuBtn.setAttribute("aria-expanded", "false");
    els.menuBtn.setAttribute("aria-label", "Open menu");
  }
});

/* ================= Contact links ================= */
function initializeEmailLinks() {
  $$("[data-email-link]").forEach(link => {
    link.href = `mailto:${CONTACT_EMAIL}`;
    if (link.hasAttribute("data-email-text")) link.textContent = CONTACT_EMAIL;
  });
}

/* ================= Init ================= */
$("year").textContent = new Date().getFullYear();
initializeEmailLinks();
showPage("apps", { scroll: false });
observeReveals();
updateStats();
renderOwnerDashboard();

if (firebaseInitError) {
  showError("Firebase could not be initialized. Please check the configuration and try again.");
} else {
  subscribeApps();
}
