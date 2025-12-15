import { useState, useRef, useCallback, useEffect } from 'react';
import { getStatusLabel, getStatusColor, getSharkRiskLabel, getSharkRiskColor } from '@/hooks/useBeaches';
import { UnifiedBeach } from '@/types/beach';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, Waves, Thermometer, AlertTriangle, X, MapPin, Database, Sun, Cloud, CloudRain, CloudLightning, CloudFog, Wind, Droplets, Navigation, Car, Footprints, Bike, Loader2, GripHorizontal, ChevronUp, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWeather } from '@/hooks/useWeather';
import { Skeleton } from '@/components/ui/skeleton';
import { RouteInfo, formatDistance, formatDuration } from '@/hooks/useDirections';

// Drawer snap points (height in pixels)
const SNAP_POINTS = {
  MIN: 140,    // Just header visible
  MID: 320,    // Compact view
  MAX: 520,    // Full expanded
};

interface BeachDetailsPanelProps {
  beach: UnifiedBeach;
  distance?: number;
  likeCount: number;
  userLiked: boolean;
  onToggleLike: (id: string) => void;
  onClose: () => void;
  userLocation?: { lat: number; lng: number } | null;
  onGetDirections?: (profile: 'driving' | 'walking' | 'cycling') => void;
  onClearRoute?: () => void;
  route?: RouteInfo | null;
  isLoadingRoute?: boolean;
}

const WeatherIcon = ({ icon, className }: { icon: string; className?: string }) => {
  const iconClass = cn("w-6 h-6", className);
  switch (icon) {
    case 'sun':
      return <Sun className={cn(iconClass, "text-amber-500")} />;
    case 'cloud':
      return <Cloud className={cn(iconClass, "text-gray-400")} />;
    case 'rain':
      return <CloudRain className={cn(iconClass, "text-blue-500")} />;
    case 'storm':
      return <CloudLightning className={cn(iconClass, "text-purple-500")} />;
    case 'fog':
      return <CloudFog className={cn(iconClass, "text-gray-400")} />;
    default:
      return <Sun className={cn(iconClass, "text-amber-500")} />;
  }
};

const getUvColor = (uv: number) => {
  if (uv <= 2) return 'text-green-500 bg-green-500/10 border-green-500/30';
  if (uv <= 5) return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
  if (uv <= 7) return 'text-orange-500 bg-orange-500/10 border-orange-500/30';
  if (uv <= 10) return 'text-red-500 bg-red-500/10 border-red-500/30';
  return 'text-purple-500 bg-purple-500/10 border-purple-500/30';
};

const getSharkBgColor = (risk?: string) => {
  switch (risk) {
    case 'high':
      return 'bg-red-500/10 border-red-500/20';
    case 'medium':
      return 'bg-amber-500/10 border-amber-500/20';
    default:
      return 'bg-green-500/10 border-green-500/20';
  }
};

