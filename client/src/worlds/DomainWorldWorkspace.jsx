import { useCallback, useEffect, useMemo, useState } from "react";
import { WORLD_REGISTRY, getConnectedWorlds } from "./world-registry.js";
import { createNexusObject, getNexusObjects, shareNexusObject } from "../api/nexus.api.js";
import { searchSocialPeople } from "../api/social.api.js";
import { toast } from "../components/notifications/notificationStore.js";
import WorldNexusControl from "../components/WorldNexusControl.jsx";
import "./domain-world-workspace.css";

const WORLD_WORKFLOWS = {
  discover: { type: "project", heading: "Discover projects and useful resources", action: "Publish a discovery", fields: ["category", "region"], connections: ["news", "learning", "opportunities"] },
  entertainment: { type: "event", heading: "Publish a show, premiere or watch party", action: "Create an event", fields: ["date", "venue", "capacity"], connections: ["social", "chats", "community"] },
  news: { type: "project", heading: "Publish reporting with source context", action: "Publish a story", fields: ["sourceUrl", "storyType", "region"], connections: ["discover", "community", "social"] },
  sports: { type: "event", heading: "Create a fixture or fan event", action: "Add a fixture", fields: ["date", "venue", "competition"], connections: ["news", "entertainment", "community"] },
  community: { type: "project", heading: "Organise a community project", action: "Create a mission", fields: ["region", "targetDate", "impact"], connections: ["chats", "learning", "opportunities"] },
  learning: { type: "credential", heading: "Publish a course or practical learning path", action: "Add a learning path", fields: ["level", "duration", "skills"], connections: ["community", "opportunities", "safesign"] },
  finance: { type: "transaction", heading: "Create a private financial record", action: "Save a record", fields: ["amount", "currency", "reference"], connections: ["business", "crypto", "chats"] },
  crypto: { type: "transaction", heading: "Record a transaction review", action: "Save review", fields: ["network", "wallet", "asset"], connections: ["safesign", "business", "chats"] },
  opportunities: { type: "opportunity", heading: "Publish a job, contract, grant or scholarship", action: "Publish opportunity", fields: ["opportunityType", "location", "deadline", "requirements"], connections: ["learning", "community", "chats"] },
  marketplace: { type: "product", heading: "List a product or service", action: "List item", fields: ["price", "currency", "stock", "delivery"], connections: ["business", "chats", "crypto"] },
  business: { type: "business", heading: "Create a business profile or service", action: "Save business", fields: ["industry", "location", "contact", "website"], connections: ["marketplace", "chats", "finance"] },
  agriculture: { type: "business", heading: "Connect a farm, supplier or agricultural service", action: "Publish listing", fields: ["farmType", "location", "capacity", "season"], connections: ["marketplace", "learning", "opportunities"] },
  calendar: { type: "event", heading: "Schedule a shared event or deadline", action: "Create event", fields: ["date", "venue", "attendees"], connections: ["chats", "community", "business"] },
  marketing: { type: "project", heading: "Plan a campaign with measurable outcomes", action: "Create campaign", fields: ["audience", "channel", "budget", "goal"], connections: ["business", "social", "marketplace"] },
  technology: { type: "project", heading: "Share a research or technology project", action: "Publish project", fields: ["discipline", "stage", "repository", "collaborators"], connections: ["learning", "news", "opportunities"] },
};
const FIELD_LABELS = { category:"Category", region:"Region", date:"Date and time", venue:"Venue or link", capacity:"Capacity", sourceUrl:"Source URL", storyType:"Story type", competition:"Competition", targetDate:"Target date", impact:"Expected impact", level:"Skill level", duration:"Duration", skills:"Skills taught", amount:"Amount", currency:"Currency", reference:"Reference", network:"Network", wallet:"Wallet address", asset:"Asset", opportunityType:"Opportunity type", location:"Location", deadline:"Application deadline", requirements:"Requirements", price:"Price", stock:"Available quantity", delivery:"Delivery details", industry:"Industry", contact:"Contact details", website:"Website", farmType:"Farm or service type", season:"Season", attendees:"Attendees", audience:"Target audience", channel:"Channels", budget:"Budget", goal:"Campaign goal", discipline:"Discipline", stage:"Project stage", repository:"Project URL", collaborators:"Needed collaborators" };

