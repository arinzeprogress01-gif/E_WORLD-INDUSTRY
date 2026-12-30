import WorldNexusControl from "./WorldNexusControl.jsx";

// Compatibility adapter for worlds that use the older rail contract.
// Navigation is delegated to the existing 3D Nexus directory; no second
// world-navigation system or duplicate world registry is created.
export default function WorldSwitchRail({ activeId, onNavigate }) {
  return <WorldNexusControl activeWorldId={activeId} onNavigate={onNavigate} />;
}
