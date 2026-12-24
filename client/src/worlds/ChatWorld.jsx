import { useMemo, useState } from "react";
import "./chat-world.css";
import "../human-interface.css";

const INITIAL_THREADS = [
  { id: "orbit", name: "E-WORLD Community", handle: "community", avatar: "E", online: false, unread: 2, preview: "Welcome to the connected world.", time: "Now", group: true,
    messages: [{ id: 1, from: "them", author: "E-WORLD Community", text: "Welcome. This is your space for conversations, ideas and shared moments.", time: "09:42" }, { id: 2, from: "me", text: "Happy to be here.", time: "09:44" }, { id: 3, from: "them", author: "E-WORLD Community", text: "You can start a conversation or create a group from the left panel.", time: "09:45" }] },
  { id: "maya", name: "Maya Okafor", handle: "maya.okafor", avatar: "M", online: false, unread: 0, preview: "That sounds like a great idea.", time: "Yesterday",
    messages: [{ id: 1, from: "them", author: "Maya", text: "I have been exploring the creator space.", time: "Yesterday" }, { id: 2, from: "me", text: "That sounds like a great idea.", time: "Yesterday" }] },
  { id: "design", name: "Design Thinkers", handle: "design-thinkers", avatar: "✳", online: false, unread: 0, preview: "Shared inspiration and feedback.", time: "Mon", group: true,
    messages: [{ id: 1, from: "them", author: "Design Thinkers", text: "A place to exchange visual ideas and thoughtful feedback.", time: "Mon" }] },
];

