/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  TreePine, 
  Satellite, 
  RefreshCw,
  Sun,
  Moon,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { Button } from './components/ui/button';
import { ScrollArea } from './components/ui/scroll-area';
import { Progress } from './components/ui/progress';
import { Separator } from './components/ui/separator';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { Switch } from './components/ui/switch';
import { ThemeProvider } from './components/theme-provider';
import { useTheme } from 'next-themes';

// Components
import CityMap from './components/CityMap';
import OptimizerPlan from './components/OptimizerPlan';
import ZoneDetail from './components/ZoneDetail';
import AlertsPanel from './components/AlertsPanel';
import { Ward, Alert, OptimizationPlanItem } from './lib/dsa/types';

function Dashboard() {
  const [wards, setWards] = useState<Record<string, Ward>>({});
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [optimizing, setOptimizing] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<OptimizationPlanItem[]>([]);
  const [selectedWardId, setSelectedWardId] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [wardsRes, alertsRes] = await Promise.all([
          fetch('/api/wards'),
          fetch('/api/alerts')
        ]);
        
        if (!wardsRes.ok || !alertsRes.ok) {
          throw new Error('Failed to load initial data');
        }
        
        const wardsData = await wardsRes.json();
        const alertsData = await alertsRes.json();
        
        setWards(wardsData);
        setAlerts(alertsData);
      } catch (err) {
        console.error('Error loading initial data:', err);
        setError('Failed to load application data. Please refresh the page.');
        toast.error('Failed to load data', {
          description: 'Please check your connection and try again.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();

    // SSE Setup
    const eventSource = new EventSource('/api/events');
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'UPDATE') {
          setWards(data.wards);
          setAlerts(data.alerts);
          toast.info('City Ledger Synced', {
            description: 'Latest sentinel-2 and ground data received.',
          });
        }
      } catch (err) {
        console.error('Error parsing SSE data:', err);
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE connection error:', err);
      toast.error('Connection lost', {
        description: 'Real-time updates may be delayed.',
      });
    };

    return () => eventSource.close();
  }, []);

  const runOptimizer = async () => {
    if (optimizing) return;
    
    setOptimizing(true);
    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ saplings: 15000, budget: 75000 })
      });
      
      if (!res.ok) {
        throw new Error(`Optimization failed: ${res.statusText}`);
      }
      
      const plan: OptimizationPlanItem[] = await res.json();
      setCurrentPlan(plan);
      toast.success('Optimization Complete', {
        description: `Generated a plan for ${plan.length} priority zones.`,
      });
    } catch (err) {
      console.error('Optimization error:', err);
      toast.error('Optimization Failed', {
        description: 'Please try again or check the server logs.',
      });
    } finally {
      setOptimizing(false);
    }
  };

  const simulateSatellite = async () => {
    if (simulating) return;
    
    setSimulating(true);
    try {
      const res = await fetch('/api/simulate-satellite', { method: 'POST' });
      if (!res.ok) {
        throw new Error(`Satellite simulation failed: ${res.statusText}`);
      }
    } catch (err) {
      console.error('Satellite simulation error:', err);
      toast.error('Satellite Comms Failed', {
        description: 'Please try again or check the server connection.',
      });
    } finally {
      setSimulating(false);
    }
  };

  const criticalWardsCount = Object.values(wards).filter((w) => w.ndvi < 0.25).length;
  const totalSaplings = Object.values(wards).reduce((acc, w) => acc + w.saplingsPlanted, 0);

  if (loading) {
    return (
      <div className="flex flex-col bg-background h-screen items-center justify-center font-sans text-foreground">
        <div className="size-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.4)] mb-4">
          <TreePine className="size-5 text-black" strokeWidth={2.5} />
        </div>
        <h1 className="text-lg font-bold tracking-tight mb-2">GREENLEDGER PUNE</h1>
        <p className="text-sm text-muted-foreground font-mono uppercase tracking-widest">Initializing City Ledger...</p>
        <div className="mt-4 w-32 h-1 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full animate-pulse" style={{ width: '60%' }}></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col bg-background h-screen items-center justify-center font-sans text-foreground">
        <div className="size-8 bg-red-500 rounded-lg flex items-center justify-center mb-4">
          <AlertTriangle className="size-5 text-white" strokeWidth={2.5} />
        </div>
        <h1 className="text-lg font-bold tracking-tight mb-2 text-red-500">CONNECTION ERROR</h1>
        <p className="text-sm text-muted-foreground text-center max-w-md mb-4">{error}</p>
        <Button onClick={() => window.location.reload()} variant="outline">
          Retry Connection
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-background h-screen overflow-hidden font-sans text-foreground transition-colors duration-300">
      <Toaster theme={theme === 'dark' ? 'dark' : 'light'} position="top-right" richColors />
      
      {/* --- Top Header / Status Bar --- */}
      <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-card/40 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <div className="size-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.4)]">
            <TreePine className="size-5 text-black" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">GREENLEDGER <span className="text-emerald-500">PUNE</span></h1>
            <p className="text-[10px] text-emerald-500/70 font-mono tracking-widest uppercase">Backend Live • Sentinel-2 Synced</p>
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-secondary/50 rounded-full border border-border">
            <Sun className={`size-3.5 ${theme === 'light' ? 'text-orange-500' : 'text-slate-500'}`} />
            <Switch 
              id="theme-mode" 
              checked={theme === 'dark'} 
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')} 
            />
            <Moon className={`size-3.5 ${theme === 'dark' ? 'text-indigo-400' : 'text-slate-500'}`} />
          </div>

          <div className="flex flex-col items-end">
            <span className="label-caps">Critical Zones</span>
            <span className="text-lg font-mono leading-tight">{criticalWardsCount} <span className="text-red-500 text-xs font-bold leading-none ml-1">↑</span></span>
          </div>
          <div className="flex flex-col items-end border-l border-border pl-8">
            <span className="label-caps">Saplings Planted</span>
            <span className="text-lg font-mono leading-tight">{totalSaplings.toLocaleString()}</span>
          </div>
          <div className="flex flex-col items-end border-l border-border pl-8">
            <span className="label-caps">Corridors</span>
            <span className="text-lg font-mono leading-tight text-emerald-400">08</span>
          </div>
          
          <div className="flex items-center gap-2 ml-4">
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-emerald-500 transition-colors shadow-lg font-bold text-xs uppercase" onClick={runOptimizer} disabled={optimizing}>
              {optimizing ? <RefreshCw className="size-3 animate-spin mr-2" /> : null}
              Run Optimizer
            </Button>
            <Button size="sm" variant="outline" className="border-border hover:bg-accent" onClick={simulateSatellite} disabled={simulating}>
              <Satellite className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* --- Main Content Layout --- */}
      <main className="flex-1 flex overflow-hidden p-4 gap-4">
        {/* Left: Interactive Map Container */}
        <div className="flex-[1.8] bg-card/60 rounded-2xl border border-border relative overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 relative">
            <CityMap 
              wards={wards} 
              selectedId={selectedWardId} 
              onSelectWard={setSelectedWardId} 
            />
          </div>
          <div className="p-4 bg-gradient-to-t from-black to-transparent z-10">
            <div className="flex justify-between items-end">
              <div>
                <span className="text-xs text-slate-400 font-mono">LAT 18.5204 • LON 73.8567</span>
                <h2 className="text-lg font-bold">{selectedWardId ? wards[selectedWardId].name : "Pune Central Basin"}</h2>
              </div>
              <Button variant="outline" size="sm" className="text-[10px] text-emerald-400 border-emerald-500/30 px-3 h-7 rounded-full uppercase" onClick={simulateSatellite}>
                Simulate 5-Day Pass
              </Button>
            </div>
          </div>
        </div>

        {/* Right: High Density Panels */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          <ZoneDetail ward={selectedWardId ? wards[selectedWardId] : Object.values(wards)[0]} />
          
          <Tabs defaultValue="plan" className="flex-1 flex flex-col overflow-hidden bg-card/40 rounded-2xl border border-border">
            <div className="p-4 border-b border-border flex justify-between items-center">
              <TabsList className="bg-transparent p-0 gap-4 h-auto">
                <TabsTrigger value="plan" className="p-0 text-xs font-bold text-slate-500 uppercase tracking-widest data-[state=active]:text-slate-100 data-[state=active]:bg-transparent">Optimizer Plan</TabsTrigger>
                <TabsTrigger value="alerts" className="p-0 text-xs font-bold text-slate-500 uppercase tracking-widest data-[state=active]:text-slate-100 data-[state=active]:bg-transparent">Activity Log</TabsTrigger>
              </TabsList>
              <Badge className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded border-0 hover:bg-emerald-500/30">Greedy v2.1</Badge>
            </div>
            
            <div className="flex-1 overflow-hidden">
              <TabsContent value="plan" className="h-full m-0 p-0 overflow-hidden">
                <OptimizerPlan 
                  plan={currentPlan} 
                  onExecute={(wardId, count) => {
                    fetch('/api/record-planting', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ wardId, count })
                    });
                  }}
                />
              </TabsContent>
              <TabsContent value="alerts" className="h-full m-0 p-0 overflow-hidden">
                <AlertsPanel alerts={alerts} />
              </TabsContent>
            </div>

            <div className="p-4 bg-emerald-500/5 border-t border-emerald-500/10 dark:bg-emerald-500/10 dark:border-emerald-500/20">
               <div className="flex justify-between text-[10px] uppercase font-bold text-emerald-400 mb-2">
                <span>Compliance Status</span>
                <span>94% Clear</span>
               </div>
               <Progress value={94} className="h-1 bg-emerald-500/10" />
            </div>
          </Tabs>
        </div>
      </main>

      {/* --- Bottom Status / Footer --- */}
      <footer className="h-8 border-t border-border flex items-center justify-between px-6 bg-card text-[10px] font-mono text-muted-foreground uppercase tracking-tighter">
        <div className="flex gap-4">
          <span>Session: PMC-OFFICER-441</span>
          <span className="text-emerald-500">Graph Engine: Active</span>
        </div>
        <div className="flex gap-4">
          <span>Region: Pune (MAH, IN)</span>
          <span>Budget Utilized: 44.2%</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <Dashboard />
    </ThemeProvider>
  );
}
