import { useCallback, useEffect, useState } from "react";
import { discoverSocialCreators, getMyCreatorProfile, getSocialCreator, updateMyCreatorProfile, uploadSocialMedia } from "../api/social-media.api.js";
import { followSocialMember, unfollowSocialMember } from "../api/social.api.js";

export default function SocialCreatorStudio() {
  const [profile, setProfile] = useState(null);
  const [creators, setCreators] = useState([]);
  const [form, setForm] = useState({ headline: "", category: "", website: "", location: "", creatorEnabled: false });
  const [query, setQuery] = useState("");
  const [selectedCreator, setSelectedCreator] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [mine, list] = await Promise.all([getMyCreatorProfile(), discoverSocialCreators()]);
      setProfile(mine);
      setForm({ headline: mine.headline || "", category: mine.category || "", website: mine.website || "", location: mine.location || "", creatorEnabled: mine.creatorEnabled });
      setCreators(list);
    } catch (err) { setError(err.message || "Creator space could not load."); }
  }, []);
  useEffect(() => { load(); }, [load]);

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
    <header className="social-media-section-heading"><span>THE CREATOR NETWORK</span><h2>Build your presence.</h2><p>Build your creator presence. Your uploaded avatar and cover are also used across your E-Socials member experience.</p></header>
    {error && <p className="social-media-error" role="alert">{error}</p>}{message && <p className="social-media-success" role="status">{message}</p>}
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
