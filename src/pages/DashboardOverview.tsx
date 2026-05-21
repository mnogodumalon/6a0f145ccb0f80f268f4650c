import { useDashboardData } from '@/hooks/useDashboardData';
import type { DupontKennzahlenbaum } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatCurrency } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck, IconPlus, IconPencil,
  IconTrash, IconChartBar, IconArrowRight, IconX,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DupontKennzahlenbaumDialog } from '@/components/dialogs/DupontKennzahlenbaumDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import type { CreateDupontKennzahlenbaum } from '@/types/app';

const APPGROUP_ID = '6a0f145ccb0f80f268f4650c';
const REPAIR_ENDPOINT = '/claude/build/repair';

// ---- DuPont Calculation Logic ----
interface DupontResult {
  nettoumsatz: number;
  variableKosten: number;
  fixeKosten: number;
  gesamtkosten: number;
  gewinn: number;
  umsatzrendite: number;
  zahlungsmittel: number;
  debitoren: number;
  bestaende: number;
  umlaufvermoegen: number;
  anlagevermoegen: number;
  gesamtkapital: number;
  kapitalumschlag: number;
  roi: number;
}

function calcDupont(f: DupontKennzahlenbaum['fields']): DupontResult {
  const nettoumsatz = f.nettoumsatz ?? 0;
  const variableKosten = f.variable_kosten ?? 0;
  const fixeKosten = f.fixe_kosten ?? 0;
  const zahlungsmittel = f.zahlungsmittel ?? 0;
  const debitoren = f.debitoren ?? 0;
  const bestaende = f.bestaende ?? 0;
  const anlagevermoegen = f.anlagevermoegen ?? 0;

  const gesamtkosten = variableKosten + fixeKosten;
  const gewinn = nettoumsatz - gesamtkosten;
  const umsatzrendite = nettoumsatz > 0 ? (gewinn / nettoumsatz) * 100 : 0;
  const umlaufvermoegen = zahlungsmittel + debitoren + bestaende;
  const gesamtkapital = umlaufvermoegen + anlagevermoegen;
  const kapitalumschlag = gesamtkapital > 0 ? nettoumsatz / gesamtkapital : 0;
  const roi = umsatzrendite * kapitalumschlag;

  return {
    nettoumsatz, variableKosten, fixeKosten, gesamtkosten,
    gewinn, umsatzrendite, zahlungsmittel, debitoren,
    bestaende, umlaufvermoegen, anlagevermoegen, gesamtkapital,
    kapitalumschlag, roi,
  };
}

// ---- Tree Node Component ----
interface TreeNodeProps {
  label: string;
  value: string;
  highlight?: boolean;
  sublabel?: string;
  children?: React.ReactNode;
  connector?: 'multiply' | 'divide' | 'add' | 'subtract' | 'plus';
}

function TreeNode({ label, value, highlight, sublabel, children, connector }: TreeNodeProps) {
  const connectorSymbol = connector === 'multiply' ? '×' : connector === 'divide' ? '÷' : connector === 'subtract' ? '−' : '+';
  return (
    <div className="flex flex-col items-center gap-0">
      {children && (
        <div className="flex items-end gap-2 sm:gap-4 mb-0">
          {children}
        </div>
      )}
      {children && (
        <div className="flex items-center gap-1 text-muted-foreground text-xs font-medium my-1">
          <span className="text-base font-bold text-primary">{connectorSymbol}</span>
        </div>
      )}
      <div className={`
        flex flex-col items-center justify-center px-3 py-2 rounded-xl border min-w-[90px] max-w-[140px] text-center
        ${highlight
          ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20'
          : 'bg-card border-border text-foreground'}
      `}>
        <span className={`text-[10px] font-medium leading-tight ${highlight ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{label}</span>
        <span className={`text-sm font-bold mt-0.5 leading-tight ${highlight ? 'text-primary-foreground' : 'text-foreground'}`}>{value}</span>
        {sublabel && (
          <span className={`text-[10px] mt-0.5 ${highlight ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>{sublabel}</span>
        )}
      </div>
    </div>
  );
}

