(function () {
  console.log("✅ Auth.js loaded");

  if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_ANON_KEY === "undefined") {
    console.error("❌ Missing Supabase config.");
    alert("Configuration error: Supabase keys not found.");
    return;
  }

  const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const ADMIN_EMAIL = "admin-email@example.com"; // Replace with your admin email

  const isValidEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const showAlert = msg => alert(msg);

  // --------------------------
  // SIGN UP
  // --------------------------
  const signupForm = document.getElementById("signupForm");
  if (signupForm) {
    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const fullName = document.getElementById("signupName").value.trim();
      const email = document.getElementById("signupEmail").value.trim();
      const password = document.getElementById("signupPassword").value;
      const confirmPassword = document.getElementById("signupConfirm").value;

      if (!fullName || !email || !password || !confirmPassword)
        return showAlert("⚠️ Please fill all fields.");
      if (!isValidEmail(email))
        return showAlert("⚠️ Please enter a valid email address.");
      if (password.length < 6)
        return showAlert("⚠️ Password must be at least 6 characters.");
      if (password !== confirmPassword)
        return showAlert("⚠️ Passwords do not match.");

      try {
        const { data: signData, error: signError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });

        if (signError) throw signError;
        console.log("✅ signUp response:", signData);

        const user = signData?.user ?? signData?.session?.user ?? null;

        if (!user) {
          showAlert("Signup successful! Please check your email and confirm before logging in.");
          return;
        }

        // Upsert profile
        const { error: profileError } = await supabase
          .from("profiles")
          .upsert([
            {
              id: user.id,
              full_name: fullName,
              email: email,
              created_at: new Date().toISOString(),
            },
          ]);

        if (profileError) {
          console.error("⚠️ Profile insert error:", profileError);
        } else {
          console.log("✅ Profile created successfully for:", fullName);
        }

        // Auto-login
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (loginError) {
          if (String(loginError.message).toLowerCase().includes("confirm")) {
            showAlert("Please confirm your email before logging in.");
          } else {
            showAlert(loginError.message);
          }
          return;
        }

        console.log("✅ Auto-login success:", loginData);
        await redirectAfterLogin();

      } catch (err) {
        console.error("❌ Signup error:", err);
        showAlert(err?.message || "Signup failed.");
      }
    });
  }

  // --------------------------
  // LOGIN
  // --------------------------
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;

      if (!email) return showAlert("Please enter an email.");
      if (!isValidEmail(email)) return showAlert("Please enter a valid email address.");

      // Admin quick login bypass (no password required)
      if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        alert("Logged in as Admin without password for testing.");
        window.location.href = "admin-challenges.html";
        return;
      }

      if (!password) return showAlert("Please enter a password.");

      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (String(error.message).toLowerCase().includes("confirm")) {
            showAlert("Please confirm your email before logging in.");
          } else {
            showAlert(error.message || "Login failed");
          }
          return;
        }

        const user = data?.user ?? data?.session?.user ?? null;
        if (!user) {
          showAlert("Login failed. Please try again.");
          return;
        }

        // Normal user login - check is_admin for routing
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .single();

        if (profileError) {
          console.error("Profile fetch error:", profileError);
          showAlert("Failed to load user profile.");
          return;
        }

        if (profile?.is_admin) {
          window.location.href = "admin-challenges.html";
        } else {
          window.location.href = "dashboard.html";
        }
      } catch (err) {
        console.error("Login exception:", err);
        showAlert(err?.message || "Unexpected login error");
      }
    });
  }

  // --------------------------
  // ADMIN QUICK LOGIN BUTTON
  // --------------------------
  const adminLoginBtn = document.getElementById("adminLoginBtn");
  if (adminLoginBtn) {
    adminLoginBtn.addEventListener("click", () => {
      alert("Logged in as Admin without password for testing.");
      window.location.href = "admin-challenges.html";
    });
  }

  // --------------------------
  // Redirect after login (used by signup and login)
  // --------------------------
  async function redirectAfterLogin() {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    if (!user) {
      window.location.href = "auth.html";
      return;
    }
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("Profile fetch error:", error);
      showAlert("Failed to load user profile.");
      return;
    }

    if (profile?.is_admin) {
      window.location.href = "admin-challenges.html";
    } else {
      window.location.href = "dashboard.html";
    }
  }

  // --------------------------
  // AUTO-REDIRECT IF LOGGED IN
  // --------------------------
  async function checkSession() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && window.location.pathname.endsWith("auth.html")) {
        await redirectAfterLogin();
      }
    } catch (err) {
      console.warn("Session check failed:", err);
    }
  }

  checkSession();
})();
