import { useState, useRef, useEffect } from 'react';
import { Search, Loader2, Database, MapPin } from 'lucide-react';
import { UnifiedBeach } from '@/types/beach';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface BeachSearchBarProps {
  searchResults: UnifiedBeach[];
  isSearching: boolean;
  onSearch: (query: string) => void;
  onSelectBeach: (beach: UnifiedBeach) => void;
  onClear: () => void;
}

export const BeachSearchBar = ({
  searchResults,
  isSearching,
  onSearch,
  onSelectBeach,
  onClear,
}: BeachSearchBarProps) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const handleInputChange = (value: string) => {
    setQuery(value);
    setIsOpen(true);

    // Debounce search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (value.trim()) {
      debounceRef.current = setTimeout(() => {
        onSearch(value);
      }, 300);
    } else {
      onClear();
    }
  };

  const handleSelect = (beach: UnifiedBeach) => {
    onSelectBeach(beach);
    setQuery('');
    setIsOpen(false);
    onClear();
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const getSourceIcon = (source: UnifiedBeach['source']) => {
    switch (source) {
      case 'supabase':
      case 'enriched':
        return <Database className="w-3 h-3 text-primary" />;
      case 'mapbox':
        return <MapPin className="w-3 h-3 text-muted-foreground" />;
    }
  };

  const getSourceBadge = (source: UnifiedBeach['source']) => {
    if (source === 'supabase' || source === 'enriched') {
      return (
        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-primary/10 text-primary">
          Dados CPRH
        </Badge>
      );
    }
    return null;
  };

  const getStatusColor = (status?: UnifiedBeach['status']) => {
    switch (status) {
      case 'safe': return 'bg-status-safe';
      case 'warning': return 'bg-status-warning';
      case 'danger': return 'bg-status-danger';
      default: return 'bg-muted';
    }
  };

  return (
    <div
      ref={containerRef}
      className="absolute top-4 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-md"
    >
      <div className="relative">
        {/* Search Input */}
        <div className={cn(
          "flex items-center bg-white dark:bg-card rounded-full shadow-lg px-4 py-3 border transition-all duration-200",
          isOpen && query.trim() ? "border-primary/50 ring-2 ring-primary/20" : "border-border/30"
        )}>
          {isSearching ? (
            <Loader2 className="w-5 h-5 text-primary mr-3 shrink-0 animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-muted-foreground mr-3 shrink-0" />
          )}
          <input
            type="text"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => setIsOpen(true)}
            placeholder="Buscar praia..."
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                onClear();
              }}
              className="ml-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        {/* Suggestions Dropdown */}
        {isOpen && (query.trim() || searchResults.length > 0) && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-card rounded-2xl shadow-xl border border-border/30 overflow-hidden z-30">
            {isSearching && searchResults.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                </div>
                <p className="text-sm text-muted-foreground">Buscando praias...</p>
              </div>
            ) : searchResults.length > 0 ? (
              <ul className="py-1 max-h-72 overflow-y-auto">
                {searchResults.map((beach, index) => (
                  <li
                    key={beach.id}
                    onClick={() => handleSelect(beach)}
                    className={cn(
                      'px-4 py-3 cursor-pointer transition-all',
                      'hover:bg-gradient-to-r hover:from-primary/5 hover:to-transparent',
                      index !== searchResults.length - 1 && 'border-b border-border/30'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {/* Status indicator with glow */}
                      <div className="relative mt-1.5">
                        <div className={cn(
                          'w-3 h-3 rounded-full shrink-0',
                          getStatusColor(beach.status)
                        )} />
                        <div className={cn(
                          'absolute inset-0 w-3 h-3 rounded-full animate-ping opacity-30',
                          getStatusColor(beach.status)
                        )} />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {beach.name}
                          </p>
                          {getSourceBadge(beach.source)}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {beach.address || beach.neighborhood}
                        </p>
                      </div>

                      {/* Source icon */}
                      <div className="shrink-0 mt-1">
                        {getSourceIcon(beach.source)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : query.trim() ? (
              <div className="px-4 py-6 text-center">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-muted flex items-center justify-center">
                  <span className="text-xl">🔍</span>
                </div>
                <p className="text-sm font-medium text-foreground mb-1">Nenhuma praia encontrada</p>
                <p className="text-xs text-muted-foreground">Tente buscar por outro nome</p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
