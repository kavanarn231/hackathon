/* Shared layout, local storage helpers, sample data, and toast messages. */
(function () {
  "use strict";

  const STORAGE_KEYS = {
    patients: "dr_patients",
    screenings: "dr_screenings",
    session: "dr_session"
  };

  const NAV_ITEMS = [
    { page: "dashboard", label: "Dashboard", icon: "fa-chart-pie", href: "dashboard.html" },
    { page: "patients", label: "Patients", icon: "fa-user-group", href: "patients.html" },
    { page: "upload", label: "New screening", icon: "fa-cloud-arrow-up", href: "upload.html" },
    { page: "results", label: "Latest report", icon: "fa-clipboard-check", href: "results.html" },
    { page: "history", label: "Screening history", icon: "fa-clock-rotate-left", href: "history.html" }
  ];

  function getData(key, fallback) {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? fallback : JSON.parse(saved);
    } catch (error) {
      console.error("Could not read local demo data:", error);
      return fallback;
    }
  }

  function setData(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Could not save local demo data:", error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value + (String(value).length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function getTodayISO() {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().slice(0, 10);
  }

  function generateId(prefix, records, property) {
    const highest = (records || []).reduce(function (current, record) {
      const match = String(record[property] || "").match(/(\d+)$/);
      return match ? Math.max(current, Number(match[1])) : current;
    }, 0);
    return prefix + String(highest + 1).padStart(4, "0");
  }

  function seedDemoPatients() {
    try {
      if (localStorage.getItem(STORAGE_KEYS.patients) !== null) return;
      const today = getTodayISO();
      const samples = [
        { id: "DR-0001", name: "Demo Patient 1", age: 58, gender: "Female", contact: "9000000001", registrationDate: today },
        { id: "DR-0002", name: "Demo Patient 2", age: 64, gender: "Male", contact: "9000000002", registrationDate: today },
        { id: "DR-0003", name: "Demo Patient 3", age: 47, gender: "Female", contact: "9000000003", registrationDate: today }
      ];
      localStorage.setItem(STORAGE_KEYS.patients, JSON.stringify(samples));
      if (localStorage.getItem(STORAGE_KEYS.screenings) === null) {
        localStorage.setItem(STORAGE_KEYS.screenings, JSON.stringify([]));
      }
    } catch (error) {
      console.error("Could not initialize demo data:", error);
    }
  }

  function showToast(message, type) {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container position-fixed top-0 end-0 p-3";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast align-items-center text-bg-" + (type === "error" ? "danger" : type === "warning" ? "warning" : "light");
    toast.setAttribute("role", "status");
    toast.innerHTML = '<div class="d-flex"><div class="toast-body">' + escapeHTML(message) +
      '</div><button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>';
    container.appendChild(toast);
    if (window.bootstrap && window.bootstrap.Toast) {
      const instance = new window.bootstrap.Toast(toast, { delay: 3600 });
      toast.addEventListener("hidden.bs.toast", function () { toast.remove(); });
      instance.show();
    } else {
      toast.classList.add("show");
      window.setTimeout(function () { toast.remove(); }, 3600);
    }
  }

  function getStatusClass(category) {
    if (category === "No DR") return "status-no-dr";
    if (category === "Mild DR") return "status-mild-dr";
    if (category === "Severe DR") return "status-severe-dr";
    return "status-pending";
  }

  function requireSession() {
    const page = document.body.dataset.page;
    if (page !== "login" && getData(STORAGE_KEYS.session, null) !== "active") {
      window.location.replace("index.html");
      return false;
    }
    return true;
  }

  function renderShell() {
    const page = document.body.dataset.page;
    const title = document.body.dataset.title || "Screening workspace";
    const sidebarMount = document.getElementById("sidebar-mount");
    const headerMount = document.getElementById("header-mount");
    const footerMount = document.getElementById("footer-mount");
    if (!sidebarMount || !headerMount || !footerMount) return;

    const links = NAV_ITEMS.map(function (item) {
      const active = page === item.page ? " active" : "";
      return '<a class="sidebar-link' + active + '" href="' + item.href + '"' + (active ? ' aria-current="page"' : "") + '><i class="fa-solid ' +
        item.icon + '" aria-hidden="true"></i><span>' + item.label + "</span></a>";
    }).join("");

    sidebarMount.innerHTML = '<aside class="app-sidebar" id="app-sidebar" aria-label="Main navigation">' +
      '<a class="brand-lockup" href="dashboard.html"><img src="assets/images/retina-screening-logo.svg" alt="Retina screening logo">' +
      '<span class="brand-name">RetinaCare<span class="brand-caption">Screening workspace</span></span></a>' +
      '<div class="nav-section-label">Workspace</div><nav class="sidebar-nav">' + links +
      '</nav><div class="sidebar-bottom"><i class="fa-solid fa-shield-heart" aria-hidden="true"></i>Private demo on this device</div></aside>' +
      '<div class="sidebar-backdrop" id="sidebar-backdrop"></div>';

    headerMount.innerHTML = '<header class="app-header"><div class="header-leading">' +
      '<button class="mobile-menu-button" id="mobile-menu-button" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="app-sidebar"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>' +
      '<div><h1 class="header-title">' + escapeHTML(title) + '</h1><p class="header-subtitle">Diabetic retinopathy screening</p></div></div>' +
      '<div class="header-actions"><div class="user-chip"><span class="user-avatar"><i class="fa-solid fa-user-doctor" aria-hidden="true"></i></span><span>Administrator</span></div>' +
      '<button class="logout-button" id="logout-button" type="button"><i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i> <span>Log out</span></button></div></header>';
    footerMount.innerHTML = '<footer class="app-footer">RetinaCare demo workspace <span aria-hidden="true">·</span> For educational demonstration only</footer>';

    const menuButton = document.getElementById("mobile-menu-button");
    const sidebar = document.getElementById("app-sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    function closeMenu() {
      sidebar.classList.remove("is-open");
      backdrop.classList.remove("is-visible");
      menuButton.setAttribute("aria-expanded", "false");
    }
    menuButton.addEventListener("click", function () {
      const open = !sidebar.classList.contains("is-open");
      sidebar.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-visible", open);
      menuButton.setAttribute("aria-expanded", String(open));
    });
    backdrop.addEventListener("click", closeMenu);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
    document.getElementById("logout-button").addEventListener("click", function () {
      try {
        localStorage.removeItem(STORAGE_KEYS.session);
        window.location.href = "index.html";
      } catch (error) {
        console.error("Could not clear the demo session:", error);
        showToast("Unable to log out. Please check browser storage settings.", "error");
      }
    });
  }

  window.DRApp = {
    keys: STORAGE_KEYS,
    getData: getData,
    setData: setData,
    escapeHTML: escapeHTML,
    formatDate: formatDate,
    getTodayISO: getTodayISO,
    generateId: generateId,
    showToast: showToast,
    getStatusClass: getStatusClass
  };

  document.addEventListener("DOMContentLoaded", function () {
    seedDemoPatients();
    if (!requireSession()) return;
    if (document.body.dataset.page !== "login") renderShell();
  });
}());
