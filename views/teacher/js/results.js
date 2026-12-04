requireTeacher();
if (typeof setupLogout === "function") setupLogout();
if (typeof setupMobileMenu === "function") setupMobileMenu();

let allResults = [];
let teacherClasses = [];
let teacherSubjects = [];
let classSubjectMap = {};
let currentSessionId = null;
let currentTermId = null;
let editingResultId = null;

/* =========================================================
LOAD INITIAL DATA
========================================================= */
async function loadInitialData() {
  try {
    const dashboardRes = await apiRequest("/teacher/dashboard");
    if (dashboardRes.ok && dashboardRes.data?.dashboard) {
      const dashboard = dashboardRes.data.dashboard;
      
      if (dashboard.currentSession) currentSessionId = dashboard.currentSession._id;
      if (dashboard.currentTerm) currentTermId = dashboard.currentTerm._id;

      const classesMap = new Map();
      const subjectsMap = new Map();
      classSubjectMap = {};

      (dashboard.myAssignments || []).forEach(assignment => {
        if (assignment.class) {
          classesMap.set(assignment.class._id, assignment.class);
          if (!classSubjectMap[assignment.class._id]) classSubjectMap[assignment.class._id] = [];
        }
        if (assignment.subject) {
          subjectsMap.set(assignment.subject._id, assignment.subject);
          if (assignment.class) {
            classSubjectMap[assignment.class._id].push(assignment.subject);
          }
        }
      });

      teacherClasses = Array.from(classesMap.values());
      teacherSubjects = Array.from(subjectsMap.values());

      populateDropdown('filterSession', dashboard.currentSession, 'sessionName');
      populateDropdown('filterTerm', dashboard.currentTerm, 'termName');
      populateClassDropdown('filterClass');
      
      console.log("🌐 Loaded initial data.");
    }
  } catch (error) {
    console.error("Failed to load initial data:", error);
  }
}

/* =========================================================
HELPERS: POPULATE DROPDOWNS
========================================================= */
function populateDropdown(elementId, data, nameKey) {
  const select = document.getElementById(elementId);
  if (!select || !data) return;
  select.innerHTML = `<option value="${data._id}">${data[nameKey]}</option>`;
}

function populateClassDropdown(elementId) {
  const select = document.getElementById(elementId);
  if (!select) return;
  const isFilter = elementId.startsWith('filter');
  select.innerHTML = (isFilter ? '<option value="">All Classes</option>' : '<option value="">Select Class</option>') + 
    teacherClasses.map(c => `<option value="${c._id}">${c.className}</option>`).join("");
}

function populateSubjectDropdown(elementId, classId) {
  const select = document.getElementById(elementId);
  if (!select) return;
  
  let subjectsToShow = teacherSubjects;
  if (classId && classSubjectMap[classId]) {
    subjectsToShow = classSubjectMap[classId];
  }

  const isFilter = elementId.startsWith('filter');
  select.innerHTML = (isFilter ? '<option value="">All Subjects</option>' : '<option value="">Select Subject</option>') + 
    subjectsToShow.map(s => `<option value="${s._id}">${s.subjectName}</option>`).join("");
}

async function populateStudentDropdown(classId) {
  const select = document.getElementById("resultStudent");
  if (!select) return;
  if (!classId) {
    select.innerHTML = '<option value="">Select Class First</option>';
    return;
  }
  
  select.innerHTML = '<option value="">Loading students...</option>';
  try {
    const res = await apiRequest(`/admin/students?classId=${classId}`);
    if (res.ok) {
      const students = res.data?.students || [];
      if (students.length === 0) {
        select.innerHTML = '<option value="">No active students in this class</option>';
      } else {
        select.innerHTML = '<option value="">Select Student</option>' +
          students.map(s => `<option value="${s._id}">${s.fullname} (${s.admissionNumber})</option>`).join("");
      }
    } else {
      select.innerHTML = `<option value="">Error: ${res.data?.message || 'Access denied'}</option>`;
      console.error("Failed to load students:", res.data);
    }
  } catch (e) {
    select.innerHTML = '<option value="">Network error</option>';
    console.error("Network error loading students:", e);
  }
}

/* =========================================================
AUTO-CALCULATE TOTAL, GRADE, AND REMARK
========================================================= */
function calculateResult() {
  const test1 = parseFloat(document.getElementById("test1")?.value) || 0;
  const test2 = parseFloat(document.getElementById("test2")?.value) || 0;
  const exam = parseFloat(document.getElementById("exam")?.value) || 0;
  
  const total = test1 + test2 + exam;
  document.getElementById("total").textContent = total;
  
  let grade = "";
  let remark = "";
  
  if (total >= 70) { grade = "A"; remark = "Excellent"; }
  else if (total >= 60) { grade = "B"; remark = "Very Good"; }
  else if (total >= 50) { grade = "C"; remark = "Good"; }
  else if (total >= 45) { grade = "D"; remark = "Fair"; }
  else if (total >= 40) { grade = "E"; remark = "Pass"; }
  else { grade = "F"; remark = "Fail"; }
  
  document.getElementById("grade").textContent = grade;
  document.getElementById("remark").textContent = remark;
}

