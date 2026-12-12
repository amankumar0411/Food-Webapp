import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import LoginMobile from './auth/LoginMobile';
import LoginDesktop from './auth/LoginDesktop';

function Login({ syncAuth }) {
  const navigate = useNavigate();
  const location = useLocation();
  // Where to go after login: the page that asked for sign-in (e.g. a menu), else home
  const returnTo = location.state?.from || '/';
  const [creds, setCreds] = useState({ uname: "", pass: "" });
  const [phoneNumber, setPhoneNumber] = useState("98450 12345");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [resendCountdown, setResendCountdown] = useState(28);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetStep, setResetStep] = useState('request'); // 'request' | 'verify'
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  // Responsive Breakpoint check matching Home.js (1024px)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // OTP Countdown timer
  useEffect(() => {
    let interval = null;
    if (otpSent && resendCountdown > 0) {
      interval = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpSent, resendCountdown]);

  const handleRequestOtp = (sent = true) => {
    if (!sent) {
      setOtpSent(false);
      return Promise.resolve(false);
    }
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      toast.error("Please enter a valid 10-digit mobile number");
      return Promise.resolve(false);
    }
    const loadingToast = toast.loading("Dispatching verification passcode...");
    return axiosInstance.post("/register/otp/request", { identifier: cleanPhone })
      .then((res) => {
        toast.dismiss(loadingToast);
        setOtpSent(true);
        setResendCountdown(28);
        const demoOtp = res.data?.demoOtp;
        if (demoOtp) {
          setOtpCode(demoOtp);
          toast.success(`Passcode dispatched! (Dev Code: ${demoOtp})`, { duration: 5000 });
        } else {
          toast.success(`6-digit passcode dispatched to +91 ${cleanPhone}`);
        }
        return true;
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        toast.error(err.response?.data?.error || "Failed to dispatch verification code");
        return false;
      });
  };

  const handleResendOtp = () => {
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    axiosInstance.post("/register/otp/request", { identifier: cleanPhone })
      .then((res) => {
        setResendCountdown(28);
        const demoOtp = res.data?.demoOtp;
        if (demoOtp) setOtpCode(demoOtp);
        toast.success(`New passcode dispatched! ${demoOtp ? `(Dev: ${demoOtp})` : ''}`);
      })
      .catch((err) => toast.error(err.response?.data?.error || "Failed to resend passcode"));
  };

  const handleVerifyOtp = () => {
    const code = otpCode.trim();
    if (code.length < 6) {
      toast.error("Please enter all 6 digits of the verification code");
      return;
    }

    const cleanPhone = phoneNumber.replace(/\D/g, '');
    const loadingToast = toast.loading("Verifying cryptographic passcode...");
    axiosInstance.post("/register/otp/verify", { identifier: cleanPhone, otpCode: code })
      .then((res) => {
        toast.dismiss(loadingToast);
        const { token, username, role, name } = res.data;
        localStorage.setItem("token", token);
        localStorage.setItem("user", username);
        localStorage.setItem("role", role || "user");
        localStorage.setItem("fullName", name || username);

        if (syncAuth) syncAuth();
        toast.success(`Welcome to the Zayka Guild, ${name || username}! 🌿`);
        navigate(returnTo);
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        toast.error(err.response?.data?.error || "Invalid or expired verification code");
      });
  };

  const performLogin = () => {
    if (!creds.uname.trim() || !creds.pass.trim()) {
      toast.error("Please enter your email/username and password");
      return;
    }

    const loadingToast = toast.loading("Authenticating patron credentials...");

    // Wire to real auth API endpoint: /register/login
    axiosInstance.post("/register/login", creds)
      .then((res) => {
        toast.dismiss(loadingToast);
        const { token, username, role } = res.data;

        localStorage.setItem("token", token);
        localStorage.setItem("user", username);
        localStorage.setItem("role", role);

        if (syncAuth) syncAuth();

        toast.success(`Welcome back, ${username}! 🎉`);

        const rLower = role ? role.toLowerCase() : "";
        if (rLower === "admin") {
          navigate("/admin");
        } else if (rLower === "merchant") {
          navigate("/merchant/dashboard");
        } else {
          navigate(returnTo);
        }
      })
      .catch((err) => {
        toast.dismiss(loadingToast);
        if (err.response && err.response.status === 429) {
          const msg = err.response.data?.error || "Too many attempts. Please wait and try again.";
          toast.error(msg, { duration: 6000 });
        } else if (err.response && err.response.status === 401) {
          toast.error("Invalid Username/Email or Password");
        } else {
          toast.error(err.response?.data?.error || "Authentication failed. Please check credentials.");
        }
      });
  };

  const handleRequestPasswordReset = async (e) => {
    e.preventDefault();
    if (!resetIdentifier.trim()) {
      toast.error('Enter your username, email, or phone number');
      return;
    }
    setResetBusy(true);
    try {
      const res = await axiosInstance.post('/register/forgot-password/request', { identifier: resetIdentifier.trim() });
      const demo = res.data?.demoOtp;
      if (demo) setResetOtp(demo);
      toast.success(demo ? `Reset code generated (Dev: ${demo})` : (res.data?.message || 'Reset code dispatched'));
      setResetStep('verify');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not request password reset');
    } finally {
      setResetBusy(false);
    }
  };

  const handleCompletePasswordReset = async (e) => {
    e.preventDefault();
    if (resetNewPass.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    setResetBusy(true);
    try {
      const res = await axiosInstance.post('/register/forgot-password/reset', {
        identifier: resetIdentifier.trim(),
        otpCode: resetOtp.trim(),
        newPassword: resetNewPass,
      });
      toast.success(res.data?.message || 'Password updated! Please sign in.');
      setShowForgotModal(false);
      setResetStep('request');
      setResetOtp('');
      setResetNewPass('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid or expired reset code');
    } finally {
      setResetBusy(false);
    }
  };

  const sharedProps = {
    creds,
    setCreds,
    performLogin,
    phoneNumber,
    setPhoneNumber,
    handleRequestOtp,
    otpSent,
    otpCode,
    setOtpCode,
    handleVerifyOtp,
    resendCountdown,
    handleResendOtp,
    onOpenForgotPassword: () => {
      setResetStep('request');
      setShowForgotModal(true);
    },
    navigate
  };

  return (
    <>
      {isMobile ? (
        <LoginMobile {...sharedProps} />
      ) : (
        <LoginDesktop {...sharedProps} />
      )}

      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="bg-white rounded-3xl border border-[#eee4d6] w-full max-w-md p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">Reset Password</h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 cursor-pointer"
              >
                ✕
              </button>
            </div>
            {resetStep === 'request' ? (
              <form onSubmit={handleRequestPasswordReset} className="space-y-4">
                <p className="text-xs text-stone-600">
                  Enter your username, registered email, or phone number to receive a 6-digit password reset code.
                </p>
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  placeholder="Username, email, or 10-digit phone"
                  className="w-full bg-[#F6EFE2] px-4 py-3 rounded-xl border border-[#E7DDCE] text-sm text-stone-900 outline-none focus:border-stone-800"
                />
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="w-full py-3 rounded-xl bg-[#181615] hover:bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {resetBusy ? 'Sending...' : 'Send Reset Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCompletePasswordReset} className="space-y-3">
                <p className="text-xs text-stone-600">
                  Enter the 6-digit reset code for <strong>{resetIdentifier}</strong> and choose a new password.
                </p>
                <input
                  type="text"
                  required
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  placeholder="6-digit reset code"
                  className="w-full bg-[#F6EFE2] px-4 py-2.5 rounded-xl border border-[#E7DDCE] text-sm text-stone-900 outline-none focus:border-stone-800 font-mono"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="w-full bg-[#F6EFE2] px-4 py-2.5 rounded-xl border border-[#E7DDCE] text-sm text-stone-900 outline-none focus:border-stone-800"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep('request')}
                    className="px-4 py-2.5 rounded-xl border border-[#E7DDCE] text-xs font-bold text-stone-700 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="flex-1 py-2.5 rounded-xl bg-[#B82025] hover:bg-[#98151A] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {resetBusy ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default Login;