// ---- DuPont Tree Visualization ----
function DupontTree({ data }: { data: DupontResult }) {
  const fmtPct = (v: number) => `${v.toFixed(1)} %`;
  const fmtX = (v: number) => `${v.toFixed(2)}x`;
  const fmt = (v: number) => formatCurrency(v);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="min-w-[600px] flex flex-col items-center gap-1 select-none">
        {/* ROI */}
        <TreeNode label="ROI" value={fmtPct(data.roi)} highlight sublabel="Return on Investment" />
        <div className="flex items-center text-primary font-bold text-lg my-0.5">×</div>

        {/* Umsatzrendite × Kapitalumschlag */}
        <div className="flex items-end gap-8 sm:gap-16">
          <TreeNode label="Umsatzrendite" value={fmtPct(data.umsatzrendite)} sublabel="Gewinn / Umsatz" />
          <TreeNode label="Kapitalumschlag" value={fmtX(data.kapitalumschlag)} sublabel="Umsatz / Kapital" />
        </div>

        <div className="flex items-start gap-8 sm:gap-16 mt-2">
          {/* Umsatzrendite branch */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center text-muted-foreground text-sm font-semibold mb-1">÷</div>
            <div className="flex items-end gap-3 sm:gap-6">
              {/* Gewinn */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-end gap-2 sm:gap-3">
                  <TreeNode label="Nettoumsatz" value={fmt(data.nettoumsatz)} />
                  <div className="flex flex-col items-center mb-2">
                    <span className="text-muted-foreground text-sm font-bold">−</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-end gap-2 sm:gap-3">
                      <TreeNode label="Variable Kosten" value={fmt(data.variableKosten)} />
                      <div className="flex flex-col items-center mb-2">
                        <span className="text-muted-foreground text-sm font-bold">+</span>
                      </div>
                      <TreeNode label="Fixe Kosten" value={fmt(data.fixeKosten)} />
                    </div>
                    <div className="text-[10px] text-muted-foreground font-medium text-center mt-0.5">= Gesamtkosten</div>
                    <div className="text-xs font-bold text-foreground text-center">{fmt(data.gesamtkosten)}</div>
                  </div>
                </div>
                <div className="text-[10px] text-muted-foreground font-medium text-center mt-0.5">= Gewinn</div>
                <div className="text-xs font-bold text-foreground text-center">{fmt(data.gewinn)}</div>
              </div>
            </div>
          </div>

          {/* Kapitalumschlag branch */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center text-muted-foreground text-sm font-semibold mb-1">÷</div>
            <div className="flex items-end gap-3 sm:gap-6">
              <TreeNode label="Nettoumsatz" value={fmt(data.nettoumsatz)} />
              <div className="flex flex-col items-center mb-2">
                <span className="text-muted-foreground text-sm font-bold">÷</span>
              </div>
              {/* Gesamtkapital */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-end gap-2 sm:gap-3">
                  {/* Umlaufvermögen */}
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-end gap-2 sm:gap-3">
                      <TreeNode label="Zahlungs­mittel" value={fmt(data.zahlungsmittel)} />
                      <div className="flex flex-col items-center mb-2">
                        <span className="text-muted-foreground text-sm font-bold">+</span>
                      </div>
                      <TreeNode label="Debitoren" value={fmt(data.debitoren)} />
                      <div className="flex flex-col items-center mb-2">
                        <span className="text-muted-foreground text-sm font-bold">+</span>
                      </div>
                      <TreeNode label="Bestände" value={fmt(data.bestaende)} />
                    </div>
                    <div className="text-[10px] text-muted-foreground font-medium text-center mt-0.5">= Umlaufvermögen</div>
                    <div className="text-xs font-bold text-foreground text-center">{fmt(data.umlaufvermoegen)}</div>
                  </div>
                  <div className="flex flex-col items-center mb-2">
                    <span className="text-muted-foreground text-sm font-bold">+</span>
                  </div>
                  <TreeNode label="Anlage­vermögen" value={fmt(data.anlagevermoegen)} />
                </div>
                <div className="text-[10px] text-muted-foreground font-medium text-center mt-0.5">= Gesamtkapital</div>
                <div className="text-xs font-bold text-foreground text-center">{fmt(data.gesamtkapital)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- ROI Badge ----
function RoiBadge({ roi }: { roi: number }) {
  const color = roi >= 15 ? 'bg-green-500/10 text-green-600 border-green-500/20'
    : roi >= 8 ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
    : roi >= 0 ? 'bg-orange-500/10 text-orange-600 border-orange-500/20'
    : 'bg-red-500/10 text-red-600 border-red-500/20';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${color}`}>
      ROI {roi.toFixed(1)} %
    </span>
  );
}

// ---- Main Dashboard ----
export default function DashboardOverview() {
  const { dupontKennzahlenbaum, loading, error, fetchAll } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<DupontKennzahlenbaum | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DupontKennzahlenbaum | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ALL hooks must be before early returns
  const sorted = useMemo(
    () => [...dupontKennzahlenbaum].sort((a, b) =>
      (b.fields.bezeichnung ?? '').localeCompare(a.fields.bezeichnung ?? '')
    ),
    [dupontKennzahlenbaum]
  );

  const selectedRecord = useMemo(
    () => sorted.find(r => r.record_id === selectedId) ?? sorted[0] ?? null,
    [sorted, selectedId]
  );

  const dupontData = useMemo(
    () => selectedRecord ? calcDupont(selectedRecord.fields) : null,
    [selectedRecord]
  );

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleCreate = async (fields: CreateDupontKennzahlenbaum) => {
    await LivingAppsService.createDupontKennzahlenbaumEntry(fields);
    fetchAll();
  };

  const handleEdit = async (fields: CreateDupontKennzahlenbaum) => {
    if (!editRecord) return;
    await LivingAppsService.updateDupontKennzahlenbaumEntry(editRecord.record_id, fields);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteDupontKennzahlenbaumEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    if (selectedId === deleteTarget.record_id) setSelectedId(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">DuPont ROI-Rechner</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Analysiere deinen Return on Investment mit dem DuPont-Kennzahlenbaum
          </p>
        </div>
        <Button
          onClick={() => { setEditRecord(null); setDialogOpen(true); }}
          className="shrink-0"
        >
          <IconPlus size={16} className="mr-1.5 shrink-0" />
          Neue Analyse
        </Button>
      </div>

      {sorted.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-24 gap-4 border border-dashed rounded-2xl bg-muted/30">
          <IconChartBar size={48} className="text-muted-foreground" stroke={1.5} />
          <div className="text-center">
            <h3 className="font-semibold text-foreground mb-1">Noch keine Analysen</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Erstelle deine erste DuPont-Analyse und visualisiere deinen ROI.
            </p>
          </div>
          <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }}>
            <IconPlus size={16} className="mr-1.5" />
            Erste Analyse erstellen
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-6">
          {/* Sidebar: Scenario List */}
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide px-1">
              Szenarien ({sorted.length})
            </h2>
            <div className="space-y-2">
              {sorted.map((rec) => {
                const d = calcDupont(rec.fields);
                const isActive = (selectedRecord?.record_id === rec.record_id);
                return (
                  <button
                    key={rec.record_id}
                    onClick={() => setSelectedId(rec.record_id)}
                    className={`
                      w-full text-left rounded-2xl border p-4 transition-all
                      ${isActive
                        ? 'bg-primary/5 border-primary/30 shadow-sm'
                        : 'bg-card border-border hover:bg-accent/40'}
                    `}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">
                          {rec.fields.bezeichnung || 'Ohne Bezeichnung'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          Umsatz: {formatCurrency(rec.fields.nettoumsatz)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <RoiBadge roi={d.roi} />
                        {isActive && <IconArrowRight size={14} className="text-primary shrink-0" />}
                      </div>
                    </div>
                    {/* Mini KPIs */}
                    <div className="flex gap-3 mt-3 flex-wrap">
                      <div className="text-xs">
                        <span className="text-muted-foreground">Rendite </span>
                        <span className="font-semibold text-foreground">{d.umsatzrendite.toFixed(1)} %</span>
                      </div>
                      <div className="text-xs">
                        <span className="text-muted-foreground">Umschlag </span>
                        <span className="font-semibold text-foreground">{d.kapitalumschlag.toFixed(2)}x</span>
                      </div>
                    </div>
                    {/* Action buttons */}
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={e => { e.stopPropagation(); setEditRecord(rec); setDialogOpen(true); }}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg hover:bg-accent transition-colors"
                      >
                        <IconPencil size={12} className="shrink-0" />
                        Bearbeiten
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); setDeleteTarget(rec); }}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive px-2 py-1 rounded-lg hover:bg-destructive/10 transition-colors"
                      >
                        <IconTrash size={12} className="shrink-0" />
                        Löschen
                      </button>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main: DuPont Tree */}
          {dupontData && selectedRecord ? (
            <div className="flex flex-col gap-4">
              {/* Selected scenario header */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-card rounded-2xl border border-border p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-foreground truncate">
                      {selectedRecord.fields.bezeichnung || 'Ohne Bezeichnung'}
                    </h2>
                    <RoiBadge roi={dupontData.roi} />
                  </div>
                  <div className="flex flex-wrap gap-4 mt-1">
                    <span className="text-xs text-muted-foreground">
                      Umsatzrendite: <span className="font-semibold text-foreground">{dupontData.umsatzrendite.toFixed(2)} %</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Kapitalumschlag: <span className="font-semibold text-foreground">{dupontData.kapitalumschlag.toFixed(2)}x</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Gewinn: <span className="font-semibold text-foreground">{formatCurrency(dupontData.gewinn)}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Gesamtkapital: <span className="font-semibold text-foreground">{formatCurrency(dupontData.gesamtkapital)}</span>
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setEditRecord(selectedRecord); setDialogOpen(true); }}
                  >
                    <IconPencil size={14} className="mr-1 shrink-0" />
                    Bearbeiten
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
                    onClick={() => setDeleteTarget(selectedRecord)}
                  >
                    <IconTrash size={14} className="mr-1 shrink-0" />
                    Löschen
                  </Button>
                </div>
              </div>

              {/* DuPont Tree */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-6 flex items-center gap-2">
                  <IconChartBar size={16} className="text-primary shrink-0" />
                  DuPont-Kennzahlenbaum
                </h3>
                <DupontTree data={dupontData} />
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-card rounded-2xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Nettoumsatz</p>
                  <p className="text-lg font-bold text-foreground mt-1 truncate">{formatCurrency(dupontData.nettoumsatz)}</p>
                </div>
                <div className="bg-card rounded-2xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Gewinn</p>
                  <p className={`text-lg font-bold mt-1 truncate ${dupontData.gewinn >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {formatCurrency(dupontData.gewinn)}
                  </p>
                </div>
                <div className="bg-card rounded-2xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Gesamtkapital</p>
                  <p className="text-lg font-bold text-foreground mt-1 truncate">{formatCurrency(dupontData.gesamtkapital)}</p>
                </div>
                <div className={`rounded-2xl border p-4 ${dupontData.roi >= 15 ? 'bg-green-500/5 border-green-500/20' : dupontData.roi >= 8 ? 'bg-amber-500/5 border-amber-500/20' : 'bg-card border-border'}`}>
                  <p className="text-xs text-muted-foreground">ROI</p>
                  <p className={`text-2xl font-black mt-1 ${dupontData.roi >= 15 ? 'text-green-600' : dupontData.roi >= 8 ? 'text-amber-600' : dupontData.roi >= 0 ? 'text-foreground' : 'text-red-500'}`}>
                    {dupontData.roi.toFixed(1)} %
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Dialogs */}
      <DupontKennzahlenbaumDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['DupontKennzahlenbaum']}
        enablePhotoLocation={AI_PHOTO_LOCATION['DupontKennzahlenbaum']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Analyse löschen"
        description={`Soll die Analyse "${deleteTarget?.fields.bezeichnung || 'Ohne Bezeichnung'}" wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
