import { useEffect, useState } from "react";
import { discoverSocialCreators, getMyCreatorProfile, getSocialCreator, updateMyCreatorProfile, uploadSocialMedia, getShortVideoFeed, publishShortVideo, deleteShortVideo, updateShortVideo } from "../api/social-media.api.js";
import { followSocialMember, unfollowSocialMember } from "../api/social.api.js";

export default function SocialCreatorStudio() {
  const [profile, setProfile] = useState(null);
  const [creators, setCreators] = useState([]);
  const [form, setForm] = useState({ headline: "", category: "", website: "", location: "", creatorEnabled: false });
  const [videoType, setVideoType] = useState("video");
  const [query, setQuery] = useState("");
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [library, setLibrary] = useState([]);
  const [libraryCursor, setLibraryCursor] = useState(null);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [videoFile, setVideoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [videoCaption, setVideoCaption] = useState("");
  const [videoVisibility, setVideoVisibility] = useState("followers");
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [editingVideo, setEditingVideo] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadCreatorSpace() {
      try {
        const [mine, list] = await Promise.all([getMyCreatorProfile(), discoverSocialCreators()]);
        if (!active) return;
        setProfile(mine);
        setForm({ headline: mine.headline || "", category: mine.category || "", website: mine.website || "", location: mine.location || "", creatorEnabled: mine.creatorEnabled });
        setCreators(list);

        const feed = await getShortVideoFeed(null, "mine");
        if (!active) return;
        setLibrary(feed.videos || []);
        setLibraryCursor(feed.nextCursor || null);
      } catch (err) {
        if (active) setError(err.message || "Creator space could not load.");
      }
    }

    void loadCreatorSpace();
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try { const next = await updateMyCreatorProfile(form); setProfile(next); setMessage("Your creator profile has been updated."); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function changeImage(field, file) {
    if (!file) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const asset = await uploadSocialMedia(file, "image");
      const next = await updateMyCreatorProfile({ [field]: asset.id });
      setProfile(next); setMessage(field === "avatarAssetId" ? "Profile picture updated." : "Cover image updated.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }


  function chooseVideo(file) {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setVideoFile(file); setPreviewUrl(url); setVideoDuration(0); setTrimStart(0); setTrimEnd(0); setEditingVideo(null); setCoverFile(null); setCoverPreview("");
  }

  function chooseCover(file) {
    if (!file) return;
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverFile(file); setCoverPreview(URL.createObjectURL(file));
  }

  async function publishVideo(event) {
    event.preventDefault();
    if (!videoFile || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const asset = await uploadSocialMedia(videoFile, "video");
      const coverAsset = coverFile ? await uploadSocialMedia(coverFile, "image") : null;
      const created = await publishShortVideo(asset.id, videoCaption.trim(), videoVisibility, trimStart, trimEnd || videoDuration, "published", coverAsset?.id, videoType);
      setLibrary((items) => [created, ...items]);
      setVideoFile(null); setPreviewUrl(""); setVideoCaption(""); setVideoDuration(0); setTrimStart(0); setTrimEnd(0); setCoverFile(null); setCoverPreview("");
      setMessage("Your video has been published.");
    } catch (err) { setError(err.message || "The video could not be published."); }
    finally { setBusy(false); }
  }

  async function saveVideoDraft() {
    if (!videoFile || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const asset = await uploadSocialMedia(videoFile, "video");
      const coverAsset = coverFile ? await uploadSocialMedia(coverFile, "image") : null;
      const created = await publishShortVideo(asset.id, videoCaption.trim(), videoVisibility, trimStart, trimEnd || videoDuration, "draft", coverAsset?.id, videoType);
      setLibrary((items) => [created, ...items]);
      setVideoFile(null); setPreviewUrl(""); setVideoCaption(""); setVideoDuration(0); setTrimStart(0); setTrimEnd(0); setCoverFile(null); setCoverPreview("");
      setMessage("Your video has been saved as a draft. It is not visible in public feeds.");
    } catch (err) { setError(err.message || "The draft could not be saved."); }
    finally { setBusy(false); }
  }

  function beginEdit(video) {
    setEditingVideo({ id: video.id, caption: video.caption || "", visibility: video.visibility || "followers", status: video.status || "published", videoType: video.videoType || "video", coverAssetId: video.coverAssetId || null, trimStart: Number(video.trimStart || 0), trimEnd: Number(video.trimEnd || video.media.duration || 0) });
    setVideoType(video.videoType || "video"); setVideoFile(null); setPreviewUrl(video.media.sourceUrl || video.media.url); setCoverPreview(video.media.thumbnailUrl || ""); setCoverFile(null); setVideoDuration(Number(video.media.duration || 0)); setTrimStart(Number(video.trimStart || 0)); setTrimEnd(Number(video.trimEnd || video.media.duration || 0));
  }

  async function saveVideoEdit(event) {
    event.preventDefault();
    if (!editingVideo || busy) return;
    setBusy(true); setError("");
    try {
      const coverAsset = coverFile ? await uploadSocialMedia(coverFile, "image") : null;
      const updated = await updateShortVideo(editingVideo.id, { caption: editingVideo.caption, visibility: editingVideo.visibility, status: editingVideo.status, videoType: editingVideo.videoType || "video", trimStart, trimEnd, ...(coverAsset ? { coverAssetId: coverAsset.id } : {}) });
      setLibrary((items) => items.map((item) => item.id === updated.id ? { ...item, ...updated } : item));
      setEditingVideo(null); setVideoFile(null); setPreviewUrl(""); setCoverFile(null); setCoverPreview(""); setMessage("Video changes saved.");
    } catch (err) { setError(err.message || "Video changes could not be saved."); }
    finally { setBusy(false); }
  }

  async function loadMoreLibrary() {
    if (!libraryCursor || libraryLoading) return;
    setLibraryLoading(true);
    try { const page = await getShortVideoFeed(libraryCursor, "mine"); setLibrary((items) => [...items, ...(page.videos || [])]); setLibraryCursor(page.nextCursor || null); }
    catch (err) { setError(err.message); }
    finally { setLibraryLoading(false); }
  }

  async function removeVideo(video) {
    if (!window.confirm("Delete this published video? This cannot be undone.")) return;
    try { await deleteShortVideo(video.id); setLibrary((items) => items.filter((item) => item.id !== video.id)); setMessage("Video removed from your library."); }
    catch (err) { setError(err.message); }
  }

  async function toggleCreatorFollow() {
    if (!selectedCreator) return;
    try {
      if (selectedCreator.isFollowing) await unfollowSocialMember(selectedCreator.id);
      else await followSocialMember(selectedCreator.id);
      setSelectedCreator((current) => ({ ...current, isFollowing: !current.isFollowing }));
    } catch (err) { setError(err.message); }
  }

  async function openCreator(username) {
    setError("");
    try { setSelectedCreator(await getSocialCreator(username)); }
    catch (err) { setError(err.message); }
  }

  async function search(event) {
    event.preventDefault(); setError("");
    try { setCreators(await discoverSocialCreators(query)); }
    catch (err) { setError(err.message); }
  }

  return <section className="social-creator-studio">
    <header className="social-media-section-heading"><h2>Creator Studio</h2></header>
    {error && <p className="social-media-error" role="alert">{error}</p>}{message && <p className="social-media-success" role="status">{message}</p>}
    <section className="social-video-studio">
      <div className="social-video-studio-heading"><h3>Create or edit a video</h3></div>
      <div className="social-video-studio-grid">
        <div className="social-video-editor-preview">{previewUrl ? <video key={previewUrl} src={previewUrl} controls playsInline onLoadedMetadata={(event) => { if (!editingVideo) { const duration = Number(event.currentTarget.duration || 0); setVideoDuration(duration); setTrimEnd(duration); } }} /> : <div className="social-video-editor-empty"><span>✦</span><b>Your video preview</b><small>Select a video to begin creating.</small></div>}</div>
        <form className="social-video-editor-controls" onSubmit={editingVideo ? saveVideoEdit : publishVideo}>
          <label className="social-video-file-picker">{videoFile ? `Selected: ${videoFile.name}` : editingVideo ? "Editing published video" : "Choose a video"}<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => chooseVideo(event.target.files?.[0])} disabled={busy || Boolean(editingVideo)} /></label>
          <label className="social-video-cover-picker">Choose cover image (optional)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => chooseCover(event.target.files?.[0])} disabled={busy} /></label>
          {coverPreview && <img className="social-video-cover-preview" src={coverPreview} alt="Selected video cover" />}
          <label>Caption<textarea value={editingVideo ? editingVideo.caption : videoCaption} onChange={(event) => editingVideo ? setEditingVideo({ ...editingVideo, caption: event.target.value }) : setVideoCaption(event.target.value)} maxLength={1800} placeholder="Tell the story behind your video…" /></label>
          <label>Content type<select value={editingVideo ? editingVideo.videoType || "video" : videoType} onChange={(event) => editingVideo ? setEditingVideo({ ...editingVideo, videoType: event.target.value }) : setVideoType(event.target.value)}><option value="short">E-Shorts</option><option value="video">Video</option></select></label>
          <label>Audience<select value={editingVideo ? editingVideo.visibility : videoVisibility} onChange={(event) => editingVideo ? setEditingVideo({ ...editingVideo, visibility: event.target.value }) : setVideoVisibility(event.target.value)}><option value="followers">Followers</option><option value="public">Public</option></select></label>
          {editingVideo && <label>Publishing state<select value={editingVideo.status} onChange={(event) => setEditingVideo({ ...editingVideo, status: event.target.value })}><option value="draft">Draft — private</option><option value="published">Published</option></select></label>}
          {previewUrl && <div className="social-video-trim-panel"><div><b>Trim video</b><small>{videoDuration ? `${trimStart.toFixed(1)}s — ${trimEnd.toFixed(1)}s of ${videoDuration.toFixed(1)}s` : "Reading video duration…"}</small></div><label>Start <input type="range" min="0" max={Math.max(0, videoDuration)} step="0.1" value={trimStart} onChange={(event) => setTrimStart(Math.min(Number(event.target.value), Math.max(0, trimEnd - 0.5)))} disabled={!videoDuration} /></label><label>End <input type="range" min="0.5" max={Math.max(0.5, videoDuration)} step="0.1" value={trimEnd} onChange={(event) => setTrimEnd(Math.max(Number(event.target.value), trimStart + 0.5))} disabled={!videoDuration} /></label></div>}
          <div className="social-video-editor-actions">{editingVideo && <button type="button" className="social-video-editor-cancel" onClick={() => { setEditingVideo(null); setPreviewUrl(""); }}>Cancel edit</button>}{!editingVideo && <button type="button" className="social-video-editor-cancel" onClick={saveVideoDraft} disabled={busy || !videoFile || !videoDuration || trimEnd - trimStart < 0.5}>Save draft</button>}<button type="submit" disabled={busy || (!editingVideo && !videoFile) || (previewUrl && (!videoDuration || trimEnd - trimStart < 0.5))}>{busy ? "Processing…" : editingVideo ? "Save video changes" : "Upload & publish"}</button></div>
          <small>MP4, WebM or MOV · up to 150 MB · up to 180 seconds. Trimming is applied to the published playback using the media provider's video transformation.</small>
        </form>
      </div>
    </section>
    <section className="social-video-library"><div className="social-video-library-heading"><div><span>YOUR VIDEO WORKSPACE</span><h3>Video library</h3></div><b>{library.length} videos</b></div>{library.length ? <div className="social-video-library-grid">{library.map((video) => <article key={video.id}><video src={video.media.url} poster={video.media.thumbnailUrl || undefined} controls playsInline preload="metadata" /><div><b>{video.caption || "Untitled video"} · {video.videoType === "short" ? "E-Short" : "Video"}</b><small>{video.status === "draft" ? "Draft · Private" : video.status === "processing" ? "Processing" : video.visibility === "public" ? "Published · Public" : "Published · Followers"} · {new Date(video.createdAt).toLocaleDateString()}</small><small>{video.reactionCount || 0} reactions · {video.commentCount || 0} comments</small><div><button type="button" onClick={() => beginEdit(video)}>Edit</button><button type="button" onClick={() => removeVideo(video)}>Delete</button></div></div></article>)}</div> : <p className="social-media-empty">Your published videos will appear here. This is your library, not an upload queue.</p>}{libraryCursor && <button type="button" className="social-media-load-more" onClick={loadMoreLibrary} disabled={libraryLoading}>{libraryLoading ? "Loading library…" : "Load more of your videos"}</button>}</section>
    <article className="social-creator-card">
      <div className="social-creator-cover" style={profile?.coverUrl ? { backgroundImage: `linear-gradient(90deg,rgba(5,8,20,.25),rgba(5,8,20,.1)),url(${profile.coverUrl})` } : undefined}>
        <label className="social-media-upload-button">Change cover<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={(event) => changeImage("coverAssetId", event.target.files?.[0])} /></label>
      </div>
      <div className="social-creator-identity">
        <label className="social-creator-avatar">{profile?.avatarUrl ? <img src={profile.avatarUrl} alt="Your profile" /> : <span>{profile?.displayName?.slice(0, 1) || "E"}</span>}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={(event) => changeImage("avatarAssetId", event.target.files?.[0])} aria-label="Upload profile picture" /></label>
        <div><h3>{profile?.displayName || "Your E-WORLD identity"}</h3><span>@{profile?.username || "member"}</span></div>
        <div className="social-creator-stats"><b>{profile?.followers || 0}<small>Followers</small></b><b>{profile?.following || 0}<small>Following</small></b><b>{profile?.videos || 0}<small>Videos</small></b></div>
      </div>
      <p className="social-creator-bio">{profile?.bio || "Add an introduction in My profile to tell the world what you are about."}</p>
      <form className="social-creator-form" onSubmit={save}>
        <label>Creator headline<input maxLength={100} value={form.headline} onChange={(event) => setForm({ ...form, headline: event.target.value })} placeholder="e.g. Filmmaker, educator, sports creator" /></label>
        <label>Category<input maxLength={60} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Technology, music, education…" /></label>
        <label>Website (HTTPS)<input type="url" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} placeholder="https://yourwebsite.com" /></label>
        <label>Location (optional)<input maxLength={80} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="City or region" /></label>
        <label className="social-creator-toggle"><input type="checkbox" checked={form.creatorEnabled} onChange={(event) => setForm({ ...form, creatorEnabled: event.target.checked })} /> Show my profile in creator discovery</label>
        <button type="submit" disabled={busy}>{busy ? "Saving…" : "Save creator profile"}</button>
      </form>
    </article>
    {selectedCreator && <article className="social-public-creator-page">
      <button type="button" onClick={() => setSelectedCreator(null)}>← Back to creator discovery</button>
      <div className="social-public-creator-cover" style={selectedCreator.coverUrl ? { backgroundImage: `url(${selectedCreator.coverUrl})` } : undefined} />
      <div className="social-public-creator-heading">{selectedCreator.avatarUrl ? <img src={selectedCreator.avatarUrl} alt="" /> : <span>{selectedCreator.displayName.slice(0, 1)}</span>}<div><h3>{selectedCreator.displayName}</h3><small>@{selectedCreator.username}</small><p>{selectedCreator.headline}</p></div></div>
      <p>{selectedCreator.bio}</p><div className="social-public-creator-stats"><b>{selectedCreator.followers} followers</b><b>{selectedCreator.following} following</b><b>{selectedCreator.posts} posts</b><b>{selectedCreator.videos} videos</b></div>
      <p>{selectedCreator.category}{selectedCreator.location ? ` · ${selectedCreator.location}` : ""}</p><button type="button" className="social-creator-follow" onClick={toggleCreatorFollow}>{selectedCreator.isFollowing ? "Following" : "Follow creator"}</button>{selectedCreator.website && <a href={selectedCreator.website} target="_blank" rel="noreferrer">Visit creator website ↗</a>}
      {selectedCreator.featuredVideos?.length > 0 && <div className="social-creator-featured"><h4>Featured videos</h4><div>{selectedCreator.featuredVideos.map((video) => <article key={video.id}><video src={video.media.url} poster={video.media.thumbnailUrl || undefined} controls playsInline preload="metadata" /><p>{video.caption}</p></article>)}</div></div>}
    </article>}
    <div className="social-creator-discovery"><div className="social-media-section-heading"><span>PEOPLE MAKING THINGS HAPPEN</span><h2>Discover creators.</h2></div><form onSubmit={search}><input value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} placeholder="Search creator name or username" /><button type="submit">Search</button></form><div className="social-creator-grid">{creators.map((creator) => <article key={creator.id} role="button" tabIndex={0} onClick={() => openCreator(creator.username)} onKeyDown={(event) => { if (event.key === "Enter") openCreator(creator.username); }}>{creator.avatarUrl ? <img src={creator.avatarUrl} alt="" /> : <span className="social-creator-placeholder">{creator.displayName.slice(0, 1)}</span>}<div><b>{creator.displayName}</b><small>@{creator.username}</small><p>{creator.headline || creator.category || "E-WORLD creator"}</p><small>{creator.followers} followers</small></div></article>)}</div>{creators.length === 0 && <p className="social-media-empty">Creator discovery is ready. Members who enable creator visibility will appear here.</p>}</div>
  </section>;
}
