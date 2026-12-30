import { useCallback, useEffect, useMemo, useState } from "react";
import { WORLD_REGISTRY, getConnectedWorlds } from "./world-registry.js";
import { createNexusObject, getNexusObjects, getTrustRecords, submitTrustClaim, shareNexusObject } from "../api/nexus.api.js";
import { searchSocialPeople } from "../api/social.api.js";
import { toast } from "../components/notifications/notificationStore.js";
import WorldNexusControl from "../components/WorldNexusControl.jsx";
import "./world-experience.css";
import "../human-interface.css";

const WORLD_CONTENT = {
  discover: { eyebrow: "DISCOVERY", action: "Save an experience", type: "event", modules: ["People and creators", "Ideas and experiences", "Connected opportunities"] },
  entertainment: { eyebrow: "ENTERTAINMENT", action: "Save an event", type: "event", modules: ["Creator premieres and live events", "Entertainment communities", "Watch-party connections"] },
  news: { eyebrow: "NEWS", action: "Save a story", type: "event", modules: ["Source-linked reporting", "Claims and corrections", "Community context"] },
  sports: { eyebrow: "SPORTS", action: "Save a match or event", type: "event", modules: ["Competitions and fixtures", "Teams and fan communities", "Highlights and analysis"] },
  community: { eyebrow: "COMMUNITY", action: "Create a project", type: "project", modules: ["Interest-based communities", "Shared missions and projects", "Contribution records"] },
  learning: { eyebrow: "LEARNING", action: "Save a learning path", type: "credential", modules: ["Courses and practical skills", "Peer learning rooms", "Evidence of completed learning"] },
  finance: { eyebrow: "FINANCE", action: "Create a finance record", type: "transaction", modules: ["Financial information", "Payment and wallet integrations", "Receipts and transaction context"] },
  safesign: { eyebrow: "SAFESIGN", action: "Submit a trust claim", type: "credential", modules: ["Evidence-backed claims", "Issuer and status records", "Selective disclosure foundations"] },
  opportunities: { eyebrow: "OPPORTUNITIES", action: "Save an opportunity", type: "opportunity", modules: ["Jobs, gigs and scholarships", "Skills and project matching", "Application and outcome tracking"] },
  marketplace: { eyebrow: "MARKETPLACE", action: "Create a product record", type: "product", modules: ["Products and services", "Merchant and catalogue records", "Order and payment integrations"] },
  technology: { eyebrow: "TECHNOLOGY", action: "Save a project", type: "project", modules: ["Science and innovation", "Research and technical communities", "Practical project records"] },
  business: { eyebrow: "BUSINESS", action: "Create a business record", type: "business", modules: ["Storefront, catalogue and customer operations", "Orders, inventory and customer communication", "Suppliers, teams and business opportunities"] },
  agriculture: { eyebrow: "AGRICULTURE", action: "Save an agricultural project", type: "project", modules: ["Grower and farm knowledge networks", "Supply chains, markets and distribution", "Agricultural skills and funding opportunities"] },
};

