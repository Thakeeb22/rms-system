function showMessage(elementId, message, type = "error") {
  const element = document.getElementById(elementId);

  if (!element) return;

  element.textContent = message;
  element.classList.remove("hidden");

  if (type === "error") {
    element.classList.remove("text-green-600");
    element.classList.add("text-red-600");
  } else {
    element.classList.remove("text-red-600");
    element.classList.add("text-green-600");
  }
}

function hideMessage(elementId) {
  const element = document.getElementById(elementId);

  if (!element) return;

  element.classList.add("hidden");
}

function setButtonLoading(button, loading, text = "Loading...") {
  if (!button) return;

  if (loading) {
    button.disabled = true;
    button.dataset.originalHTML = button.innerHTML;

    button.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin mr-2"></i>
      ${text}
    `;
  } else {
    button.disabled = false;

    if (button.dataset.originalHTML) {
      button.innerHTML = button.dataset.originalHTML;
      delete button.dataset.originalHTML;
    }
  }
}
function setupLogout() {
  const logoutBtn = document.getElementById("logoutBtn");
  const mobileLogoutBtn = document.getElementById("mobileLogoutBtn");

  // Desktop logout
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      logout();
    });
  }

  // Mobile logout
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener("click", () => {
      logout();
    });
  }
}
function setupMobileMenu() {
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileMenu = document.getElementById("mobileMenu");
  const closeMobileMenu = document.getElementById("closeMobileMenu");
  const mobileMenuOverlay = document.getElementById("mobileMenuOverlay");

  if (!mobileMenuBtn || !mobileMenu) return;

  function openMobileMenu() {
    mobileMenu.classList.remove("hidden");
    mobileMenuBtn.setAttribute("aria-expanded", "true");
  }

  function closeMobileNavigation() {
    mobileMenu.classList.add("hidden");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  }

  mobileMenuBtn.addEventListener("click", openMobileMenu);

  if (closeMobileMenu) {
    closeMobileMenu.addEventListener("click", closeMobileNavigation);
  }

  if (mobileMenuOverlay) {
    mobileMenuOverlay.addEventListener("click", closeMobileNavigation);
  }
}
/**
 * Fetches the current session and updates the UI element.
 * Call this function on any page that needs to display the current session.
 */
async function loadCurrentSessionDisplay() {
  // Change "currentSession" to whatever ID you used in your HTML if it's different
  const sessionDisplay = document.getElementById("currentSession");

  if (!sessionDisplay) return;

  try {
    const response = await apiRequest("/admin/sessions");

    if (response.ok && response.data?.sessions) {
      const currentSession = response.data.sessions.find((s) => s.isCurrent);
      sessionDisplay.textContent = currentSession
        ? currentSession.sessionName
        : "Not Set";
    } else {
      sessionDisplay.textContent = "Not Set";
    }
  } catch (error) {
    console.error("Failed to load current session:", error);
    sessionDisplay.textContent = "Not Set";
  }
}
/**
 * Fetches the current term and updates the UI element.
 * Call this function on any page that needs to display the current term.
 */
async function loadCurrentTermDisplay() {
  const termDisplay = document.getElementById("currentTerm");

  if (!termDisplay) return;

  try {
    const response = await apiRequest("/admin/terms");

    if (response.ok && response.data?.terms) {
      const currentTerm = response.data.terms.find((t) => t.isCurrent);
      termDisplay.textContent = currentTerm ? currentTerm.termName : "Not Set";
    } else {
      termDisplay.textContent = "Not Set";
    }
  } catch (error) {
    console.error("Failed to load current term:", error);
    termDisplay.textContent = "Not Set";
  }
}
/**
 * Fetches the current school details and updates the UI elements dynamically.
 */
async function loadSchoolDetailsDisplay() {
  try {
    // Use the global apiRequest function which automatically handles the token
    if (typeof apiRequest === 'function') {
      const res = await apiRequest('/admin/school/me');
      if (res.ok && res.data?.school) {
        applySchoolName(res.data.school.name);
      }
    }
  } catch (error) {
    console.error("Failed to load dynamic school name:", error);
  }
}

/**
 * Applies the school name to all relevant elements on the page.
 */
function applySchoolName(schoolName) {
  if (!schoolName) return;

  // 1. Update browser tab title (replaces "Edulog Academy" or "Edulog")
  document.title = document.title.replace(/School Name/gi, schoolName);
  
  // 2. Update ANY element with the class 'dynamic-school-name'
  document.querySelectorAll('.dynamic-school-name').forEach(el => {
    el.textContent = schoolName;
  });

  // 3. Update specific IDs if they exist (for backward compatibility)
  ['pageSchoolName', 'sidebarSchoolName', 'footerSchoolName'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = schoolName;
  });
}
/**
 * Checks the school's subscription plan and restricts UI elements accordingly.
 */
async function applySubscriptionRestrictions() {
  try {
    const res = await apiRequest("/admin/school/me");
    if (!res.ok) return;
    
    const plan = res.data.school.subscriptionPlan || "free";
    
    // 1. BLOCK OFFLINE MODE (Service Worker) FOR FREE PLANS
    if (plan === "free" && "serviceWorker" in navigator) {
      console.log("ℹ️ Offline mode disabled for Free plan.");
      // Do NOT register the service worker
    } else if (plan !== "free" && "serviceWorker" in navigator) {
      // Register service worker for Basic/Premium
      navigator.serviceWorker.register("../sw.js").catch(console.error);
    }

    // 2. HIDE/DISABLE FEATURE BUTTONS BASED ON PLAN
    const featureMap = {
      free: {
        bulkPromotion: false,
        idCards: false,
        assessments: false,
        attendance: false,
        annualReports: false,
        analytics: false
      },
      basic: {
        bulkPromotion: true,
        idCards: true,
        assessments: true,
        attendance: true,
        annualReports: true,
        analytics: false
      },
      premium: {
        bulkPromotion: true,
        idCards: true,
        assessments: true,
        attendance: true,
        annualReports: true,
        analytics: true
      }
    };

    const access = featureMap[plan];

    // Hide elements with data-feature="..."
    Object.keys(access).forEach(feature => {
      if (!access[feature]) {
        // Hide navigation links
        document.querySelectorAll(`[data-feature="${feature}"]`).forEach(el => {
          el.style.display = "none";
        });
        // Disable buttons
        document.querySelectorAll(`[data-feature-button="${feature}"]`).forEach(el => {
          el.disabled = true;
          el.title = "Upgrade to Basic or Premium to unlock this feature";
          el.classList.add("opacity-50", "cursor-not-allowed");
        });
      }
    });

  } catch (error) {
    console.error("Failed to apply subscription restrictions:", error);
  }
}

// Call this on page load for all admin/teacher pages
document.addEventListener("DOMContentLoaded", () => {
  if (typeof applySubscriptionRestrictions === "function") {
    applySubscriptionRestrictions();
  }
});
