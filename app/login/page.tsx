"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Logo from "@/components/Logo";
import { supabase } from "@/lib/supabase";
import { APP_NAME, AUTH_SLIDES, SLIDE_INTERVAL_MS } from "@/lib/config";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [slide, setSlide] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const currentRef = useRef(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && router.replace("/dashboard"));
  }, [router]);

  useEffect(() => {
    if (AUTH_SLIDES.length < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const t = setInterval(() => {
      setPrev(currentRef.current);
      currentRef.current = (currentRef.current + 1) % AUTH_SLIDES.length;
      setSlide(currentRef.current);
    }, SLIDE_INTERVAL_MS);

    return () => clearInterval(t);
  }, []);

  // Bersihkan state prev setelah transisi slide selesai
  useEffect(() => {
    if (prev === null) return;
    const timer = setTimeout(() => setPrev(null), 1100);
    return () => clearTimeout(timer);
  }, [prev, slide]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ type: "error", text: error.message === "Invalid login credentials" ? "Email atau password salah." : error.message });
      else router.replace("/dashboard");
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() } } });
      if (error) setMsg({ type: "error", text: error.message });
      else if (data.session) router.replace("/dashboard");
      else setMsg({ type: "ok", text: "Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk." });
    }
    setBusy(false);
  }

  async function forgot() {
    if (!email) return setMsg({ type: "error", text: "Isi email dulu, lalu klik “Lupa password?”." });
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/profile` });
    setMsg(error ? { type: "error", text: error.message } : { type: "ok", text: "Tautan reset password sudah dikirim ke email Anda." });
  }

  return (
    <div className="auth">
      {/* >>> Foto slideshow diambil dari AUTH_SLIDES di lib/config.ts (folder public/bg/) <<< */}
      <div className="slides" aria-hidden="true">
        {AUTH_SLIDES.map((src, i) => {
          const isActive = i === slide;
          const isExiting = i === prev;
          return (
            <div
              key={src}
              className={`slide ${isActive ? "current" : isExiting ? "exit-left" : "hidden-right"}`}
              style={{ backgroundImage: `url(${src})` }}
            />
          );
        })}
      </div>

      <div className="auth-wrap">
        <div className="auth-hero">
          <Logo />
        </div>

        <form className="auth-card" onSubmit={submit}>
          <h2>{APP_NAME}</h2>
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setMsg(null); }}>Masuk</button>
            <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "on" : ""} onClick={() => { setMode("register"); setMsg(null); }}>Daftar</button>
          </div>

          {mode === "register" && (
            <label className="iconfield"><User size={18} /><input required placeholder="Nama lengkap" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
          )}
          <label className="iconfield"><Mail size={18} /><input required type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="iconfield">
            <Lock size={18} />
            <input required minLength={6} type={show ? "text" : "password"} placeholder="Password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="eye" aria-label={show ? "Sembunyikan password" : "Tampilkan password"} onClick={() => setShow((s) => !s)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </label>

          {msg && <p className={`msg ${msg.type}`}>{msg.text}</p>}
          <button className="btn wide" disabled={busy}>{busy ? "Memproses…" : mode === "login" ? "Masuk" : "Buat akun"}</button>
          {mode === "login" && <button type="button" className="link" onClick={forgot}>Lupa password?</button>}
        </form>
      </div>
    </div>
  );
}