export default function WorldExperience({ worldId, onBack, onNavigate }) {
  const world = WORLD_REGISTRY.find(entry => entry.id === worldId) || WORLD_REGISTRY[0];
  const connected = useMemo(() => getConnectedWorlds(world.id), [world.id]);
  const content = WORLD_CONTENT[world.id] || WORLD_CONTENT.discover;
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [shareId, setShareId] = useState(null);
  const [shareQuery, setShareQuery] = useState("");
  const [sharePeople, setSharePeople] = useState([]);
  const [shareSelected, setShareSelected] = useState([]);
  const [sharePermission, setSharePermission] = useState("view");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setRecords(world.id === "safesign" ? await getTrustRecords() : await getNexusObjects(content.type)); }
    catch (err) { setError(err.message || "Connected records could not be loaded."); }
    finally { setLoading(false); }
  }, [content.type]);
  useEffect(() => { load(); }, [load]);

  async function submitRecord(event) {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const record = world.id === "safesign"
        ? await submitTrustClaim({ recordType: "other", title: title.trim(), claims: { description: summary.trim(), sourceWorld: world.id }, evidence: [], visibility: "private" })
        : await createNexusObject({ objectType: content.type, title: title.trim(), summary: summary.trim(), payload: { worldId: world.id }, originWorld: world.id, visibility: "private" });
      setRecords(current => [record, ...current]); setTitle(""); setSummary(""); setShowCreate(false);
      toast.success(world.id === "safesign" ? "Your claim was submitted for verification." : "Your record has been saved to E-WORLD Nexus.");
    } catch (err) { toast.error(err.message || "The record could not be saved."); }
    finally { setSaving(false); }
  }

  useEffect(() => {
    const query = shareQuery.trim();
    if (query.length < 2) { setSharePeople([]); return undefined; }
    let cancelled = false;
    const timer = window.setTimeout(() => searchSocialPeople(query).then(result => { if (!cancelled) setSharePeople(result.people || []); }).catch(() => {}), 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [shareQuery]);

  async function submitShare(event) {
    event.preventDefault();
    if (!shareId || !shareSelected.length) return;
    try { await shareNexusObject(shareId, shareSelected.map(person => person.id), sharePermission); toast.success("The record was shared with selected members."); setShareId(null); setShareSelected([]); setShareQuery(""); }
    catch (err) { toast.error(err.message || "The record could not be shared."); }
  }

  return <main className={`world-experience world-experience-${world.id}`}>
    <header className="world-experience-topbar">
      <button type="button" className="world-experience-back" onClick={onBack}>← <span>UNIVERSE</span></button>
      <a href="#world-home" className="world-experience-brand" onClick={event => { event.preventDefault(); onBack(); }}><b>E</b> E-WORLD</a>
      <span className="world-experience-status"><i /> CONNECTED WORKSPACE</span><WorldNexusControl activeWorldId={world.id} onNavigate={onNavigate} />
    </header>

    <section className="world-experience-hero">
      <div className="world-experience-orbit" aria-hidden="true"><span>{world.icon}</span><i /><b /><em /></div>
      <div className="world-experience-copy"><span className="world-experience-eyebrow">{content.eyebrow}</span><h1>{world.title}<span>.</span></h1><p>{world.description}</p><div className="world-experience-state"><i /> ONE E-WORLD IDENTITY · SHARED OBJECTS · PERMISSIONED CONNECTIONS</div></div>
    </section>

    <section className="world-experience-content">
      <div className="world-experience-section-heading"><div><span>WORLD CAPABILITIES</span><h2>Work in {world.title}.</h2></div><button type="button" className="world-experience-create" onClick={() => setShowCreate(true)}>{content.action} +</button></div>
      <div className="world-experience-modules">{content.modules.map((module,index)=><article className="world-experience-module" key={module}><span>{String(index+1).padStart(2,"0")}</span><div><b>{module}</b><p>Connected to the shared E-WORLD identity and permission-aware object layer.</p></div><i>WORKSPACE</i></article>)}</div>
    </section>

    <section className="world-experience-content world-experience-records">
      <div className="world-experience-section-heading"><div><span>YOUR CONNECTED DATA</span><h2>Saved records.</h2></div><small>PRIVATE UNLESS SHARED</small></div>
      {loading ? <p className="world-experience-empty">Loading your records…</p> : error ? <p className="world-experience-empty" role="alert">{error} <button type="button" onClick={load}>Retry</button></p> : records.length ? <div className="world-experience-record-list">{records.map(record=><article key={record._id} className="world-experience-record"><div><span>{(record.objectType || record.recordType || "TRUST").toUpperCase()} · {record.version ? `V${record.version}` : (record.status || "PENDING").toUpperCase()}</span><h3>{record.title}</h3><p>{record.summary || record.claims?.description || "No additional details."}</p></div><div className="world-experience-record-actions"><small>{(record.visibility || record.status || "PRIVATE").toUpperCase()}</small>{world.id !== "safesign" && <button type="button" onClick={() => setShareId(record._id)}>Share ↗</button>}</div></article>)}</div> : <p className="world-experience-empty">No saved {content.type} records yet. Create one to begin building connected context.</p>}
    </section>

    <section className="world-experience-connections"><div><span>CONNECTED PATHWAYS</span><h2>Continue your journey.</h2></div><div className="world-experience-connection-list">{connected.map(target=><button type="button" key={target.id} onClick={() => onNavigate(target.id)}><span>{target.icon}</span><b>{target.title}</b><i>↗</i></button>)}</div></section>
    <footer className="world-experience-footer"><span>E-WORLD · ONE IDENTITY, MANY WORLDS</span><button type="button" onClick={onBack}>RETURN TO COSMIC TREE ↑</button></footer>

    {shareId && <div className="world-experience-modal-backdrop" onClick={() => setShareId(null)}><form className="world-experience-modal" onSubmit={submitShare} onClick={event => event.stopPropagation()}><button type="button" className="close" onClick={() => setShareId(null)}>×</button><span>PERMISSIONED SHARING</span><h2>Share this record</h2><label>Find members<input value={shareQuery} onChange={event => setShareQuery(event.target.value)} placeholder="Search name or username" /></label><div className="world-experience-share-results">{sharePeople.map(person=><button type="button" key={person.id} className={shareSelected.some(item=>item.id===person.id)?"selected":""} onClick={()=>setShareSelected(current=>current.some(item=>item.id===person.id)?current.filter(item=>item.id!==person.id):[...current,person])}><span>{person.displayName}</span><small>@{person.username}</small><b>{shareSelected.some(item=>item.id===person.id)?"✓":"＋"}</b></button>)}</div><label>Permission<select value={sharePermission} onChange={event=>setSharePermission(event.target.value)}><option value="view">Can view</option><option value="edit">Can edit</option></select></label><button type="submit" disabled={!shareSelected.length}>SHARE WITH {shareSelected.length} MEMBER{shareSelected.length===1?"":"S"} ↗</button></form></div>}

    {showCreate && <div className="world-experience-modal-backdrop" onClick={() => setShowCreate(false)}><form className="world-experience-modal" onSubmit={submitRecord} onClick={event => event.stopPropagation()}><button type="button" className="close" onClick={() => setShowCreate(false)}>×</button><span>NEW {content.type.toUpperCase()} RECORD</span><h2>{content.action}</h2><label>Title<input autoFocus value={title} onChange={event => setTitle(event.target.value)} maxLength={180} required /></label><label>Details<textarea value={summary} onChange={event => setSummary(event.target.value)} maxLength={1000} rows={4} /></label><p>This creates a private structured record. It does not initiate payments, verify credentials or publish information publicly.</p><button type="submit" disabled={!title.trim() || saving}>{saving ? "SAVING…" : "SAVE TO E-WORLD ↗"}</button></form></div>}
  </main>;
}
