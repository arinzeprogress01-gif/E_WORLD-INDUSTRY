import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import {
  createSocialComment, createSocialPost, followSocialMember, getMySocialProfile,
  getSocialComments, getSocialFeed, reactToSocialPost, searchSocialPeople,
  unfollowSocialMember, updateMySocialProfile,
  blockSocialMember, unblockSocialMember, muteSocialMember, unmuteSocialMember,
  getBlockedSocialMembers, getMutedSocialMembers, getSocialFollowRequests,
  respondToSocialFollowRequest, reportSocialTarget, deleteMySocialPost, deleteMySocialComment, getSocialMemberProfile,
} from "../api/social.api.js";
import {
  getMyCreatorProfile, updateMyCreatorProfile, uploadSocialMedia,
} from "../api/social-media.api.js";
import SocialCreatorStudio from "./SocialCreatorStudio.jsx";
import ShortVideoExperience from "./ShortVideoExperience.jsx";
import SocialReportDialog from "./SocialReportDialog.jsx";
import "./social-world.css";
import "./social-media-world.css";
import "./social-world-premium.css";
import "../human-interface.css";

const NAV_ITEMS = [
  { id: "feed", label: "Home feed", icon: "⌂" },
  { id: "discover", label: "Discover", icon: "⌕" },
  { id: "profile", label: "My profile", icon: "◉" },
  { id: "videos", label: "Short videos", icon: "▷" },
  { id: "creators", label: "Creators", icon: "✳" },
  { id: "safety", label: "Safety & privacy", icon: "◇" },
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Just now" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function Avatar({ src, name = "E-WORLD member", size = "normal" }) {
  return <span className={`social-avatar social-avatar-${size}`} aria-label={`${name} profile picture`}>
    {src ? <img src={src} alt="" loading="lazy" /> : (name || "E").trim().slice(0, 1).toUpperCase()}
  </span>;
}

