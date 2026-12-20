import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import {
  createSocialComment, createSocialPost, followSocialMember, getMySocialProfile,
  getSocialComments, getSocialFeed, reactToSocialPost, searchSocialPeople,
  unfollowSocialMember, updateMySocialProfile,
  blockSocialMember, unblockSocialMember, muteSocialMember, unmuteSocialMember,
  getBlockedSocialMembers, getMutedSocialMembers, getSocialFollowRequests,
  respondToSocialFollowRequest, reportSocialTarget, deleteMySocialPost, deleteMySocialComment,
} from "../api/social.api.js";
import SocialCreatorStudio from "./SocialCreatorStudio.jsx";
import ShortVideoExperience from "./ShortVideoExperience.jsx";
import "./social-world.css";
import "./social-media-world.css";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Just now" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function SocialWorld({ onBack, onNavigate }) {
  const { user } = useAuth();
  const [tab, setTab] = useState("feed");
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [draft, setDraft] = useState("");
  const [visibility, setVisibility] = useState("followers");
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState([]);
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bioDraft, setBioDraft] = useState("");
  const [followRequests, setFollowRequests] = useState([]);
  const [blockedMembers, setBlockedMembers] = useState([]);
  const [mutedMembers, setMutedMembers] = useState([]);
  const [profileVisibility, setProfileVisibility] = useState("public");

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const ownProfile = await getMySocialProfile();
      setProfile(ownProfile);
      setBioDraft(ownProfile.bio || "");
      setProfileVisibility(ownProfile.visibility || "public");
      if (ownProfile.ageGroup === "Under 13") {
        setError("E-Socials is not available for this age group.");
        setPosts([]);
        return;
      }
      const [feed, requests, blocked, muted] = await Promise.all([
        getSocialFeed(), getSocialFollowRequests(), getBlockedSocialMembers(), getMutedSocialMembers(),
      ]);
      setPosts(feed.posts);
      setCursor(feed.nextCursor);
      setFollowRequests(requests);
      setBlockedMembers(blocked);
      setMutedMembers(muted);
    } catch (err) {
      setError(err.message || "E-Socials could not load. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadInitial(); }, [loadInitial]);

  async function publish(event) {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const post = await createSocialPost(draft.trim(), visibility);
      setPosts((current) => [post, ...current]);
      setDraft("");
      setNotice("Your post is now in E-Socials.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function react(post) {
    try {
      const result = await reactToSocialPost(post.id, "like");
      setPosts((current) => current.map((item) => item.id === post.id ? {
        ...item,
        viewerReaction: result.type,
        reactionCount: Math.max(0, item.reactionCount + result.countDelta),
      } : item));
    } catch (err) { setError(err.message); }
  }

  async function toggleComments(postId) {
    const opening = !expandedComments[postId];
    setExpandedComments((current) => ({ ...current, [postId]: opening }));
    if (opening && !commentsByPost[postId]) {
      try {
        const comments = await getSocialComments(postId);
        setCommentsByPost((current) => ({ ...current, [postId]: comments }));
      } catch (err) { setError(err.message); }
    }
  }

  async function comment(postId, event) {
    event.preventDefault();
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;
    try {
      const created = await createSocialComment(postId, text);
      setCommentsByPost((current) => ({ ...current, [postId]: [...(current[postId] || []), created] }));
      setCommentDrafts((current) => ({ ...current, [postId]: "" }));
      setPosts((current) => current.map((post) => post.id === postId ? { ...post, commentCount: post.commentCount + 1 } : post));
    } catch (err) { setError(err.message); }
  }

  async function runSearch(event) {
    event.preventDefault();
    try { setPeople(await searchSocialPeople(search.trim())); }
    catch (err) { setError(err.message); }
  }

  async function toggleFollow(person) {
    try {
      let nextState;
      if (person.following) { await unfollowSocialMember(person.id); nextState = { following: false, requestPending: false }; }
      else { const result = await followSocialMember(person.id); nextState = { following: Boolean(result.following), requestPending: Boolean(result.requestPending) }; }
      setPeople((current) => current.map((item) => item.id === person.id ? { ...item, ...nextState } : item));
    } catch (err) { setError(err.message); }
  }

  async function saveBio(event) {
    event.preventDefault();
    try {
      const updated = await updateMySocialProfile(bioDraft);
      setProfile(updated); setNotice("Your social profile has been updated.");
    } catch (err) { setError(err.message); }
  }

  async function refreshSafetyLists() {
    const [requests, blocked, muted] = await Promise.all([
      getSocialFollowRequests(), getBlockedSocialMembers(), getMutedSocialMembers(),
    ]);
    setFollowRequests(requests); setBlockedMembers(blocked); setMutedMembers(muted);
  }

  async function savePrivacy(event) {
    event.preventDefault();
    try {
      const updated = await updateMySocialProfile(bioDraft, profileVisibility);
      setProfile(updated); setNotice("Your social privacy setting has been updated.");
    } catch (err) { setError(err.message); }
  }

  async function handleFollowRequest(requestId, decision) {
    try {
      await respondToSocialFollowRequest(requestId, decision);
      setFollowRequests((current) => current.filter((item) => item.id !== requestId));
      setNotice(decision === "accept" ? "Follow request accepted." : "Follow request declined.");
    } catch (err) { setError(err.message); }
  }

  async function handleBlock(userId) {
    if (!window.confirm("Block this member? They will no longer be able to find or interact with you, and existing follows will be removed.")) return;
    try { await blockSocialMember(userId); await refreshSafetyLists(); setNotice("Member blocked."); }
    catch (err) { setError(err.message); }
  }

  async function handleMute(userId) {
    try { await muteSocialMember(userId); await refreshSafetyLists(); setNotice("Member muted. Their posts will no longer appear in your feed."); }
    catch (err) { setError(err.message); }
  }

  async function handleReport(targetType, targetId) {
    const details = window.prompt("Tell us why you are reporting this content or member. Please include relevant details:");
    if (details === null) return;
    try {
      await reportSocialTarget(targetType, targetId, "other", details.trim());
      setNotice("Your report has been submitted for review.");
    } catch (err) { setError(err.message); }
  }

  async function removePost(postId) {
    if (!window.confirm("Delete this post and its comments? This cannot be undone.")) return;
    try {
      await deleteMySocialPost(postId);
      setPosts((current) => current.filter((post) => post.id !== postId));
      setNotice("Your post was deleted.");
    } catch (err) { setError(err.message); }
  }

  async function removeComment(commentId, postId) {
    if (!window.confirm("Delete this comment and its replies?")) return;
    try {
      const result = await deleteMySocialComment(commentId);
      setCommentsByPost((current) => ({ ...current, [postId]: (current[postId] || []).filter((item) => !(result.deletedIds || [commentId]).includes(item.id)) }));
      setPosts((current) => current.map((post) => post.id === postId ? { ...post, commentCount: Math.max(0, post.commentCount - (result.deletedCount || 1)) } : post));
    } catch (err) { setError(err.message); }
  }

  const restricted = profile?.ageGroup === "Under 13";

  return (
    <main className="social-world">
      <header className="social-topbar">
        <button type="button" className="social-back" onClick={onBack}>← UNIVERSE</button>
        <a className="social-brand" href="#social-home" onClick={(event) => event.preventDefault()}><b>E</b><span>E-SOCIALS</span></a>
        <span className="social-live-state"><i /> SOCIAL FOUNDATION</span>
      </header>

      <section className="social-heading">
        <div><span className="social-kicker">YOUR PEOPLE. YOUR VOICE. YOUR WORLD.</span><h1>Where the world <em>connects.</em></h1><p>Share what matters, discover people and follow the conversations shaping your world.</p></div>
        <div className="social-heading-orb" aria-hidden="true"><span>✳</span><i /><b /></div>
      </section>

      <nav className="social-tabs" aria-label="E-Socials sections">
        <button className={tab === "feed" ? "active" : ""} onClick={() => setTab("feed")}>Home feed</button>
        <button className={tab === "discover" ? "active" : ""} onClick={() => setTab("discover")}>Discover people</button>
        <button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>My profile</button>
        <button className={tab === "safety" ? "active" : ""} onClick={() => setTab("safety")}>Safety & privacy</button>
        <button className={tab === "videos" ? "active" : ""} onClick={() => setTab("videos")}>Short videos</button>
        <button className={tab === "creators" ? "active" : ""} onClick={() => setTab("creators")}>Creators</button>
        <button className="social-community-link" onClick={() => onNavigate("community")}>Communities ↗</button>
      </nav>

      {error && <div className="social-alert" role="alert">{error}</div>}
      {notice && <div className="social-notice" role="status">{notice}</div>}

      {tab === "feed" && <section className="social-layout">
        <div className="social-main-column">
          {!restricted && <form className="social-composer" onSubmit={publish}>
            <div className="social-composer-head"><span className="social-avatar">{(user?.displayName || user?.username || "E").slice(0, 1).toUpperCase()}</span><div><b>Share something with your world</b><small>Posting as {user?.displayName || user?.username || "member"}</small></div></div>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} placeholder="What is happening in your world?" aria-label="Write a post" />
            <div className="social-composer-actions"><label>Audience <select value={visibility} onChange={(event) => setVisibility(event.target.value)} disabled={profile?.ageGroup === "13–17"}><option value="followers">Followers</option>{profile?.ageGroup !== "13–17" && <option value="public">Everyone</option>}</select></label><span>{draft.length}/2000</span><button type="submit" disabled={busy || !draft.trim()}>{busy ? "Publishing…" : "Publish post ↗"}</button></div>
          </form>}
          {loading ? <div className="social-empty">Opening your social universe…</div> : restricted ? <div className="social-empty">This social experience is not available for this age group.</div> : posts.length === 0 ? <div className="social-empty"><b>Your feed is ready for its first story.</b><span>Follow people or publish a post to begin building your E-Socials experience.</span></div> : posts.map((post) => <article className="social-post" key={post.id}>
            <div className="social-post-author"><span className="social-avatar">{(post.author?.displayName || "E").slice(0, 1).toUpperCase()}</span><div><b>{post.author?.displayName || "E-WORLD member"}</b><small>@{post.author?.username || "member"} · {formatDate(post.createdAt)}</small></div><span className="social-post-audience">{post.visibility === "public" ? "PUBLIC" : "FOLLOWERS"}</span></div>
            <p className="social-post-text">{post.text}</p>
            <div className="social-post-actions"><button className={post.viewerReaction ? "selected" : ""} onClick={() => react(post)}>♡ <span>{post.reactionCount} {post.reactionCount === 1 ? "Like" : "Likes"}</span></button><button onClick={() => toggleComments(post.id)}>◌ <span>{post.commentCount} Comments</span></button><span className="social-post-integrity">E-WORLD MEMBER POST</span><button type="button" onClick={() => handleReport("post", post.id)}>Report</button>{post.author?.id !== (user?.id || user?._id) && <><button type="button" onClick={() => handleMute(post.author.id)}>Mute author</button><button type="button" onClick={() => handleBlock(post.author.id)}>Block author</button></>}{post.author?.id === (user?.id || user?._id) && <button type="button" onClick={() => removePost(post.id)}>Delete</button>}</div>
            {expandedComments[post.id] && <div className="social-comments">{(commentsByPost[post.id] || []).map((item) => <div className="social-comment" key={item.id}><b>{item.author?.displayName || "Member"}</b><span>{item.text}</span><button type="button" onClick={() => handleReport("comment", item.id)}>Report</button>{item.author?.id === (user?.id || user?._id) && <button type="button" onClick={() => removeComment(item.id, post.id)}>Delete</button>}</div>)}<form onSubmit={(event) => comment(post.id, event)}><input value={commentDrafts[post.id] || ""} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} maxLength={1000} placeholder="Write a comment…" /><button type="submit">Reply</button></form></div>}
          </article>)}
          {!loading && cursor && <button className="social-load-more" onClick={async () => { try { const next = await getSocialFeed(cursor); setPosts((current) => [...current, ...next.posts]); setCursor(next.nextCursor); } catch (err) { setError(err.message); } }}>Load more posts</button>}
        </div>
        <aside className="social-side-column"><div className="social-side-card"><span>YOUR E-WORLD</span><h3>One identity.<br />Many connections.</h3><p>Your social activity can connect to communities, entertainment, sports and the rest of E-WORLD.</p><button onClick={() => onNavigate("community")}>Explore communities ↗</button></div><div className="social-side-card social-side-note"><span>BUILD STATUS</span><b>Text posts, feeds, follows, reactions and comments are active.</b><small>Media uploads and short-video streaming are not yet enabled. Member privacy, blocking, muting, reporting and follow approvals are active.</small></div></aside>
      </section>}

      {tab === "discover" && <section className="social-discover"><div className="social-section-title"><span>FIND YOUR PEOPLE</span><h2>Discover members.</h2></div><form onSubmit={runSearch}><input value={search} onChange={(event) => setSearch(event.target.value)} minLength={2} placeholder="Search by name or username…" /><button type="submit">Search ↗</button></form><div className="social-people-list">{people.map((person) => <article key={person.id}><span className="social-avatar">{person.displayName.slice(0, 1).toUpperCase()}</span><div><b>{person.displayName}</b><small>@{person.username} · {person.accountType}{person.privateProfile ? " · PRIVATE" : ""}</small></div><button onClick={() => toggleFollow(person)}>{person.following ? "Following" : person.requestPending ? "Requested" : "Follow +"}</button><button type="button" onClick={() => handleMute(person.id)}>Mute</button><button type="button" onClick={() => handleBlock(person.id)}>Block</button><button type="button" onClick={() => handleReport("member", person.id)}>Report</button></article>)}</div></section>}

      {tab === "profile" && <section className="social-profile-panel"><div className="social-section-title"><span>YOUR SOCIAL IDENTITY</span><h2>{profile?.displayName || user?.displayName || "Your profile"}</h2><small>@{profile?.username || user?.username}</small></div><form onSubmit={saveBio}><label htmlFor="social-bio">About you</label><textarea id="social-bio" value={bioDraft} onChange={(event) => setBioDraft(event.target.value)} maxLength={280} placeholder="Tell people a little about yourself…" /><span>{bioDraft.length}/280</span><button type="submit">Save profile</button></form><p className="social-profile-hint">Your E-WORLD identity is shared across worlds. This is the social introduction attached to that identity.</p></section>}

      {tab === "safety" && <section className="social-safety-panel">
        <div className="social-section-title"><span>YOUR CONTROL CENTRE</span><h2>Safety & privacy.</h2><p>Choose who can follow you and manage the members you have limited or blocked.</p></div>
        <form onSubmit={savePrivacy} className="social-privacy-setting"><label htmlFor="social-visibility">Profile visibility</label><select id="social-visibility" value={profileVisibility} onChange={(event) => setProfileVisibility(event.target.value)}><option value="public">Public — anyone can follow</option><option value="private">Private — approve follow requests</option></select><button type="submit">Save privacy</button></form>
        <div className="social-safety-list"><h3>Follow requests ({followRequests.length})</h3>{followRequests.length === 0 ? <p>No pending follow requests.</p> : followRequests.map((item) => <article key={item.id}><span><b>{item.requester.displayName}</b><small>@{item.requester.username}</small></span><button type="button" onClick={() => handleFollowRequest(item.id, "accept")}>Accept</button><button type="button" onClick={() => handleFollowRequest(item.id, "decline")}>Decline</button></article>)}</div>
        <div className="social-safety-list"><h3>Blocked members ({blockedMembers.length})</h3>{blockedMembers.length === 0 ? <p>You have not blocked anyone.</p> : blockedMembers.map((item) => <article key={item.id}><span><b>{item.displayName}</b><small>@{item.username}</small></span><button type="button" onClick={async () => { try { await unblockSocialMember(item.id); await refreshSafetyLists(); } catch (err) { setError(err.message); } }}>Unblock</button></article>)}</div>
        <div className="social-safety-list"><h3>Muted members ({mutedMembers.length})</h3>{mutedMembers.length === 0 ? <p>You have not muted anyone.</p> : mutedMembers.map((item) => <article key={item.id}><span><b>{item.displayName}</b><small>@{item.username}</small></span><button type="button" onClick={async () => { try { await unmuteSocialMember(item.id); await refreshSafetyLists(); } catch (err) { setError(err.message); } }}>Unmute</button></article>)}</div>
        <p className="social-profile-hint">Reports are recorded for review. Automated account punishment is not triggered by a report.</p>
      </section>}

      {tab === "videos" && <ShortVideoExperience />}
      {tab === "creators" && <SocialCreatorStudio />}

      <footer className="social-footer"><span>E-WORLD · E-SOCIALS</span><span>CONNECTED BY ONE MEMBER IDENTITY</span></footer>
    </main>
  );
}
