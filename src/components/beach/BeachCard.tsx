import { MapPin, Clock, Star, Droplets, Waves, Thermometer, Sun, Cloud, CloudRain, CloudLightning, CloudFog, Wind } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Beach, getStatusLabel, getStatusColor } from '@/hooks/useBeaches';
import { cn } from '@/lib/utils';
import { useWeather } from '@/hooks/useWeather';
import { Skeleton } from '@/components/ui/skeleton';

const getColiformLabel = (level: Beach['coliformLevel']) => {
  switch (level) {
    case 'high':
      return { label: 'Imprópria', color: 'text-red-500 bg-red-50' };
    case 'elevated':
      return { label: 'Atenção', color: 'text-amber-600 bg-amber-50' };
    default:
      return { label: 'Adequada', color: 'text-emerald-600 bg-emerald-50' };
  }
};

const WeatherIcon = ({ icon }: { icon: 'sun' | 'cloud' | 'rain' | 'storm' | 'fog' }) => {
  switch (icon) {
    case 'sun':
      return <Sun className="w-5 h-5 text-amber-500" />;
    case 'cloud':
      return <Cloud className="w-5 h-5 text-gray-500" />;
    case 'rain':
      return <CloudRain className="w-5 h-5 text-blue-500" />;
    case 'storm':
      return <CloudLightning className="w-5 h-5 text-purple-500" />;
    case 'fog':
      return <CloudFog className="w-5 h-5 text-gray-400" />;
    default:
      return <Sun className="w-5 h-5 text-amber-500" />;
  }
};

const getUvBadgeColor = (uvIndex: number): string => {
  if (uvIndex <= 2) return 'border-green-300 text-green-600 bg-green-50';
  if (uvIndex <= 5) return 'border-yellow-300 text-yellow-600 bg-yellow-50';
  if (uvIndex <= 7) return 'border-orange-300 text-orange-600 bg-orange-50';
  if (uvIndex <= 10) return 'border-red-300 text-red-600 bg-red-50';
  return 'border-purple-300 text-purple-600 bg-purple-50';
};

interface BeachCardProps {
  beach: Beach;
  isFavorite?: boolean;
  onToggleFavorite?: (beachId: string) => void;
  onClick?: () => void;
  compact?: boolean;
}

export const BeachCard = ({
  beach,
  isFavorite = false,
  onToggleFavorite,
  onClick,
  compact = false,
}: BeachCardProps) => {
  const statusColor = getStatusColor(beach.status);
  const statusLabel = getStatusLabel(beach.status);
  const { weather, airQuality, isLoading: weatherLoading } = useWeather(beach.latitude, beach.longitude);

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all duration-200 hover:shadow-soft border-border/50',
        compact ? 'p-3' : ''
      )}
      onClick={onClick}
    >
      <CardContent className={cn('p-4', compact && 'p-0')}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge
                className={cn(
                  'text-xs font-medium text-white border-0',
                  statusColor
                )}
              >
                {statusLabel}
              </Badge>
            </div>
            <h3 className="font-semibold text-foreground truncate">
              {beach.name}
            </h3>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
              <MapPin className="w-3 h-3" />
              <span>{beach.neighborhood}</span>
            </div>
            {!compact && (
              <>
                {/* Water Quality & Conditions */}
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="flex flex-col items-center p-2 rounded-lg bg-muted/50">
                    <Thermometer className="w-4 h-4 text-sky-500 mb-1" />
                    <span className="text-xs font-medium">{beach.waterTemperature ?? '--'}°C</span>
                    <span className="text-[10px] text-muted-foreground">Água</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-lg bg-muted/50">
                    <Waves className="w-4 h-4 text-blue-500 mb-1" />
                    <span className="text-xs font-medium">{beach.waveHeight ?? '--'}m</span>
                    <span className="text-[10px] text-muted-foreground">Ondas</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-lg bg-muted/50">
                    <Droplets className={cn('w-4 h-4 mb-1', getColiformLabel(beach.coliformLevel).color.split(' ')[0])} />
                    <span className={cn('text-xs font-medium', getColiformLabel(beach.coliformLevel).color.split(' ')[0])}>
                      {getColiformLabel(beach.coliformLevel).label}
                    </span>
                    <span className="text-[10px] text-muted-foreground">Balneab.</span>
                  </div>
                </div>

                {/* Weather Info from Open-Meteo API */}
                <div className="flex items-center gap-3 mt-3 p-2 rounded-lg bg-gradient-to-r from-amber-50 to-sky-50 dark:from-amber-950/20 dark:to-sky-950/20">
                  {weatherLoading ? (
                    <div className="flex items-center gap-2 w-full">
                      <Skeleton className="w-5 h-5 rounded-full" />
                      <Skeleton className="h-4 flex-1" />
                    </div>
                  ) : weather ? (
                    <>
                      <WeatherIcon icon={weather.weatherIcon} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-xs flex-wrap">
                          <span className="font-medium">{weather.temperature}°C</span>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-muted-foreground">{weather.weatherDescription}</span>
                          <span className="text-muted-foreground">•</span>
                          <Badge variant="outline" className={cn("h-4 px-1.5 text-[10px]", getUvBadgeColor(weather.uvIndex))}>
                            UV {weather.uvIndex}
                          </Badge>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <Sun className="w-5 h-5 text-amber-500" />
                      <span className="text-xs text-muted-foreground">Clima indisponível</span>
                    </>
                  )}
                </div>

                {/* Air Quality Info */}
                {airQuality && !weatherLoading && (
                  <div className="flex items-center gap-3 mt-2 p-2 rounded-lg bg-muted/50">
                    <Wind className="w-4 h-4 text-sky-500" />
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <span className="text-muted-foreground">Qualidade do Ar:</span>
                      <Badge variant="outline" className={cn("h-4 px-1.5 text-[10px]", airQuality.aqiColor)}>
                        {airQuality.aqiLabel}
                      </Badge>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-muted-foreground">PM2.5: {airQuality.pm25}μg/m³</span>
                    </div>
                  </div>
                )}
              </>
            )}
            {!compact && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                <Clock className="w-3 h-3" />
                <span>
                  Atualizado:{' '}
                  {new Date(beach.lastUpdate).toLocaleDateString('pt-BR')}
                </span>
              </div>
            )}
          </div>
          {onToggleFavorite && (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(beach.id);
              }}
            >
              <Star
                className={cn(
                  'w-5 h-5 transition-colors',
                  isFavorite
                    ? 'fill-status-warning text-status-warning'
                    : 'text-muted-foreground'
                )}
              />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
