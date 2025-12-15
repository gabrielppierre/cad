import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Phone } from 'lucide-react';

interface EmergencyContact {
  name: string;
  number: string;
  emoji: string;
  description: string;
}

const emergencyContacts: EmergencyContact[] = [
  {
    name: 'Polícia Militar',
    number: '190',
    emoji: '🚔',
    description: 'Emergências de segurança pública',
  },
  {
    name: 'Corpo de Bombeiros',
    number: '193',
    emoji: '🚒',
    description: 'Afogamentos e resgates',
  },
  {
    name: 'SAMU',
    number: '192',
    emoji: '🚑',
    description: 'Emergências médicas',
  },
];

export const EmergencyButton = () => {
  const [open, setOpen] = useState(false);

  const handleCall = (number: string) => {
    window.location.href = `tel:${number}`;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="destructive"
          size="icon"
          className="shadow-lg hover:scale-110 transition-all animate-pulse-slow bg-red-500 hover:bg-red-600 border-2 border-red-400 w-11 h-11"
          aria-label="Emergência"
        >
          <span className="text-xl">⚠️</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive text-lg">
            <span className="text-2xl">🆘</span> Emergência
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground -mt-2">
          Ligue imediatamente em caso de emergência
        </p>
        <div className="space-y-3 mt-2">
          {emergencyContacts.map((contact) => (
            <button
              key={contact.number}
              onClick={() => handleCall(contact.number)}
              className="w-full flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-muted to-muted/50 hover:from-primary/10 hover:to-primary/5 border border-border hover:border-primary/30 transition-all text-left group"
            >
              <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                <span className="text-2xl">{contact.emoji}</span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-foreground">{contact.name}</p>
                <p className="text-xs text-muted-foreground">{contact.description}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="font-bold text-primary text-xl">{contact.number}</span>
                <span className="text-[10px] text-primary flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Ligar
                </span>
              </div>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground text-center mt-4 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-lg">
          ⚡ Toque no contato para ligar diretamente
        </p>
      </DialogContent>
    </Dialog>
  );
};
