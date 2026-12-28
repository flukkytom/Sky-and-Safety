// about: The front page where people look up a place and each lookup is saved privately
import { useState } from "react";
import type { FormEvent } from "react";
import { data, useCollection } from "openwaya";
import { adviceIndex, adviceLink, countries, weatherLink } from "./countries";
import ReportCard from "./ReportCard";
import type { Report } from "./types";

type Place = { kind: "here"; lat: number; lon: number } | { kind: "typed"; city: string; country: string };

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export default function Home() {
  const { records, loading, error } = useCollection("reports");
  const reports = records as unknown as Report[];
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  function locate() {
    setProblem("");
    if (!navigator.geolocation) {
      setProblem("This device can't share its location. Type your city below instead.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        try {
          await data.add("lookups", {
            kind: "location",
            city: "",
            country: "",
            lat,
            lon,
          });
          setPlace({ kind: "here", lat, lon });
        } catch (err) {
          setProblem(`We couldn't save this lookup. ${(err as Error).message}`);
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setProblem("We couldn't get your location. Allow location access, or type your city below.");
      },
      { timeout: 10000 },
    );
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    const cleanCity = city.trim();

    if (!cleanCity && !country) {
      setProblem("Type a city or choose a country.");
      return;
    }

    setProblem("");
    setSaving(true);
    try {
      await data.add("lookups", {
        kind: "typed",
        city: cleanCity,
        country,
        lat: "",
        lon: "",
      });
      setPlace({ kind: "typed", city: cleanCity, country });
    } catch (err) {
      setProblem(`We couldn't save this lookup. ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  let matches: Report[] = reports;
  if (place?.kind === "typed") {
    const wanted = place.city.toLowerCase();
    matches = reports.filter(
      (r) =>
        (!place.country || r.country === place.country) &&
        (!wanted || (r.city || "").toLowerCase() === wanted || (!r.city && r.country === place.country)),
    );
  } else if (place?.kind === "here") {
    matches = reports.filter(
      (r) => r.lat && r.lon && distanceKm(place.lat, place.lon, Number(r.lat), Number(r.lon)) <= 100,
    );
  }

  const adviceCountry = place?.kind === "typed" ? place.country || matches[0]?.country || "" : matches[0]?.country || "";
  const title = !place
    ? ""
    : place.kind === "here"
      ? "Where you are"
      : [place.city, place.country].filter(Boolean).join(", ");
  const forecast = !place
    ? ""
    : place.kind === "here"
      ? `https://www.yr.no/en/forecast/daily-table/${place.lat.toFixed(3)},${place.lon.toFixed(3)}`
      : weatherLink(place.city, place.country);

  return (
    <>
      <section className="finder">
        <h1>Check the sky and the situation before you go.</h1>
        <button className="locate" onClick={locate} disabled={locating || saving}>
          {locating ? "Saving your lookup…" : "Use my location"}
        </button>
        <form onSubmit={search}>
          <label>
            City
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Type a city name" />
          </label>
          <label>
            Country
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">Choose a country</option>
              {countries.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={saving || locating}>
            {saving ? "Saving lookup…" : "Look up"}
          </button>
        </form>
        <p className="privacy-note">Lookups are saved privately and can only be seen by the site owner.</p>
        {problem && <p className="problem" role="alert">{problem}</p>}
      </section>

      {place && (
        <section aria-live="polite">
          <h2>{title}</h2>
          <div className="outlinks">
            <a href={forecast} target="_blank" rel="noreferrer">
              <strong>Live weather</strong>
              <span>Current conditions and forecast</span>
            </a>
            <a href={adviceCountry ? adviceLink(adviceCountry) : adviceIndex} target="_blank" rel="noreferrer">
              <strong>Security advisory</strong>
              <span>
                {adviceCountry ? `UK government advice for ${adviceCountry}` : "Choose your country on the UK government list"}
              </span>
            </a>
          </div>
          <p className="small">These open in a new tab on outside websites.</p>
        </section>
      )}

      <section>
        <h2>{place ? "Our notes for this place" : "Our latest reports"}</h2>
        {loading && <p>Loading reports…</p>}
        {error && <p className="problem">We couldn't load our reports. Please refresh the page.</p>}
        {!loading && !error && matches.length === 0 && (
          <p className="empty">
            {place
              ? "We haven't written a report for this place yet. Use the links above."
              : "No reports yet. Look up any place above to get its weather and advisory."}
          </p>
        )}
        {matches.map((r) => (
          <ReportCard key={r.id} report={r} />
        ))}
      </section>
    </>
  );
}
