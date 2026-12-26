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

const firebaseConfig = {
  apiKey: "AIzaSyD5Y7R6b4G9a7I_l42coVAOWIuLrp1thxM",
  authDomain: "samrow-store.firebaseapp.com",
  projectId: "samrow-store",
  storageBucket: "samrow-store.firebasestorage.app",
  messagingSenderId: "1002276806455",
  appId: "1:1002276806455:web:5f0eadd2b86164f10c44b2"
};

const ADMIN_UID = "9M5mFxdHaQY0k3TIeRqbXewqdvj1";

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);
const auth = getAuth(firebaseApp);

const $ = id => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

const ICONS = {
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>'
};

const els = {
  menuBtn: $("menuBtn"),
  menuPanel: $("menuPanel"),
  menuShade: $("menuShade"),
  desktopOwnerBtn: $("desktopOwnerBtn"),
  desktopLogoutBtn: $("desktopLogoutBtn"),
  desktopThemeBtn: $("desktopThemeBtn"),
  refreshBtn: $("refreshBtn"),
  adminPanel: $("adminPanel"),
  loginPanel: $("loginPanel"),
  loginForm: $("loginForm"),
  loginEmail: $("loginEmail"),
  loginPassword: $("loginPassword"),
  loginMessage: $("loginMessage"),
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
  categoryBar: $("categoryBar"),
  appCount: $("appCount"),
  appList: $("appList"),
  totalApps: $("totalApps"),
  totalDownloads: $("totalDownloads"),
  loadingState: $("loadingState"),
  errorState: $("errorState"),
  errorMessage: $("errorMessage"),
  retryBtn: $("retryBtn"),
  emptyState: $("emptyState"),
  detailsPage: $("detailsPage"),
  detailsContent: $("detailsContent"),
  backToApps: $("backToApps"),
  toast: $("toast"),
  scrollProgress: $("scrollProgress"),
  navIndicator: $("navIndicator")
};

let allApps = [];
let currentUser = null;
let editingId = null;
let selectedCategory = "All";
let currentDetailsId = null;
let unsubscribeApps = null;
let toastTimer = null;
let menuTimer = null;

$("year").textContent = new Date().getFullYear();

/* ================= Toast ================= */
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  requestAnimationFrame(() => els.toast.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("show");
    setTimeout(() => els.toast.classList.add("hidden"), 400);
  }, 3000);
}

/* ================= Loading & error ================= */
function setLoading(show) {
  els.loadingState.classList.toggle("hidden", !show);
  if (show) {
    els.appList.innerHTML = "";
    els.emptyState.classList.add("hidden");
    els.errorState.classList.add("hidden");
  }
}

function showError(message) {
  setLoading(false);
  els.errorState.classList.remove("hidden");
  els.errorMessage.textContent = message || "Please check your internet connection.";
}

/* ================= Helpers ================= */
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function normalizeDriveImage(url) {
  if (!url) return "";
  const value = String(url).trim();

  let match = value.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (!match) match = value.match(/[?&]id=([^&]+)/);

  if (match && match[1]) {
    return `https://drive.google.com/uc?export=view&id=${match[1]}`;
  }
  return value;
}

function normalizeDownloadLink(url) {
  if (!url) return "";
  const value = String(url).trim();

  let match = value.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (!match) match = value.match(/[?&]id=([^&]+)/);

  if (match && match[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }
  return value;
}

function getScreenshots(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    return value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  }
  return [];
}

function appInitials(name) {
  return String(name || "SR").trim().slice(0, 2).toUpperCase();
}

