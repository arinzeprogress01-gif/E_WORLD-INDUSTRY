import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "../components/notifications/notificationStore.js";
import { useAuth } from "../context/useAuth.js";
import { commentOnShortVideo, deleteShortVideo, getShortVideoComments, getShortVideoFeed, publishShortVideo, reactToShortVideo, uploadSocialMedia } from "../api/social-media.api.js";
import { reportSocialTarget } from "../api/social.api.js";

function VideoAvatar({ src, name = "Member" }) {
  return <span className="social-video-avatar">{src ? <img src={src} alt="" loading="lazy" /> : (name || "E").slice(0, 1).toUpperCase()}</span>;
}

export default function ShortVideoExperience({ onOpenMember, videoType = "short" }) {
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
  const videoNodes = useRef(new Map());
  const currentUserId = user?.id || user?._id;

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const feed = await getShortVideoFeed(null, undefined, videoType); setVideos(feed.videos); setCursor(feed.nextCursor); }
    catch (err) { setError(err.message || "Short videos could not load."); }
    finally { setLoading(false); }
  }, [videoType]);
  useEffect(() => { load(); }, [load]);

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
    setBusy(true); setError(""); 
    try {
      const asset = await uploadSocialMedia(file, "video");
      const video = await publishShortVideo(asset.id, caption.trim(), visibility, 0, undefined, "published", null, videoType);
      setVideos((items) => [video, ...items]); setFile(null); setCaption("");
      const picker = document.getElementById("social-short-video-file"); if (picker) picker.value = "";
      toast.success(videoType === "short" ? "Your E-Short is now published." : "Your video is now published.");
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

  async function reportVideo(videoId) {
    try { await reportSocialTarget("video", videoId, "other", "Reported from the short-video feed."); toast.success("Video report submitted for review."); }
    catch (err) { setError(err.message); }
  }

  async function comment(videoId, event) {
    event.preventDefault(); const text = (commentDraft[videoId] || "").trim(); if (!text) return;
    try {
      const created = await commentOnShortVideo(videoId, text);
      setCommentsByVideo((items) => ({ ...items, [videoId]: [...(items[videoId] || []), created] }));
      setCommentDraft((items) => ({ ...items, [videoId]: "" }));
      setVideos((items) => items.map((item) => item.id === videoId ? { ...item, commentCount: item.commentCount + 1 } : item));
      toast.success("Comment added.");
    } catch (err) { setError(err.message); }
  }

  async function remove(video) {
    if (!window.confirm("Delete this video? This cannot be undone.")) return;
    try { await deleteShortVideo(video.id); setVideos((items) => items.filter((item) => item.id !== video.id)); }
    catch (err) { setError(err.message); }
  }

  return <section className={`social-short-video-world social-short-video-world-${videoType}`}>
    <header className="social-media-section-heading"><span>{videoType === "short" ? "THE E-SHORTS STAGE" : "THE LANDSCAPE VIDEO STAGE"}</span><h2>{videoType === "short" ? "Stories in motion." : "Watch and explore."}</h2><p>{videoType === "short" ? "Discover portrait videos from people and creators across your connected world." : "Discover landscape videos from people and creators across your connected world."}</p></header>
    <form className="social-video-publisher" onSubmit={publish}>
      <b>{videoType === "short" ? "Publish an E-Short" : "Publish a landscape video"}</b><input id="social-short-video-file" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => setFile(event.target.files?.[0] || null)} disabled={busy} />
      <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1800} placeholder="Add a caption…" />
      <div><label>Audience <select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="followers">Followers</option><option value="public">Public</option></select></label><button type="submit" disabled={busy || !file}>{busy ? "Uploading and publishing…" : "Publish video"}</button></div>
      <small>MP4, WebM or MOV · up to 150 MB · up to 3 minutes per video. Duration is verified before publication.</small>
    </form>
    {error && <p className="social-media-error" role="alert">{error}</p>}
    {loading ? <p className="social-media-empty">Loading the video universe…</p> : videos.length === 0 ? <p className="social-media-empty">No {videoType === "short" ? "E-Shorts" : "landscape videos"} yet. Publish the first story or follow creators to build your feed.</p> : <div className="social-short-video-feed">{videos.map((video) => <article className={`social-short-video-card ${videoType === "video" ? "is-landscape" : "is-portrait"}`} key={video.id}>
      <div className="social-short-video-player"><video ref={(node) => { if (node) videoNodes.current.set(video.id, node); else videoNodes.current.delete(video.id); }} src={video.media.url} poster={video.media.thumbnailUrl || undefined} controls playsInline muted loop preload="metadata" aria-label={`Video by ${video.author.displayName}`} /></div>
      <div className="social-short-video-details"><button type="button" className="social-short-video-author social-video-member-link" onClick={() => onOpenMember?.(video.author.username)}><VideoAvatar src={video.author.avatarUrl} name={video.author.displayName} /><span><b>{video.author.displayName}</b><small>@{video.author.username}</small></span></button><p>{video.caption || " "}</p><div className="social-short-video-actions"><button type="button" className={video.viewerReaction ? "selected" : ""} onClick={() => like(video)}>♡ {video.reactionCount}</button><button type="button" onClick={() => toggleComments(video.id)}>◌ {video.commentCount} comments</button><button type="button" onClick={() => reportVideo(video.id)}>Report</button>{video.author.id === currentUserId && <button type="button" onClick={() => remove(video)}>Delete</button>}</div>{expandedComments[video.id] && <div className="social-video-comments">{(commentsByVideo[video.id] || []).map((item) => <p key={item.id}><VideoAvatar src={item.author.avatarUrl} name={item.author.displayName} /><span><button type="button" className="social-video-comment-member" onClick={() => onOpenMember?.(item.author.username)}>{item.author.displayName}</button> {item.text}</span></p>)}</div>}<form onSubmit={(event) => comment(video.id, event)}><input value={commentDraft[video.id] || ""} onChange={(event) => setCommentDraft((items) => ({ ...items, [video.id]: event.target.value }))} maxLength={800} placeholder="Add a comment…" /><button type="submit">Send</button></form></div>
    </article>)}</div>}
    {!loading && cursor && <button className="social-media-load-more" onClick={async () => { try { const next = await getShortVideoFeed(cursor, undefined, videoType); setVideos((items) => [...items, ...next.videos]); setCursor(next.nextCursor); } catch (err) { setError(err.message); } }}>Load more videos</button>}
  </section>;
}
