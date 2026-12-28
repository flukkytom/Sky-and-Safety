// about: The owner's screen for signing in, writing reports and reviewing saved lookups
import { useState } from "react";
import type { FormEvent } from "react";
import { data, useCollection, useCustomer } from "openwaya";
import { countries } from "./countries";
import ReportCard from "./ReportCard";
import { levels } from "./types";
import type { Report } from "./types";

const blank = { city: "", country: "", temp: "", sky: "", level: 0, advice: "", lat: "", lon: "" };

type Lookup = {
  id: string;
  createdAt: string;
  kind: "typed" | "location";
  city: string;
  country: string;
  lat: number | string;
  lon: number | string;
};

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
        <button className="plain" onClick={() => signOut().catch((err) => setProblem(err.message))}>
          Sign out
        </button>
      </p>
      {problem && <p className="problem" role="alert">{problem}</p>}
      {customer.isOwner ? (
        <>
          <Editor />
          <LookupHistory />
        </>
      ) : (
        <p>Only the owner of this app can write reports or view lookup history.</p>
      )}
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

  const set = (key: keyof typeof blank, value: string | number) => setForm((current) => ({ ...current, [key]: value }));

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
    } finally {
      setBusy(false);
    }
  }

  function edit(report: Report) {
    setEditing(report.id);
    setForm({
      city: report.city,
      country: report.country,
      temp: report.temp,
      sky: report.sky,
      level: Number(report.level),
      advice: report.advice,
      lat: report.lat,
      lon: report.lon,
    });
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
            {countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </label>
        <label>
          City (leave empty for the whole country)
          <input value={form.city} onChange={(e) => set("city", e.target.value)} />
        </label>
        <label>
          Temperature in °C
          <input type="number" step="any" required value={form.temp} onChange={(e) => set("temp", e.target.value)} />
        </label>
        <label>
          Weather in a few words (optional)
          <input value={form.sky} onChange={(e) => set("sky", e.target.value)} />
        </label>
        <label>
          Safety level
          <select value={form.level} onChange={(e) => set("level", Number(e.target.value))}>
            {levels.map((level, index) => (
              <option key={level} value={index}>{level}</option>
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
      {reports.map((report) => (
        <div key={report.id}>
          <ReportCard report={report} />
          <div className="actions">
            <button className="plain" onClick={() => edit(report)}>Edit</button>
            <button className="plain" onClick={() => remove(report.id)}>Delete</button>
          </div>
        </div>
      ))}
    </>
  );
}

function LookupHistory() {
  const { records, loading, error } = useCollection("lookups");
  const lookups = records as unknown as Lookup[];
  const [removing, setRemoving] = useState("");
  const [problem, setProblem] = useState("");

  async function remove(id: string) {
    if (!window.confirm("Delete this saved lookup?")) return;
    setProblem("");
    setRemoving(id);
    try {
      await data.remove("lookups", id);
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setRemoving("");
    }
  }

  return (
    <section className="lookup-history">
      <h2>Saved lookup history</h2>
      <p className="small">This private list is only visible to the app owner. Newest lookups appear first.</p>
      {loading && <p>Loading lookup history…</p>}
      {error && <p className="problem">We couldn't load the lookup history. Please refresh the page.</p>}
      {problem && <p className="problem" role="alert">{problem}</p>}
      {!loading && !error && lookups.length === 0 && <p className="empty">No lookups have been made yet.</p>}
      {!loading && !error && lookups.length > 0 && (
        <div className="lookup-list">
          {lookups.map((lookup) => {
            const typedPlace = [lookup.city, lookup.country].filter(Boolean).join(", ");
            const latitude = Number(lookup.lat);
            const longitude = Number(lookup.lon);
            const location =
              lookup.kind === "location" && Number.isFinite(latitude) && Number.isFinite(longitude)
                ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
                : typedPlace || "Place not recorded";

            return (
              <article className="lookup-entry" key={lookup.id}>
                <div>
                  <strong>{location}</strong>
                  <span>{lookup.kind === "location" ? "Location lookup" : "Typed lookup"}</span>
                  <time dateTime={lookup.createdAt}>
                    {new Date(lookup.createdAt).toLocaleString(undefined, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
                <button className="plain" disabled={removing === lookup.id} onClick={() => remove(lookup.id)}>
                  {removing === lookup.id ? "Deleting…" : "Delete"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
