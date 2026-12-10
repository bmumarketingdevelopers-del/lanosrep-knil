"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setError("The server returned an unexpected response. Check the deployment logs.");
        return;
      }

      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Could not sign in.";
        setError(message);
        return;
      }
      router.replace("/admin");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />
      <div className="login-topbar">
        <Link className="brand-lockup" href="/">
          <span className="brand-glyph">p.</span>
          <span>the promise-links</span>
        </Link>
        <Link className="back-home" href="/">
          <ArrowLeft size={15} /> Back home
        </Link>
      </div>

      <section className="login-card">
        <div className="login-icon"><LockKeyhole size={21} /></div>
        <p className="eyebrow">YOUR PRIVATE SPACE</p>
        <h1>Welcome back.</h1>
        <p className="login-subtitle">Sign in to make your little corner of the internet yours.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            autoComplete="username"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />
          <div className="password-label">
            <label htmlFor="password">Password</label>
            <span><LockKeyhole size={12} /> Owner access only</span>
          </div>
          <div className="password-input-wrap">
            <input
              id="password"
              autoComplete="current-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              required
            />
            <button
              className="password-visibility-toggle"
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-controls="password"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button login-submit" type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign in to your space"}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        <p className="login-note"><Sparkles size={14} /> A calm place to bring it all together.</p>
      </section>
      <p className="login-legal">Personal links, all in one place. No noise, just you.</p>
    </main>
  );
}
