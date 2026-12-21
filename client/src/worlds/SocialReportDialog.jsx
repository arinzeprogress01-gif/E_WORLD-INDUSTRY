import { useState } from "react";
import { toast } from "../components/notifications/notificationStore.js";

const CATEGORIES = [
  ["harassment", "Harassment or bullying"],
  ["impersonation", "Impersonation"],
  ["fraud", "Fraud or scams"],
  ["spam", "Spam"],
  ["threats", "Threats or dangerous content"],
  ["hate_abuse", "Hate or abusive content"],
  ["sexual_exploitation", "Sexual exploitation or inappropriate content"],
  ["underage_safety", "Child safety concern"],
  ["copyright", "Copyright or intellectual property"],
  ["other", "Other"],
];

export default function SocialReportDialog({ target, onClose, onSubmit }) {
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!target || busy) return;
    setBusy(true); setError("");
    try {
      await onSubmit({ ...target, category, description: description.trim(), evidence: [] });
      toast.success("Your report was submitted privately for review.");
      onClose();
    }
    catch (err) { const message = err.message || "Your report could not be submitted."; setError(message); toast.error(message); }
    finally { setBusy(false); }
  }

  if (!target) return null;
  return <div className="social-report-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <section className="social-report-dialog" role="dialog" aria-modal="true" aria-labelledby="social-report-title">
      <div className="social-report-dialog-head"><span>TRUST & SAFETY</span><button type="button" onClick={onClose} disabled={busy} aria-label="Close report form">×</button></div>
      <h2 id="social-report-title">Report {target.targetType === "member" ? "this account" : target.targetType === "video" ? "this video" : `this ${target.targetType}`}.</h2>
      <p>Your report is private. Our future moderation workflow will use it for review; submitting a report does not automatically punish an account.</p>
      <form onSubmit={submit}>
        <label htmlFor="social-report-category">What is the concern?</label>
        <select id="social-report-category" value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <label htmlFor="social-report-description">Additional information <span>Optional</span></label>
        <textarea id="social-report-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={5} placeholder="Describe what happened and why this needs review…" />
        <small>{description.length}/2000 · Do not include passwords, payment details or unrelated personal information.</small>
        {error && <p className="social-report-error" role="alert">{error}</p>}
        <div className="social-report-actions"><button type="button" className="social-report-cancel" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" disabled={busy}>{busy ? "Submitting securely…" : "Submit private report"}</button></div>
      </form>
    </section>
  </div>;
}
