requireTeacher();

let isClassTeacher = false;
let allTeacherStudents = [];
let teacherAssignedClassId = null;

/* =========================================================
LOAD INITIAL DATA (With Offline Caching)
========================================================= */
async function loadInitialData() {
  // ✅ OFFLINE CHECK: If offline, try to load from cache
  if (!navigator.onLine) {
    const cachedClassInfo = localStorage.getItem('cached_teacher_class_info');
    if (cachedClassInfo) {
      const classInfo = JSON.parse(cachedClassInfo);
      isClassTeacher = classInfo.isClassTeacher;
      teacherAssignedClassId = classInfo.classId;
      
      const classSpan = document.getElementById("myClassName");
      const addBtn = document.getElementById("addNewStudentBtn");
      const warning = document.getElementById("subjectTeacherWarning");
      
      if (isClassTeacher) {
        classSpan.textContent = classInfo.className || "Cached Class";
        addBtn.classList.remove("hidden");
        warning.classList.add("hidden");
      } else {
        classSpan.textContent = "Not Assigned";
        addBtn.classList.add("hidden");
        warning.classList.remove("hidden");
      }
      console.log("📴 Loaded class info from offline cache.");
    }
    await loadStudents();
    return;
  }

  // ✅ ONLINE: Fetch fresh data
  try {
    const dashboardRes = await apiRequest("/teacher/dashboard");
    if (dashboardRes.ok && dashboardRes.data?.dashboard) {
      const assignedClass = dashboardRes.data.dashboard.teacher.assignedClass;
      const classSpan = document.getElementById("myClassName");
      const addBtn = document.getElementById("addNewStudentBtn");
      const warning = document.getElementById("subjectTeacherWarning");

      if (assignedClass) {
        isClassTeacher = true;
        teacherAssignedClassId = assignedClass._id;
        classSpan.textContent = assignedClass.className;
        addBtn.classList.remove("hidden");
        warning.classList.add("hidden");
        
        localStorage.setItem('cached_teacher_class_info', JSON.stringify({
          isClassTeacher: true,
          classId: assignedClass._id,
          className: assignedClass.className
        }));
      } else {
        isClassTeacher = false;
        teacherAssignedClassId = null;
        classSpan.textContent = "Not Assigned";
        addBtn.classList.add("hidden");
        warning.classList.remove("hidden");
        
        localStorage.setItem('cached_teacher_class_info', JSON.stringify({
          isClassTeacher: false,
          classId: null,
          className: null
        }));
      }
    }
    await loadStudents();
  } catch (error) {
    console.error("Failed to load initial data:", error);
    const cachedClassInfo = localStorage.getItem('cached_teacher_class_info');
    if (cachedClassInfo) {
      const classInfo = JSON.parse(cachedClassInfo);
      isClassTeacher = classInfo.isClassTeacher;
      teacherAssignedClassId = classInfo.classId;
      
      const classSpan = document.getElementById("myClassName");
      const addBtn = document.getElementById("addNewStudentBtn");
      const warning = document.getElementById("subjectTeacherWarning");
      
      if (isClassTeacher) {
        classSpan.textContent = classInfo.className || "Cached Class";
        addBtn.classList.remove("hidden");
        warning.classList.add("hidden");
      } else {
        classSpan.textContent = "Not Assigned";
        addBtn.classList.add("hidden");
        warning.classList.remove("hidden");
      }
    }
    await loadStudents();
  }
}

// Bulk Selection Variables
const selectAllCheckbox = document.getElementById("selectAllStudents");
const bulkActionsBar = document.getElementById("bulkActionsBar");
const selectedCountSpan = document.getElementById("selectedCount");
const clearSelectionBtn = document.getElementById("clearSelectionBtn");

function updateBulkSelection() {
  const checkboxes = document.querySelectorAll(".student-checkbox:checked");
  const count = checkboxes.length;
  if (selectedCountSpan) selectedCountSpan.textContent = count;
  if (count > 0) {
    bulkActionsBar?.classList.remove("hidden");
  } else {
    bulkActionsBar?.classList.add("hidden");
  }
  const allCheckboxes = document.querySelectorAll(".student-checkbox");
  if (selectAllCheckbox) {
    selectAllCheckbox.checked = allCheckboxes.length > 0 && count === allCheckboxes.length;
  }
}

