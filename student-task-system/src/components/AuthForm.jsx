
import { useState } from "react";
import {
  Mail,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { supabase } from "../supabase";
import AuthLayout from "./AuthLayout";

export default function AuthForm({
  isRegister = false,
  onSwitch,
  onForgot,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (isRegister) {
      if (!name.trim()) {
        setError("Please enter your full name.");
        return;
      }

      if (password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      if (isRegister) {
        const { data, error: authError } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: {
                full_name: name.trim(),
              },
              emailRedirectTo: window.location.origin,
            },
          });

        if (authError) throw authError;

        if (!data.session) {
          setMessage(
            "Check your email for a confirmation link to activate your account."
          );
        }
      } else {
        const { error: authError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (authError) throw authError;
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>

      <div className="mb-5">
        <h2 className="text-3xl font-bold">
          {isRegister ? "Create account" : "Welcome back!"}
        </h2>

        <p className="text-sm opacity-60 mt-2">
          {isRegister
            ? "Start your productivity journey today."
            : "Log in to continue to your workspace."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5"
      >

        {/* Full name */}
        {isRegister && (
          <div>
            <label
              htmlFor="full-name"
              className="text-sm font-semibold"
            >
              Full name
            </label>

            <div className="input w-full mt-2">
              <UserRound size={18} className="opacity-50" />

              <input
                id="full-name"
                type="text"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={100}
                required
              />
            </div>
          </div>
        )}

        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className="text-sm font-semibold"
          >
            Email address
          </label>

          <div className="input w-full mt-2">
            <Mail size={18} className="opacity-50" />

            <input
              id="email"
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="password"
            className="text-sm font-semibold"
          >
            Password
          </label>

          <div className="input w-full mt-2">
            <LockKeyhole
              size={18}
              className="opacity-50"
            />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={
                isRegister
                  ? "Create a password"
                  : "Enter your password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                isRegister
                  ? "new-password"
                  : "current-password"
              }
              required
            />

            <button
              type="button"
              className="cursor-pointer opacity-60"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              {showPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />}
            </button>
          </div>

          {isRegister && (
            <p className="text-xs opacity-50 mt-2">
              Use at least 8 characters.
            </p>
          )}
        </div>

        {/* Confirm password */}
        {isRegister && (
          <div>
            <label
              htmlFor="confirm-password"
              className="text-sm font-semibold"
            >
              Confirm password
            </label>

            <div className="input w-full mt-2">
              <LockKeyhole
                size={18}
                className="opacity-50"
              />

              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                autoComplete="new-password"
                required
              />
            </div>
          </div>
        )}

        {/* Forgot password */}
        {!isRegister && (
          <button
            type="button"
            className="self-end text-sm font-semibold text-[#6D4CC3] cursor-pointer"
            onClick={onForgot}
            disabled={loading}
          >
            Forgot password?
          </button>
        )}

        {/* Error message */}
        {error && (
          <div
            className="alert alert-error text-sm"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Success message */}
        {message && (
          <div
            className="alert alert-success text-sm"
            role="status"
          >
            {message}
          </div>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className={`btn btn-3d w-full ${
            isRegister
              ? "btn-secondary btn-3d-yellow"
              : "btn-primary"
          }`}
        >
          {loading ? (
            <>
              <span className="loading loading-spinner loading-sm" />
              Please wait...
            </>
          ) : (
            <>
              {isRegister ? "Create account" : "Log in"}
              <ArrowRight size={18} />
            </>
          )}
        </button>

      </form>

      {/* Switch between login and registration */}
      <p className="text-center text-sm mt-6">
        {isRegister
          ? "Already have an account?"
          : "New to TaskBloom?"}

        <button
          type="button"
          disabled={loading}
          onClick={onSwitch}
          className="ml-2 font-bold text-[#6D4CC3] cursor-pointer"
        >
          {isRegister ? "Log in" : "Sign up"}
        </button>
      </p>

    </AuthLayout>
  );
}