/* =========================================================
LOAD RESULTS
========================================================= */
async function loadResults() {
  const container = document.getElementById("resultsContainer");
  const loading = document.getElementById("resultsLoading");
  if (!container) return;
  if (loading) loading.classList.remove("hidden");
  container.innerHTML = "";

  try {
    const sessionId = document.getElementById("filterSession")?.value;
    const termId = document.getElementById("filterTerm")?.value;
    const classId = document.getElementById("filterClass")?.value;
    const subjectId = document.getElementById("filterSubject")?.value;

    let url = "/admin/results?";
    const params = new URLSearchParams();
    if (sessionId) params.append("sessionId", sessionId);
    if (termId) params.append("termId", termId);
    if (classId) params.append("classId", classId);
    if (subjectId) params.append("subjectId", subjectId);

    const response = await apiRequest(url + params.toString());
    if (!response.ok) throw new Error(response.data?.message || "Failed to load results.");

    allResults = response.data?.results || [];
    renderResults();
  } catch (error) {
    console.error("Failed to load results:", error);
    container.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-red-500">${escapeHTML(error.message)}</td></tr>`;
  } finally {
    if (loading) loading.classList.add("hidden");
  }
}

/* =========================================================
RENDER RESULTS
========================================================= */
function renderResults() {
  const container = document.getElementById("resultsContainer");
  if (!container) return;

  if (allResults.length === 0) {
    container.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-gray-500">No results found for the selected filters.</td></tr>`;
    return;
  }

  container.innerHTML = allResults.map((result) => `
    <tr class="hover:bg-gray-50 transition">
      <td class="px-6 py-4 text-sm font-medium text-gray-900">${escapeHTML(result.student?.fullname || 'N/A')}</td>
      <td class="px-6 py-4 text-sm text-gray-700">${result.test1 ?? '-'}</td>
      <td class="px-6 py-4 text-sm text-gray-700">${result.test2 ?? '-'}</td>
      <td class="px-6 py-4 text-sm text-gray-700">${result.exam ?? '-'}</td>
      <td class="px-6 py-4 text-sm font-bold text-gray-900">${result.total ?? '-'}</td>
      <td class="px-6 py-4 text-sm text-gray-700">${result.grade || '-'}</td>
      <td class="px-6 py-4">
        <span class="px-2 py-1 text-xs font-semibold rounded-full ${result.published ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}">
          ${result.published ? 'Published' : 'Draft'}
        </span>
      </td>
      <td class="px-6 py-4 text-right">
        <div class="flex justify-end gap-3">
          <button class="edit-result-btn text-blue-600 hover:text-blue-800 text-sm font-semibold" data-id="${result._id}">
            <i class="fa-solid fa-pen mr-1"></i> Edit
          </button>
          <button class="delete-result-btn text-red-600 hover:text-red-800 text-sm font-semibold" data-id="${result._id}">
            <i class="fa-solid fa-trash mr-1"></i> Delete
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

/* =========================================================
SAVE RESULT
========================================================= */
async function saveResult(event) {
  event.preventDefault();
  const saveBtn = document.getElementById("saveResultBtn");
  
  const studentId = document.getElementById("resultStudent").value;
  const subjectId = document.getElementById("resultSubject").value;
  const classId = document.getElementById("resultClass").value;
  const test1 = parseFloat(document.getElementById("test1").value);
  const test2 = parseFloat(document.getElementById("test2").value);
  const exam = parseFloat(document.getElementById("exam").value);

  const sessionId = currentSessionId;
  const termId = currentTermId;

  if (!studentId || !subjectId || !classId || !sessionId || !termId) {
    showMessage("resultFormMessage", "Please select Class, Subject, and Student.", "error");
    return;
  }

  if (isNaN(test1) || isNaN(test2) || isNaN(exam)) {
    showMessage("resultFormMessage", "Please enter valid scores.", "error");
    return;
  }

  setButtonLoading(saveBtn, true, "Saving...");

  try {
    const payload = { studentId, subjectId, classId, sessionId, termId, test1, test2, exam };
    const url = editingResultId ? `/admin/results/${editingResultId}` : "/admin/results";
    const method = editingResultId ? "PUT" : "POST";

    const response = await apiRequest(url, { method, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error(response.data?.message || "Failed to save result.");
    
    showMessage("resultFormMessage", response.data?.message || "Result saved!", "success");
    setTimeout(() => { closeResultModal(); loadResults(); }, 1000);
  } catch (error) {
    showMessage("resultFormMessage", error.message || "Failed to save result.", "error");
  } finally {
    setButtonLoading(saveBtn, false);
  }
}

/* =========================================================
UI HELPERS & EVENT LISTENERS
========================================================= */
function closeResultModal() {
  document.getElementById("resultModal")?.classList.add("hidden");
  document.getElementById("resultModal")?.classList.remove("flex");
  editingResultId = null;
  document.getElementById("resultForm")?.reset();
  
  document.getElementById("total").textContent = "0";
  document.getElementById("grade").textContent = "-";
  document.getElementById("remark").textContent = "-";
  
  document.getElementById("resultSubject").innerHTML = '<option value="">Select Class First</option>';
  document.getElementById("resultStudent").innerHTML = '<option value="">Select Class First</option>';
}

function showMessage(id, msg, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = `p-3 rounded-lg text-sm font-medium ${type === "error" ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"}`;
  el.classList.remove("hidden");
}

function setButtonLoading(btn, isLoading, text) {
  if (!btn) return;
  btn.disabled = isLoading;
  btn.innerHTML = isLoading ? `<i class="fa-solid fa-spinner fa-spin mr-1"></i> ${text}` : `<i class="fa-solid fa-save mr-1"></i> Save Result`;
}

function escapeHTML(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadInitialData();
  await loadResults();

  // Filter Listeners
  document.getElementById("filterClass")?.addEventListener("change", (e) => populateSubjectDropdown('filterSubject', e.target.value));
  document.getElementById("applyFiltersBtn")?.addEventListener("click", loadResults);

  // Auto-calculation Listeners
  document.getElementById("test1")?.addEventListener("input", calculateResult);
  document.getElementById("test2")?.addEventListener("input", calculateResult);
  document.getElementById("exam")?.addEventListener("input", calculateResult);

  // Modal Open Listener
  document.getElementById("addResultBtn")?.addEventListener("click", () => {
    editingResultId = null;
    document.getElementById("resultFormMessage")?.classList.add("hidden");
    document.getElementById("resultForm")?.reset();
    
    document.getElementById("total").textContent = "0";
    document.getElementById("grade").textContent = "-";
    document.getElementById("remark").textContent = "-";
    
    populateClassDropdown('resultClass');
    document.getElementById("resultSubject").innerHTML = '<option value="">Select Class First</option>';
    document.getElementById("resultStudent").innerHTML = '<option value="">Select Class First</option>';
    
    document.getElementById("resultModal")?.classList.remove("hidden");
    document.getElementById("resultModal")?.classList.add("flex");
  });

  // Modal Dropdown Chaining
  document.getElementById("resultClass")?.addEventListener("change", (e) => {
    populateSubjectDropdown('resultSubject', e.target.value);
    document.getElementById("resultStudent").innerHTML = '<option value="">Select Subject First</option>';
  });

  document.getElementById("resultSubject")?.addEventListener("change", (e) => {
    const classId = document.getElementById("resultClass").value;
    if (classId && e.target.value) {
      populateStudentDropdown(classId);
    } else {
      document.getElementById("resultStudent").innerHTML = '<option value="">Select Subject First</option>';
    }
  });

  document.getElementById("closeResultModal")?.addEventListener("click", closeResultModal);
  document.getElementById("cancelResultBtn")?.addEventListener("click", closeResultModal);
  document.getElementById("resultForm")?.addEventListener("submit", saveResult);

  // Edit and Delete Button Listeners (Event Delegation)
  document.addEventListener("click", async (e) => {
    const deleteBtn = e.target.closest(".delete-result-btn");
    if (deleteBtn) {
      const resultId = deleteBtn.dataset.id;
      if (!confirm("Are you sure you want to delete this result? This cannot be undone.")) return;
      try {
        const res = await apiRequest(`/admin/results/${resultId}`, { method: "DELETE" });
        if (res.ok) {
          alert("Result deleted successfully.");
          loadResults();
        } else {
          alert(res.data?.message || "Failed to delete result.");
        }
      } catch (error) {
        alert("Network error. Please try again.");
      }
    }

    const editBtn = e.target.closest(".edit-result-btn");
    if (editBtn) {
      const resultId = editBtn.dataset.id;
      const result = allResults.find(r => r._id === resultId);
      if (!result) return;

      editingResultId = resultId;
      document.getElementById("resultFormMessage")?.classList.add("hidden");
      
      populateClassDropdown('resultClass');
      document.getElementById("resultClass").value = result.class._id;
      
      populateSubjectDropdown('resultSubject', result.class._id);
      document.getElementById("resultSubject").value = result.subject._id;
      
      await populateStudentDropdown(result.class._id);
      document.getElementById("resultStudent").value = result.student._id;
      
      document.getElementById("test1").value = result.test1;
      document.getElementById("test2").value = result.test2;
      document.getElementById("exam").value = result.exam;
      
      calculateResult();
      
      document.getElementById("resultModal")?.classList.remove("hidden");
      document.getElementById("resultModal")?.classList.add("flex");
    }
  });
});