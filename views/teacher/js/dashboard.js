// 1. Enforce teacher role using the existing guard system
requireTeacher();

// 2. Setup generic utilities
if (typeof setupLogout === 'function') setupLogout();
if (typeof setupMobileMenu === 'function') setupMobileMenu();

let dashboardData = null;

/* =========================================================
CACHE VALIDATION HELPER
========================================================= */
function getValidCachedDashboard() {
  const cachedData = localStorage.getItem('cached_teacher_dashboard');
  if (!cachedData) return null;

  let parsed;
  try {
    parsed = JSON.parse(cachedData);
  } catch (e) {
    console.warn('⚠️ Invalid cached dashboard JSON, clearing cache');
    localStorage.removeItem('cached_teacher_dashboard');
    return null;
  }

  const currentUser = getUser();
  const currentUserId = currentUser?.id;
  const cachedTeacherId = parsed?.teacher?._id;

  if (!currentUserId || !cachedTeacherId) {
    console.warn('⚠️ Missing user ID or cached teacher ID, clearing cache');
    localStorage.removeItem('cached_teacher_dashboard');
    return null;
  }

  if (String(cachedTeacherId) !== String(currentUserId)) {
    console.warn('⚠️ Cached data belongs to different user, clearing cache');
    localStorage.removeItem('cached_teacher_dashboard');
    return null;
  }

  return parsed;
}

/* =========================================================
LOAD DASHBOARD (With Offline Caching)
========================================================= */
async function loadDashboard() {
  try {
    // ✅ OFFLINE CHECK: If offline, load from cache (with identity verification)
    if (!navigator.onLine) {
      const cachedData = getValidCachedDashboard();
      if (cachedData) {
        dashboardData = cachedData;
        renderTeacherInfo();
        renderStats();
        renderAssignments();
        renderRecentResults();
        showOfflineBanner();
        console.log('📴 Teacher dashboard loaded from offline cache');
        return;
      } else {
        alert('No cached data available or session mismatch. Please connect to the internet.');
        return;
      }
    }

    // ✅ ONLINE: Fetch fresh data from server
    const response = await apiRequest("/teacher/dashboard");
    if (!response.ok) {
      throw new Error(response.data?.message || "Failed to load dashboard.");
    }

    dashboardData = response.data?.dashboard;

    // ✅ Cache the data (only if it belongs to current user)
    const currentUserId = getUser()?.id;
    if (dashboardData?.teacher?._id && currentUserId) {
      if (String(dashboardData.teacher._id) === String(currentUserId)) {
        localStorage.setItem('cached_teacher_dashboard', JSON.stringify(dashboardData));
      } else {
        console.warn('⚠️ Cache save skipped: teacher ID mismatch');
      }
    } else {
      console.warn('⚠️ Cache save skipped: missing user ID or teacher ID');
    }

    renderTeacherInfo();
    renderStats();
    renderAssignments();
    renderRecentResults();
    hideOfflineBanner();
    console.log('🌐 Teacher dashboard loaded fresh and cached');

  } catch (error) {
    console.error("Failed to load dashboard:", error);

    // ✅ FALLBACK: Try to use cached data (with identity verification)
    const cachedData = getValidCachedDashboard();
    if (cachedData) {
      dashboardData = cachedData;
      renderTeacherInfo();
      renderStats();
      renderAssignments();
      renderRecentResults();
      showOfflineBanner();
      console.log('⚠️ Network failed, fell back to cached dashboard data');
    } else {
      alert('Network error. Please reconnect and try again.');
    }
  }
}

/* =========================================================
RENDER TEACHER INFO
========================================================= */
function renderTeacherInfo() {
  if (!dashboardData) return;
  const { teacher, currentSession, currentTerm, myAssignments } = dashboardData;
  
  document.getElementById("teacherName").textContent = teacher.fullname || "Teacher";
  document.getElementById("currentSession").textContent = currentSession?.sessionName || "Not Set";
  document.getElementById("currentTerm").textContent = currentTerm?.termName || "Not Set";
  
  const assignedClassEl = document.getElementById("assignedClass");
  
  // ✅ Check if they are a Class Teacher (Homeroom)
  if (teacher.assignedClass && teacher.assignedClass.className) {
    assignedClassEl.textContent = teacher.assignedClass.className;
    assignedClassEl.title = "You are the Class Teacher for this class";
    assignedClassEl.className = "text-blue-100 font-semibold";
  }
  // ✅ Fallback: If they are only a Subject Teacher
  else if (myAssignments && myAssignments.length > 0) {
    const uniqueClasses = [...new Set(myAssignments.map(a => a.class?.className))];
    assignedClassEl.textContent = `Subject Teacher (${uniqueClasses.join(', ')})`;
    assignedClassEl.title = "You are a Subject Teacher, not a Class Teacher";
    assignedClassEl.className = "text-gray-600";
  }
  // ✅ Fallback: No assignments at all
  else {
    assignedClassEl.textContent = "None";
    assignedClassEl.className = "text-gray-400";
  }
}

