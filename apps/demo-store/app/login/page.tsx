
"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    // TODO: Connect to Shamika's authentication API.
    // Never store passwords in localStorage.
    setMessage(
      "Login interface ready. Authentication will be enabled when the backend is connected."
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link href="/" className="auth-logo">
          ▲ SUMMIT GEAR
        </Link>

        <span className="eyebrow">WELCOME BACK</span>

        <h1>Sign in to your account</h1>

        <p className="auth-subtitle">
          Your next adventure starts here.
        </p>

        <form onSubmit={handleLogin} className="auth-form">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="auth-button">
            Sign in
          </button>

          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}
        </form>

        <p className="auth-footer">
          New to Summit Gear?{" "}
          <Link href="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