export default function SocialWorld({ onBack, onNavigate }) {
  const { user } = useAuth();
  const [tab, setTab] = useState("feed");
  const [profile, setProfile] = useState(null);
  const [creatorProfile, setCreatorProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [feedCategory, setFeedCategory] = useState("for-you");
  const [cursor, setCursor] = useState(null);
  const [draft, setDraft] = useState("");
  const [visibility, setVisibility] = useState("followers");
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState([]);
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reportTarget, setReportTarget] = useState(null);
  const [bioDraft, setBioDraft] = useState("");
  const [followRequests, setFollowRequests] = useState([]);
  const [blockedMembers, setBlockedMembers] = useState([]);
  const [mutedMembers, setMutedMembers] = useState([]);
  const [profileVisibility, setProfileVisibility] = useState("public");
  const [searchCursor, setSearchCursor] = useState(null);
  const [searching, setSearching] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberProfile, setMemberProfile] = useState(null);
  const [memberProfileLoading, setMemberProfileLoading] = useState(false);
  const [profileReturnTab, setProfileReturnTab] = useState("feed");
  const [socialTheme, setSocialTheme] = useState(() => {
    try { return localStorage.getItem("eworld-social-theme") || "violet"; }
    catch { return "violet"; }
  });

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [ownProfile, ownCreator] = await Promise.all([
          getMySocialProfile(),
          getMyCreatorProfile(),
        ]);
        if (!active) return;

        setProfile(ownProfile);
        setCreatorProfile(ownCreator);
        setBioDraft(ownProfile.bio || "");
        setProfileVisibility(ownProfile.visibility || "public");

        if (ownProfile.ageGroup === "Under 13") {
          setError("E-Socials is not available for this age group.");
          setPosts([]);
          setLoading(false);
          return;
        }

        const [requests, blocked, muted] = await Promise.all([
          getSocialFollowRequests(),
          getBlockedSocialMembers(),
          getMutedSocialMembers(),
        ]);
        if (!active) return;
        setFollowRequests(requests);
        setBlockedMembers(blocked);
        setMutedMembers(muted);
      } catch (err) {
        if (!active) return;
        setError(err.message || "E-Socials could not load. Please try again.");
        setLoading(false);
      }
    }

    void loadInitialData();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (tab !== "feed" || !profile) return undefined;
    if (profile.ageGroup === "Under 13") return undefined;

    let active = true;

    async function loadFeed() {
      try {
        const feed = await getSocialFeed(null, feedCategory === "following" ? "following" : "all");
        if (!active) return;
        setPosts(feed.posts || []);
        setCursor(feed.nextCursor || null);
        setError("");
      } catch (err) {
        if (active) setError(err.message || "News feed could not load.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadFeed();
    return () => { active = false; };
  }, [tab, feedCategory, profile]);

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
        ...item, viewerReaction: result.type,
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
    if (search.trim().length < 2 || searching) return;
    setSearching(true); setError(""); setSearchCursor(null);
    try {
      const result = await searchSocialPeople(search.trim());
      setPeople(result.people || []);
      setSearchCursor(result.nextCursor || null);
    } catch (err) { setError(err.message); }
    finally { setSearching(false); }
  }

  async function loadMorePeople() {
    if (!searchCursor || searching) return;
    setSearching(true);
    try {
      const result = await searchSocialPeople(search.trim(), searchCursor);
      setPeople((current) => [...current, ...(result.people || []).filter((person) => !current.some((item) => item.id === person.id))]);
      setSearchCursor(result.nextCursor || null);
    } catch (err) { setError(err.message); }
    finally { setSearching(false); }
  }

  async function openMemberProfile(username) {
    if (!username) return;
    setProfileReturnTab(tab === "member" ? profileReturnTab : tab);
    setTab("member");
    setMemberProfileLoading(true); setMemberProfile(null); setSelectedMember(username); setError("");
    try { setMemberProfile(await getSocialMemberProfile(username)); }
    catch (err) { setError(err.message || "This member profile could not be opened."); setTab(profileReturnTab); }
    finally { setMemberProfileLoading(false); }
  }

  function changeSocialTheme(theme) {
    setSocialTheme(theme);
    try { localStorage.setItem("eworld-social-theme", theme); } catch { /* Storage may be unavailable. */ }
  }

  async function toggleProfileFollow() {
    if (!memberProfile?.member?.id || memberProfile.isSelf) return;
    try {
      if (memberProfile.isFollowing) {
        await unfollowSocialMember(memberProfile.member.id);
        setMemberProfile((current) => ({
          ...current, isFollowing: false, requestPending: false,
          canViewPosts: current.isPrivate ? false : current.canViewPosts,
          posts: current.isPrivate ? [] : current.posts,
          followers: current.isPrivate ? [] : current.followers,
          following: current.isPrivate ? [] : current.following,
          stats: { ...current.stats, followers: Math.max(0, current.stats.followers - 1) },
        }));
      } else {
        const result = await followSocialMember(memberProfile.member.id);
        setMemberProfile((current) => ({ ...current, isFollowing: Boolean(result.following), requestPending: Boolean(result.requestPending), stats: { ...current.stats, followers: current.stats.followers + (result.following ? 1 : 0) } }));
      }
    } catch (err) { setError(err.message); }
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

  async function changeMemberImage(file, field) {
    if (!file || uploadingPhoto) return;
    setUploadingPhoto(true); setError(""); setNotice("");
    try {
      const asset = await uploadSocialMedia(file, "image");
      const updated = await updateMyCreatorProfile({ [field]: asset.id });
      setCreatorProfile(updated);
      const refreshed = await getMySocialProfile();
      setProfile(refreshed);
      setNotice(field === "avatarAssetId" ? "Your E-Socials profile picture has been updated." : "Your profile cover has been updated.");
    } catch (err) { setError(err.message || "The image could not be uploaded."); }
    finally { setUploadingPhoto(false); }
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

  function handleReport(targetType, targetId) {
    if (!targetId) return;
    setReportTarget({ targetType, targetId });
  }

  async function submitReport(report) {
    await reportSocialTarget(report.targetType, report.targetId, report.category, report.description, report.evidence);
    setNotice("Your private report has been submitted for review.");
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
  const memberName = profile?.displayName || user?.displayName || user?.username || "E-WORLD member";
  const memberAvatar = profile?.avatarUrl || creatorProfile?.avatarUrl || null;
  const memberCover = creatorProfile?.coverUrl || null;
  const currentUserId = user?.id || user?._id;
  const stats = creatorProfile || {};

  return (
    <main className="social-world social-world-shell" data-social-theme={socialTheme}>
      <header className="social-topbar">
        <button type="button" className="social-back" onClick={onBack}>← UNIVERSE</button>
        <a className="social-brand" href="#social-home" onClick={(event) => event.preventDefault()}><b>E</b><span>E-SOCIALS</span></a>
        <div className="social-top-actions">
          <span className="social-live-state"><i /> CONNECTED WORLD</span>
          <div className="social-theme-control" aria-label="Choose E-Socials colour theme">
            <span>THEME</span>
            {["blue", "red", "yellow", "violet", "emerald", "rose"].map((theme) => <button key={theme} type="button" className={`social-theme-swatch social-theme-swatch-${theme} ${socialTheme === theme ? "active" : ""}`} onClick={() => changeSocialTheme(theme)} aria-label={`${theme} theme`} aria-pressed={socialTheme === theme} title={`${theme[0].toUpperCase()}${theme.slice(1)} theme`} />)}
          </div>
          <button type="button" className="social-community-shortcut" onClick={() => onNavigate("community")}>Communities ↗</button>
        </div>
      </header>

      <section className="social-heading social-heading-compact">
        <div><span className="social-kicker">YOUR PEOPLE. YOUR VOICE. YOUR WORLD.</span><h1>Where the world <em>connects.</em></h1><p>Share what matters. Discover people. Find the conversations, creators and communities that move your world.</p></div>
        <div className="social-heading-orb" aria-hidden="true"><span>✳</span><i /><b /></div>
      </section>

      <div className="social-workspace">
        <aside className="social-rail" aria-label="E-Socials navigation">
          <div className="social-rail-member"><Avatar src={memberAvatar} name={memberName} /><div><b>{memberName}</b><small>@{profile?.username || user?.username || "member"}</small></div></div>
          <span className="social-rail-label">YOUR SPACE</span>
          {NAV_ITEMS.map((item) => <button key={item.id} type="button" className={`social-rail-link ${tab === item.id ? "active" : ""}`} onClick={() => setTab(item.id)}><span>{item.icon}</span>{item.label}{tab === item.id && <i />}</button>)}
          <div className="social-rail-bottom"><span>CONNECTED TO E-WORLD</span><button type="button" onClick={() => onNavigate("community")}>Explore communities ↗</button></div>
        </aside>

        <section className="social-main-stage">
          <nav className="social-mobile-nav" aria-label="E-Socials sections">
            {NAV_ITEMS.map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><span>{item.icon}</span><small>{item.label}</small></button>)}
          </nav>
          {error && <div className="social-alert" role="alert">{error}</div>}
          {notice && <div className="social-notice" role="status">{notice}</div>}

          {tab === "feed" && <section className="social-feed-world">
            <nav className="social-feed-category-nav" aria-label="News feed categories">{[["for-you", "For You"], ["posts", "Posts"], ["shorts", "E-Shorts"], ["videos", "Videos"], ["following", "Following"]].map(([value, label]) => <button type="button" key={value} className={feedCategory === value ? "active" : ""} onClick={() => setFeedCategory(value)}>{label}</button>)}</nav>
            {(feedCategory === "shorts" || feedCategory === "videos") ? <ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} onOpenCreatorStudio={() => setTab("creators")} initialCategory={feedCategory} /> : <section className="social-layout">
            <div className="social-main-column">
              {!restricted && feedCategory !== "following" && <form className="social-composer" onSubmit={publish}>
                <div className="social-composer-head"><Avatar src={memberAvatar} name={memberName} /><div><b>Share something with your world</b><small>Posting as {memberName}</small></div></div>
                <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} placeholder="What is happening in your world?" aria-label="Write a post" />
                <div className="social-composer-actions"><label>Audience <select value={visibility} onChange={(event) => setVisibility(event.target.value)} disabled={profile?.ageGroup === "13–17"}><option value="followers">Followers</option>{profile?.ageGroup !== "13–17" && <option value="public">Everyone</option>}</select></label><span>{draft.length}/2000</span><button type="submit" disabled={busy || !draft.trim()}>{busy ? "Publishing…" : "Publish post ↗"}</button></div>
              </form>}
              {loading ? <div className="social-empty">Opening your social universe…</div> : restricted ? <div className="social-empty">This social experience is not available for this age group.</div> : posts.length === 0 ? <div className="social-empty"><b>Your feed is ready for its first story.</b><span>Follow people or publish a post to begin building your E-Socials experience.</span></div> : posts.map((post) => <article className="social-post" key={post.id}>
                <div className="social-post-author"><button type="button" className="social-member-link" onClick={() => openMemberProfile(post.author?.username)}><Avatar src={post.author?.avatarUrl} name={post.author?.displayName || "E-WORLD member"} /><span><b>{post.author?.displayName || "E-WORLD member"}</b><small>@{post.author?.username || "member"} · {formatDate(post.createdAt)}</small></span></button><span className="social-post-audience">{post.visibility === "public" ? "PUBLIC" : "FOLLOWERS"}</span></div>
                <p className="social-post-text">{post.text}</p>
                <div className="social-post-actions"><button className={post.viewerReaction ? "selected" : ""} onClick={() => react(post)}>♡ <span>{post.reactionCount} {post.reactionCount === 1 ? "Like" : "Likes"}</span></button><button onClick={() => toggleComments(post.id)}>◌ <span>{post.commentCount} Comments</span></button><span className="social-post-integrity">E-WORLD MEMBER POST</span>{post.author?.id !== currentUserId && <button type="button" onClick={() => handleReport("post", post.id)}>Report</button>}{post.author?.id !== currentUserId && <><button type="button" onClick={() => handleMute(post.author.id)}>Mute</button><button type="button" onClick={() => handleBlock(post.author.id)}>Block</button></>}{post.author?.id === currentUserId && <button type="button" onClick={() => removePost(post.id)}>Delete</button>}</div>
                {expandedComments[post.id] && <div className="social-comments">{(commentsByPost[post.id] || []).map((item) => <div className="social-comment" key={item.id}><button type="button" className="social-comment-member" onClick={() => openMemberProfile(item.author?.username)}><Avatar src={item.author?.avatarUrl} name={item.author?.displayName || "Member"} size="small" /><b>{item.author?.displayName || "Member"}</b></button><span>{item.text}</span>{item.author?.id !== currentUserId && <button type="button" onClick={() => handleReport("comment", item.id)}>Report</button>}{item.author?.id === currentUserId && <button type="button" onClick={() => removeComment(item.id, post.id)}>Delete</button>}</div>)}<form onSubmit={(event) => comment(post.id, event)}><input value={commentDrafts[post.id] || ""} onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))} maxLength={1000} placeholder="Write a comment…" /><button type="submit">Reply</button></form></div>}
              </article>)}
              {!loading && cursor && <button className="social-load-more" onClick={async () => { try { const next = await getSocialFeed(cursor); setPosts((current) => [...current, ...next.posts]); setCursor(next.nextCursor); } catch (err) { setError(err.message); } }}>Load more posts</button>}
              {feedCategory === "following" && <div className="social-feed-video-feature"><span>YOUR FOLLOWING</span><h3>Videos from your circle.</h3><p>Only videos from members you follow and your own videos appear in this stream.</p><ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} showHeader={false} initialCategory="all" scope="following" /></div>}
              {feedCategory === "for-you" && <div className="social-feed-video-feature"><span>THE VIDEO STAGE</span><h3>Stories in motion.</h3><p>Short videos from across E-WORLD, alongside the conversations in your feed.</p><ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} showHeader={false} initialCategory="shorts" /></div>}
            </div>
            <aside className="social-side-column"><div className="social-side-card"><span>YOUR E-WORLD</span><h3>One identity.<br />Many connections.</h3><p>Your social activity can connect to communities, entertainment, sports and the rest of E-WORLD.</p><button onClick={() => onNavigate("community")}>Explore communities ↗</button></div><div className="social-side-card social-side-note"><span>YOUR SOCIAL SPACE</span><b>Posts, media, short videos, creators and member safety.</b><small>Use the navigation to move between your feed, profile, discovery, video stage and creator tools.</small></div></aside>
          </section>}
          </section>}

          {tab === "discover" && <section className="social-discover"><div className="social-section-title"><span>FIND YOUR PEOPLE</span><h2>Discover members.</h2><p>Search names and usernames, open member profiles, and build your circle.</p></div><form onSubmit={runSearch}><input value={search} onChange={(event) => setSearch(event.target.value)} minLength={2} placeholder="Search by name or username…" /><button type="submit" disabled={searching}>{searching ? "Searching…" : "Search ↗"}</button></form><div className="social-people-list">{people.map((person) => <article key={person.id}><button type="button" className="social-member-link" onClick={() => openMemberProfile(person.username)}><Avatar src={person.avatarUrl} name={person.displayName} /><span><b>{person.displayName}</b><small>@{person.username} · {person.accountType}{person.privateProfile ? " · PRIVATE" : ""}</small></span></button><button onClick={() => toggleFollow(person)} disabled={person.requestPending}>{person.following ? "Following" : person.requestPending ? "Requested" : "Follow +"}</button><button type="button" onClick={() => handleMute(person.id)}>Mute</button><button type="button" onClick={() => handleBlock(person.id)}>Block</button><button type="button" onClick={() => handleReport("member", person.id)}>Report</button></article>)}</div>{searchCursor && <button className="social-load-more" type="button" onClick={loadMorePeople} disabled={searching}>{searching ? "Loading…" : "Discover more members"}</button>}{!searching && search.length >= 2 && people.length === 0 && <p className="social-empty">No members matched that search. Try a different name or username.</p>}</section>}

          {tab === "profile" && <section className="social-profile-panel social-member-profile">
            <div className="social-profile-cover" style={memberCover ? { backgroundImage: `linear-gradient(90deg,rgba(5,8,20,.18),rgba(5,8,20,.18)),url(${memberCover})` } : undefined}>
              <label className="social-cover-upload">{uploadingPhoto ? "Uploading…" : "Change cover"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploadingPhoto} onChange={(event) => changeMemberImage(event.target.files?.[0], "coverAssetId")} /></label>
            </div>
            <div className="social-member-identity"><label className="social-member-avatar-upload"><Avatar src={memberAvatar} name={memberName} size="large" /><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploadingPhoto} onChange={(event) => changeMemberImage(event.target.files?.[0], "avatarAssetId")} aria-label="Change profile picture" /></label><div className="social-member-name"><h2>{memberName}</h2><span>@{profile?.username || user?.username || "member"}</span><small>{profile?.accountType || user?.accountType || "E-WORLD member"}</small></div><span className="social-profile-visibility">{profileVisibility === "private" ? "PRIVATE PROFILE" : "PUBLIC PROFILE"}</span></div>
            <div className="social-member-stats"><button type="button" onClick={() => openMemberProfile(profile?.username || user?.username)}><b>{stats.followers || 0}</b><span>Followers ↗</span></button><button type="button" onClick={() => openMemberProfile(profile?.username || user?.username)}><b>{stats.following || 0}</b><span>Following ↗</span></button><div><b>{stats.posts || posts.length || 0}</b><span>Posts</span></div><div><b>{stats.videos || 0}</b><span>Videos</span></div></div>
            <form onSubmit={saveBio}><label htmlFor="social-bio">About you</label><textarea id="social-bio" value={bioDraft} onChange={(event) => setBioDraft(event.target.value)} maxLength={280} placeholder="Tell people a little about yourself…" /><span>{bioDraft.length}/280</span><button type="submit">Save introduction</button></form>
            <p className="social-profile-hint">Your E-WORLD member identity connects your activity across worlds. Your creator profile and public work can be managed in Creator Studio.</p>
            <button type="button" className="social-profile-secondary" onClick={() => setTab("creators")}>Open Creator Studio ↗</button>
          </section>}

          {tab === "member" && <section className="social-public-member-profile">
            <button type="button" className="social-profile-back" onClick={() => { setTab(profileReturnTab); setMemberProfile(null); }}>← Back to {profileReturnTab === "discover" ? "discovery" : profileReturnTab === "videos" ? "videos" : profileReturnTab === "profile" ? "your profile" : "your feed"}</button>
            {memberProfileLoading ? <div className="social-empty">Opening @{selectedMember}…</div> : memberProfile && <>
              <div className="social-public-cover" style={memberProfile.member.coverUrl ? { backgroundImage: `linear-gradient(90deg,rgba(5,8,20,.35),rgba(5,8,20,.18)),url(${memberProfile.member.coverUrl})` } : undefined} />
              <div className="social-public-identity"><Avatar src={memberProfile.member.avatarUrl} name={memberProfile.member.displayName} size="large" /><div><span className="social-kicker">E-WORLD MEMBER</span><h2>{memberProfile.member.displayName}</h2><p>@{memberProfile.member.username} · {memberProfile.member.accountType}</p>{memberProfile.member.headline && <small>{memberProfile.member.headline}</small>}</div><div className="social-public-actions">{!memberProfile.isSelf && <button type="button" className="social-report-member-button" onClick={() => handleReport("member", memberProfile.member.id)}>Report account</button>}{!memberProfile.isSelf && <button type="button" onClick={toggleProfileFollow} disabled={memberProfile.requestPending}>{memberProfile.isFollowing ? "Following · Unfollow" : memberProfile.requestPending ? "Request sent" : memberProfile.isPrivate ? "Request to follow" : "Follow member +"}</button>}</div></div>
              <div className="social-member-stats"><div><b>{memberProfile.stats.followers}</b><span>Followers</span></div><div><b>{memberProfile.stats.following}</b><span>Following</span></div><div><b>{memberProfile.stats.posts}</b><span>Posts</span></div><div><b>{memberProfile.stats.videos}</b><span>Videos</span></div></div>
              {memberProfile.canViewPosts ? <><p className="social-public-bio">{memberProfile.member.bio || "This member has not added an introduction yet."}</p><div className="social-public-connections"><section><h3>Followers <span>{memberProfile.stats.followers}</span></h3>{memberProfile.followers.length ? memberProfile.followers.map((person) => <button type="button" key={person.id} onClick={() => openMemberProfile(person.username)}><Avatar src={person.avatarUrl} name={person.displayName} size="small" /><span><b>{person.displayName}</b><small>@{person.username}</small></span></button>) : <p>No follower previews yet.</p>}</section><section><h3>Following <span>{memberProfile.stats.following}</span></h3>{memberProfile.following.length ? memberProfile.following.map((person) => <button type="button" key={person.id} onClick={() => openMemberProfile(person.username)}><Avatar src={person.avatarUrl} name={person.displayName} size="small" /><span><b>{person.displayName}</b><small>@{person.username}</small></span></button>) : <p>Not following anyone yet.</p>}</section></div><div className="social-public-posts"><div className="social-section-title"><span>MEMBER ACTIVITY</span><h2>Posts by {memberProfile.member.displayName.split(" ")[0]}.</h2></div>{memberProfile.posts.length ? memberProfile.posts.map((post) => <article className="social-post" key={post.id}><p className="social-post-text">{post.text}</p><div className="social-post-actions"><span>♡ {post.reactionCount} reactions</span><span>◌ {post.commentCount} comments</span><span>{formatDate(post.createdAt)}</span></div></article>) : <p className="social-empty">No posts to show yet.</p>}</div></> : <div className="social-private-state"><span>◇ PRIVATE MEMBER</span><h3>This member's space is private.</h3><p>You can still see their identity and request to follow. Their posts and connection lists stay private until they approve your request.</p></div>}
            </>}
          </section>}

          {tab === "safety" && <section className="social-safety-panel"><div className="social-section-title"><span>YOUR CONTROL CENTRE</span><h2>Safety & privacy.</h2><p>Choose who can follow you and manage the members you have limited or blocked.</p></div><form onSubmit={savePrivacy} className="social-privacy-setting"><label htmlFor="social-visibility">Profile visibility</label><select id="social-visibility" value={profileVisibility} onChange={(event) => setProfileVisibility(event.target.value)}><option value="public">Public — anyone can follow</option><option value="private">Private — approve follow requests</option></select><button type="submit">Save privacy</button></form><div className="social-safety-list"><h3>Follow requests ({followRequests.length})</h3>{followRequests.length === 0 ? <p>No pending follow requests.</p> : followRequests.map((item) => <article key={item.id}><span><b>{item.requester.displayName}</b><small>@{item.requester.username}</small></span><button type="button" onClick={() => handleFollowRequest(item.id, "accept")}>Accept</button><button type="button" onClick={() => handleFollowRequest(item.id, "decline")}>Decline</button></article>)}</div><div className="social-safety-list"><h3>Blocked members ({blockedMembers.length})</h3>{blockedMembers.length === 0 ? <p>You have not blocked anyone.</p> : blockedMembers.map((item) => <article key={item.id}><span><b>{item.displayName}</b><small>@{item.username}</small></span><button type="button" onClick={async () => { try { await unblockSocialMember(item.id); await refreshSafetyLists(); } catch (err) { setError(err.message); } }}>Unblock</button></article>)}</div><div className="social-safety-list"><h3>Muted members ({mutedMembers.length})</h3>{mutedMembers.length === 0 ? <p>You have not muted anyone.</p> : mutedMembers.map((item) => <article key={item.id}><span><b>{item.displayName}</b><small>@{item.username}</small></span><button type="button" onClick={async () => { try { await unmuteSocialMember(item.id); await refreshSafetyLists(); } catch (err) { setError(err.message); } }}>Unmute</button></article>)}</div><p className="social-profile-hint">Reports are recorded for review. Automated account punishment is not triggered by a report.</p></section>}

          {tab === "videos" && <ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} onOpenCreatorStudio={() => setTab("creators")} />}
          {tab === "creators" && <SocialCreatorStudio />}
        </section>
      </div>
      <footer className="social-footer"><span>E-WORLD · E-SOCIALS</span><span>CONNECTED BY ONE MEMBER IDENTITY</span></footer>
      <SocialReportDialog target={reportTarget} onClose={() => setReportTarget(null)} onSubmit={submitReport} />
    </main>
  );
}
