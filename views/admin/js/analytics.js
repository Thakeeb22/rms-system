requireAdmin();
if (typeof setupLogout === "function") setupLogout();
if (typeof setupMobileMenu === "function") setupMobileMenu();

let charts = {};

/* =========================================================
LOAD ANALYTICS
========================================================= */
async function loadAnalytics() {
  const loading = document.getElementById("analyticsLoading");
  const content = document.getElementById("analyticsContent");
  const upgradeBanner = document.getElementById("upgradeBanner");
  const emptyState = document.getElementById("emptyState");

  if (loading) loading.classList.remove("hidden");
  if (content) content.classList.add("hidden");
  if (upgradeBanner) upgradeBanner.classList.add("hidden");
  if (emptyState) emptyState.classList.add("hidden");

  try {
    const res = await apiRequest("/admin/analytics");

    if (res.status === 403) {
      // Not a premium user
      if (loading) loading.classList.add("hidden");
      if (upgradeBanner) upgradeBanner.classList.remove("hidden");
      return;
    }

    if (!res.ok) {
      throw new Error(res.data?.message || "Failed to load analytics.");
    }

    const data = res.data.analytics;

    // Check if there's any data
    const hasData =
      data.totalStudents > 0 ||
      data.totalResults > 0 ||
      data.performanceByClass.length > 0;

    if (!hasData) {
      if (loading) loading.classList.add("hidden");
      if (emptyState) emptyState.classList.remove("hidden");
      return;
    }

    // Update stat cards
    document.getElementById("statStudents").textContent = data.totalStudents;
    document.getElementById("statTeachers").textContent = data.totalTeachers;
    document.getElementById("statClasses").textContent = data.totalClasses;
    document.getElementById("statResults").textContent = data.totalResults;

    // Render charts
    renderPerformanceChart(data.performanceByClass);
    renderGradeChart(data.gradeDistribution);
    renderSubjectChart(data.subjectPerformance);
    renderAttendanceChart(data.attendance);

    if (loading) loading.classList.add("hidden");
    if (content) content.classList.remove("hidden");
  } catch (error) {
    console.error("Failed to load analytics:", error);
    if (loading) loading.classList.add("hidden");
    if (emptyState) {
      emptyState.classList.remove("hidden");
      emptyState.innerHTML = `
        <i class="fa-solid fa-triangle-exclamation text-6xl text-red-300 mb-4"></i>
        <h3 class="text-xl font-bold text-gray-700 mb-2">Could not load analytics</h3>
        <p class="text-gray-500">${error.message}</p>
      `;
    }
  }
} // ✅ CLOSING BRACE ADDED HERE

/* =========================================================
CHART RENDERING FUNCTIONS
========================================================= */
function renderPerformanceChart(performanceByClass) {
  const ctx = document.getElementById("performanceChart");
  if (!ctx) return;
  if (charts.performance) charts.performance.destroy();

  charts.performance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: performanceByClass.map((p) => p.className),
      datasets: [
        {
          label: "Average Score",
          data: performanceByClass.map((p) => p.average),
          backgroundColor: "rgba(59, 130, 246, 0.7)",
          borderColor: "rgba(59, 130, 246, 1)",
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `Average: ${ctx.parsed.y}/100`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          grid: { color: "rgba(0,0,0,0.05)" },
        },
        x: { grid: { display: false } },
      },
    },
  });
}

function renderGradeChart(gradeDistribution) {
  const ctx = document.getElementById("gradeChart");
  if (!ctx) return;
  if (charts.grade) charts.grade.destroy();

  const labels = Object.keys(gradeDistribution);
  const data = Object.values(gradeDistribution);
  const colors = [
    "#16a34a", // A - green
    "#2563eb", // B - blue
    "#ca8a04", // C - yellow
    "#ea580c", // D - orange
    "#dc2626", // E - red
    "#991b1b", // F - dark red
  ];

  charts.grade = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: labels,
      datasets: [
        {
          data: data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "right",
          labels: { padding: 15, font: { size: 12 } },
        },
      },
    },
  });
}

function renderSubjectChart(subjectPerformance) {
  const ctx = document.getElementById("subjectChart");
  if (!ctx) return;
  if (charts.subject) charts.subject.destroy();

  const topSubjects = subjectPerformance.slice(0, 8);

  charts.subject = new Chart(ctx, {
    type: "bar",
    data: {
      labels: topSubjects.map((s) => s.subjectName),
      datasets: [
        {
          label: "Average Score",
          data: topSubjects.map((s) => s.average),
          backgroundColor: "rgba(168, 85, 247, 0.7)",
          borderColor: "rgba(168, 85, 247, 1)",
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    },
    options: {
      indexAxis: "y", // Horizontal bar chart
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `Average: ${ctx.parsed.x}/100`,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          max: 100,
          grid: { color: "rgba(0,0,0,0.05)" },
        },
        y: { grid: { display: false } },
      },
    },
  });
}

function renderAttendanceChart(attendance) {
  const ctx = document.getElementById("attendanceChart");
  if (!ctx) return;
  if (charts.attendance) charts.attendance.destroy();

  charts.attendance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Present", "Absent", "Late"],
      datasets: [
        {
          data: [attendance.present, attendance.absent, attendance.late],
          backgroundColor: ["#16a34a", "#dc2626", "#f59e0b"],
          borderWidth: 2,
          borderColor: "#fff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "right",
          labels: { padding: 15, font: { size: 12 } },
        },
      },
    },
  });
}

/* =========================================================
EVENT LISTENERS
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  loadAnalytics();
  document.getElementById("refreshBtn")?.addEventListener("click", loadAnalytics);
});