if (selectAllCheckbox) {
  selectAllCheckbox.addEventListener("change", (e) => {
    const checkboxes = document.querySelectorAll(".student-checkbox");
    checkboxes.forEach((cb) => (cb.checked = e.target.checked));
    updateBulkSelection();
  });
}

if (clearSelectionBtn) {
  clearSelectionBtn.addEventListener("click", () => {
    const checkboxes = document.querySelectorAll(".student-checkbox");
    checkboxes.forEach((cb) => (cb.checked = false));
    if (selectAllCheckbox) selectAllCheckbox.checked = false;
    updateBulkSelection();
  });
}

document.addEventListener("change", (e) => {
  if (e.target.classList.contains("student-checkbox")) {
    updateBulkSelection();
  }
});

/* =========================================================
LOAD STUDENTS (With Offline Caching)
========================================================= */
async function loadStudents() {
  const container = document.getElementById("studentsContainer");
  const loading = document.getElementById("studentsLoading");
  if (!container) return;
  if (loading) loading.classList.remove("hidden");
  container.innerHTML = "";

  if (!navigator.onLine) {
    const cachedStudents = localStorage.getItem('cached_teacher_students_list');
    if (cachedStudents) {
      const students = JSON.parse(cachedStudents);
      
      // ✅ ADD THIS LINE: Save the cached students to memory so the View modal can use them!
      allTeacherStudents = students; 
      
      renderStudents(students);
      console.log("📴 Loaded students from offline cache.");
      if (loading) loading.classList.add("hidden");
      return;
    } else {
      container.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-gray-500">No cached students available. Please connect to the internet.</td></tr>`;
      if (loading) loading.classList.add("hidden");
      return;
    }
  }

  try {
    const response = await apiRequest("/admin/students");
    if (!response.ok) throw new Error(response.data?.message || "Failed to load students.");
    const students = response.data?.students || [];
    
    // ✅ Save to memory for online mode as well
    allTeacherStudents = students; 
    
    localStorage.setItem('cached_teacher_students_list', JSON.stringify(students));
    renderStudents(students);
  } catch (error) {
    console.error("Failed to load students:", error);
    const cachedStudents = localStorage.getItem('cached_teacher_students_list');
    if (cachedStudents) {
      const students = JSON.parse(cachedStudents);
      allTeacherStudents = students; // ✅ Save to memory for fallback mode
      renderStudents(students);
      console.log("⚠️ Network failed, fell back to cached students.");
    } else {
      container.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-red-500">${escapeHTML(error.message)}</td></tr>`;
    }
  } finally {
    if (loading) loading.classList.add("hidden");
  }
}

