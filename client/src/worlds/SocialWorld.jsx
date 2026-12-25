import "./social-profile-layout-fix.css";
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
  getMyCreatorProfile, updateMyCreatorProfile, uploadSocialMedia, getShortVideoFeed,
  reactToShortVideo, commentOnShortVideo, getShortVideoComments, deleteShortVideo,
} from "../api/social-media.api.js";
import SocialCreatorStudio from "./SocialCreatorStudio.jsx";
import ShortVideoExperience from "./ShortVideoExperience.jsx";
import SocialReportDialog from "./SocialReportDialog.jsx";
import "./social-world.css";
import "./social-media-world.css";
import "./social-world-premium.css";
import "../human-interface.css";
import "./social-feed-human.css";

const NAV_ITEMS = [
  { id: "feed", label: "Home feed", icon: "âŒ‚" },
  { id: "discover", label: "Discover", icon: "âŒ•" },
  { id: "profile", label: "My profile", icon: "â—‰" },
  { id: "shorts", label: "E-Shorts", icon: "â–·" },
  { id: "videos", label: "Videos", icon: "â–£" },
  { id: "creators", label: "Creators", icon: "âœ³" },
  { id: "safety", label: "Safety & privacy", icon: "â—‡" },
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
  const [railOpen, setRailOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [creatorProfile, setCreatorProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [feedVideos, setFeedVideos] = useState([]);
  const [feedCategory, setFeedCategory] = useState("for-you");
  const [cursor, setCursor] = useState(null);
  const [videoCursor, setVideoCursor] = useState(null);
  const [videoCommentsById, setVideoCommentsById] = useState({});
  const [videoCommentDrafts, setVideoCommentDrafts] = useState({});
  const [expandedVideoComments, setExpandedVideoComments] = useState({});
  const [loadingMoreFeed, setLoadingMoreFeed] = useState(false);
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
    if (tab !== "feed" || !profile || !["for-you", "following"].includes(feedCategory)) return undefined;
    if (profile.ageGroup === "Under 13") return undefined;

    let active = true;

    async function loadFeed() {
      setLoading(true);
      const scope = feedCategory === "following" ? "following" : "for-you";
      try {
        const [postFeed, videoFeed] = await Promise.all([
          getSocialFeed(null, scope),
          getShortVideoFeed(null, scope),
        ]);
        if (!active) return;
        setPosts(postFeed.posts || []);
        setFeedVideos(videoFeed.videos || []);
        setCursor(postFeed.nextCursor || null);
        setVideoCursor(videoFeed.nextCursor || null);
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

  async function loadMoreFeed() {
    if (loadingMoreFeed || (!cursor && !videoCursor)) return;
    setLoadingMoreFeed(true);
    const scope = feedCategory === "following" ? "following" : "for-you";
    try {
      const [postFeed, videoFeed] = await Promise.all([
        cursor ? getSocialFeed(cursor, scope) : Promise.resolve({ posts: [], nextCursor: null }),
        videoCursor ? getShortVideoFeed(videoCursor, scope) : Promise.resolve({ videos: [], nextCursor: null }),
      ]);
      setPosts((items) => [...items, ...(postFeed.posts || []).filter((next) => !items.some((item) => item.id === next.id))]);
      setFeedVideos((items) => [...items, ...(videoFeed.videos || []).filter((next) => !items.some((item) => item.id === next.id))]);
      setCursor(postFeed.nextCursor || null);
      setVideoCursor(videoFeed.nextCursor || null);
    } catch (err) { setError(err.message || "More feed items could not load."); }
    finally { setLoadingMoreFeed(false); }
  }

  async function reactToVideo(video) {
    try {
      const result = await reactToShortVideo(video.id, "like");
      setFeedVideos((items) => items.map((item) => item.id === video.id ? { ...item, viewerReaction: result.type, reactionCount: Math.max(0, item.reactionCount + result.countDelta) } : item));
    } catch (err) { setError(err.message); }
  }

  async function toggleVideoComments(videoId) {
    const opening = !expandedVideoComments[videoId];
    setExpandedVideoComments((items) => ({ ...items, [videoId]: opening }));
    if (opening && !videoCommentsById[videoId]) {
      try { const comments = await getShortVideoComments(videoId); setVideoCommentsById((items) => ({ ...items, [videoId]: comments })); }
      catch (err) { setError(err.message); }
    }
  }

  async function commentOnVideo(videoId, event) {
    event.preventDefault();
    const value = (videoCommentDrafts[videoId] || "").trim();
    if (!value) return;
    try {
      const created = await commentOnShortVideo(videoId, value);
      setVideoCommentsById((items) => ({ ...items, [videoId]: [...(items[videoId] || []), created] }));
      setVideoCommentDrafts((items) => ({ ...items, [videoId]: "" }));
      setFeedVideos((items) => items.map((item) => item.id === videoId ? { ...item, commentCount: item.commentCount + 1 } : item));
    } catch (err) { setError(err.message); }
  }

  async function removeFeedVideo(videoId) {
    if (!window.confirm("Delete this video? This cannot be undone.")) return;
    try { await deleteShortVideo(videoId); setFeedVideos((items) => items.filter((item) => item.id !== videoId)); }
    catch (err) { setError(err.message); }
  }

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
  const mixedFeed = [
    ...posts.map((item) => ({ ...item, feedKind: "post" })),
    ...feedVideos.map((item) => ({ ...item, feedKind: "video" })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <main className="social-world social-world-shell">
      <header className="social-topbar">
        <button type="button" className="social-back" onClick={onBack}>â† Universe</button>
        <a className="social-brand" href="#social-home" onClick={(event) => event.preventDefault()}><b>E</b><span>E-SOCIALS</span></a>
        <button type="button" className="social-menu-toggle" onClick={() => setRailOpen((open) => !open)} aria-expanded={railOpen}>Menu</button>
        <div className="social-top-actions">
          <button type="button" className="social-community-shortcut" onClick={() => onNavigate("community")}>Communities</button>
        </div>
      </header>

      <div className="social-workspace">
        <aside className={`social-rail ${railOpen ? "is-open" : ""}`} aria-label="E-Socials navigation">
          <div className="social-rail-member"><Avatar src={memberAvatar} name={memberName} /><div><b>{memberName}</b><small>@{profile?.username || user?.username || "member"}</small></div></div>
          <span className="social-rail-label">YOUR SPACE</span>
          {NAV_ITEMS.map((item) => <button key={item.id} type="button" className={`social-rail-link ${tab === item.id ? "active" : ""}`} onClick={() => { setTab(item.id); setRailOpen(false); }}><span>{item.icon}</span>{item.label}{tab === item.id && <i />}</button>)}
        </aside>
        {railOpen && <button type="button" className="social-rail-backdrop" aria-label="Close navigation" onClick={() => setRailOpen(false)} />}

        <section className="social-main-stage">
          <nav className="social-mobile-nav" aria-label="E-Socials sections">
            {NAV_ITEMS.map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><span>{item.icon}</span><small>{item.label}</small></button>)}
          </nav>
          {error && <div className="social-alert" role="alert">{error}</div>}
          {notice && <div className="social-notice" role="status">{notice}</div>}

          {tab === "feed" && <section className="social-feed-world">
            <nav className="social-feed-category-nav" aria-label="Home feed">
              {[["for-you", "For You"], ["shorts", "E-Shorts"], ["videos", "Videos"], ["following", "Following"]].map(([value, label]) => <button type="button" key={value} className={feedCategory === value ? "active" : ""} onClick={() => setFeedCategory(value)}>{label}</button>)}
            </nav>
            {feedCategory === "shorts" && <ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} onOpenCreatorStudio={() => setTab("creators")} videoType="short" scope="discovery" />}
            {feedCategory === "videos" && <ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} onOpenCreatorStudio={() => setTab("creators")} videoType="video" scope="discovery" />}
            {(feedCategory === "for-you" || feedCategory === "following") && <section className="social-timeline">
              {!restricted && <form className="social-composer" onSubmit={publish}>
                <div className="social-composer-head"><Avatar src={memberAvatar} name={memberName} /><div><b>{memberName}</b><small>Share an update</small></div></div>
                <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} placeholder="Write a postâ€¦" aria-label="Write a post" />
                <div className="social-composer-actions"><label>Audience <select value={visibility} onChange={(event) => setVisibility(event.target.value)} disabled={profile?.ageGroup === "13â€“17"}><option value="followers">Followers</option>{profile?.ageGroup !== "13â€“17" && <option value="public">Everyone</option>}</select></label><span>{draft.length}/2000</span><button type="submit" disabled={busy || !draft.trim()}>{busy ? "Publishingâ€¦" : "Post"}</button></div>
              </form>}
              {loading ? <div className="social-empty">Loading feedâ€¦</div> : restricted ? <div className="social-empty">This social experience is not available for this age group.</div> : mixedFeed.length === 0 ? <div className="social-empty"><b>{feedCategory === "following" ? "No updates from your circle yet." : "Nothing here yet."}</b><span>{feedCategory === "following" ? "Posts and videos from people you follow will appear here." : "Posts and videos from people outside your following list will appear here."}</span></div> : mixedFeed.map((item) => item.feedKind === "post" ? <article className="social-post" key={`post-${item.id}`}>
                <div className="social-post-author"><button type="button" className="social-member-link" onClick={() => openMemberProfile(item.author?.username)}><Avatar src={item.author?.avatarUrl} name={item.author?.displayName || "E-WORLD member"} /><span><b>{item.author?.displayName || "E-WORLD member"}</b><small>@{item.author?.username || "member"} Â· {formatDate(item.createdAt)}</small></span></button><span className="social-post-audience">{item.visibility === "public" ? "PUBLIC" : "FOLLOWERS"}</span></div>
                <p className="social-post-text">{item.text}</p>
                <div className="social-post-actions"><button className={item.viewerReaction ? "selected" : ""} onClick={() => react(item)}>â™¡ <span>{item.reactionCount} {item.reactionCount === 1 ? "Like" : "Likes"}</span></button><button onClick={() => toggleComments(item.id)}>â—Œ <span>{item.commentCount} Comments</span></button>{item.author?.id !== currentUserId && <button type="button" onClick={() => handleReport("post", item.id)}>Report</button>}{item.author?.id !== currentUserId && <><button type="button" onClick={() => handleMute(item.author.id)}>Mute</button><button type="button" onClick={() => handleBlock(item.author.id)}>Block</button></>}{item.author?.id === currentUserId && <button type="button" onClick={() => removePost(item.id)}>Delete</button>}</div>
                {expandedComments[item.id] && <div className="social-comments">{(commentsByPost[item.id] || []).map((commentItem) => <div className="social-comment" key={commentItem.id}><button type="button" className="social-comment-member" onClick={() => openMemberProfile(commentItem.author?.username)}><Avatar src={commentItem.author?.avatarUrl} name={commentItem.author?.displayName || "Member"} size="small" /><b>{commentItem.author?.displayName || "Member"}</b></button><span>{commentItem.text}</span>{commentItem.author?.id !== currentUserId && <button type="button" onClick={() => handleReport("comment", commentItem.id)}>Report</button>}{commentItem.author?.id === currentUserId && <button type="button" onClick={() => removeComment(commentItem.id, item.id)}>Delete</button>}</div>)}<form onSubmit={(event) => comment(item.id, event)}><input value={commentDrafts[item.id] || ""} onChange={(event) => setCommentDrafts((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} placeholder="Write a commentâ€¦" /><button type="submit">Reply</button></form></div>}
              </article> : <article className="social-timeline-video" key={`video-${item.id}`}>
                <div className="social-post-author"><button type="button" className="social-member-link" onClick={() => openMemberProfile(item.author?.username)}><Avatar src={item.author?.avatarUrl} name={item.author?.displayName || "E-WORLD member"} /><span><b>{item.author?.displayName || "E-WORLD member"}</b><small>@{item.author?.username || "member"} Â· {formatDate(item.createdAt)}</small></span></button><span className="social-video-kind">{item.videoType === "short" ? "E-SHORT" : "VIDEO"}</span></div>
                {item.caption && <p className="social-timeline-video-caption">{item.caption}</p>}
                <video src={item.media.url} poster={item.media.thumbnailUrl || undefined} controls playsInline preload="metadata" />
                <div className="social-post-actions"><button type="button" className={item.viewerReaction ? "selected" : ""} onClick={() => reactToVideo(item)}>â™¡ <span>{item.reactionCount} Likes</span></button><button type="button" onClick={() => toggleVideoComments(item.id)}>â—Œ <span>{item.commentCount} Comments</span></button>{item.author?.id !== currentUserId && <button type="button" onClick={() => handleReport("video", item.id)}>Report</button>}{item.author?.id === currentUserId && <button type="button" onClick={() => removeFeedVideo(item.id)}>Delete</button>}</div>
                {expandedVideoComments[item.id] && <div className="social-comments">{(videoCommentsById[item.id] || []).map((commentItem) => <div className="social-comment" key={commentItem.id}><button type="button" className="social-comment-member" onClick={() => openMemberProfile(commentItem.author?.username)}><Avatar src={commentItem.author?.avatarUrl} name={commentItem.author?.displayName || "Member"} size="small" /><b>{commentItem.author?.displayName || "Member"}</b></button><span>{commentItem.text}</span></div>)}<form onSubmit={(event) => commentOnVideo(item.id, event)}><input value={videoCommentDrafts[item.id] || ""} onChange={(event) => setVideoCommentDrafts((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={800} placeholder="Write a commentâ€¦" /><button type="submit">Reply</button></form></div>}
              </article>)}
              {!loading && (cursor || videoCursor) && <button className="social-load-more" type="button" onClick={loadMoreFeed} disabled={loadingMoreFeed}>{loadingMoreFeed ? "Loadingâ€¦" : "Load more"}</button>}
            </section>}
          </section>}

          {tab === "discover" && <section className="social-discover"><div className="social-section-title"><h2>Discover members</h2></div><form onSubmit={runSearch}><input value={search} onChange={(event) => setSearch(event.target.value)} minLength={2} placeholder="Search by name or usernameâ€¦" /><button type="submit" disabled={searching}>{searching ? "Searchingâ€¦" : "Search â†—"}</button></form><div className="social-people-list">{people.map((person) => <article key={person.id}><button type="button" className="social-member-link" onClick={() => openMemberProfile(person.username)}><Avatar src={person.avatarUrl} name={person.displayName} /><span><b>{person.displayName}</b><small>@{person.username} Â· {person.accountType}{person.privateProfile ? " Â· PRIVATE" : ""}</small></span></button><button onClick={() => toggleFollow(person)} disabled={person.requestPending}>{person.following ? "Following" : person.requestPending ? "Requested" : "Follow +"}</button><button type="button" onClick={() => handleMute(person.id)}>Mute</button><button type="button" onClick={() => handleBlock(person.id)}>Block</button><button type="button" onClick={() => handleReport("member", person.id)}>Report</button></article>)}</div>{searchCursor && <button className="social-load-more" type="button" onClick={loadMorePeople} disabled={searching}>{searching ? "Loadingâ€¦" : "Discover more members"}</button>}{!searching && search.length >= 2 && people.length === 0 && <p className="social-empty">No members matched that search. Try a different name or username.</p>}</section>}

          {tab === "profile" && <section className="social-profile-panel social-member-profile">
            <div className="social-profile-cover" style={memberCover ? { backgroundImage: `linear-gradient(90deg,rgba(5,8,20,.18),rgba(5,8,20,.18)),url(${memberCover})` } : undefined}>
              <label className="social-cover-upload">{uploadingPhoto ? "Uploadingâ€¦" : "Change cover"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploadingPhoto} onChange={(event) => changeMemberImage(event.target.files?.[0], "coverAssetId")} /></label>
            </div>
            <div className="social-member-identity"><label className="social-member-avatar-upload"><Avatar src={memberAvatar} name={memberName} size="large" /><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploadingPhoto} onChange={(event) => changeMemberImage(event.target.files?.[0], "avatarAssetId")} aria-label="Change profile picture" /></label><div className="social-member-name"><h2>{memberName}</h2><span>@{profile?.username || user?.username || "member"}</span><small>{profile?.accountType || user?.accountType || "E-WORLD member"}</small></div><span className="social-profile-visibility">{profileVisibility === "private" ? "PRIVATE PROFILE" : "PUBLIC PROFILE"}</span></div>
            <div className="social-member-stats"><button type="button" onClick={() => openMemberProfile(profile?.username || user?.username)}><b>{stats.followers || 0}</b><span>Followers â†—</span></button><button type="button" onClick={() => openMemberProfile(profile?.username || user?.username)}><b>{stats.following || 0}</b><span>Following â†—</span></button><div><b>{stats.posts || posts.length || 0}</b><span>Posts</span></div><div><b>{stats.videos || 0}</b><span>Videos</span></div></div>
            <form onSubmit={saveBio}><label htmlFor="social-bio">About you</label><textarea id="social-bio" value={bioDraft} onChange={(event) => setBioDraft(event.target.value)} maxLength={280} placeholder="Tell people a little about yourselfâ€¦" /><span>{bioDraft.length}/280</span><button type="submit">Save introduction</button></form>
            <button type="button" className="social-profile-secondary" onClick={() => setTab("creators")}>Open Creator Studio â†—</button>
          </section>}

          {tab === "member" && <section className="social-public-member-profile">
            <button type="button" className="social-profile-back" onClick={() => { setTab(profileReturnTab); setMemberProfile(null); }}>â† Back to {profileReturnTab === "discover" ? "discovery" : profileReturnTab === "videos" ? "videos" : profileReturnTab === "shorts" ? "E-Shorts" : profileReturnTab === "profile" ? "your profile" : "your feed"}</button>
            {memberProfileLoading ? <div className="social-empty">Opening @{selectedMember}â€¦</div> : memberProfile && <>
              <div className="social-public-cover" style={memberProfile.member.coverUrl ? { backgroundImage: `linear-gradient(90deg,rgba(5,8,20,.35),rgba(5,8,20,.18)),url(${memberProfile.member.coverUrl})` } : undefined} />
              <div className="social-public-identity"><Avatar src={memberProfile.member.avatarUrl} name={memberProfile.member.displayName} size="large" /><div><span className="social-kicker">E-WORLD MEMBER</span><h2>{memberProfile.member.displayName}</h2><p>@{memberProfile.member.username} Â· {memberProfile.member.accountType}</p>{memberProfile.member.headline && <small>{memberProfile.member.headline}</small>}</div><div className="social-public-actions">{!memberProfile.isSelf && <button type="button" className="social-report-member-button" onClick={() => handleReport("member", memberProfile.member.id)}>Report account</button>}{!memberProfile.isSelf && <button type="button" onClick={toggleProfileFollow} disabled={memberProfile.requestPending}>{memberProfile.isFollowing ? "Following Â· Unfollow" : memberProfile.requestPending ? "Request sent" : memberProfile.isPrivate ? "Request to follow" : "Follow member +"}</button>}</div></div>
              <div className="social-member-stats"><div><b>{memberProfile.stats.followers}</b><span>Followers</span></div><div><b>{memberProfile.stats.following}</b><span>Following</span></div><div><b>{memberProfile.stats.posts}</b><span>Posts</span></div><div><b>{memberProfile.stats.videos}</b><span>Videos</span></div></div>
              {memberProfile.canViewPosts ? <><p className="social-public-bio">{memberProfile.member.bio || "This member has not added an introduction yet."}</p><div className="social-public-connections"><section><h3>Followers <span>{memberProfile.stats.followers}</span></h3>{memberProfile.followers.length ? memberProfile.followers.map((person) => <button type="button" key={person.id} onClick={() => openMemberProfile(person.username)}><Avatar src={person.avatarUrl} name={person.displayName} size="small" /><span><b>{person.displayName}</b><small>@{person.username}</small></span></button>) : <p>No follower previews yet.</p>}</section><section><h3>Following <span>{memberProfile.stats.following}</span></h3>{memberProfile.following.length ? memberProfile.following.map((person) => <button type="button" key={person.id} onClick={() => openMemberProfile(person.username)}><Avatar src={person.avatarUrl} name={person.displayName} size="small" /><span><b>{person.displayName}</b><small>@{person.username}</small></span></button>) : <p>Not following anyone yet.</p>}</section></div><div className="social-public-posts"><div className="social-section-title"><span>MEMBER ACTIVITY</span><h2>Posts by {memberProfile.member.displayName.split(" ")[0]}.</h2></div>{memberProfile.posts.length ? memberProfile.posts.map((post) => <article className="social-post" key={post.id}><p className="social-post-text">{post.text}</p><div className="social-post-actions"><span>â™¡ {post.reactionCount} reactions</span><span>â—Œ {post.commentCount} comments</span><span>{formatDate(post.createdAt)}</span></div></article>) : <p className="social-empty">No posts to show yet.</p>}</div></> : <div className="social-private-state"><span>â—‡ PRIVATE MEMBER</span><h3>This member's space is private.</h3><p>You can still see their identity and request to follow. Their posts and connection lists stay private until they approve your request.</p></div>}
            </>}
          </section>}

          {tab === "safety" && <section className="social-safety-panel"><div className="social-section-title"><h2>Safety & privacy</h2></div><form onSubmit={savePrivacy} className="social-privacy-setting"><label htmlFor="social-visibility">Profile visibility</label><select id="social-visibility" value={profileVisibility} onChange={(event) => setProfileVisibility(event.target.value)}><option value="public">Public â€” anyone can follow</option><option value="private">Private â€” approve follow requests</option></select><button type="submit">Save privacy</button></form><div className="social-safety-list"><h3>Follow requests ({followRequests.length})</h3>{followRequests.length === 0 ? <p>No pending follow requests.</p> : followRequests.map((item) => <article key={item.id}><span><b>{item.requester.displayName}</b><small>@{item.requester.username}</small></span><button type="button" onClick={() => handleFollowRequest(item.id, "accept")}>Accept</button><button type="button" onClick={() => handleFollowRequest(item.id, "decline")}>Decline</button></article>)}</div><div className="social-safety-list"><h3>Blocked members ({blockedMembers.length})</h3>{blockedMembers.length === 0 ? <p>You have not blocked anyone.</p> : blockedMembers.map((item) => <article key={item.id}><span><b>{item.displayName}</b><small>@{item.username}</small></span><button type="button" onClick={async () => { try { await unblockSocialMember(item.id); await refreshSafetyLists(); } catch (err) { setError(err.message); } }}>Unblock</button></article>)}</div><div className="social-safety-list"><h3>Muted members ({mutedMembers.length})</h3>{mutedMembers.length === 0 ? <p>You have not muted anyone.</p> : mutedMembers.map((item) => <article key={item.id}><span><b>{item.displayName}</b><small>@{item.username}</small></span><button type="button" onClick={async () => { try { await unmuteSocialMember(item.id); await refreshSafetyLists(); } catch (err) { setError(err.message); } }}>Unmute</button></article>)}</div><p className="social-profile-hint">Reports are recorded for review. Automated account punishment is not triggered by a report.</p></section>}

          {tab === "shorts" && <ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} onOpenCreatorStudio={() => setTab("creators")} videoType="short" scope="discovery" />}
          {tab === "videos" && <ShortVideoExperience onOpenMember={openMemberProfile} showPublisher={false} onOpenCreatorStudio={() => setTab("creators")} videoType="video" scope="discovery" />}
          {tab === "creators" && <SocialCreatorStudio />}
        </section>
      </div>
      <footer className="social-footer"><span>E-WORLD Â· E-SOCIALS</span></footer>
      <SocialReportDialog target={reportTarget} onClose={() => setReportTarget(null)} onSubmit={submitReport} />
    </main>
  );
}

