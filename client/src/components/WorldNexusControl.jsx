import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { WORLD_REGISTRY } from "../worlds/world-registry.js";
import "./world-nexus-control.css";

function readStored(key) { try { const value=JSON.parse(localStorage.getItem(key)||"[]"); return Array.isArray(value)?value:[]; } catch { return []; } }

export default function WorldNexusControl({ activeWorldId, onNavigate }) {
  const { user } = useAuth();
  const accountKey = user?.id || user?._id || "guest";
  const favouriteKey = `eworld:nexus:favourites:${accountKey}`;
  const recentKey = `eworld:nexus:recent:${accountKey}`;
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [favourites,setFavourites]=useState(()=>readStored(favouriteKey));
  const [recent,setRecent]=useState(()=>readStored(recentKey));
  useEffect(()=>{setFavourites(readStored(favouriteKey));setRecent(readStored(recentKey));},[favouriteKey,recentKey]);
  const worlds=useMemo(()=>WORLD_REGISTRY.filter(world=>world.id!==activeWorldId&&`${world.title} ${world.category} ${world.description}`.toLowerCase().includes(query.toLowerCase())),[activeWorldId,query]);
  function enter(world){
    const next=[world.id,...recent.filter(id=>id!==world.id)].slice(0,5);setRecent(next);
    try{localStorage.setItem(recentKey,JSON.stringify(next));}catch{}
    setOpen(false);setQuery("");onNavigate?.(world.id);
  }
  function toggleFavourite(id){
    const next=favourites.includes(id)?favourites.filter(value=>value!==id):[...favourites,id];
    setFavourites(next);try{localStorage.setItem(favouriteKey,JSON.stringify(next));}catch{}
  }
  return <div className="ew-nexus-control">
    <button type="button" className="ew-nexus-trigger" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><span>✣</span> NEXUS</button>
    {open&&<div className="ew-nexus-backdrop" onClick={()=>setOpen(false)}><section className="ew-nexus-panel" role="dialog" aria-modal="true" aria-label="E-WORLD Nexus" onClick={event=>event.stopPropagation()}>
      <header><div><span>UNIVERSAL NAVIGATION</span><h2>Move through E-WORLD.</h2></div><button type="button" onClick={()=>setOpen(false)} aria-label="Close Nexus">×</button></header>
      <label className="ew-nexus-search"><span>⌕</span><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Find a world or service" autoFocus /></label>
      {!query&&recent.length>0&&<div className="ew-nexus-recent"><span>RECENT</span>{recent.map(id=>{const world=WORLD_REGISTRY.find(item=>item.id===id);return world?<button key={id} type="button" onClick={()=>enter(world)}>{world.icon} {world.title}</button>:null;})}</div>}
      {!query&&favourites.length>0&&<div className="ew-nexus-recent"><span>PINNED</span>{favourites.map(id=>{const world=WORLD_REGISTRY.find(item=>item.id===id);return world?<button key={id} type="button" onClick={()=>enter(world)}>{world.icon} {world.title}</button>:null;})}</div>}
      <div className="ew-nexus-wheel" aria-label="Available E-WORLD destinations">{worlds.map((world,index)=>{const angle=(360/worlds.length)*index-90;return <div className="ew-nexus-node" key={world.id} style={{"--nexus-angle":`${angle}deg`,"--nexus-counter-angle":`${-angle}deg`}}><button type="button" onClick={()=>enter(world)} title={world.description}><span>{world.icon}</span><b>{world.title}</b></button><button type="button" className={`ew-nexus-pin ${favourites.includes(world.id)?"is-pinned":""}`} onClick={()=>toggleFavourite(world.id)} aria-label={`${favourites.includes(world.id)?"Unpin":"Pin"} ${world.title}`}>{favourites.includes(world.id)?"★":"☆"}</button></div>;})}<div className="ew-nexus-core"><b>E</b><small>WORLD</small></div></div>
      <div className="ew-nexus-list">{worlds.map(world=><button type="button" key={world.id} onClick={()=>enter(world)}><span>{world.icon}</span><b>{world.title}</b><small>{world.category}</small><i>↗</i></button>)}</div>
    </section></div>}
  </div>;
}