function createAppIcon(app, extraClass = "") {
  const wrapper = document.createElement("div");
  wrapper.className = `app-icon ${extraClass}`.trim();

  const fallback = document.createElement("span");
  fallback.textContent = appInitials(app.name);
  wrapper.appendChild(fallback);

  const imageUrl = normalizeDriveImage(app.iconUrl || app.icon || "");
  if (imageUrl) {
    const image = document.createElement("img");
    image.alt = `${app.name || "App"} icon`;
    image.loading = "lazy";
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

function validExternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/* ================= Scroll reveal ================= */
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

function observeReveals(scope = document) {
  scope.querySelectorAll(".reveal:not(.in)").forEach(el => revealObserver.observe(el));
}

/* ================= Sidebar / drawer ================= */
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
}

function closeMenu() {
  if (isDesktop()) return;
  els.menuPanel.classList.remove("open");
  els.menuShade.classList.remove("open");
  els.menuBtn.classList.remove("active");
  els.menuBtn.setAttribute("aria-expanded", "false");
  clearTimeout(menuTimer);
  menuTimer = setTimeout(() => {
    els.menuPanel.classList.add("hidden");
    els.menuShade.classList.add("hidden");
  }, 400);
}

els.menuBtn.addEventListener("click", () => {
  els.menuPanel.classList.contains("open") ? closeMenu() : openMenu();
});
els.menuShade.addEventListener("click", closeMenu);
window.addEventListener("keydown", event => {
  if (event.key === "Escape" && els.menuPanel.classList.contains("open")) closeMenu();
});

/* ================= Theme ================= */
function applyTheme(light) {
  document.body.classList.toggle("light", light);
  localStorage.setItem("samrow-theme", light ? "light" : "dark");

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", light ? "#f7f2e9" : "#0c0906");

  const label = els.desktopThemeBtn ? els.desktopThemeBtn.querySelector(".label") : null;
  if (label) label.textContent = light ? "Dark mode" : "Light mode";
}

if (els.desktopThemeBtn) {
  els.desktopThemeBtn.addEventListener("click", () => applyTheme(!document.body.classList.contains("light")));
}
applyTheme(localStorage.getItem("samrow-theme") === "light");

/* ================= Nav indicator ================= */
function moveNavIndicator(btn) {
  const indicator = els.navIndicator;
  if (!indicator || !btn || btn.offsetParent === null) return;
  indicator.style.width = `${btn.offsetWidth}px`;
  indicator.style.height = `${btn.offsetHeight}px`;
  indicator.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
  indicator.style.opacity = "1";
}

/* ================= Pages ================= */
function showPage(pageId) {
  const pages = {
    apps: "appsPage",
    about: "aboutPage",
    privacy: "privacyPage",
    detailsPage: "detailsPage"
  };

  Object.values(pages).forEach(id => {
    const element = $(id);
    if (element) element.classList.add("hidden");
  });

  const targetId = pages[pageId] || pageId;
  const target = $(targetId);
  if (target) target.classList.remove("hidden");

  const onApps = pageId === "apps" || pageId === "detailsPage";
  $("hero").classList.toggle("hidden", !onApps);
  $("stats").classList.toggle("hidden", !onApps);

  document.querySelectorAll("[data-page]").forEach(link => {
    link.classList.toggle("active", link.dataset.page === pageId);
  });

  const activeNav = document.querySelector(".desktop-nav .nav-btn.active[data-page]");
  if (activeNav) moveNavIndicator(activeNav);

  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
}

document.querySelectorAll("[data-page]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    closeMenu();
    showPage(link.dataset.page);
  });
});

document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => showPage("apps"));
});

$("brandHome").addEventListener("click", event => {
  event.preventDefault();
  showPage("apps");
});
const brandSide = $("brandSide");
if (brandSide) {
  brandSide.addEventListener("click", event => {
    event.preventDefault();
    closeMenu();
    showPage("apps");
  });
}

function toggleLoginPanel() {
  els.loginPanel.classList.toggle("hidden");
  if (!els.loginPanel.classList.contains("hidden")) {
    els.loginPanel.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    els.loginEmail.focus();
  }
}

if (els.desktopOwnerBtn) els.desktopOwnerBtn.addEventListener("click", toggleLoginPanel);