/* =========================================================
RENDER STUDENTS
========================================================= */
function renderStudents(students) {
  const container = document.getElementById("studentsContainer");
  if (!container) return;
  if (students.length === 0) {
    container.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-gray-500">No students in your class yet.</td></tr>`;
    return;
  }
  container.innerHTML = students.map((student) => {
    const isGraduated = student.status === "Graduated";
    const isTransferred = student.status === "Transferred";
    const isInactive = !student.isActive;
    const canPromote = !isGraduated && !isTransferred && !isInactive;
    return `
      <tr class="hover:bg-gray-50 transition">
        <td class="p-4">
          <input type="checkbox" class="student-checkbox w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" value="${escapeHTML(student._id)}" />
        </td>
        <td class="px-6 py-4 text-sm font-medium text-gray-900">${escapeHTML(student.admissionNumber)}</td>
        <td class="px-6 py-4 text-sm text-gray-700">${escapeHTML(student.fullname)}</td>
        <td class="px-6 py-4 text-sm text-gray-700">${escapeHTML(student.guardianName)} <br><span class="text-xs text-gray-500">${escapeHTML(student.guardianPhone)}</span></td>
        <td class="px-6 py-4 text-sm text-gray-700">${escapeHTML(student.gender)}</td>
        <td class="px-6 py-4">
          <span class="px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(student.status)}">${escapeHTML(student.status)}</span>
        </td>
        <td class="px-6 py-4 text-right">
          <div class="flex justify-end gap-3">
            <button class="edit-student-btn text-blue-600 hover:text-blue-800 text-sm font-semibold" data-id="${student._id}">
              <i class="fa-solid fa-pen-to-square mr-1"></i> Edit
            </button>
            <button class="view-student-btn text-blue-600 hover:text-blue-800 text-sm font-semibold" data-id="${student._id}">
              <i class="fa-solid fa-eye mr-1"></i> View
            </button>
            ${canPromote ? `
              <button class="promote-student-btn text-indigo-600 hover:text-indigo-800 text-sm font-semibold" data-id="${student._id}">
                <i class="fa-solid fa-arrow-up mr-1"></i> Promote
              </button>
            ` : '<span class="text-xs text-gray-400">No actions</span>'}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/* =========================================================
CREATE STUDENT (With Offline Queue Support)
========================================================= */
async function createStudent(event) {
  event.preventDefault();
  const saveBtn = document.getElementById("createStudentBtn");
  const photoInput = document.getElementById("teacherStudentPhoto");
  let photoBase64 = "";

  if (photoInput.files && photoInput.files[0]) {
    if (photoInput.files[0].size > 2 * 1024 * 1024) {
      showMessage("studentFormMessage", "Photo must be less than 2MB.", "error");
      return;
    }
    try {
      photoBase64 = await convertToBase64(photoInput.files[0]);
    } catch (error) {
      showMessage("studentFormMessage", "Error processing image.", "error");
      return;
    }
  }

  const payload = {
    admissionNumber: document.getElementById("admissionNumber").value.trim(),
    fullname: document.getElementById("fullname").value.trim(),
    guardianName: document.getElementById("guardianName").value.trim(),
    guardianPhone: document.getElementById("guardianPhone").value.trim(),
    gender: document.getElementById("gender").value,
    dateOfBirth: document.getElementById("dateOfBirth").value,
    photo: photoBase64,
  };

  if (!payload.admissionNumber || !payload.fullname || !payload.guardianName || !payload.gender || !payload.dateOfBirth || !payload.guardianPhone) {
    showMessage("studentFormMessage", "Please fill in all required fields.", "error");
    return;
  }

  setButtonLoading(saveBtn, true, "Adding...");

  try {
    if (!navigator.onLine) {
      if (window.OfflineQueue) {
        const offlineId = crypto.randomUUID();
        if (teacherAssignedClassId) {
          payload.classId = teacherAssignedClassId;
        }
        await window.OfflineQueue.enqueue({
          method: "POST",
          url: "/admin/students",
          payload: { ...payload, offlineId }
        });
        showMessage("studentFormMessage", "📡 You are offline. Student saved locally and will sync automatically.", "success");
        document.getElementById("addNewStudentForm").reset();
        setTimeout(() => { closeAddStudentForm(); }, 1500);
      } else {
        throw new Error("Offline queue not initialized.");
      }
    } else {
      const response = await apiRequest("/admin/students", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(response.data?.message || "Failed to add student.");
      showMessage("studentFormMessage", response.data?.message || "Student added successfully!", "success");
      document.getElementById("addNewStudentForm").reset();
      setTimeout(() => {
        closeAddStudentForm();
        loadStudents();
      }, 1000);
    }
  } catch (error) {
    console.error("Failed to add student:", error);
    showMessage("studentFormMessage", error.message || "Failed to add student.", "error");
  } finally {
    setButtonLoading(saveBtn, false);
  }
}

/* =========================================================
UI HELPERS
========================================================= */
function closeAddStudentForm() {
  document.getElementById("addNewStudentFormBox").classList.add("hidden");
  document.getElementById("studentFormMessage").classList.add("hidden");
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
  btn.innerHTML = isLoading ? `<i class="fa-solid fa-spinner fa-spin mr-1"></i> ${text}` : `Add Student`;
}

function escapeHTML(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">").replace(/"/g, '"').replace(/'/g, "'");
}

function getStatusColor(status) {
  const colors = {
    Active: "bg-green-100 text-green-600",
    Graduated: "bg-blue-100 text-blue-600",
    Transferred: "bg-yellow-100 text-yellow-600",
  };
  return colors[status] || "bg-gray-100 text-gray-600";
}

/* =========================================================
OFFLINE BANNER CONTROLS
========================================================= */
function showOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (banner) banner.classList.remove('hidden');
}

function hideOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (banner) banner.classList.add('hidden');
}

/* =========================================================
LISTEN FOR ONLINE/OFFLINE EVENTS
========================================================= */
window.addEventListener('online', () => {
  console.log('🌐 Back online! Refreshing students...');
  hideOfflineBanner();
  loadInitialData();
});

window.addEventListener('offline', () => {
  console.log('📴 Went offline. Using cached data.');
  showOfflineBanner();
});

// Helper function to convert File to Base64
const convertToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
};

// ==========================================
// TEACHER EDIT STUDENT LOGIC
// ==========================================
const teacherEditModal = document.getElementById("teacherEditModal");
const teacherEditForm = document.getElementById("teacherEditForm");
let currentEditingTeacherStudentId = null;

document.addEventListener("click", (e) => {
  const editBtn = e.target.closest(".edit-student-btn");
  if (editBtn) openTeacherEditModal(editBtn.dataset.id);
});

async function openTeacherEditModal(studentId) {
  currentEditingTeacherStudentId = studentId;
  teacherEditModal.classList.remove("hidden");
  teacherEditModal.classList.add("flex");
  const saveBtn = document.getElementById("saveTeacherEditBtn");
  saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Loading...';
  saveBtn.disabled = true;
  try {
    const res = await apiRequest(`/admin/students/${studentId}`);
    if (!res.ok) throw new Error("Failed to load student.");
    const student = res.data?.student;
    document.getElementById("editTeacherFullname").value = student.fullname || "";
    document.getElementById("editTeacherGuardianName").value = student.guardianName || "";
    document.getElementById("editTeacherGuardianPhone").value = student.guardianPhone || "";
    saveBtn.innerHTML = "Save Changes";
    saveBtn.disabled = false;
  } catch (error) {
    alert(error.message);
    closeTeacherEditModal();
  }
}

if (teacherEditForm) {
  teacherEditForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentEditingTeacherStudentId) return;
    const saveBtn = document.getElementById("saveTeacherEditBtn");
    saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Saving...';
    saveBtn.disabled = true;
    const photoInput = document.getElementById("editTeacherStudentPhoto");
    let photoBase64 = "";
    if (photoInput.files && photoInput.files[0]) {
      if (photoInput.files[0].size > 2 * 1024 * 1024) {
        alert("Photo must be less than 2MB.");
        saveBtn.innerHTML = "Save Changes";
        saveBtn.disabled = false;
        return;
      }
      try {
        photoBase64 = await convertToBase64(photoInput.files[0]);
      } catch (error) {
        alert("Error processing image.");
        saveBtn.innerHTML = "Save Changes";
        saveBtn.disabled = false;
        return;
      }
    }
    const payload = {
      fullname: document.getElementById("editTeacherFullname").value.trim(),
      guardianName: document.getElementById("editTeacherGuardianName").value.trim(),
      guardianPhone: document.getElementById("editTeacherGuardianPhone").value.trim(),
      photo: photoBase64,
    };
    try {
      const res = await apiRequest(`/admin/students/${currentEditingTeacherStudentId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(res.data?.message || "Failed to update.");
      alert("Student updated successfully!");
      closeTeacherEditModal();
      loadStudents();
    } catch (error) {
      alert(error.message);
      saveBtn.innerHTML = "Save Changes";
      saveBtn.disabled = false;
    }
  });
}