export default function DomainWorldWorkspace({ worldId, onBack, onNavigate }) {
  const world = WORLD_REGISTRY.find((entry) => entry.id === worldId) || WORLD_REGISTRY[0];
  const workflow = WORLD_WORKFLOWS[world.id] || WORLD_WORKFLOWS.discover;
  const connected = useMemo(() => getConnectedWorlds(world.id), [world.id]);
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [fields, setFields] = useState({});
  const [visibility, setVisibility] = useState("public");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [shareTarget, setShareTarget] = useState(null);
  const [peopleQuery, setPeopleQuery] = useState("");
  const [people, setPeople] = useState([]);
  const [selectedPeople, setSelectedPeople] = useState([]);
  const [permission, setPermission] = useState("view");

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const result = await getNexusObjects(workflow.type);
      const ownWorld = result.filter((item) => item.originWorld === world.id || item.visibility === "public");
      setItems(ownWorld.filter((item) => !query || `${item.title} ${item.summary}`.toLowerCase().includes(query.toLowerCase())));
    } catch (error) {
      toast.error(error.message || `Could not load ${world.title}.`);
    } finally { setBusy(false); }
  }, [workflow.type, world.id, world.title, query]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (peopleQuery.trim().length < 2) { setPeople([]); return undefined; }
    let cancelled = false;
    const timer = window.setTimeout(() => searchSocialPeople(peopleQuery.trim()).then((result) => {
      if (!cancelled) setPeople(result.people || []);
    }).catch(() => { if (!cancelled) setPeople([]); }), 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [peopleQuery]);

  function updateField(key, value) { setFields((current) => ({ ...current, [key]: value })); }
  async function createRecord(event) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const payload = Object.fromEntries(Object.entries(fields).filter(([, value]) => String(value ?? "").trim()));
      if (payload.sourceUrl) {
        const url = new URL(payload.sourceUrl);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("Use a valid HTTP or HTTPS source URL.");
      }
      if (payload.date || payload.deadline || payload.targetDate) {
        for (const key of ["date", "deadline", "targetDate"]) if (payload[key] && Number.isNaN(Date.parse(payload[key]))) throw new Error(`${FIELD_LABELS[key]} is not a valid date.`);
      }
      const created = await createNexusObject({ objectType: workflow.type, title: title.trim(), summary: summary.trim(), payload: { ...payload, workflow: world.id, schemaVersion: 1 }, originWorld: world.id, visibility });
      setItems((current) => [created, ...current]);
      setTitle(""); setSummary(""); setFields({});
      toast.success(`${world.title} item created.`);
    } catch (error) { toast.error(error.message || "Could not create this item."); }
    finally { setBusy(false); }
  }
  const recordAction = world.id === "opportunities" ? "Apply" : world.id === "learning" ? "Start learning" : world.id === "community" ? "Contribute" : ["marketplace", "business", "agriculture"].includes(world.id) ? "Request contact / order" : ["entertainment", "sports", "calendar"].includes(world.id) ? "Attend" : world.id === "marketing" ? "Track campaign task" : world.id === "news" ? "Save as reading / evidence" : null;
  async function performRecordAction(item) {
    const action = {
      opportunities: { objectType: "application", title: `Application: ${item.title}`, payload: { status: "submitted", submittedAt: new Date().toISOString(), opportunityTitle: item.title } },
      learning: { objectType: "course", title: `Learning progress: ${item.title}`, payload: { status: "in_progress", progressPercent: 0, startedAt: new Date().toISOString(), courseTitle: item.title } },
      community: { objectType: "project", title: `Contribution: ${item.title}`, payload: { recordType: "community_contribution", status: "proposed", communityTitle: item.title, submittedAt: new Date().toISOString() } },
      marketplace: { objectType: "transaction", title: `Order request: ${item.title}`, payload: { status: "requested", productTitle: item.title, quantity: 1, requestedAt: new Date().toISOString(), currency: item.payload?.currency || "USD", quotedPrice: item.payload?.price ?? null } },
      business: { objectType: "transaction", title: `Business enquiry: ${item.title}`, payload: { status: "requested", businessTitle: item.title, requestType: "contact", requestedAt: new Date().toISOString() } },
      agriculture: { objectType: "transaction", title: `Agriculture enquiry: ${item.title}`, payload: { status: "requested", listingTitle: item.title, requestType: "supply_or_service", requestedAt: new Date().toISOString() } },
      entertainment: { objectType: "event", title: `Attendance: ${item.title}`, payload: { status: "attending", eventTitle: item.title, respondedAt: new Date().toISOString() } },
      sports: { objectType: "event", title: `Fan attendance: ${item.title}`, payload: { status: "attending", fixtureTitle: item.title, respondedAt: new Date().toISOString() } },
      calendar: { objectType: "event", title: `Attendance: ${item.title}`, payload: { status: "attending", eventTitle: item.title, respondedAt: new Date().toISOString() } },
      marketing: { objectType: "task", title: `Campaign task: ${item.title}`, payload: { status: "planned", campaignTitle: item.title, createdAt: new Date().toISOString() } },
      news: { objectType: "article", title: `Reading note: ${item.title}`, payload: { status: "saved_for_review", sourceTitle: item.title, sourceUrl: item.payload?.sourceUrl || "", savedAt: new Date().toISOString() } },
    }[world.id];
    if (!action) return;
    try {
      await createNexusObject({ ...action, summary: `Created from ${world.title}: ${item.summary || item.title}`, payload: { ...action.payload, sourceWorld: world.id, sourceContext: item.payload || {} }, originWorld: world.id, sourceObjectId: item._id, visibility: "private" });
      toast.success(world.id === "opportunities" ? "Application record submitted." : world.id === "learning" ? "Learning progress started." : world.id === "community" ? "Contribution recorded." : world.id === "news" ? "Reading record saved." : "Your request has been recorded.");
      if (["marketplace", "business", "agriculture"].includes(world.id)) onNavigate("chats");
    } catch (error) { toast.error(error.message || "Could not complete this action."); }
  }
  async function handoffRecord(item, targetWorld) {
    const targetFlow = WORLD_WORKFLOWS[targetWorld.id];
    if (!targetFlow) return;
    try {
      const linked = await createNexusObject({
        objectType: targetFlow.type,
        title: item.title,
        summary: item.summary || `Continued from ${world.title}.`,
        payload: { sourceWorld: world.id, sourceObjectId: item._id, handoffContext: item.payload || {}, workflow: targetWorld.id, schemaVersion: 1 },
        originWorld: targetWorld.id,
        sourceObjectId: item._id,
        visibility: "private",
      });
      toast.success(`Linked record created in ${targetWorld.title}.`);
      onNavigate(targetWorld.id);
      return linked;
    } catch (error) { toast.error(error.message || `Could not continue this item in ${targetWorld.title}.`); }
  }
  async function shareRecord() {
    if (!shareTarget || !selectedPeople.length) return;
    try {
      await shareNexusObject(shareTarget._id, selectedPeople, permission);
      toast.success("Access granted to the selected E-WORLD members.");
      setShareTarget(null); setSelectedPeople([]); setPeopleQuery(""); setPeople([]);
    } catch (error) { toast.error(error.message || "Could not share this item."); }
  }
  const connectedWorlds = connected.filter((entry) => workflow.connections.includes(entry.id));

  return <main className={`domain-workspace domain-workspace-${world.id}`}>
    <header className="domain-topbar"><button type="button" onClick={onBack}>← Universe</button><div className="domain-brand"><b>E</b><span>{world.title}</span></div><span className="domain-status">{busy ? "Updating" : "Connected"}</span><WorldNexusControl activeWorldId={world.id} onNavigate={onNavigate} /></header>
    <div className="domain-layout">
      <section className="domain-heading"><div className="domain-orb">{world.icon}</div><div><span>{world.category}</span><h1>{world.title}</h1><p>{workflow.heading}</p></div></section>
      <section className="domain-main-grid">
        <form className="domain-create" onSubmit={createRecord}>
          <h2>{workflow.action}</h2>
          <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} required /></label>
          <label>Details<textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={3} maxLength={1000} /></label>
          <div className="domain-fields">{workflow.fields.map((key) => <label key={key}>{FIELD_LABELS[key]}<input type={key === "date" || key === "deadline" || key === "targetDate" ? "datetime-local" : key === "sourceUrl" || key === "website" || key === "repository" ? "url" : key === "amount" || key === "price" || key === "stock" || key === "budget" || key === "capacity" ? "number" : "text"} min={key === "amount" || key === "price" || key === "stock" || key === "budget" || key === "capacity" ? "0" : undefined} value={fields[key] || ""} onChange={(event) => updateField(key, event.target.value)} /></label>)}</div>
          <label>Visibility<select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="public">Public discovery</option><option value="private">Only me</option></select></label>
          <button type="submit" disabled={busy || !title.trim()}>{busy ? "Saving…" : workflow.action}</button>
        </form>
        <section className="domain-records"><div className="domain-record-toolbar"><div><span>{world.title.toUpperCase()}</span><h2>Live records</h2></div><form onSubmit={(event) => { event.preventDefault(); load(); }}><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${world.title}`} /><button type="submit">Search</button></form></div>
          {busy && !items.length ? <p className="domain-empty">Loading records…</p> : items.length ? items.map((item) => <article className="domain-record" key={item._id}><div className="domain-record-meta"><span>{item.objectType}</span><span>{item.visibility}</span></div><h3>{item.title}</h3><p>{item.summary || "No additional details."}</p><dl>{Object.entries(item.payload || {}).filter(([key, value]) => key !== "workflow" && key !== "schemaVersion" && value !== "").slice(0, 6).map(([key, value]) => <div key={key}><dt>{FIELD_LABELS[key] || key}</dt><dd>{String(value)}</dd></div>)}</dl><footer><time>{new Date(item.createdAt || item.updatedAt).toLocaleString()}</time><button type="button" onClick={() => setShareTarget(item)}>Share access</button>{recordAction && <button type="button" onClick={() => performRecordAction(item)}>{recordAction}</button>}{connectedWorlds[0] && <button type="button" onClick={() => handoffRecord(item, connectedWorlds[0])}>Continue in {connectedWorlds[0].title} ↗</button>}</footer></article>) : <p className="domain-empty">No {world.title.toLowerCase()} records match this view. Create the first record above.</p>}
        </section>
      </section>
      <section className="domain-connections"><div><span>CONNECTED WORLDS</span><h2>Continue this workflow</h2></div><div>{connectedWorlds.map((target) => <button key={target.id} type="button" onClick={() => onNavigate(target.id)}><span>{target.icon}</span><b>{target.title}</b><i>↗</i></button>)}</div></section>
    </div>
    {shareTarget && <div className="domain-modal-backdrop" onClick={() => setShareTarget(null)}><section className="domain-share-modal" role="dialog" aria-modal="true" aria-label="Share record access" onClick={(event) => event.stopPropagation()}><button className="domain-modal-close" type="button" onClick={() => setShareTarget(null)}>×</button><h2>Share “{shareTarget.title}”</h2><label>Find E-WORLD members<input value={peopleQuery} onChange={(event) => setPeopleQuery(event.target.value)} placeholder="Search by name" /></label><div className="domain-people">{people.map((person) => <label key={person.id}><input type="checkbox" checked={selectedPeople.includes(person.id || person._id)} onChange={(event) => { const memberId = person.id || person._id; setSelectedPeople((current) => event.target.checked ? [...current, memberId] : current.filter((id) => id !== memberId)); }} />{person.displayName || person.username || person.name}</label>)}</div><label>Permission<select value={permission} onChange={(event) => setPermission(event.target.value)}><option value="view">Can view</option><option value="edit">Can edit</option></select></label><button type="button" disabled={!selectedPeople.length} onClick={shareRecord}>Grant access</button></section></div>}
  </main>;
}