/* ================= Animated stats ================= */
function animateCount(el, target) {
  const current = Number(el.dataset.value || 0);
  el.dataset.value = target;
  if (reducedMotion || current === target) {
    el.textContent = target.toLocaleString();
    return;
  }
  const duration = 900;
  const start = performance.now();
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(current + (target - current) * eased).toLocaleString();
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function updateStats() {
  animateCount(els.totalApps, allApps.length);
  const total = allApps.reduce((sum, app) => sum + Number(app.downloads || 0), 0);
  animateCount(els.totalDownloads, total);
}

/* ================= Rendering ================= */
function renderCategories() {
  const categories = ["All", ...new Set(
    allApps.map(app => String(app.category || "Other").trim()).filter(Boolean)
  )];

  els.categoryBar.innerHTML = "";
  categories.forEach(category => {
    const button = document.createElement("button");
    button.className = "category-chip" + (category === selectedCategory ? " active" : "");
    button.textContent = category;
    button.addEventListener("click", () => {
      selectedCategory = category;
      renderCategories();
      renderApps();
    });
    els.categoryBar.appendChild(button);
  });
}

function openDetails(appId) {
  const app = allApps.find(item => item.id === appId);
  if (!app) return;

  currentDetailsId = appId;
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
  info.append(title, version);
  header.appendChild(info);
  els.detailsContent.appendChild(header);

  const category = document.createElement("p");
  category.className = "detail-category reveal";
  category.style.setProperty("--d", "60ms");
  category.textContent = `Category: ${app.category || "Other"}`;
  els.detailsContent.appendChild(category);

  const description = document.createElement("p");
  description.className = "reveal";
  description.style.setProperty("--d", "120ms");
  description.textContent = app.description || "No description available.";
  els.detailsContent.appendChild(description);

  const screenshots = getScreenshots(app.screenshots);
  if (screenshots.length) {
    const gallery = document.createElement("div");
    gallery.className = "detail-screenshots reveal";
    gallery.style.setProperty("--d", "180ms");
    screenshots.forEach(url => {
      const img = document.createElement("img");
      img.src = normalizeDriveImage(url);
      img.alt = `${app.name} screenshot`;
      img.loading = "lazy";
      img.onerror = () => img.remove();
      gallery.appendChild(img);
    });
    els.detailsContent.appendChild(gallery);
  }

  const download = document.createElement("a");
  download.className = "download-btn detail-download reveal";
  download.style.setProperty("--d", "240ms");
  download.innerHTML = ICONS.download + "<span>Download App</span>";
  download.href = normalizeDownloadLink(app.downloadLink);
  download.target = "_blank";
  download.rel = "noopener noreferrer";
  download.addEventListener("click", () => countDownload(app.id));
  els.detailsContent.appendChild(download);

  observeReveals(els.detailsContent);
  showPage("detailsPage");
}

function renderApps() {
  const search = els.searchInput.value.trim().toLowerCase();

  const filtered = allApps.filter(app => {
    const matchesSearch = [
      app.name, app.description, app.category, app.version
    ].join(" ").toLowerCase().includes(search);

    const matchesCategory = selectedCategory === "All" ||
      String(app.category || "Other") === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  els.appList.innerHTML = "";
  els.appCount.textContent = `${filtered.length} Apps`;

  if (!filtered.length) {
    els.emptyState.classList.remove("hidden");
    return;
  }
  els.emptyState.classList.add("hidden");

  filtered.forEach((app, index) => {
    const card = document.createElement("article");
    card.className = "app-card";
    card.style.animationDelay = `${Math.min(index * 65, 390)}ms`;

    const top = document.createElement("div");
    top.className = "card-top";
    top.title = "View app details";
    top.addEventListener("click", () => openDetails(app.id));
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

    [app.size || "Size N/A", app.category || "Other"].forEach(value => {
      const pill = document.createElement("span");
      pill.className = "meta-pill";
      pill.textContent = value;
      meta.appendChild(pill);
    });

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const download = document.createElement("a");
    download.className = "download-btn";
    download.innerHTML = ICONS.download + "<span>Download App</span>";
    download.href = normalizeDownloadLink(app.downloadLink || "");
    download.target = "_blank";
    download.rel = "noopener noreferrer";

    if (!validExternalUrl(download.href)) {
      download.removeAttribute("href");
      download.addEventListener("click", event => {
        event.preventDefault();
        showToast("Download link is not valid.");
      });
    } else {
      download.addEventListener("click", () => countDownload(app.id));
    }

    actions.appendChild(download);

    if (currentUser && currentUser.uid === ADMIN_UID) {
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

/* ================= Download counter ================= */
async function countDownload(appId) {
  try {
    await updateDoc(doc(db, "apps", appId), {
      downloads: increment(1)
    });
  } catch (error) {
    console.warn("Download count could not be updated:", error);
  }
}

/* ================= Admin ================= */
function showAdminState() {
  const isAdmin = currentUser && currentUser.uid === ADMIN_UID;
  els.adminPanel.classList.toggle("hidden", !isAdmin);
  if (els.desktopLogoutBtn) els.desktopLogoutBtn.classList.toggle("hidden", !isAdmin);
  if (els.desktopOwnerBtn) els.desktopOwnerBtn.classList.toggle("hidden", !!isAdmin);
  if (!isAdmin) {
    els.loginPanel.classList.add("hidden");
  }
  renderApps();
}

async function deleteApp(app, button) {
  if (!currentUser || currentUser.uid !== ADMIN_UID) {
    showToast("Owner login required.");
    return;
  }

  const appName = app.name || "this app";
  const confirmed = window.confirm(
    `Delete "${appName}" from SAMROW STORE?\n\nThis only removes the website listing. The APK file in Google Drive will not be deleted.`
  );
  if (!confirmed) return;

  button.disabled = true;
  button.querySelector("span").textContent = "Deleting...";

  try {
    await deleteDoc(doc(db, "apps", app.id));
    if (editingId === app.id) resetForm();
    if (currentDetailsId === app.id) {
      currentDetailsId = null;
      els.detailsPage.classList.add("hidden");
    }
    showToast(`"${appName}" deleted.`);
  } catch (error) {
    console.error("Delete failed:", error);
    button.disabled = false;
    button.querySelector("span").textContent = "Delete";
    showToast("Delete failed. Please try again.");
  }
}

function startEdit(app) {
  editingId = app.id;
  els.formTitle.textContent = "Edit App";
  els.saveBtn.querySelector(".label").textContent = "Save Changes";
  els.cancelEdit.classList.remove("hidden");

  els.appName.value = app.name || "";
  els.appVersion.value = app.version || "";
  els.appSize.value = app.size || "";
  els.appCategory.value = app.category || "";
  els.appDescription.value = app.description || "";
  els.appLink.value = app.downloadLink || "";
  els.appIconUrl.value = app.iconUrl || app.icon || "";
  els.appScreenshotsUrls.value = getScreenshots(app.screenshots).join("\n");

  updateIconPreview();
  updateScreenshotPreview();

  els.adminPanel.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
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
  const urls = els.appScreenshotsUrls.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 5);

  urls.forEach(url => {
    const img = document.createElement("img");
    img.src = normalizeDriveImage(url);
    img.alt = "Screenshot preview";
    img.onerror = () => img.remove();
    els.screenshotPreview.appendChild(img);
  });
}

els.appIconUrl.addEventListener("input", updateIconPreview);
els.appScreenshotsUrls.addEventListener("input", updateScreenshotPreview);

els.appForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser || currentUser.uid !== ADMIN_UID) {
    showToast("Owner login required.");
    return;
  }

  const name = els.appName.value.trim();
  const downloadLink = els.appLink.value.trim();

  if (!name || !validExternalUrl(downloadLink)) {
    els.formMessage.style.color = "#f87171";
    els.formMessage.textContent = "Enter an app name and a valid download link.";
    return;
  }

  const iconUrl = els.appIconUrl.value.trim();
  if (iconUrl && !validExternalUrl(iconUrl)) {
    els.formMessage.style.color = "#f87171";
    els.formMessage.textContent = "Please enter a valid icon image URL.";
    return;
  }

  const screenshots = els.appScreenshotsUrls.value
    .split(/\r?\n/)
    .map(url => url.trim())
    .filter(Boolean)
    .slice(0, 5);

  if (screenshots.some(url => !validExternalUrl(url))) {
    els.formMessage.style.color = "#f87171";
    els.formMessage.textContent = "One or more screenshot links are invalid.";
    return;
  }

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
  els.formMessage.textContent = "";

  try {
    if (editingId) {
      await updateDoc(doc(db, "apps", editingId), appData);
      showToast(`"${name}" updated.`);
    } else {
      await addDoc(collection(db, "apps"), {
        ...appData,
        downloads: 0,
        createdAt: serverTimestamp()
      });
      showToast(`"${name}" added to the store.`);
    }
    resetForm();
  } catch (error) {
    console.error("Save failed:", error);
    els.formMessage.style.color = "#f87171";
    els.formMessage.textContent = "Save failed. Please try again.";
  } finally {
    els.saveBtn.disabled = false;
    els.saveBtn.querySelector(".label").textContent = editingId ? "Save Changes" : "Add App";
  }
});

/* ================= Auth ================= */
els.loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  els.loginMessage.style.color = "";
  els.loginMessage.textContent = "";

  const submitLabel = event.target.querySelector(".primary-btn .label");
  const original = submitLabel.textContent;
  submitLabel.textContent = "Signing in...";

  try {
    await signInWithEmailAndPassword(auth, els.loginEmail.value.trim(), els.loginPassword.value);
    els.loginPanel.classList.add("hidden");
    els.loginForm.reset();
    showToast("Welcome back, Owner.");
  } catch (error) {
    console.warn("Login failed:", error);
    els.loginMessage.style.color = "#f87171";
    els.loginMessage.textContent = "Login failed. Check your email and password.";
  } finally {
    submitLabel.textContent = original;
  }
});

async function logout() {
  try {
    await signOut(auth);
    showToast("You have been logged out.");
  } catch (error) {
    console.warn("Logout failed:", error);
  }
}

if (els.desktopLogoutBtn) els.desktopLogoutBtn.addEventListener("click", logout);

onAuthStateChanged(auth, user => {
  currentUser = user;
  showAdminState();
  if (user) els.loginPanel.classList.add("hidden");
});

/* ================= Firestore live data ================= */
function subscribeApps() {
  if (unsubscribeApps) unsubscribeApps();
  setLoading(true);

  unsubscribeApps = onSnapshot(
    collection(db, "apps"),
    snapshot => {
      allApps = snapshot.docs.map(dItem => ({ id: dItem.id, ...dItem.data() }));
      setLoading(false);
      updateStats();
      renderCategories();
      renderApps();
    },
    error => {
      console.error("Apps could not be loaded:", error);
      showError("Apps load nahi ho sakin. Internet connection check karein.");
    }
  );
}

function refreshApps() {
  els.refreshBtn.classList.add("is-refreshing");
  subscribeApps();
  setTimeout(() => els.refreshBtn.classList.remove("is-refreshing"), 1200);
}

els.refreshBtn.addEventListener("click", refreshApps);
els.retryBtn.addEventListener("click", refreshApps);

/* ================= Search & navigation ================= */
els.searchInput.addEventListener("input", renderApps);
els.backToApps.addEventListener("click", () => showPage("apps"));

/* ================= Scroll UI (progress + header) ================= */
function updateScrollUI() {
  const doc = document.documentElement;
  const max = doc.scrollHeight - doc.clientHeight;
  const progress = max > 0 ? (doc.scrollTop / max) * 100 : 0;
  if (els.scrollProgress) els.scrollProgress.style.width = `${progress}%`;
  document.body.classList.toggle("scrolled", doc.scrollTop > 8);
}
window.addEventListener("scroll", updateScrollUI, { passive: true });
updateScrollUI();

/* ================= Hero parallax (desktop) ================= */
const heroEl = $("hero");
if (heroEl && !reducedMotion && window.matchMedia("(pointer: fine)").matches) {
  heroEl.addEventListener("mousemove", event => {
    const rect = heroEl.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    heroEl.style.setProperty("--px", x.toFixed(3));
    heroEl.style.setProperty("--py", y.toFixed(3));
  });
  heroEl.addEventListener("mouseleave", () => {
    heroEl.style.setProperty("--px", "0");
    heroEl.style.setProperty("--py", "0");
  });
}

/* ================= Init ================= */
window.addEventListener("resize", () => {
  const activeNav = document.querySelector(".desktop-nav .nav-btn.active[data-page]");
  if (activeNav) moveNavIndicator(activeNav);
});

function initNavIndicator() {
  const activeNav = document.querySelector(".desktop-nav .nav-btn.active[data-page]");
  if (activeNav) moveNavIndicator(activeNav);
}
window.addEventListener("load", initNavIndicator);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(initNavIndicator);
}
initNavIndicator();

subscribeApps();
observeReveals();