function closeTeacherEditModal() {
  teacherEditModal.classList.add("hidden");
  teacherEditModal.classList.remove("flex");
  currentEditingTeacherStudentId = null;
  teacherEditForm.reset();
}

document.getElementById("closeTeacherEditModal")?.addEventListener("click", closeTeacherEditModal);
document.getElementById("cancelTeacherEditBtn")?.addEventListener("click", closeTeacherEditModal);
document.getElementById("teacherEditModalOverlay")?.addEventListener("click", closeTeacherEditModal);

// ==========================================
// TEACHER VIEW STUDENT MODAL LOGIC
// ==========================================
const teacherViewModal = document.getElementById("teacherViewStudentModal");
const teacherViewModalOverlay = document.getElementById("teacherViewModalOverlay");

function formatViewDate(dateValue) {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

document.addEventListener("click", (e) => {
  const viewBtn = e.target.closest(".view-student-btn");
  if (viewBtn) openTeacherViewModal(viewBtn.dataset.id);
});

async function openTeacherViewModal(studentId) {
  if (!teacherViewModal) return;
  teacherViewModal.classList.remove("hidden");
  teacherViewModal.classList.add("flex");
  document.body.classList.add("overflow-hidden");
  
  document.getElementById("teacherViewLoading").classList.remove("hidden");
  document.getElementById("teacherViewContent").classList.add("hidden");
  document.getElementById("teacherViewError").classList.add("hidden");

  // ✅ OFFLINE CHECK: If offline, use cached data from memory
  if (!navigator.onLine) {
    const student = allTeacherStudents.find(s => s._id === studentId);
    if (student) {
      populateViewModal(student);
    } else {
      document.getElementById("teacherViewLoading").classList.add("hidden");
      document.getElementById("teacherViewError").textContent = "Student data not available offline.";
      document.getElementById("teacherViewError").classList.remove("hidden");
    }
    return;
  }

  // ✅ ONLINE: Fetch fresh data
  try {
    const res = await apiRequest(`/admin/students/${studentId}`);
    if (!res.ok) throw new Error(res.data?.message || "Failed to load student.");
    const student = res.data?.student;
    if (!student) throw new Error("Student data not found.");
    populateViewModal(student);
  } catch (error) {
    document.getElementById("teacherViewLoading").classList.add("hidden");
    document.getElementById("teacherViewError").textContent = error.message;
    document.getElementById("teacherViewError").classList.remove("hidden");
  }
}

// Helper function to populate the modal fields
function populateViewModal(student) {
  document.getElementById("teacherViewName").textContent = student.fullname || "—";
  document.getElementById("teacherViewAdmissionNumber").textContent = student.admissionNumber || "—";
  document.getElementById("teacherViewGender").textContent = student.gender || "—";
  document.getElementById("teacherViewClass").textContent = student.class?.className || "—";
  document.getElementById("teacherViewDateOfBirth").textContent = formatViewDate(student.dateOfBirth);
  document.getElementById("teacherViewGuardianName").textContent = student.guardianName || "—";
  document.getElementById("teacherViewGuardianPhone").textContent = student.guardianPhone || "—";
  
  const statusEl = document.getElementById("teacherViewStatus");
  const status = student.status || "Active";
  statusEl.textContent = status;
  statusEl.className = "inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold " + 
    (status === "Active" ? "bg-green-100 text-green-700" : 
     status === "Graduated" ? "bg-purple-100 text-purple-700" : 
     "bg-gray-100 text-gray-700");

  document.getElementById("teacherViewLoading").classList.add("hidden");
  document.getElementById("teacherViewContent").classList.remove("hidden");
}

function closeTeacherViewModal() {
  if (!teacherViewModal) return;
  teacherViewModal.classList.add("hidden");
  teacherViewModal.classList.remove("flex");
  document.body.classList.remove("overflow-hidden");
}

document.getElementById("closeTeacherViewModal")?.addEventListener("click", closeTeacherViewModal);
document.getElementById("closeTeacherViewModalBtn")?.addEventListener("click", closeTeacherViewModal);
teacherViewModalOverlay?.addEventListener("click", closeTeacherViewModal);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && teacherViewModal && !teacherViewModal.classList.contains("hidden")) {
    closeTeacherViewModal();
  }
});

