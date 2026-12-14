import { useState } from "react";
import "./Login.css";

const API_URL = "http://localhost:5000/api";

function Login({ onSuccess, onSignup }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("Please wait...");

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Login failed");
        return;
      }

      onSuccess(data);
    } catch (error) {
      setMessage("Unable to connect to server");
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <p className="login-tagline">WELCOME BACK</p>
        <h2>Login to GlowCare</h2>
        <p>Continue your skincare journey.</p>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>
        </form>

        {message && <div className="login-message">{message}</div>}

        <div className="login-signup">
          Don't have an account?
          <button type="button" onClick={onSignup}>Sign Up</button>
        </div>
      </div>
    </div>
  );
}

export default Login;