export const BeachDetailsPanel = ({
  beach,
  distance,
  likeCount,
  userLiked,
  onToggleLike,
  onClose,
  userLocation,
  onGetDirections,
  onClearRoute,
  route,
  isLoadingRoute,
}: BeachDetailsPanelProps) => {
  const hasSupabaseData = beach.source === 'supabase' || beach.source === 'enriched';
  const beachId = beach.supabaseId || beach.id;
  const { weather, airQuality, isLoading: weatherLoading } = useWeather(beach.latitude, beach.longitude);

  // Drawer state
  const [drawerHeight, setDrawerHeight] = useState(SNAP_POINTS.MID);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef(0);
  const dragStartHeight = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Find nearest snap point
  const snapToNearest = useCallback((height: number) => {
    const points = [SNAP_POINTS.MIN, SNAP_POINTS.MID, SNAP_POINTS.MAX];
    let nearest = points[0];
    let minDist = Math.abs(height - points[0]);
    
    for (const point of points) {
      const dist = Math.abs(height - point);
      if (dist < minDist) {
        minDist = dist;
        nearest = point;
      }
    }
    
    return nearest;
  }, []);

  // Handle drag start
  const handleDragStart = useCallback((clientY: number) => {
    setIsDragging(true);
    dragStartY.current = clientY;
    dragStartHeight.current = drawerHeight;
  }, [drawerHeight]);

  // Handle drag move
  const handleDragMove = useCallback((clientY: number) => {
    if (!isDragging) return;
    
    const deltaY = dragStartY.current - clientY;
    const newHeight = Math.max(SNAP_POINTS.MIN, Math.min(SNAP_POINTS.MAX, dragStartHeight.current + deltaY));
    setDrawerHeight(newHeight);
  }, [isDragging]);

  // Handle drag end
  const handleDragEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    setDrawerHeight(snapToNearest(drawerHeight));
  }, [isDragging, drawerHeight, snapToNearest]);

  // Mouse events
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    handleDragStart(e.clientY);
  }, [handleDragStart]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => handleDragMove(e.clientY);
    const handleMouseUp = () => handleDragEnd();

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  // Touch events
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    handleDragStart(e.touches[0].clientY);
  }, [handleDragStart]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    handleDragMove(e.touches[0].clientY);
  }, [handleDragMove]);

  const handleTouchEnd = useCallback(() => {
    handleDragEnd();
  }, [handleDragEnd]);

  // Toggle between snap points
  const toggleSize = useCallback(() => {
    if (drawerHeight <= SNAP_POINTS.MIN) {
      setDrawerHeight(SNAP_POINTS.MID);
    } else if (drawerHeight <= SNAP_POINTS.MID) {
      setDrawerHeight(SNAP_POINTS.MAX);
    } else {
      setDrawerHeight(SNAP_POINTS.MIN);
    }
  }, [drawerHeight]);

  const isMinimized = drawerHeight <= SNAP_POINTS.MIN + 20;
  const isExpanded = drawerHeight >= SNAP_POINTS.MAX - 20;

  return (
    <div 
      ref={containerRef}
      style={{ height: drawerHeight }}
      className={cn(
        "bg-gradient-to-b from-card to-card/95 border-t border-border/50 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] animate-in slide-in-from-bottom duration-300 flex flex-col overflow-hidden",
        isDragging ? "transition-none select-none" : "transition-[height] duration-300 ease-out"
      )}
    >
      {/* Drag Handle */}
      <div 
        className="flex-shrink-0 cursor-grab active:cursor-grabbing touch-none"
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex items-center justify-center py-2">
          <div className="w-10 h-1 rounded-full bg-muted-foreground/30 hover:bg-muted-foreground/50 transition-colors" />
        </div>
        {/* Status bar accent */}
        <div className={cn(
          "h-1 w-full",
          hasSupabaseData && beach.status === 'safe' && "bg-gradient-to-r from-green-400 to-emerald-500",
          hasSupabaseData && beach.status === 'warning' && "bg-gradient-to-r from-yellow-400 to-amber-500",
          hasSupabaseData && beach.status === 'danger' && "bg-gradient-to-r from-red-400 to-rose-500",
          !hasSupabaseData && "bg-gradient-to-r from-blue-400 to-cyan-500"
        )} />
      </div>
      
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4">
        {/* Top row: Status, distance, name */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {hasSupabaseData && beach.status ? (
                <Badge
                  className={cn(
                    'text-xs font-semibold text-white border-0 shadow-sm',
                    getStatusColor(beach.status)
                  )}
                >
                  {getStatusLabel(beach.status)}
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs font-medium bg-muted/80">
                  <MapPin className="w-3 h-3 mr-1" />
                  Localização
                </Badge>
              )}
              {distance !== undefined && (
                <Badge variant="outline" className="text-xs font-medium text-muted-foreground border-muted-foreground/30">
                  📍 {distance.toFixed(1)} km
                </Badge>
              )}
              {hasSupabaseData && (
                <Badge variant="outline" className="text-xs text-primary border-primary/30 bg-primary/5">
                  <Database className="w-3 h-3 mr-1" />
                  Monitorada
                </Badge>
              )}
            </div>
            <h3 className="font-bold text-xl text-foreground tracking-tight">{beach.name}</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              {beach.address || beach.neighborhood}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {/* Expand/Collapse button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSize}
              className="shrink-0 rounded-full hover:bg-muted"
            >
              {isExpanded ? (
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              ) : (
                <ChevronUp className="w-5 h-5 text-muted-foreground" />
              )}
            </Button>
            {hasSupabaseData && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleLike(beachId)}
                className={cn(
                  "shrink-0 flex items-center gap-1.5 px-3 rounded-full transition-all",
                  userLiked && "bg-red-50 hover:bg-red-100"
                )}
              >
                <Heart
                  className={cn(
                    'w-5 h-5 transition-all',
                    userLiked ? 'fill-red-500 text-red-500 scale-110' : 'text-muted-foreground hover:text-red-400'
                  )}
                />
                <span className={cn(
                  'text-sm font-semibold',
                  userLiked ? 'text-red-500' : 'text-muted-foreground'
                )}>
                  {likeCount}
                </span>
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={onClose} className="shrink-0 rounded-full hover:bg-muted">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Content hidden when minimized */}
        {!isMinimized && (
          <>
            {/* Weather & Air Quality Row - Real-time data */}
        <div className="mb-4 p-3 rounded-xl bg-gradient-to-r from-sky-50 to-amber-50 dark:from-sky-950/30 dark:to-amber-950/30 border border-sky-100 dark:border-sky-900/50">
          {weatherLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="w-12 h-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          ) : weather ? (
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center">
                  <WeatherIcon icon={weather.weatherIcon} className="w-8 h-8" />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-foreground">{weather.temperature}°</span>
                  <span className="text-sm text-muted-foreground">{weather.weatherDescription}</span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs">
                  <Badge variant="outline" className={cn("font-semibold border", getUvColor(weather.uvIndex))}>
                    ☀️ UV {weather.uvIndex} · {weather.uvLabel}
                  </Badge>
                  {airQuality && (
                    <Badge variant="outline" className={cn("font-medium", airQuality.aqiColor)}>
                      <Wind className="w-3 h-3 mr-1" />
                      Ar: {airQuality.aqiLabel}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-muted-foreground">
              <Sun className="w-6 h-6" />
              <span className="text-sm">Dados meteorológicos indisponíveis</span>
            </div>
          )}
        </div>

        {/* Beach Conditions Grid */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 rounded-xl p-3 text-center border border-blue-100 dark:border-blue-900/50 transition-transform hover:scale-[1.02]">
            <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-blue-500/10 flex items-center justify-center">
              <Waves className="w-5 h-5 text-blue-500" />
            </div>
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Ondas</p>
            <p className="font-bold text-lg text-foreground">
              {hasSupabaseData && beach.waveHeight !== undefined ? `${beach.waveHeight}m` : '--'}
            </p>
          </div>
          
          <div className={cn(
            "rounded-xl p-3 text-center border transition-transform hover:scale-[1.02]",
            getSharkBgColor(beach.sharkRisk)
          )}>
            <div className={cn(
              "w-10 h-10 mx-auto mb-2 rounded-full flex items-center justify-center",
              beach.sharkRisk === 'high' ? 'bg-red-500/10' : 
              beach.sharkRisk === 'medium' ? 'bg-amber-500/10' : 'bg-green-500/10'
            )}>
              <AlertTriangle className={cn(
                'w-5 h-5',
                hasSupabaseData && beach.sharkRisk ? getSharkRiskColor(beach.sharkRisk) : 'text-green-500'
              )} />
            </div>
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Tubarões</p>
            <p className={cn(
              'font-bold text-lg',
              hasSupabaseData && beach.sharkRisk ? getSharkRiskColor(beach.sharkRisk) : 'text-green-500'
            )}>
              {hasSupabaseData && beach.sharkRisk ? getSharkRiskLabel(beach.sharkRisk) : 'Baixo'}
            </p>
          </div>
          
          <div className="bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30 rounded-xl p-3 text-center border border-orange-100 dark:border-orange-900/50 transition-transform hover:scale-[1.02]">
            <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-orange-500/10 flex items-center justify-center">
              <Thermometer className="w-5 h-5 text-orange-500" />
            </div>
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Água</p>
            <p className="font-bold text-lg text-foreground">
              {hasSupabaseData && beach.waterTemperature !== undefined ? `${beach.waterTemperature}°C` : '--'}
            </p>
          </div>
        </div>

        {/* Description */}
        {beach.description ? (
          <p className="text-sm text-muted-foreground leading-relaxed">{beach.description}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic">
            {hasSupabaseData 
              ? "Informações detalhadas sobre esta praia em breve."
              : "Praia identificada via localização. Dados ambientais não disponíveis."
            }
          </p>
        )}

        {/* Navigation Section */}
        {userLocation && onGetDirections && (
          <div className="mt-4 pt-4 border-t border-border/50">
            {route ? (
              <div className="space-y-3">
                {/* Route Info */}
                <div className="flex items-center justify-between bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Navigation className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{formatDistance(route.distance)}</p>
                      <p className="text-xs text-muted-foreground">{formatDuration(route.duration)}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClearRoute}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Fechar rota
                  </Button>
                </div>
                
                {/* Transport Options */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onGetDirections('driving')}
                    className="flex-1 gap-1.5"
                  >
                    <Car className="w-4 h-4" />
                    Carro
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onGetDirections('walking')}
                    className="flex-1 gap-1.5"
                  >
                    <Footprints className="w-4 h-4" />
                    A pé
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onGetDirections('cycling')}
                    className="flex-1 gap-1.5"
                  >
                    <Bike className="w-4 h-4" />
                    Bike
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                onClick={() => onGetDirections('driving')}
                disabled={isLoadingRoute}
                className="w-full gap-2 bg-primary hover:bg-primary/90"
              >
                {isLoadingRoute ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Calculando rota...
                  </>
                ) : (
                  <>
                    <Navigation className="w-4 h-4" />
                    Como Chegar
                  </>
                )}
              </Button>
            )}
          </div>
        )}
        
        {/* Footer with source */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
          <p className="text-[11px] text-muted-foreground">
            {hasSupabaseData ? (
              <>📊 Fonte: CPRH • Atualizado: {beach.lastUpdate ? new Date(beach.lastUpdate).toLocaleDateString('pt-BR') : 'N/A'}</>
            ) : (
              <>📍 Fonte: Mapbox Geocoding</>
            )}
          </p>
          {airQuality && (
            <p className="text-[11px] text-muted-foreground">
              PM2.5: {airQuality.pm25}μg/m³
            </p>
          )}
        </div>
          </>
        )}
      </div>
    </div>
  );
};