export default function ChatWorld({ onBack, onNavigate }) {
  const [threads, setThreads] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("eworld-chat-local-v1") || "null");
      return Array.isArray(saved) && saved.length ? saved : INITIAL_THREADS;
    } catch { return INITIAL_THREADS; }
  });
  const [activeId, setActiveId] = useState("orbit");
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showDetails, setShowDetails] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [newName, setNewName] = useState("");
  const active = threads.find((thread) => thread.id === activeId) || threads[0];
  const visibleThreads = useMemo(() => threads.filter((thread) => {
    const matchesSearch = `${thread.name} ${thread.handle}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (filter === "all" || (filter === "unread" ? thread.unread > 0 : thread.group));
  }), [threads, search, filter]);

  function persist(next) {
    setThreads(next);
    try { localStorage.setItem("eworld-chat-local-v1", JSON.stringify(next)); } catch { /* Local storage may be unavailable. */ }
  }
  function openThread(id) {
    setActiveId(id);
    persist(threads.map((thread) => thread.id === id ? { ...thread, unread: 0 } : thread));
  }
  function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !active) return;
    const next = threads.map((thread) => thread.id === active.id ? {
      ...thread, preview: text, time: "Now",
      messages: [...thread.messages, { id: `${Date.now()}`, from: "me", text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }],
    } : thread);
    persist(next);
    setDraft("");
  }
  function createThread(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const id = `local-${Date.now()}`;
    const next = [{ id, name, handle: "new-conversation", avatar: name[0].toUpperCase(), online: false, unread: 0, preview: "Conversation created", time: "Now", messages: [] }, ...threads];
    persist(next); setActiveId(id); setNewName(""); setShowNewChat(false);
  }

  return <main className="ew-chat-world">
    <header className="ew-chat-topbar">
      <button type="button" className="ew-chat-back" onClick={onBack}>← UNIVERSE</button>
      <div className="ew-chat-brand"><span>E</span><div><b>E-WORLD CHATS</b><small>CONVERSATIONS THAT MOVE YOUR WORLD</small></div></div>
      <div className="ew-chat-top-actions"><span className="ew-chat-secure"><i/> LOCAL PREVIEW</span><button type="button" onClick={() => onNavigate?.("community")}>COMMUNITIES ↗</button></div>
    </header>
    <section className="ew-chat-workspace">
      <aside className="ew-chat-sidebar">
        <div className="ew-chat-sidebar-head"><div><span>YOUR CONNECTIONS</span><h1>Messages</h1></div><button type="button" aria-label="Start a conversation" onClick={() => setShowNewChat(true)}>＋</button></div>
        <label className="ew-chat-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations"/></label>
        <nav className="ew-chat-filters">{[["all","All"],["unread","Unread"],["groups","Groups"]].map(([id,label]) => <button type="button" key={id} className={filter===id?"active":""} onClick={() => setFilter(id)}>{label}</button>)}</nav>
        <div className="ew-chat-thread-list">{visibleThreads.map((thread) => <button type="button" key={thread.id} className={`ew-chat-thread ${activeId===thread.id?"active":""}`} onClick={() => openThread(thread.id)}>
          <span className={`ew-chat-avatar ${thread.online?"online":""}`}>{thread.avatar}</span><span className="ew-chat-thread-copy"><b>{thread.name}</b><small>{thread.preview}</small></span><span className="ew-chat-thread-meta"><small>{thread.time}</small>{thread.unread>0&&<i>{thread.unread}</i>}</span>
        </button>)}</div>
        <div className="ew-chat-sidebar-foot"><span>YOUR SPACE, YOUR PACE</span><small>Conversations stay in this browser preview for now.</small></div>
      </aside>
      <section className="ew-chat-conversation">
        {active ? <>
          <header className="ew-chat-conversation-head"><span className={`ew-chat-avatar ${active.online?"online":""}`}>{active.avatar}</span><div><b>{active.name}</b><small>{active.group?"SAMPLE GROUP":"SAMPLE CONVERSATION"}</small></div><div className="ew-chat-conversation-tools"><button type="button" aria-label="Conversation details" onClick={() => setShowDetails((value)=>!value)}>ⓘ</button><button type="button" aria-label="New conversation" onClick={() => setShowNewChat(true)}>＋</button></div></header>
          <div className="ew-chat-message-area"><div className="ew-chat-day-divider"><span>YOUR CONVERSATION</span></div>
            {active.messages.map((message) => <article key={message.id} className={`ew-chat-message ${message.from==="me"?"mine":""}`}>{message.from!=="me"&&<small>{message.author||active.name}</small>}<p>{message.text}</p><time>{message.time}</time></article>)}
            {!active.messages.length&&<div className="ew-chat-empty"><span>✳</span><b>Start the conversation</b><p>Send the first message to open this space.</p></div>}
          </div>
          <form className="ew-chat-composer" onSubmit={sendMessage}><button type="button" aria-label="Add attachment" title="Attachments will be available when chat services are connected">＋</button><textarea value={draft} onChange={(event)=>setDraft(event.target.value)} placeholder={`Message ${active.name}…`} rows={1} onKeyDown={(event)=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();event.currentTarget.form.requestSubmit();}}}/><button type="submit" disabled={!draft.trim()} aria-label="Send message">➤</button></form>
          <div className="ew-chat-compose-note">ENTER TO SEND <span>·</span> SHIFT + ENTER FOR A NEW LINE</div>
        </> : <div className="ew-chat-empty"><span>✳</span><b>Select a conversation</b></div>}
      </section>
      {showDetails&&active&&<aside className="ew-chat-details"><button type="button" onClick={()=>setShowDetails(false)}>×</button><span className="ew-chat-avatar large">{active.avatar}</span><h3>{active.name}</h3><small>{active.group?"E-WORLD GROUP":`@${active.handle}`}</small><p>Conversation details and shared media will appear here as connected chat services become available.</p></aside>}
    </section>
    {showNewChat&&<div className="ew-chat-modal-backdrop" role="presentation" onClick={()=>setShowNewChat(false)}><form className="ew-chat-new-modal" onSubmit={createThread} onClick={(event)=>event.stopPropagation()}><button type="button" className="close" onClick={()=>setShowNewChat(false)}>×</button><span>NEW CONNECTION</span><h2>Start a conversation</h2><label>Person or group name<input autoFocus value={newName} onChange={(event)=>setNewName(event.target.value)} placeholder="Enter a name"/></label><button type="submit" disabled={!newName.trim()}>CREATE SPACE ↗</button></form></div>}
  </main>;
}
