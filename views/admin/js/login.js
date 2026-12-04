// 1. Check if user is already logged in and redirect immediately
const user = getUser();
if (user) {
  if (user.role === "super_admin") {
    window.location.href = "admin/super-admin.html";
  } else if (user.role === "admin") {
    window.location.href = "admin/dashboard.html";
  } else if (user.role === "teacher") {
    window.location.href = "teacher/dashboard.html";
  }
}

// 2. Password toggle logic
const togglePasswordBtn = document.getElementById("togglePasswordBtn");
const passwordInput = document.getElementById("password");
const togglePasswordIcon = document.getElementById("togglePasswordIcon");

if (togglePasswordBtn && passwordInput && togglePasswordIcon) {
  togglePasswordBtn.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    togglePasswordIcon.classList.toggle("fa-eye");
    togglePasswordIcon.classList.toggle("fa-eye-slash");
  });
}

// 3. Login Form Submission
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideMessage("loginError");
  setButtonLoading(loginBtn, true, "Signing In...");

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const remember = document.getElementById("remember").checked;

  if (!email || !password) {
    showMessage("loginError", "Email and password are required.");
    setButtonLoading(loginBtn, false);
    return;
  }

  const response = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  setButtonLoading(loginBtn, false);

  if (!response.ok) {
    showMessage("loginError", response.data.message || "Login failed.");
    return;
  }

  // Save auth data
  saveAuth(response.data.user, response.data.token, remember);

  // Handle password change requirement
  if (response.data.user.mustChangePassword) {
    window.location.href = "change-password.html";
    return;
  }

  // ✅ UPDATED: Redirect based on the correct role (including super_admin)
  if (response.data.user.role === "super_admin") {
    window.location.href = "admin/super-admin.html";
    return;
  }
  if (response.data.user.role === "admin") {
    window.location.href = "admin/dashboard.html";
    return;
  }
  if (response.data.user.role === "teacher") {
    window.location.href = "teacher/dashboard.html";
    return;
  }

  // Fallback
  showMessage("loginError", "Unknown user role. Please contact support.");
});