// ==========================================
// BULK PROMOTE MODAL LOGIC
// ==========================================
const bulkPromoteModal = document.getElementById("bulkPromoteModal");
const bulkPromoteModalOverlay = document.getElementById("bulkPromoteModalOverlay");
const closeBulkPromoteModal = document.getElementById("closeBulkPromoteModal");
const cancelBulkPromoteBtn = document.getElementById("cancelBulkPromoteBtn");
const bulkPromoteBtn = document.getElementById("bulkPromoteBtn");
const bulkPromoteForm = document.getElementById("bulkPromoteForm");
const bulkPromoteFormMessage = document.getElementById("bulkPromoteFormMessage");
const bulkNextClassIdSelect = document.getElementById("bulkNextClassId");
const confirmBulkPromoteBtn = document.getElementById("confirmBulkPromoteBtn");
const bulkPromoteCount = document.getElementById("bulkPromoteCount");
const bulkPromoteLoading = document.getElementById("bulkPromoteLoading");

if (bulkPromoteBtn) {
  bulkPromoteBtn.addEventListener("click", async () => {
    const selectedIds = Array.from(document.querySelectorAll(".student-checkbox:checked")).map((cb) => cb.value);
    if (selectedIds.length === 0) return;
    if (bulkPromoteCount) bulkPromoteCount.textContent = selectedIds.length;
    if (bulkPromoteFormMessage) bulkPromoteFormMessage.classList.add("hidden");
    
    if (bulkNextClassIdSelect) {
      bulkNextClassIdSelect.innerHTML = `<option value="">Loading classes...</option>`;
      try {
        const classesRes = await apiRequest("/admin/classes");
        if (classesRes.ok) {
          const classesList = classesRes.data?.classes || [];
          bulkNextClassIdSelect.innerHTML = `<option value="">Select target class</option>`;
          classesList.forEach((classItem) => {
            const option = document.createElement("option");
            option.value = classItem._id;
            option.textContent = classItem.className;
            bulkNextClassIdSelect.appendChild(option);
          });
        } else {
          bulkNextClassIdSelect.innerHTML = `<option value="">Error loading classes</option>`;
        }
      } catch (error) {
        console.error("Failed to load classes for bulk promote:", error);
        bulkNextClassIdSelect.innerHTML = `<option value="">Error loading classes</option>`;
      }
    }
    bulkPromoteModal?.classList.remove("hidden");
    bulkPromoteModal?.classList.add("flex");
    bulkPromoteLoading?.classList.add("hidden");
    bulkPromoteForm?.classList.remove("hidden");
  });
}

