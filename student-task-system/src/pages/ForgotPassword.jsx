
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { supabase } from "../supabase";
import AuthLayout from "../components/AuthLayout";

export default function ForgotPassword({
  recovery = false,
  onBack,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (recovery && password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }

    if (recovery && password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      if (recovery) {
        const { error: updateError } =
          await supabase.auth.updateUser({ password });

        if (updateError) throw updateError;

        const { error: logoutError } =
          await supabase.auth.signOut();

        if (logoutError) throw logoutError;

        onBack();
      } else {
        const { error: resetError } =
          await supabase.auth.resetPasswordForEmail(
            email.trim(),
            {
              redirectTo: window.location.origin,
            }
          );

        if (resetError) throw resetError;

        setMessage(
          "If an account exists, check your email for a password reset link."
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>

      <div className="bg-primary p-4 rounded-xl w-fit mb-4">
        <KeyRound size={28} />
      </div>

      <h2 className="text-2xl font-bold">
        {recovery ? "Create new password" : "Forgot password?"}
      </h2>

      <p className="text-sm opacity-70 mb-6">
        {recovery
          ? "Choose a new secure password for your account."
          : "Enter your email to receive a password reset link."}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">

        {recovery ? (
          <>
            <label className="text-sm font-semibold">
              New password

              <input
                className="input w-full mt-2"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>

            <label className="text-sm font-semibold">
              Confirm password

              <input
                className="input w-full mt-2"
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) =>
                  setConfirmation(event.target.value)
                }
                required
              />
            </label>
          </>
        ) : (
          <label className="text-sm font-semibold">
            Email address

            <input
              className="input w-full mt-2"
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>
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
          className="btn btn-primary btn-3d"
          disabled={loading}
          type="submit"
        >
          {loading
            ? "Processing..."
            : recovery
              ? "Update password"
              : "Send reset link"}
        </button>

        {!recovery && (
          <button
            type="button"
            className="btn btn-ghost"
            disabled={loading}
            onClick={onBack}
          >
            Back to login
          </button>
        )}

      </form>

    </AuthLayout>
  );
}
