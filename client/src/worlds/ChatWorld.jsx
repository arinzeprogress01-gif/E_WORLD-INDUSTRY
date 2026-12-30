import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { toast } from "../components/notifications/notificationStore.js";
import WorldNexusControl from "../components/WorldNexusControl.jsx";
import { searchSocialPeople } from "../api/social.api.js";
import { createChatConversation, getChatConversations, getChatMessages, getChatTyping, markChatRead, sendChatMessage, setChatTyping, reactToChatMessage, editChatMessage, deleteChatMessage, getChatReadReceipts } from "../api/chat.api.js";
import "./chat-world.css";

const getConversationName = item => item.title || item.members?.map(member => member.displayName || member.username).join(", ") || "Conversation";
const initials = name => String(name || "E").trim().slice(0, 1).toUpperCase();
const clock = value => value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

export default function ChatWorld({ onBack, onNavigate }) {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id || null;
  const [threads, setThreads] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [conversationTheme, setConversationTheme] = useState("dark-blue");
  const [showDetails, setShowDetails] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState("");
  const [people, setPeople] = useState([]);
  const [selectedPeople, setSelectedPeople] = useState([]);
  const [creating, setCreating] = useState(false);
  const messageAreaRef = useRef(null);
  const active = threads.find(thread => thread.id === activeId) || null;

  const loadThreads = useCallback(async () => {
    try {
      const result = await getChatConversations();
      setThreads(result);
      setError("");
      if (!activeId && result[0]) setActiveId(result[0].id);
    } catch (err) {
      setError(err.message || "Chats could not be loaded.");
    } finally { setLoading(false); }
  }, [activeId]);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  const loadMessages = useCallback(async (id, quiet = false) => {
    if (!id) return;
    try {
      const result = await getChatMessages(id);
      setMessages(result);
      if (!quiet) await markChatRead(id);
    } catch (err) { if (!quiet) toast.error(err.message || "Messages could not be loaded."); }
  }, []);

  useEffect(() => {
    setMessages([]); setTyping([]);
    if (!activeId) return undefined;
    loadMessages(activeId);
    const timer = window.setInterval(() => {
      loadMessages(activeId, true);
      getChatTyping(activeId).then(setTyping).catch(() => {});
      loadThreads();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeId, loadMessages, loadThreads]);

  useEffect(() => {
    if (!activeId) return undefined;
    const timer = window.setTimeout(() => { setChatTyping(activeId, Boolean(draft.trim())).catch(() => {}); }, 350);
    return () => window.clearTimeout(timer);
  }, [draft, activeId]);

  useEffect(() => {
    if (messageAreaRef.current) messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
  }, [messages.length, activeId]);

  useEffect(() => {
    if (!activeId) return;
    try { setConversationTheme(localStorage.getItem(`eworld:chat:theme:${activeId}`) || "dark-blue"); } catch { setConversationTheme("dark-blue"); }
  }, [activeId]);

  useEffect(() => {
    if (!showDetails || !activeId) return undefined;
    let cancelled = false;
    getChatReadReceipts(activeId).then(result => { if (!cancelled) setReceipts(result); }).catch(() => {});
    return () => { cancelled = true; };
  }, [showDetails, activeId]);

  useEffect(() => {
    const query = peopleQuery.trim();
    if (query.length < 2) { setPeople([]); return undefined; }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchSocialPeople(query).then(result => { if (!cancelled) setPeople(result.people || []); })
        .catch(err => { if (!cancelled) toast.error(err.message || "Member search failed."); });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [peopleQuery]);

  const visibleThreads = useMemo(() => threads.filter(thread => {
    const name = getConversationName(thread);
    const matches = `${name} ${thread.members?.map(member => member.username).join(" ")}`.toLowerCase().includes(search.toLowerCase());
    return matches && (filter === "all" || (filter === "groups" ? thread.kind !== "direct" : false));
  }), [threads, search, filter]);

  async function submitMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !active || sending) return;
    setSending(true);
    try {
      const sent = await sendChatMessage(active.id, text);
      setMessages(current => [...current, sent]);
      setDraft("");
      await setChatTyping(active.id, false).catch(() => {});
      await loadThreads();
    } catch (err) { toast.error(err.message || "Your message could not be sent."); }
    finally { setSending(false); }
  }

  async function createConversation(event) {
    event.preventDefault();
    if (!selectedPeople.length || creating) return;
    setCreating(true);
    try {
      const kind = selectedPeople.length === 1 ? "direct" : "group";
      const title = kind === "group" ? selectedPeople.map(person => person.displayName).join(", ") : "";
      const created = await createChatConversation(kind, selectedPeople.map(person => person.id), title);
      await loadThreads();
      setActiveId(created.id);
      setShowNewChat(false); setSelectedPeople([]); setPeopleQuery(""); setPeople([]);
      toast.success("Conversation is ready.");
    } catch (err) { toast.error(err.message || "Conversation could not be created."); }
    finally { setCreating(false); }
  }

  async function react(message) {
    try {
      const reactions = await reactToChatMessage(message.id, "👍");
      setMessages(current => current.map(item => item.id === message.id ? { ...item, reactions } : item));
    } catch (err) { toast.error(err.message || "Reaction could not be saved."); }
  }

  async function editMessage(message) {
    const text = window.prompt("Edit your message", message.text);
    if (text === null || !text.trim()) return;
    try { const updated = await editChatMessage(message.id, text.trim()); setMessages(current => current.map(item => item.id === message.id ? { ...item, ...updated } : item)); }
    catch (err) { toast.error(err.message || "Message could not be edited."); }
  }

  async function removeMessage(message) {
    if (!window.confirm("Delete this message for everyone in this conversation?")) return;
    try { await deleteChatMessage(message.id); setMessages(current => current.map(item => item.id === message.id ? { ...item, text: "This message was deleted.", deleted: true, attachments: [] } : item)); }
    catch (err) { toast.error(err.message || "Message could not be deleted."); }
  }

  function changeConversationTheme(theme) {
    setConversationTheme(theme);
    if (activeId) { try { localStorage.setItem(`eworld:chat:theme:${activeId}`, theme); } catch { /* Theme preference is local when storage is unavailable. */ } }
  }

  function togglePerson(person) {
    setSelectedPeople(current => current.some(item => item.id === person.id) ? current.filter(item => item.id !== person.id) : [...current, person]);
  }

  return <main className="ew-chat-world" data-chat-theme={conversationTheme}>
    <header className="ew-chat-topbar">
      <button type="button" className="ew-chat-back" onClick={onBack}>← UNIVERSE</button>
      <div className="ew-chat-brand"><span>E</span><div><b>E-WORLD CHATS</b><small>PRIVATE CONVERSATIONS · SHARED CONTEXT</small></div></div>
      <div className="ew-chat-top-actions"><span className="ew-chat-secure"><i/> ACCOUNT-SYNCED</span><WorldNexusControl activeWorldId="chats" onNavigate={onNavigate} /><button type="button" onClick={() => onNavigate?.("community")}>COMMUNITIES ↗</button></div>
    </header>
    <section className="ew-chat-workspace">
      <aside className="ew-chat-sidebar">
        <div className="ew-chat-sidebar-head"><div><span>YOUR CONNECTIONS</span><h1>Messages</h1></div><button type="button" aria-label="Start a conversation" onClick={() => setShowNewChat(true)}>＋</button></div>
        <label className="ew-chat-search"><span>⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search conversations"/></label>
        <nav className="ew-chat-filters">{[["all","All"],["groups","Groups"]].map(([id,label]) => <button type="button" key={id} className={filter===id?"active":""} onClick={() => setFilter(id)}>{label}</button>)}</nav>
        <div className="ew-chat-thread-list">
          {loading && <p className="ew-chat-state">Loading conversations…</p>}
          {!loading && !visibleThreads.length && <p className="ew-chat-state">No conversations yet. Start one with a member.</p>}
          {visibleThreads.map(thread => { const name=getConversationName(thread); return <button type="button" key={thread.id} className={`ew-chat-thread ${activeId===thread.id?"active":""}`} onClick={() => setActiveId(thread.id)}>
            <span className="ew-chat-avatar">{initials(name)}</span><span className="ew-chat-thread-copy"><b>{name}</b><small>{thread.lastMessage?.text || (thread.kind === "direct" ? "Start a conversation" : `${thread.memberCount} members`)}</small></span><span className="ew-chat-thread-meta"><small>{clock(thread.lastMessageAt)}</small></span>
          </button>; })}
        </div>
        <div className="ew-chat-sidebar-foot"><span>PRIVATE BY DEFAULT</span><small>Only conversation members can access messages.</small></div>
      </aside>
      <section className="ew-chat-conversation">
        {active ? <>
          <header className="ew-chat-conversation-head"><span className="ew-chat-avatar">{initials(getConversationName(active))}</span><div><b>{getConversationName(active)}</b><small>{active.kind.toUpperCase()} · {active.memberCount} MEMBERS</small></div><div className="ew-chat-conversation-tools"><button type="button" aria-label="Conversation details" onClick={() => setShowDetails(value=>!value)}>ⓘ</button><button type="button" aria-label="New conversation" onClick={() => setShowNewChat(true)}>＋</button></div></header>
          <div className="ew-chat-message-area" ref={messageAreaRef}>
            <div className="ew-chat-day-divider"><span>CONVERSATION</span></div>
            {messages.map(message => <article key={message.id} className={`ew-chat-message ${message.sender?.id===currentUserId?"mine":""}`}>
              {message.sender?.displayName && <small>{message.sender.displayName}</small>}
              <p>{message.text}</p>
              <div className="ew-chat-message-actions"><button type="button" onClick={() => react(message)} aria-label="React with thumbs up">👍</button>{message.reactions?.map((reaction,index)=><span key={`${reaction.userId}-${index}`}>{reaction.emoji}</span>)}{message.sender?.id===currentUserId&&!message.deleted&&<><button type="button" onClick={() => editMessage(message)}>Edit</button><button type="button" onClick={() => removeMessage(message)}>Delete</button></>}</div>
              {message.attachments?.map(file => <a key={file.assetId} href={file.url} target="_blank" rel="noreferrer">{file.fileName || "Open attachment"}</a>)}
              <time>{clock(message.createdAt)}{message.editedAt ? " · edited" : ""}{message.sender?.id===currentUserId&&message.deliveredAt ? " · delivered" : ""}</time>
            </article>)}
            {typing.length>0 && <div className="ew-chat-typing">{typing.map(person=>person.displayName).join(", ")} typing…</div>}
            {!messages.length && <div className="ew-chat-empty"><span>✳</span><b>Start the conversation</b><p>Messages are saved to your E-WORLD account.</p></div>}
          </div>
          <form className="ew-chat-composer" onSubmit={submitMessage}><button type="button" aria-label="Attachments" title="Secure attachment uploads are not configured yet" disabled>＋</button><textarea value={draft} onChange={event=>setDraft(event.target.value)} placeholder={`Message ${getConversationName(active)}…`} rows={1} onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();event.currentTarget.form.requestSubmit();}}}/><button type="submit" disabled={!draft.trim()||sending} aria-label="Send message">➤</button></form>
          <div className="ew-chat-compose-note">ENTER TO SEND <span>·</span> SHIFT + ENTER FOR A NEW LINE <span>·</span> SYNC VIA SECURE API POLLING</div>
        </> : <div className="ew-chat-empty"><span>✳</span><b>{error || "Select a conversation"}</b><p>{error ? "Check your connection and retry." : "Your conversations will appear here."}</p><button type="button" onClick={loadThreads}>Retry</button></div>}
      </section>
      {showDetails&&active&&<aside className="ew-chat-details"><button type="button" onClick={()=>setShowDetails(false)}>×</button><span className="ew-chat-avatar large">{initials(getConversationName(active))}</span><h3>{getConversationName(active)}</h3><small>{active.kind.toUpperCase()} · {active.memberCount} MEMBERS</small><p>Messages are visible to members of this conversation. Group roles and membership controls are enforced by the server.</p><div className="ew-chat-theme-settings"><b>CONVERSATION THEME</b><select value={conversationTheme} onChange={event=>changeConversationTheme(event.target.value)}><option value="dark-blue">Dark · Blue</option><option value="dark-red">Dark · Red</option><option value="dark-yellow">Dark · Yellow</option><option value="dark-purple">Dark · Purple</option><option value="dark-emerald">Dark · Emerald</option><option value="light-blue">Light · Blue</option><option value="light-red">Light · Red</option><option value="light-yellow">Light · Yellow</option><option value="light-purple">Light · Purple</option><option value="light-emerald">Light · Emerald</option></select></div><div className="ew-chat-receipts"><b>READ RECEIPTS</b>{receipts.map(receipt=><span key={receipt.userId}>{receipt.displayName}<small>{receipt.lastReadAt?`Read ${clock(receipt.lastReadAt)}`:"Not yet read"}</small></span>)}</div></aside>}
    </section>
    {showNewChat&&<div className="ew-chat-modal-backdrop" role="presentation" onClick={()=>setShowNewChat(false)}><form className="ew-chat-new-modal" onSubmit={createConversation} onClick={event=>event.stopPropagation()}><button type="button" className="close" onClick={()=>setShowNewChat(false)}>×</button><span>NEW CONNECTION</span><h2>Start a conversation</h2><label>Find E-WORLD members<input autoFocus value={peopleQuery} onChange={event=>setPeopleQuery(event.target.value)} placeholder="Search name or username"/></label><div className="ew-chat-member-results">{people.map(person=><button type="button" key={person.id} className={selectedPeople.some(item=>item.id===person.id)?"selected":""} onClick={()=>togglePerson(person)}><span>{initials(person.displayName)}</span><b>{person.displayName}</b><small>@{person.username}</small><i>{selectedPeople.some(item=>item.id===person.id)?"✓":"＋"}</i></button>)}</div><small className="ew-chat-selected-count">{selectedPeople.length ? `${selectedPeople.length} member${selectedPeople.length===1?"":"s"} selected` : "Select one member for a direct chat, or several for a group."}</small><button type="submit" disabled={!selectedPeople.length||creating}>{creating?"CREATING…":"CREATE CONVERSATION ↗"}</button></form></div>}
  </main>;
}