function closeBulkPromote() {
  bulkPromoteModal?.classList.add("hidden");
  bulkPromoteModal?.classList.remove("flex");
}

if (closeBulkPromoteModal) closeBulkPromoteModal.addEventListener("click", closeBulkPromote);
if (cancelBulkPromoteBtn) cancelBulkPromoteBtn.addEventListener("click", closeBulkPromote);
if (bulkPromoteModalOverlay) bulkPromoteModalOverlay.addEventListener("click", closeBulkPromote);

if (bulkPromoteForm) {
  bulkPromoteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nextClassId = bulkNextClassIdSelect?.value;
    if (!nextClassId) {
      showBulkPromoteMessage("Please select a target class.", "error");
      return;
    }
    const selectedIds = Array.from(document.querySelectorAll(".student-checkbox:checked")).map((cb) => cb.value);
    confirmBulkPromoteBtn.disabled = true;
    confirmBulkPromoteBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i> Promoting...`;
    bulkPromoteForm.classList.add("hidden");
    bulkPromoteLoading.classList.remove("hidden");
    try {
      const response = await apiRequest("/admin/students/bulk-promote", {
        method: "POST",
        body: JSON.stringify({ studentIds: selectedIds, nextClassId }),
      });
      if (!response.ok) throw new Error(response.data?.message || "Failed to promote students.");
      showBulkPromoteMessage(response.data?.message || "Students promoted successfully!", "success");
      await loadStudents();
      document.querySelectorAll(".student-checkbox").forEach((cb) => (cb.checked = false));
      if (selectAllCheckbox) selectAllCheckbox.checked = false;
      updateBulkSelection();
      setTimeout(closeBulkPromote, 2000);
    } catch (error) {
      showBulkPromoteMessage(error.message || "Failed to promote students.", "error");
      bulkPromoteLoading.classList.add("hidden");
      bulkPromoteForm.classList.remove("hidden");
    } finally {
      confirmBulkPromoteBtn.disabled = false;
      confirmBulkPromoteBtn.innerHTML = `<i class="fa-solid fa-arrow-up mr-2"></i> Confirm Promotion`;
    }
  });
}

function showBulkPromoteMessage(message, type) {
  if (!bulkPromoteFormMessage) return;
  bulkPromoteFormMessage.textContent = message;
  bulkPromoteFormMessage.className = "p-3 rounded-lg text-sm font-medium ";
  if (type === "success") {
    bulkPromoteFormMessage.classList.add("bg-green-50", "text-green-700", "border", "border-green-200");
  } else {
    bulkPromoteFormMessage.classList.add("bg-red-50", "text-red-700", "border", "border-red-200");
  }
  bulkPromoteFormMessage.classList.remove("hidden");
}

/* =========================================================
EVENT LISTENERS (DOM READY)
========================================================= */
document.addEventListener("DOMContentLoaded", async () => {
  // ✅ FIX: Initialize UI helpers ONLY AFTER the DOM is fully loaded
  if (typeof setupLogout === "function") setupLogout();
  if (typeof setupMobileMenu === "function") setupMobileMenu();

  await loadInitialData();
  
  document.getElementById("addNewStudentBtn")?.addEventListener("click", () => {
    document.getElementById("addNewStudentFormBox").classList.remove("hidden");
  });
  document.getElementById("cancelAddStudentBtn")?.addEventListener("click", closeAddStudentForm);
  document.getElementById("addNewStudentForm")?.addEventListener("submit", createStudent);
});