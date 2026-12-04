async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  };
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  try {
    const response = await fetch(`${CONFIG.BASE_URL}${endpoint}`, config);
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }
    
    // ✅ FIX: ONLY logout on 401 (Invalid/Expired Token). 
    // Do NOT logout on 403 (Forbidden/Subscription limit). Let the UI handle the 403 message.
    if (response.status === 401 && token) {
      logout();
    }
    
    return {
      ok: response.ok,
      status: response.status,
      data,
    };
  } catch (error) {
    return {
      ok: false,
      status: 500,
      data: {
        success: false,
        message: "Unable to connect to the server.",
      },
    };
  }
}