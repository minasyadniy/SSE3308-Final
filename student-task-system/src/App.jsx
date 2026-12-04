
import { useState } from "react";

import useAuth from "./hooks/useAuth";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";

import "./App.css";

function App() {
  const [page, setPage] = useState("register");

  const {
    user,
    loading,
    recovery,
    logout,
  } = useAuth();

  async function handleLogout() {
    try {
      setPage("login");
      await logout();
    } catch (error) {
      window.alert(error.message);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-base-200 flex flex-col items-center justify-center gap-4">

        <span className="loading loading-spinner loading-lg text-accent" />

        <p className="text-sm opacity-60">
          Loading your workspace...
        </p>

      </main>
    );
  }

  if (recovery && user) {
    return (
      <ForgotPassword
        recovery
        onBack={() => setPage("login")}
      />
    );
  }

  if (user) {
    return (
      <Dashboard
        key={user.id}
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  if (page === "register") {
    return (
      <Register
        onLogin={() => setPage("login")}
      />
    );
  }

  if (page === "forgot-password") {
    return (
      <ForgotPassword
        onBack={() => setPage("login")}
      />
    );
  }

  return (
    <Login
      onRegister={() => setPage("register")}
      onForgot={() => setPage("forgot-password")}
    />
  );
}

export default App;
