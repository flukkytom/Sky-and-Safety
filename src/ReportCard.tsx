// about: How one posted report looks
import { levels } from "./types";
import type { Report } from "./types";

export default function ReportCard({ report }: { report: Report }) {
  const level = Number(report.level) || 0;
  return (
    <article className={`report level-${level}`}>
      <p className="level">{levels[level]}</p>
      <h3>
        {report.city ? `${report.city}, ` : ""}
        {report.country}
      </h3>
      <p className="reading">
        {report.temp ? (
          <strong>{report.temp}°C</strong>
        ) : (
          <strong className="pending">No temperature recorded</strong>
        )}
        {report.sky && <span>{report.sky}</span>}
      </p>
      {report.advice && <p className="advice">{report.advice}</p>}
      <p className="when">
        Written by us on{" "}
        {new Date(report.updated).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}.
        Conditions may have changed.
      </p>
    </article>
  );
}
