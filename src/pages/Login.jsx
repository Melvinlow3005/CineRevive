import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { auth, db } from "../lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

/**
 * Optional props:
 * - onBack?: () => void
 * If not provided, back button navigates to "/"
 */
export default function Login() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      navigate("/profile");
    } catch (err) {
      setErrorMsg(err.message || "Failed to sign in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setErrorMsg("");
    if (registerPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        registerEmail.trim(),
        registerPassword
      );

      // Set display name
      if (registerName) {
        await updateProfile(cred.user, { displayName: registerName });
      }

      // Create Firestore user doc
      await setDoc(doc(db, "users", cred.user.uid), {
        name: registerName || "",
        email: registerEmail.trim(),
        points: 0,
        createdAt: serverTimestamp(),
      });

      navigate("/profile");
    } catch (err) {
      setErrorMsg(err.message || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  }

  function goBack() {
    navigate("/");
  }

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-10">
      <div className="w-full max-w-md">
        {/* Back button */}
        <button
          onClick={goBack}
          className="mb-4 inline-flex items-center gap-2 rounded-md px-3 py-2 hover:bg-[#83C3BE]/10 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        <div className="border rounded-xl shadow-lg overflow-hidden border-[#83C3BE]/30 bg-white">
          {/* Header */}
          <div className="text-center px-6 pt-6 pb-2">
            <h1 className="text-2xl font-semibold text-[#83C3BE] mb-2">CinemaMax</h1>
            <motion.p
              key={isLogin ? "login-sub" : "register-sub"}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.25 }}
              className="text-gray-600"
            >
              {isLogin
                ? "Welcome back! Sign in to continue"
                : "Create your account to get started"}
            </motion.p>
          </div>

          {/* Divider */}
          <div className="h-px bg-gray-200 mx-6" />

          <div className="px-6 pb-6 pt-4">
            {errorMsg && (
              <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">
                {errorMsg}
              </div>
            )}

            <AnimatePresence mode="wait">
              {isLogin ? (
                /* ===== Login Form ===== */
                <motion.form
                  key="login-form"
                  onSubmit={handleLogin}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="space-y-4"
                >
                  {/* Email */}
                  <div className="space-y-2">
                    <label htmlFor="login-email" className="text-sm font-medium">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        id="login-email"
                        type="email"
                        placeholder="your.email@example.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full rounded-md border px-10 py-2 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
                        required
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-2">
                    <label htmlFor="login-password" className="text-sm font-medium">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full rounded-md border px-10 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        aria-label="Toggle password"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Helpers */}
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded border-gray-300" />
                      Remember me
                    </label>
                    <button
                      type="button"
                      className="text-sm text-[#83C3BE] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-md bg-[#83C3BE] hover:bg-[#6BB6AF] text-white font-semibold py-2 transition-colors disabled:opacity-60"
                  >
                    {loading ? "Signing in…" : "Sign In"}
                  </button>

                  {/* Separator */}
                  <div className="flex items-center gap-4 my-4">
                    <div className="h-px flex-1 bg-gray-200" />
                    <span className="text-xs text-gray-400">or</span>
                    <div className="h-px flex-1 bg-gray-200" />
                  </div>

                  <p className="text-center text-sm text-gray-600">
                    Don’t have an account?{" "}
                    <button
                      type="button"
                      onClick={() => setIsLogin(false)}
                      className="text-[#83C3BE] hover:underline"
                    >
                      Register now
                    </button>
                  </p>
                </motion.form>
              ) : (
                /* ===== Register Form ===== */
                <motion.form
                  key="register-form"
                  onSubmit={handleRegister}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="space-y-4"
                >
                  {/* Name */}
                  <div className="space-y-2">
                    <label htmlFor="register-name" className="text-sm font-medium">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        id="register-name"
                        type="text"
                        placeholder="John Doe"
                        value={registerName}
                        onChange={(e) => setRegisterName(e.target.value)}
                        className="w-full rounded-md border px-10 py-2 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <label htmlFor="register-email" className="text-sm font-medium">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        id="register-email"
                        type="email"
                        placeholder="your.email@example.com"
                        value={registerEmail}
                        onChange={(e) => setRegisterEmail(e.target.value)}
                        className="w-full rounded-md border px-10 py-2 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
                        required
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-2">
                    <label htmlFor="register-password" className="text-sm font-medium">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a password"
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        className="w-full rounded-md border px-10 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        aria-label="Toggle password"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2">
                    <label htmlFor="confirm-password" className="text-sm font-medium">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-md border px-10 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-[#83C3BE]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        aria-label="Toggle confirm password"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {confirmPassword && registerPassword !== confirmPassword && (
                      <p className="text-xs text-red-600">Passwords do not match</p>
                    )}
                  </div>

                  {/* Terms */}
                  <label className="flex items-start gap-2 text-sm text-gray-600">
                    <input type="checkbox" className="mt-1 rounded border-gray-300" required />
                    <span>
                      I agree to the{" "}
                      <a href="#" className="text-[#83C3BE] hover:underline">Terms of Service</a>{" "}
                      and{" "}
                      <a href="#" className="text-[#83C3BE] hover:underline">Privacy Policy</a>.
                    </span>
                  </label>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading || registerPassword !== confirmPassword}
                    className="w-full rounded-md bg-[#83C3BE] hover:bg-[#6BB6AF] text-white font-semibold py-2 transition-colors disabled:opacity-60"
                  >
                    {loading ? "Creating account…" : "Create Account"}
                  </button>

                  {/* Separator */}
                  <div className="flex items-center gap-4 my-4">
                    <div className="h-px flex-1 bg-gray-200" />
                    <span className="text-xs text-gray-400">or</span>
                    <div className="h-px flex-1 bg-gray-200" />
                  </div>

                  <p className="text-center text-sm text-gray-600">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => setIsLogin(true)}
                      className="text-[#83C3BE] hover:underline"
                    >
                      Sign in
                    </button>
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          By {isLogin ? "signing in" : "creating an account"}, you agree to our Terms and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
