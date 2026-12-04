
import { useState } from "react";
import {
  Mail,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { supabase } from "../supabase";
import AuthLayout from "./AuthLayout";

const phoneEnabled =
  import.meta.env.VITE_PHONE_AUTH_ENABLED === "true";

export default function AuthForm({
  isRegister = false,
  onSwitch,
  onForgot,
  onVerifyPhone,
}) {
  const [method, setMethod] = useState("email");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function changeMethod(value) {
    setMethod(value);
    setIdentifier("");
    setError("");
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    const value = identifier.trim().replace(
      method === "phone" ? /[\s-]/g : /$^/,
      ""
    );

    if (!value || !password) {
      setError("Please complete all required fields.");
      return;
    }

    if (method === "phone" && !phoneEnabled) {
      setError("Phone authentication is not enabled yet.");
      return;
    }

    if (
      method === "phone" &&
      !/^\+[1-9]\d{7,14}$/.test(value)
    ) {
      setError("Use an international phone number, such as +60123456789.");
      return;
    }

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
      const credentials =
        method === "email"
          ? { email: value }
          : { phone: value };

      if (isRegister) {
        const options = {
          data: {
            full_name: name.trim(),
          },
        };

        if (method === "email") {
          options.emailRedirectTo = window.location.origin;
        } else {
          options.channel = "sms";
        }

        const { data, error: authError } =
          await supabase.auth.signUp({
            ...credentials,
            password,
            options,
          });

        if (authError) throw authError;

        if (!data.session) {
          if (method === "phone") {
            onVerifyPhone(value);
          } else {
            setMessage(
              "Check your email for a confirmation link, then return to TaskBloom."
            );
          }
        }
      } else {
        const { error: authError } =
          await supabase.auth.signInWithPassword({
            ...credentials,
            password,
          });

        if (authError) throw authError;
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>

      <h2 className="text-3xl font-bold">
        {isRegister ? "Create account" : "Welcome back!"}
      </h2>

      <p className="text-sm opacity-60 mt-1 mb-5">
        {isRegister
          ? "Start your productivity journey today."
          : "Log in to continue to your workspace."}
      </p>

      <div className="grid grid-cols-2 gap-2 bg-base-200 p-1 rounded-xl mb-4">

        <button
          type="button"
          disabled={loading}
          onClick={() => changeMethod("email")}
          className={`btn btn-sm ${
            method === "email" ? "btn-primary" : "btn-ghost"
          }`}
        >
          <Mail size={16} />
          Email
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => changeMethod("phone")}
          className={`btn btn-sm ${
            method === "phone" ? "btn-primary" : "btn-ghost"
          }`}
        >
          <Phone size={16} />
          Phone
        </button>

      </div>

      {method === "phone" && !phoneEnabled && (
        <div className="alert alert-info text-xs mb-4">
          Phone sign-in will be available after SMS
          verification is configured.
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">

        {isRegister && (
          <div>
            <label htmlFor="full-name" className="text-sm font-semibold">
              Full name
            </label>

            <input
              id="full-name"
              className="input w-full mt-2"
              placeholder="Your full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              maxLength={100}
              required
            />
          </div>
        )}

        <div>
          <label htmlFor="identifier" className="text-sm font-semibold">
            {method === "email" ? "Email address" : "Phone number"}
          </label>

          <input
            id="identifier"
            type={method === "email" ? "email" : "tel"}
            className="input w-full mt-2"
            placeholder={
              method === "email"
                ? "you@email.com"
                : "+60123456789"
            }
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="text-sm font-semibold">
            Password
          </label>

          <div className="input w-full mt-2 flex items-center">

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={
                isRegister ? "new-password" : "current-password"
              }
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
              className="opacity-60 cursor-pointer"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>

          </div>
        </div>

        {isRegister && (
          <div>
            <label htmlFor="confirm-password" className="text-sm font-semibold">
              Confirm password
            </label>

            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              className="input w-full mt-2"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
              required
            />
          </div>
        )}

        {!isRegister && method === "email" && (
          <button
            type="button"
            disabled={loading}
            onClick={onForgot}
            className="text-sm text-[#6D4CC3] font-medium self-end cursor-pointer"
          >
            Forgot password?
          </button>
        )}

        {error && (
          <div className="alert alert-error text-sm" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="alert alert-success text-sm" role="status">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || (method === "phone" && !phoneEnabled)}
          className={`btn btn-3d w-full mt-2 ${
            isRegister
              ? "btn-secondary btn-3d-yellow"
              : "btn-primary"
          }`}
        >
          {loading ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <>
              {isRegister ? "Create account" : "Log in"}
              <ArrowRight size={18} />
            </>
          )}
        </button>

      </form>

      <p className="text-center text-sm mt-6">
        {isRegister ? "Already have an account?" : "New to TaskBloom?"}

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
