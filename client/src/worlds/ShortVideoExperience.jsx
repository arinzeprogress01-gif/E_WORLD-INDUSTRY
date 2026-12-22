import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { commentOnShortVideo, deleteShortVideo, getShortVideoComments, getShortVideoFeed, publishShortVideo, reactToShortVideo, uploadSocialMedia } from "../api/social-media.api.js";
import { reportSocialTarget } from "../api/social.api.js";
import SocialReportDialog from "./SocialReportDialog.jsx";

function VideoAvatar({ src, name = "Member" }) {
  return <span className="social-video-avatar">{src ? <img src={src} alt="" loading="lazy" /> : (name || "E").slice(0, 1).toUpperCase()}</span>;
}

export default function ShortVideoExperience({ onOpenMember, showPublisher = true, showHeader = true, onOpenCreatorStudio, initialCategory = "all", scope = "discovery" }) {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState("followers");
  const [file, setFile] = useState(null);
  const [commentDraft, setCommentDraft] = useState({});
  const [commentsByVideo, setCommentsByVideo] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reportTarget, setReportTarget] = useState(null);
  const [videoCategory, setVideoCategory] = useState(initialCategory);
  const videoNodes = useRef(new Map());
  const currentUserId = user?.id || user?._id;

  useEffect(() => {
    let active = true;

    async function loadFeed() {
      try {
        const feed = await getShortVideoFeed(null, scope);
        if (!active) return;
        setVideos(feed.videos || []);
        setCursor(feed.nextCursor || null);
        setError("");
      } catch (err) {
        if (active) setError(err.message || "Short videos could not load.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadFeed();
    return () => { active = false; };
  }, [scope]);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.65) video.play().catch(() => {});
        else video.pause();
      }
    }, { threshold: [0, 0.65, 1] });
    for (const node of videoNodes.current.values()) observer.observe(node);
    return () => observer.disconnect();
  }, [videos]);

  async function publish(event) {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const asset = await uploadSocialMedia(file, "video");
      const video = await publishShortVideo(asset.id, caption.trim(), visibility);
      setVideos((items) => [video, ...items]); setFile(null); setCaption("");
      const picker = document.getElementById("social-short-video-file"); if (picker) picker.value = "";
      setNotice("Your short video is now published.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function like(video) {
    try {
      const result = await reactToShortVideo(video.id, "like");
      setVideos((items) => items.map((item) => item.id === video.id ? { ...item, viewerReaction: result.type, reactionCount: Math.max(0, item.reactionCount + result.countDelta) } : item));
    } catch (err) { setError(err.message); }
  }

  async function toggleComments(videoId) {
    const opening = !expandedComments[videoId];
    setExpandedComments((items) => ({ ...items, [videoId]: opening }));
    if (opening && !commentsByVideo[videoId]) {
      try { const comments = await getShortVideoComments(videoId); setCommentsByVideo((items) => ({ ...items, [videoId]: comments })); }
      catch (err) { setError(err.message); }
    }
  }

  function reportVideo(video) {
    if (video?.author?.id === currentUserId) return;
    setReportTarget({ targetType: "video", targetId: video.id });
  }

  async function submitReport(report) {
    await reportSocialTarget(report.targetType, report.targetId, report.category, report.description, report.evidence);
    setNotice("Your private report has been submitted for review.");
  }

  async function comment(videoId, event) {
    event.preventDefault(); const text = (commentDraft[videoId] || "").trim(); if (!text) return;
    try {
      const created = await commentOnShortVideo(videoId, text);
      setCommentsByVideo((items) => ({ ...items, [videoId]: [...(items[videoId] || []), created] }));
      setCommentDraft((items) => ({ ...items, [videoId]: "" }));
      setVideos((items) => items.map((item) => item.id === videoId ? { ...item, commentCount: item.commentCount + 1 } : item));
      setNotice("Comment added.");
    } catch (err) { setError(err.message); }
  }

  async function remove(video) {
    if (!window.confirm("Delete this video? This cannot be undone.")) return;
    try { await deleteShortVideo(video.id); setVideos((items) => items.filter((item) => item.id !== video.id)); }
    catch (err) { setError(err.message); }
  }

  const visibleVideos = videos.filter((video) => videoCategory === "all" || (videoCategory === "shorts" ? Number(video.media.duration || 0) <= 60 : Number(video.media.duration || 0) > 60));

  return <section className="social-short-video-world">
    {showHeader && <header className="social-media-section-heading"><span>THE E-SOCIALS VIDEO STAGE</span><h2>Stories in motion.</h2><p>Discover short videos from people and creators across your connected world.</p>{!showPublisher && <button type="button" className="social-video-studio-link" onClick={onOpenCreatorStudio}>Open Creator Studio ↗</button>}</header>}
    {showPublisher && <form className="social-video-publisher" onSubmit={publish}>
      <b>Publish a short video</b><input id="social-short-video-file" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => setFile(event.target.files?.[0] || null)} disabled={busy} />
      <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1800} placeholder="Add a caption…" />
      <div><label>Audience <select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="followers">Followers</option><option value="public">Public</option></select></label><button type="submit" disabled={busy || !file}>{busy ? "Uploading and publishing…" : "Publish video"}</button></div>
      <small>MP4, WebM or MOV · up to 150 MB · up to 3 minutes per video. Duration is verified before publication.</small>
    </form>}
    <nav className="social-video-category-nav" aria-label="Video categories">{[["all", "All videos"], ["shorts", "E-Shorts"], ["videos", "Videos"]].map(([value, label]) => <button type="button" key={value} className={videoCategory === value ? "active" : ""} onClick={() => setVideoCategory(value)}>{label}</button>)}</nav>
    {error && <p className="social-media-error" role="alert">{error}</p>}{notice && <p className="social-media-success" role="status">{notice}</p>}
    {loading ? <p className="social-media-empty">Loading the video universe…</p> : visibleVideos.length === 0 ? <p className="social-media-empty">No videos in this category yet. Publish a video or follow creators to discover more.</p> : <div className="social-short-video-feed">{visibleVideos.map((video) => <article className="social-short-video-card" key={video.id}>
      <div className="social-short-video-player"><video ref={(node) => { if (node) videoNodes.current.set(video.id, node); else videoNodes.current.delete(video.id); }} src={video.media.url} poster={video.media.thumbnailUrl || undefined} controls playsInline muted loop preload="metadata" aria-label={`Video by ${video.author.displayName}`} /><div className="social-video-player-overlay"><button type="button" className="social-short-video-author social-video-member-link" onClick={() => onOpenMember?.(video.author.username)}><VideoAvatar src={video.author.avatarUrl} name={video.author.displayName} /><span><b>{video.author.displayName}</b><small>@{video.author.username}</small></span></button>{video.caption && <p>{video.caption}</p>}</div></div>
      <div className="social-short-video-details"><button type="button" className="social-short-video-author social-video-member-link" onClick={() => onOpenMember?.(video.author.username)}><VideoAvatar src={video.author.avatarUrl} name={video.author.displayName} /><span><b>{video.author.displayName}</b><small>@{video.author.username}</small></span></button><p>{video.caption || " "}</p><div className="social-short-video-actions"><button type="button" className={video.viewerReaction ? "selected" : ""} onClick={() => like(video)}>♡ {video.reactionCount}</button><button type="button" onClick={() => toggleComments(video.id)}>◌ {video.commentCount} comments</button>{video.author.id !== currentUserId && <button type="button" onClick={() => reportVideo(video)}>Report</button>}{video.author.id === currentUserId && <button type="button" onClick={() => remove(video)}>Delete</button>}</div>{expandedComments[video.id] && <div className="social-video-comments">{(commentsByVideo[video.id] || []).map((item) => <p key={item.id}><VideoAvatar src={item.author.avatarUrl} name={item.author.displayName} /><span><button type="button" className="social-video-comment-member" onClick={() => onOpenMember?.(item.author.username)}>{item.author.displayName}</button> {item.text}</span>{item.author.id !== currentUserId && <button type="button" onClick={() => setReportTarget({ targetType: "comment", targetId: item.id })}>Report</button>}</p>)}</div>}<form onSubmit={(event) => comment(video.id, event)}><input value={commentDraft[video.id] || ""} onChange={(event) => setCommentDraft((items) => ({ ...items, [video.id]: event.target.value }))} maxLength={800} placeholder="Add a comment…" /><button type="submit">Send</button></form></div>
    </article>)}</div>}
    {!loading && cursor && <button className="social-media-load-more" onClick={async () => { try { const next = await getShortVideoFeed(cursor, scope); setVideos((items) => [...items, ...next.videos]); setCursor(next.nextCursor); } catch (err) { setError(err.message); } }}>Load more videos</button>}
    <SocialReportDialog target={reportTarget} onClose={() => setReportTarget(null)} onSubmit={submitReport} />
  </section>;
}
