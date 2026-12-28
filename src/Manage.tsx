// about: The owner's screen for signing in and writing reports
import { useState } from "react";
import type { FormEvent } from "react";
import { data, useCollection, useCustomer } from "openwaya";
import { countries } from "./countries";
import ReportCard from "./ReportCard";
import { levels } from "./types";
import type { Report } from "./types";

const blank = { city: "", country: "", temp: "", sky: "", level: 0, advice: "", lat: "", lon: "" };

export default function Manage() {
  const { customer, loading, join, signIn, signOut } = useCustomer();
  const [isNew, setIsNew] = useState(false);
  const [account, setAccount] = useState({ name: "", email: "", password: "" });
  const [problem, setProblem] = useState("");

  async function enter(e: FormEvent) {
    e.preventDefault();
    setProblem("");
    try {
      if (isNew) await join(account);
      else await signIn({ email: account.email, password: account.password });
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  if (loading) return <p>Loading…</p>;

  if (!customer)
    return (
      <form className="panel" onSubmit={enter}>
        <h1>Owner sign in</h1>
        {isNew && (
          <label>
            Your name
            <input required value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
          </label>
        )}
        <label>
          Email
          <input type="email" required value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} />
        </label>
        <label>
          Password
          <input type="password" required value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} />
        </label>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button type="submit">{isNew ? "Create account" : "Sign in"}</button>
        <button type="button" className="plain" onClick={() => setIsNew(!isNew)}>
          {isNew ? "I already have an account" : "Create an account"}
        </button>
      </form>
    );

  return (
    <>
      <p>
        Signed in as {customer.name}.{" "}
        <button className="plain" onClick={() => signOut().catch((e) => setProblem(e.message))}>
          Sign out
        </button>
      </p>
      {problem && <p className="problem" role="alert">{problem}</p>}
      {customer.isOwner ? <Editor /> : <p>Only the owner of this app can write reports.</p>}
    </>
  );
}

function Editor() {
  const { records, loading, error } = useCollection("reports");
  const reports = records as unknown as Report[];
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const set = (key: keyof typeof blank, value: string | number) => setForm((f) => ({ ...f, [key]: value }));

  function reset() {
    setForm(blank);
    setEditing("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setProblem("");
    setBusy(true);
    try {
      const report = { ...form, city: form.city.trim(), updated: new Date().toISOString() };
      if (editing) await data.update("reports", editing, report);
      else await data.add("reports", report);
      reset();
    } catch (err) {
      setProblem((err as Error).message);
    }
    setBusy(false);
  }

  function edit(r: Report) {
    setEditing(r.id);
    setForm({ city: r.city, country: r.country, temp: r.temp, sky: r.sky, level: Number(r.level), advice: r.advice, lat: r.lat, lon: r.lon });
    window.scrollTo(0, 0);
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this report?")) return;
    setProblem("");
    try {
      await data.remove("reports", id);
      if (id === editing) reset();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  return (
    <>
      <form className="panel" onSubmit={save}>
        <h1>{editing ? "Edit report" : "Write a report"}</h1>
        <label>
          Country
          <select required value={form.country} onChange={(e) => set("country", e.target.value)}>
            <option value="">Choose a country</option>
            {countries.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          City (leave empty for the whole country)
          <input value={form.city} onChange={(e) => set("city", e.target.value)} />
        </label>
        <label>
          Temperature in °C (optional)
          <input type="number" step="any" value={form.temp} onChange={(e) => set("temp", e.target.value)} />
        </label>
        <label>
          Weather in a few words (optional)
          <input value={form.sky} onChange={(e) => set("sky", e.target.value)} />
        </label>
        <label>
          Safety level
          <select value={form.level} onChange={(e) => set("level", Number(e.target.value))}>
            {levels.map((l, i) => (
              <option key={l} value={i}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          Security advice
          <textarea rows={4} required value={form.advice} onChange={(e) => set("advice", e.target.value)} />
        </label>
        <fieldset>
          <legend>Map position (optional)</legend>
          <p className="small">Add this so people near the place see your report when they use their location.</p>
          <label>
            Latitude
            <input type="number" step="any" min={-90} max={90} value={form.lat} onChange={(e) => set("lat", e.target.value)} />
          </label>
          <label>
            Longitude
            <input type="number" step="any" min={-180} max={180} value={form.lon} onChange={(e) => set("lon", e.target.value)} />
          </label>
        </fieldset>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button type="submit" disabled={busy}>
          {busy ? "Saving…" : editing ? "Save changes" : "Publish report"}
        </button>
        {editing && (
          <button type="button" className="plain" onClick={reset}>Cancel</button>
        )}
      </form>

      <h2>Published reports</h2>
      {loading && <p>Loading reports…</p>}
      {error && <p className="problem">We couldn't load the reports. Please refresh the page.</p>}
      {!loading && !error && reports.length === 0 && <p className="empty">Nothing published yet.</p>}
      {reports.map((r) => (
        <div key={r.id}>
          <ReportCard report={r} />
          <div className="actions">
            <button className="plain" onClick={() => edit(r)}>Edit</button>
            <button className="plain" onClick={() => remove(r.id)}>Delete</button>
          </div>
        </div>
      ))}
    </>
  );
}