/* =========================================================
RENDER STATS
========================================================= */
function renderStats() {
  if (!dashboardData) return;

  document.getElementById("statStudents").textContent = dashboardData.totalStudents || 0;
  document.getElementById("statSubjects").textContent = dashboardData.totalAssignments || 0;
  document.getElementById("statResults").textContent = dashboardData.totalResults || 0;
  document.getElementById("statPublished").textContent = dashboardData.publishedResults || 0;
  document.getElementById("statUnpublished").textContent = dashboardData.unpublishedResults || 0;
  document.getElementById("statAssessments").textContent = dashboardData.totalAssessments || 0;

  // My Class Students card - only show for class teachers (has assignedClass)
  const myClassCard = document.getElementById("statMyClassStudentsCard");
  const myClassCount = document.getElementById("statMyClassStudents");
  const hasAssignedClass = dashboardData.teacher?.assignedClass;

  if (myClassCard && myClassCount) {
    if (hasAssignedClass) {
      myClassCard.classList.remove("hidden");
      myClassCount.textContent = dashboardData.myClassStudents || 0;
    } else {
      myClassCard.classList.add("hidden");
    }
  }
}

/* =========================================================
RENDER ASSIGNMENTS
========================================================= */
function renderAssignments() {
  const container = document.getElementById("assignmentsContainer");
  const loading = document.getElementById("assignmentsLoading");
  
  if (!container) return;
  if (loading) loading.classList.add("hidden");
  
  if (!dashboardData || !dashboardData.myAssignments || dashboardData.myAssignments.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <i class="fa-solid fa-book-open text-4xl mb-3 text-gray-300"></i>
        <p class="font-semibold">No subject assignments</p>
        <p class="text-sm mt-1">Contact admin to assign subjects to you.</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = dashboardData.myAssignments
    .map(
      (assignment) => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <i class="fa-solid fa-book text-blue-500"></i>
            </div>
            <div>
              <p class="font-semibold text-gray-800">${escapeHTML(assignment.subject?.subjectName || "N/A")}</p>
              <p class="text-xs text-gray-500">Class: ${escapeHTML(assignment.class?.className || "N/A")}</p>
            </div>
          </div>
          <a href="./results.html?subjectId=${assignment.subject?._id}&classId=${assignment.class?._id}" class="px-3 py-1.5 bg-blue-500 text-white text-xs font-semibold rounded-lg hover:bg-blue-600 transition">
            Enter Marks
          </a>
        </div>
      `
    )
    .join("");
}

/* =========================================================
RENDER RECENT RESULTS
========================================================= */
function renderRecentResults() {
  const container = document.getElementById("recentResultsContainer");
  const loading = document.getElementById("recentResultsLoading");
  
  if (!container) return;
  if (loading) loading.classList.add("hidden");
  
  if (!dashboardData || !dashboardData.recentResults || dashboardData.recentResults.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <i class="fa-solid fa-chart-column text-4xl mb-3 text-gray-300"></i>
        <p class="font-semibold">No recent results</p>
        <p class="text-sm mt-1">Start entering results for your students.</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = dashboardData.recentResults
    .map(
      (result) => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
              <i class="fa-solid fa-user-graduate text-purple-500"></i>
            </div>
            <div>
              <p class="font-semibold text-gray-800">${escapeHTML(result.student?.fullname || "N/A")}</p>
              <p class="text-xs text-gray-500">${escapeHTML(result.subject?.subjectName || "N/A")} • ${result.total}/100</p>
            </div>
          </div>
          <div class="text-right">
            <span class="px-2 py-1 text-xs font-semibold rounded-full ${getGradeColor(result.grade)}">
              ${result.grade}
            </span>
            <p class="text-xs mt-1 ${result.published ? "text-green-600" : "text-yellow-600"}">
              ${result.published ? "Published" : "Pending"}
            </p>
          </div>
        </div>
      `
    )
    .join("");
}

/* =========================================================
OFFLINE BANNER CONTROLS
========================================================= */
function showOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (banner) {
    banner.classList.remove('hidden');
  }
}

function hideOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (banner) {
    banner.classList.add('hidden');
  }
}

/* =========================================================
LISTEN FOR ONLINE/OFFLINE EVENTS
========================================================= */
window.addEventListener('online', () => {
  console.log('🌐 Back online! Refreshing dashboard...');
  hideOfflineBanner();
  loadDashboard();
});

window.addEventListener('offline', () => {
  console.log('📴 Went offline. Showing cached dashboard.');
  showOfflineBanner();
});

/* =========================================================
HELPERS
========================================================= */
function getGradeColor(grade) {
  const colors = {
    A: "bg-green-100 text-green-600",
    B: "bg-blue-100 text-blue-600",
    C: "bg-yellow-100 text-yellow-600",
    D: "bg-orange-100 text-orange-600",
    E: "bg-red-100 text-red-600",
    F: "bg-red-200 text-red-700",
  };
  return colors[grade] || "bg-gray-100 text-gray-600";
}

function escapeHTML(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, "")
    .replace(/'/g, "'");
}

/* =========================================================
INITIALIZE
========================================================= */
document.addEventListener("DOMContentLoaded", async () => {
  await loadDashboard();
});