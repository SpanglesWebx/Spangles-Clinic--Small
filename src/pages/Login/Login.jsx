import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useRole } from "../../components/RoleContext";
import { HiOutlineUser, HiOutlineLockClosed, HiOutlineArrowRight, HiOutlineEye, HiOutlineEyeOff, HiOutlineArrowLeft } from "react-icons/hi";
import WebxLogo from "../../assets/WEBX LOGO.jpg";
import Toast from "../../components/Toast";

const API = import.meta.env.VITE_API_URL;

const maskEmail = (email) => {
  if (!email) return "";
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  if (name.length <= 2) {
    return `${name[0]}***@${domain}`;
  }
  return `${name[0]}${"*".repeat(name.length - 2)}${name[name.length - 1]}@${domain}`;
};

const getPasswordErrors = (pwd) => {
  if (!pwd) return [];
  const errs = [];
  if (pwd.length < 6) errs.push("at least 6 characters");
  if (!/[A-Z]/.test(pwd)) errs.push("1 capital letter");
  if (!/[0-9]/.test(pwd)) errs.push("1 number");
  if (/[^a-zA-Z0-9]/.test(pwd)) errs.push("no symbols allowed");
  return errs;
};

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ show: false, type: '', message: '' });
  const [loading, setLoading] = useState(false);

  // Activation Flow States
  const [mode, setMode] = useState("login"); // 'login', 'email', 'otp', 'setup'
  const [activationUserId, setActivationUserId] = useState("");
  const [userIdStatus, setUserIdStatus] = useState(""); // 'verifying', 'verified', 'not_found', ''
  const [activationEmail, setActivationEmail] = useState("");
  const [activationOtp, setActivationOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [flowType, setFlowType] = useState("setup"); // 'setup' or 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const navigate = useNavigate();
  const { setIsLoggedIn, setActiveRole, setCurrentUser } = useRole();

  useEffect(() => {
    if (mode !== "email" || !activationUserId) {
      setUserIdStatus("");
      return;
    }

    setUserIdStatus("verifying");
    const timeoutId = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/api/auth/email/${activationUserId}`);
        if (res.ok) {
          setUserIdStatus("verified");
        } else {
          setUserIdStatus("not_found");
        }
      } catch (err) {
        setUserIdStatus("");
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [activationUserId, mode]);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!activationUserId) {
      setError("Please enter your User ID");
      return;
    }
    setError("");
    setLoading(true);

    try {
      // Fetch the email associated with this User ID
      const emailRes = await fetch(`${API}/api/auth/email/${activationUserId}`);
      const emailData = await emailRes.json();

      if (!emailRes.ok || !emailData.email) {
        setError(emailData.message || "No email associated with this User ID. Please check your ID.");
        setLoading(false);
        return;
      }

      const fetchedEmail = emailData.email;
      setActivationEmail(fetchedEmail);

      // Now send the OTP to this email
      const res = await fetch(`${API}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fetchedEmail, flowType })
      });
      const data = await res.json();

      if (res.ok) {
        setToast({ show: true, type: 'success', message: `OTP sent successfully!` });
        setMode("otp");
      } else {
        setError(data.message || "Failed to send OTP.");
      }
    } catch (err) {
      setError("Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!activationOtp) {
      setError("Please enter the OTP");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: activationEmail, otp: activationOtp })
      });
      const data = await res.json();

      if (res.ok) {
        setToast({ show: true, type: 'success', message: 'OTP Verified!' });
        setMode("setup");
      } else {
        setError(data.message || "Invalid OTP.");
      }
    } catch (err) {
      setError("Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleActivateAccount = async (e) => {
    e.preventDefault();

    if (!newPassword) {
      setError("Please enter your new password");
      return;
    }

    const validationErrors = getPasswordErrors(newPassword);

    if (validationErrors.length > 0) {
      setError(`Password must have: ${validationErrors.join(", ")}.`);
      return;
    }

    setError("");
    setLoading(true);

    try {
      const endpoint = flowType === "setup" ? "/api/auth/setup-account" : "/api/auth/reset-password";
      const payload = flowType === "setup"
        ? { email: activationEmail, newUsername: activationUserId, newPassword }
        : { email: activationEmail, newPassword };

      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        setToast({
          show: true,
          type: 'success',
          message: flowType === "setup" ? 'Account Activated successfully! You can now login.' : 'Password reset successfully! You can now login.'
        });
        setMode("login");
        if (flowType === "setup") {
          setUsername(activationUserId);
        } else {
          // Do not override the username with the email. Keep the original username.
        }
        setPassword(""); // Clear password for security
        setActivationEmail("");
        setActivationUserId("");
        setActivationOtp("");
        setNewPassword("");
      } else {
        setError(data.message || (flowType === "setup" ? "Failed to setup account." : "Failed to reset password."));
      }
    } catch (err) {
      setError("Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleTransitionToEmail = async (type) => {
    setFlowType(type);
    setMode("email");
    setError("");

    if (username) {
      setActivationUserId(username);
    } else {
      setActivationUserId("");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Static Super Admin Login for initial setup (fail-safe)
      if (username === "admin" && password === "admin123") {
        setToast({ show: true, type: 'success', message: 'Success: Login successful' });
        setTimeout(() => {
          setIsLoggedIn(true);
          setActiveRole("admin");
          setCurrentUser({ name: "Super Admin", roles: ["admin"] });
          navigate("/");
        }, 1500);
        return;
      }

      // Check Login via Backend API
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (res.ok) {
        const userRole = data.user.roles[0] || "user";
        setToast({ show: true, type: 'success', message: 'Success: Login successful' });

        setTimeout(() => {
          setIsLoggedIn(true);
          setActiveRole(userRole);
          setCurrentUser(data.user);

          // Save JWT token
          if (data.token) {
            localStorage.setItem('token', data.token);
          }

          // Navigate to dashboard
          navigate("/");
        }, 1500);
      } else {
        setError(data.message || "Invalid credentials. Please check your username and password.");
        setToast({ show: true, type: 'error', message: `Error : ${data.message || "Invalid credentials"}` });
      }
    } catch (err) {
      setError("Server connection failed. Please try again later.");
      setToast({ show: true, type: 'error', message: "Error : Server connection failed" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      {toast.show && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast({ ...toast, show: false })}
        />
      )}
      <div className="max-w-[1000px] w-full bg-white rounded-[40px] shadow-[0_50px_100px_rgba(0,0,0,0.1)] overflow-hidden flex flex-col md:flex-row">

        {/* Left Side: Illustration & Branding */}
        <div className="md:w-[45%] bg-[#2e37a4] p-12 text-white flex flex-col justify-between relative overflow-hidden z-20">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/20 to-black/20 opacity-50"></div>
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>

          <div className="relative z-10">
            <img src={WebxLogo} alt="Logo" className="w-16 h-16 rounded-2xl shadow-xl mb-8 border-2 border-white/20" />
            <h1 className="text-4xl font-black mb-4 leading-tight tracking-tight">
              Clinical <br /> Management <br /> System
            </h1>
            <div className="w-12 h-1.5 bg-white/30 rounded-full mb-8"></div>
            <p className="text-blue-100 font-medium leading-relaxed max-w-[280px]">
              Secure portal for medical professionals to manage patient care and clinical workflows.
            </p>
          </div>

          <div className="relative z-10">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-200/60">Powered by</p>
            <p className="text-sm font-bold tracking-widest text-white/80">WEBX SPANGLES</p>
          </div>
        </div>

        {/* Right Side: Forms */}
        <div className="md:w-[55%] flex flex-col justify-center p-12 relative z-10">
          <div key={mode} className="animate-slide-in-horizontal w-full">

            {mode === "login" && (
              <>
                <div className="mb-10 text-center md:text-left">
                  <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Welcome Back</h2>
                  <p className="text-gray-400 font-medium tracking-wide">Enter your credentials to continue</p>
                </div>

                <form onSubmit={handleLogin} className="flex flex-col gap-6">
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4] transition-colors">
                      <HiOutlineUser size={20} />
                    </div>
                    <input
                      type="text"
                      placeholder="User ID"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="w-full bg-gray-50 border border-gray-100 text-gray-900 text-sm rounded-sm focus:border-[#2e37a4] block p-4 pl-12 outline-none transition-all font-medium"
                    />
                  </div>

                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4] transition-colors">
                      <HiOutlineLockClosed size={20} />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full bg-gray-50 border border-gray-100 text-gray-900 text-sm rounded-sm focus:border-[#2e37a4] block p-4 pl-12 pr-12 outline-none transition-all font-medium"
                    />
                    {password.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-[#2e37a4] transition-colors cursor-pointer"
                      >
                        {showPassword ? <HiOutlineEyeOff size={20} /> : <HiOutlineEye size={20} />}
                      </button>
                    )}
                  </div>

                  {error && (
                    <div className="bg-rose-50 text-rose-600 p-4 rounded-sm text-xs font-bold animate-shake">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" className="w-4 h-4 rounded text-[#2e37a4] focus:ring-[#2e37a4] border-gray-300 accent-[#2e37a4]" />
                      <span className="text-xs font-bold text-gray-500 hover:text-gray-700 transition-colors">Remember me</span>
                    </label>
                    {username && (
                      <button type="button" onClick={() => handleTransitionToEmail("forgot")} className="text-xs font-bold text-[#2e37a4] hover:text-[#252c80] transition-colors cursor-pointer">Forgot Password?</button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="group w-full mt-4 bg-[#2e37a4] text-white p-5 rounded font-black uppercase tracking-[0.2em] text-xs hover:bg-[#252c80] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        Secure Login <HiOutlineArrowRight size={18} className="translate-y-[1px] group-hover:translate-x-1 transition-transform duration-300" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-8 text-center">
                  <p className="text-xs font-semibold text-gray-500">
                    Don&apos;t have an account?{' '}
                    <button type="button" onClick={() => handleTransitionToEmail("setup")} className="text-[#2e37a4] hover:text-[#252c80] transition-colors font-bold border-b border-transparent hover:border-[#2e37a4] cursor-pointer">
                      Sign Up
                    </button>
                  </p>
                </div>
              </>
            )}

            {mode === "email" && (
              <>
                <div className="mb-10 text-center md:text-left">
                  <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">{flowType === "setup" ? "Sign Up" : "Forgot Password"}</h2>
                  <p className="text-gray-400 font-medium tracking-wide">Enter your User ID</p>
                </div>

                <form onSubmit={handleSendOTP} className="flex flex-col gap-6">
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4] transition-colors">
                      <HiOutlineUser size={20} />
                    </div>
                    <input
                      type="text"
                      placeholder="User ID (e.g. Doctor ID, Nurse ID)"
                      value={activationUserId}
                      onChange={(e) => setActivationUserId(e.target.value)}
                      required
                      className="w-full bg-gray-50 border border-gray-100 text-gray-900 text-sm rounded-sm focus:border-[#2e37a4] block p-4 pl-12 outline-none transition-all font-medium"
                    />
                  </div>
                  
                  {userIdStatus === "verified" && (
                    <p className="text-[11px] font-bold text-emerald-600 animate-fade-in mt-1 ml-1">
                      ✓ User ID verified Successfully
                    </p>
                  )}
                  {userIdStatus === "not_found" && (
                    <p className="text-[11px] font-bold text-rose-600 animate-fade-in mt-1 ml-1">
                      X &nbsp; No User ID found
                    </p>
                  )}

                  {error && (
                    <div className="bg-rose-50 text-rose-600 p-4 rounded-sm text-xs font-bold animate-shake">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || userIdStatus !== "verified"}
                    className="group w-full mt-4 bg-[#2e37a4] text-white p-5 rounded font-black uppercase tracking-[0.2em] text-xs hover:bg-[#252c80] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        Send OTP <HiOutlineArrowRight size={18} className="translate-y-[1px] group-hover:translate-x-1 transition-transform duration-300" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-8 text-center">
                  <button onClick={() => { setMode("login"); setError(""); }} className="group flex items-center justify-center mx-auto gap-2 text-gray-700 text-[13px] px-[10px] py-[6px] rounded font-bold hover:text-gray-900 transition-colors whitespace-nowrap cursor-pointer">
                    <HiOutlineArrowLeft size={18} className="text-gray-500 group-hover:text-gray-900 group-hover:-translate-x-1 transition-all duration-300" /> Back to Login
                  </button>
                </div>
              </>
            )}

            {mode === "otp" && (
              <>
                <div className="mb-10 text-center md:text-left">
                  <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Verify OTP</h2>
                  <div className="bg-amber-50 border border-amber-200 text-amber-700 p-4 rounded-sm text-xs font-bold mb-4 mt-2">
                    OTP has been sent to your registered email: {maskEmail(activationEmail)}
                  </div>
                  <p className="text-gray-400 font-medium tracking-wide">Enter the 6-digit OTP to continue</p>
                </div>

                <form onSubmit={handleVerifyOTP} className="flex flex-col gap-6">
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4] transition-colors">
                      <HiOutlineLockClosed size={20} />
                    </div>
                    <input
                      type="text"
                      placeholder="Enter 6-digit OTP"
                      value={activationOtp}
                      onChange={(e) => setActivationOtp(e.target.value)}
                      required
                      className="w-full bg-gray-50 border border-gray-100 text-gray-900 text-sm rounded-sm focus:border-[#2e37a4] block p-4 pl-12 outline-none transition-all font-medium tracking-[0.2em]"
                    />
                  </div>

                  {error && (
                    <div className="bg-rose-50 text-rose-600 p-4 rounded-sm text-xs font-bold animate-shake">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group w-full mt-4 bg-[#2e37a4] text-white p-5 rounded font-black uppercase tracking-[0.2em] text-xs hover:bg-[#252c80] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        Verify OTP <HiOutlineArrowRight size={18} className="translate-y-[1px] group-hover:translate-x-1 transition-transform duration-300" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-8 text-center flex flex-col gap-3">
                  <button type="button" onClick={() => setMode("email")} className="text-xs font-bold text-[#2e37a4] hover:text-[#252c80] transition-colors cursor-pointer">
                    Didn&apos;t receive OTP? Resend
                  </button>
                  <button onClick={() => { setMode("login"); setError(""); }} className="flex items-center justify-center mx-auto gap-2 text-gray-700 text-[13px] px-[10px] py-[6px] rounded font-bold hover:text-gray-900 transition-colors whitespace-nowrap cursor-pointer">
                    Cancel Activation
                  </button>
                </div>
              </>
            )}

            {mode === "setup" && (
              <>
                <div className="mb-10 text-center md:text-left">
                  <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">{flowType === "setup" ? "Create Credentials" : "Reset Password"}</h2>
                  <p className="text-gray-400 font-medium tracking-wide">{flowType === "setup" ? "Set up your new username and password" : "Enter your new password"}</p>
                </div>

                <form onSubmit={handleActivateAccount} className="flex flex-col gap-6">
                  {flowType === "setup" && (
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
                        <HiOutlineUser size={20} />
                      </div>
                      <input
                        type="text"
                        placeholder="User ID"
                        value={activationUserId}
                        readOnly
                        className="w-full bg-gray-100 border border-gray-200 text-gray-500 text-sm rounded-sm block p-4 pl-12 outline-none font-medium cursor-not-allowed"
                      />
                    </div>
                  )}

                  <div className="relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#2e37a4] transition-colors">
                      <HiOutlineLockClosed size={20} />
                    </div>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="New Password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (error && error.includes("Password must have")) setError("");
                      }}
                      required
                      className="w-full bg-gray-50 border border-gray-100 text-gray-900 text-sm rounded-sm focus:border-[#2e37a4] block p-4 pl-12 pr-12 outline-none transition-all font-medium"
                    />
                    {newPassword.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-4 flex items-center text-gray-400 hover:text-[#2e37a4] transition-colors cursor-pointer"
                      >
                        {showNewPassword ? <HiOutlineEyeOff size={20} /> : <HiOutlineEye size={20} />}
                      </button>
                    )}
                  </div>
                  
                  {newPassword.length > 0 && getPasswordErrors(newPassword).length > 0 && (
                    <div className="bg-amber-50 text-amber-700 p-4 rounded-sm text-xs font-bold border border-amber-200">
                      Password missing: {getPasswordErrors(newPassword).join(", ")}
                    </div>
                  )}

                  {error && (
                    <div className="bg-rose-50 text-rose-600 p-4 rounded-sm text-xs font-bold animate-shake">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group w-full mt-4 bg-[#2e37a4] text-white p-5 rounded font-black uppercase tracking-[0.2em] text-xs hover:bg-[#252c80] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        {flowType === "setup" ? "Activate Account" : "Reset Password"} <HiOutlineArrowRight size={18} className="translate-y-[1px] group-hover:translate-x-1 transition-transform duration-300" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
