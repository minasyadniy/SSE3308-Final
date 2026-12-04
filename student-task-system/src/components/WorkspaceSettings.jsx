import { useState } from "react";

import {
  UserRound,
  Sun,
  Moon,
  Monitor,
  Target,
  ShieldCheck,
  Mail,
  Save,
  Check,
} from "lucide-react";

import { supabase } from "../supabase";

const themeOptions = [
  {
    id: "light",
    name: "Light",
    icon: Sun,
    background: "#FAF9FE",
    card: "#FFFFFF",
  },
  {
    id: "dark",
    name: "Dark",
    icon: Moon,
    background: "#191624",
    card: "#393149",
  },
  {
    id: "system",
    name: "System",
    icon: Monitor,
    background: "#EDE9FE",
    card: "#817798",
  },
];

function text(value) {
  return typeof value === "string" ? value : "";
}

export default function WorkspaceSettings({
  user,
  preferences,
  onPreviewTheme,
  onSaved,
}) {
  const metadata = user.user_metadata || {};

  const [name, setName] = useState(
    text(metadata.full_name)
  );

  const [university, setUniversity] = useState(
    text(metadata.university)
  );

  const [programme, setProgramme] = useState(
    text(metadata.programme)
  );

  const [theme, setTheme] = useState(preferences.theme);

  const [goal, setGoal] = useState(preferences.goal);

  const [saving, setSaving] = useState(false);

  const [resetting, setResetting] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  async function changeTheme(nextTheme) {
    if (saving || resetting || nextTheme === theme) return;

    const previousTheme = theme;

    setError("");
    setMessage("");

    setTheme(nextTheme);
    onPreviewTheme(nextTheme);
    setSaving(true);

    try {
      const { error: themeError } =
        await supabase.auth.updateUser({
          data: {
            theme: nextTheme,
          },
        });

      if (themeError) throw themeError;

      setMessage("Appearance saved.");

    } catch (err) {
      setTheme(previousTheme);
      onPreviewTheme(previousTheme);

      setError(
        err.message || "Unable to save theme."
      );

    } finally {
      setSaving(false);
    }
  }

  async function saveSettings(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!Number.isInteger(goal) || goal < 1 || goal > 50) {
      setError("Daily goal must be between 1 and 50 tasks.");
      return;
    }

    setSaving(true);

    try {
      const { data, error: saveError } =
        await supabase.auth.updateUser({
          data: {
            full_name: name.trim(),
            university: university.trim(),
            programme: programme.trim(),
            theme,
            daily_goal: goal,
          },
        });

      if (saveError) throw saveError;

      onSaved(data.user?.user_metadata);

      setMessage("Your settings have been saved.");

    } catch (err) {
      setError(err.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function resetPassword() {
    setError("");
    setMessage("");
    setResetting(true);

    try {
      if (!user.email) {
        throw new Error("No email address is available.");
      }

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          user.email,
          {
            redirectTo: window.location.origin,
          }
        );

      if (resetError) throw resetError;

      setMessage(
        "Password reset requested. Please check your email."
      );

    } catch (err) {
      setError(err.message || "Unable to request password reset.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">

      <form
        onSubmit={saveSettings}
        className="space-y-6"
      >

        {/* PROFILE */}

        <section className="rounded-3xl bg-base-100 p-5 md:p-7 shadow-sm">

          <div className="flex items-center gap-3 mb-6">
            <UserRound
              size={25}
              className="text-[#A78BFA]"
            />

            <div>
              <h3 className="text-xl font-bold">
                Profile
              </h3>

              <p className="text-xs opacity-50 mt-1">
                Make your workspace feel like yours.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 mb-6">

            <div className="w-20 h-20 rounded-full bg-primary text-primary-content flex items-center justify-center text-3xl font-bold">
              {(name.trim() || user.email || "S")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="font-bold break-words">
                {name || "Student"}
              </p>

              <p className="text-sm opacity-50 break-all">
                {user.email}
              </p>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <label className="block">
              <span className="text-sm font-semibold">
                Full name
              </span>

              <input
                className="input w-full mt-2"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={100}
                disabled={saving}
                required
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold">
                Email address
              </span>

              <input
                className="input w-full mt-2"
                value={user.email || ""}
                readOnly
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold">
                University (optional)
              </span>

              <input
                className="input w-full mt-2"
                value={university}
                onChange={e => setUniversity(e.target.value)}
                maxLength={150}
                placeholder="Your university"
                disabled={saving}
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold">
                Programme (optional)
              </span>

              <input
                className="input w-full mt-2"
                value={programme}
                onChange={e => setProgramme(e.target.value)}
                maxLength={150}
                placeholder="Your programme"
                disabled={saving}
              />
            </label>

          </div>

        </section>

        {/* APPEARANCE */}

        <section className="rounded-3xl bg-base-100 p-5 md:p-7 shadow-sm">

          <div className="flex items-center gap-3 mb-5">
            <Sun size={25} className="text-[#A78BFA]" />

            <div>
              <h3 className="text-xl font-bold">
                Appearance
              </h3>

              <p className="text-xs opacity-50 mt-1">
                Choose your favourite theme.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 md:gap-4">

            {themeOptions.map(option => (
              <button
                key={option.id}
                type="button"
                disabled={saving}
                aria-pressed={theme === option.id}
                onClick={() => changeTheme(option.id)}
                className={`
                  theme-option rounded-2xl border-2
                  p-2 md:p-3 text-center
                  ${theme === option.id
                    ? "selected border-[#A78BFA]"
                    : "border-base-300"}
                `}
              >

                <div
                  className="rounded-xl p-2 space-y-2 mb-3"
                  style={{
                    backgroundColor: option.background,
                  }}
                >

                  <div className="h-5 rounded-md bg-[#FDE68A]" />

                  <div className="flex gap-1">
                    <div
                      className="h-6 rounded-md flex-1"
                      style={{ backgroundColor: option.card }}
                    />

                    <div className="h-6 rounded-md bg-[#C4B5FD] flex-1" />
                  </div>

                  <div
                    className="h-2 rounded-full"
                    style={{ backgroundColor: option.card }}
                  />

                  <div
                    className="h-2 rounded-full"
                    style={{ backgroundColor: option.card }}
                  />

                </div>

                <div className="flex items-center justify-center gap-1">
                  <option.icon size={16} />

                  <span className="text-xs md:text-sm font-semibold">
                    {option.name}
                  </span>

                  {theme === option.id && (
                    <Check
                      size={14}
                      className="text-[#A78BFA]"
                    />
                  )}
                </div>

              </button>
            ))}

          </div>

          <p className="text-xs opacity-50 mt-4">
            System mode follows your device's appearance.
            Your appearance preference is saved automatically.
          </p>

        </section>

        {/* PREFERENCES */}

        <section className="rounded-3xl bg-base-100 p-5 md:p-7 shadow-sm">

          <div className="flex items-center gap-3 mb-5">
            <Target size={25} className="text-[#A78BFA]" />

            <div>
              <h3 className="text-xl font-bold">
                Preferences
              </h3>

              <p className="text-xs opacity-50 mt-1">
                Set goals that work for you.
              </p>
            </div>
          </div>

          <label className="block">

            <span className="text-sm font-semibold">
              Daily task goal
            </span>

            <input
              type="number"
              min={1}
              max={50}
              step={1}
              className="input w-full mt-2"
              value={goal}
              onChange={e => setGoal(Number(e.target.value))}
              disabled={saving}
              required
            />

          </label>

          <p className="text-xs opacity-50 mt-2">
            Your dashboard progress bar will use this goal.
          </p>

          <div className="divider" />

          <div className="flex justify-between items-center gap-3">
            <span className="text-sm font-semibold">
              Timezone
            </span>

            <span className="text-sm opacity-60">
              Asia/Kuala_Lumpur
            </span>
          </div>

        </section>

        <button
          type="submit"
          className="btn btn-primary btn-3d w-full sm:w-auto"
          disabled={saving || resetting}
        >
          <Save size={18} />

          {saving ? "Saving..." : "Save changes"}
        </button>

      </form>

      {/* SECURITY */}

      <section className="rounded-3xl bg-base-100 p-5 md:p-7 shadow-sm">

        <div className="flex items-center gap-3 mb-5">
          <ShieldCheck
            size={25}
            className="text-[#A78BFA]"
          />

          <div>
            <h3 className="text-xl font-bold">
              Account security
            </h3>

            <p className="text-xs opacity-50 mt-1">
              Manage your account password.
            </p>
          </div>
        </div>

        <p className="text-sm opacity-70 mb-4">
          Request a secure password reset link
          using your registered email address.
        </p>

        <button
          className="btn btn-outline"
          onClick={resetPassword}
          disabled={saving || resetting}
        >
          <Mail size={18} />

          {resetting
            ? "Sending..."
            : "Send password reset email"}
        </button>

      </section>

      {message && (
        <div className="alert alert-success" role="status">
          <Check size={20} />
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

    </div>
  );
}
