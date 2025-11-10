import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    try {
      await createUserWithEmailAndPassword(auth, email, pw);
      navigate("/"); // go home
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div style={{ padding: 24, maxWidth: 420 }}>
      <h2>Sign up</h2>
      <form onSubmit={onSubmit}>
        <div style={{ marginBottom: 8 }}>
          <label>Email</label><br />
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" required />
        </div>
        <div style={{ marginBottom: 8 }}>
          <label>Password (6+ chars)</label><br />
          <input value={pw} onChange={e=>setPw(e.target.value)} type="password" required minLength={6} />
        </div>
        {err && <p style={{ color: "crimson" }}>{err}</p>}
        <button type="submit">Create account</button>
      </form>
      <p style={{ marginTop: 12 }}>
        Have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
