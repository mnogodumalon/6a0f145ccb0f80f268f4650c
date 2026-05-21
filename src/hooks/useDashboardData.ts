import { useState, useEffect, useMemo, useCallback } from 'react';
import type { DupontKennzahlenbaum } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [dupontKennzahlenbaum, setDupontKennzahlenbaum] = useState<DupontKennzahlenbaum[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [dupontKennzahlenbaumData] = await Promise.all([
        LivingAppsService.getDupontKennzahlenbaum(),
      ]);
      setDupontKennzahlenbaum(dupontKennzahlenbaumData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [dupontKennzahlenbaumData] = await Promise.all([
          LivingAppsService.getDupontKennzahlenbaum(),
        ]);
        setDupontKennzahlenbaum(dupontKennzahlenbaumData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  return { dupontKennzahlenbaum, setDupontKennzahlenbaum, loading, error, fetchAll };
}