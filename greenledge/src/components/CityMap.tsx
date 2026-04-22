import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Separator } from './ui/separator';
import { useTheme } from 'next-themes';
import { Ward, AdjacencyList } from '../lib/dsa/types';

interface CityMapProps {
  wards: Record<string, Ward>;
  selectedId: string | null;
  onSelectWard: (id: string) => void;
}

// Function to determine color based on deficit score
const getScoreColor = (score: number, theme: string | undefined) => {
  if (score > 0.6) return '#ef4444'; // Red
  if (score > 0.45) return '#f97316'; // Orange
  if (score > 0.3) return '#eab308'; // Yellow
  return theme === 'dark' ? '#10b981' : '#059669'; // Emerald
};

export default function CityMap({ wards, selectedId, onSelectWard }: CityMapProps) {
  const [graph, setGraph] = useState<AdjacencyList | null>(null);
  const { theme } = useTheme();
  const wardList = Object.values(wards);

  useEffect(() => {
    fetch('/api/graph').then(res => res.json()).then(setGraph);
  }, []);

  if (wardList.length === 0) return (
    <div className="w-full h-full bg-secondary/20 rounded-xl flex items-center justify-center border border-border animate-pulse">
      <span className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Initializing City Ledger Map...</span>
    </div>
  );

  const renderEdges = () => {
    if (!graph || wardList.length === 0) return null;
    const edges: React.ReactNode[] = [];
    Object.keys(graph).forEach(u => {
      const startWard = wards[u];
      if (!startWard) return;
      graph[u].forEach((edge: any, idx: number) => {
        const endWard = wards[edge.to];
        if (!endWard) return;
        
        const isWind = edge.type === 'wind';
        const isDrain = edge.type === 'drainage';
        
        edges.push(
          <Polyline
            key={`${u}-${edge.to}-${idx}`}
            positions={[startWard.centroid, endWard.centroid]}
            pathOptions={{
              color: isWind ? '#3b82f6' : isDrain ? '#10b981' : (theme === 'dark' ? '#475569' : '#94a3b8'),
              weight: 1.5,
              opacity: 0.4,
              dashArray: isWind || isDrain ? '5, 10' : undefined
            }}
          />
        );
      });
    });
    return edges;
  };

  return (
    <div className="w-full h-full relative group transition-colors">
      <MapContainer 
        center={[18.5204, 73.8567]} 
        zoom={12} 
        scrollWheelZoom={true}
        className="w-full h-full rounded-xl"
        style={{ background: theme === 'dark' ? '#0a0a0a' : '#f8fafc' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={theme === 'dark' 
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          }
        />

        {renderEdges()}

        {wardList.map((w: any) => (
          <CircleMarker
            key={w.id}
            center={w.centroid}
            pathOptions={{
              fillColor: getScoreColor(w.deficitScore, theme),
              fillOpacity: selectedId === w.id ? 0.8 : 0.6,
              color: selectedId === w.id ? '#fff' : (theme === 'dark' ? 'transparent' : '#fff'),
              weight: 2,
            }}
            radius={12 + (w.deficitScore * 15)}
            eventHandlers={{
              click: () => onSelectWard(w.id),
            }}
          >
            <Popup className="dark-popup">
              <div className="p-1 font-sans">
                <div className="text-xs font-bold font-mono uppercase text-emerald-400 mb-1">{w.name}</div>
                <div className="text-[10px] text-muted-foreground">NDVI: {w.ndvi.toFixed(2)}</div>
                <div className="text-[10px] text-muted-foreground">Deficit: {w.deficitScore.toFixed(2)}</div>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        <MapCenterHandler center={selectedId ? wards[selectedId].centroid : null} />
      </MapContainer>

      {/* Map Legend overlay */}
      <div className="absolute bottom-4 left-4 z-[1000] p-3 bg-card/80 backdrop-blur-md border border-border rounded-lg shadow-2xl pointer-events-none transition-colors">
        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">Priority & Graph Legend</div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="size-2 rounded-full bg-red-500" />
            <span className="text-[10px] text-foreground/70">Critical (&gt;0.60)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="size-2 rounded-full bg-emerald-500" />
            <span className="text-[10px] text-foreground/70">Stable (&lt;0.30)</span>
          </div>
          <Separator className="my-1 bg-border" />
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-3 bg-blue-500/50 dashed border-t border-dashed" />
            <span className="text-[10px] text-foreground/70">Wind Corridor (Graph)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-0.5 w-3 bg-slate-400/50 dark:bg-slate-600/50" />
            <span className="text-[10px] text-foreground/70">Adjacency Edge</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MapCenterHandler({ center }: { center: [number, number] | null }) {
  const map = useMap();
  React.useEffect(() => {
    if (center) {
      map.flyTo(center, 14, { duration: 1.5 });
    }
  }, [center, map]);
  return null;
}
