import type { DupontKennzahlenbaum } from '@/types/app';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface DupontKennzahlenbaumViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: DupontKennzahlenbaum | null;
  onEdit: (record: DupontKennzahlenbaum) => void;
}

export function DupontKennzahlenbaumViewDialog({ open, onClose, record, onEdit }: DupontKennzahlenbaumViewDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>DuPont-Kennzahlenbaum anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nettoumsatz</Label>
            <p className="text-sm">{record.fields.nettoumsatz ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Variable Kosten</Label>
            <p className="text-sm">{record.fields.variable_kosten ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Fixe Kosten</Label>
            <p className="text-sm">{record.fields.fixe_kosten ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zahlungsmittel</Label>
            <p className="text-sm">{record.fields.zahlungsmittel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Debitoren</Label>
            <p className="text-sm">{record.fields.debitoren ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bestände</Label>
            <p className="text-sm">{record.fields.bestaende ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Anlagevermögen</Label>
            <p className="text-sm">{record.fields.anlagevermoegen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bezeichnung / Periode</Label>
            <p className="text-sm">{record.fields.bezeichnung ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}