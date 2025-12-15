import { useState, useCallback } from 'react';

const MAPBOX_TOKEN = 'pk.eyJ1IjoicGhzcDIiLCJhIjoiY21pdnpydWloMXVuaDNkcTJoMTBiaXNjdSJ9.VgPr50l5WyLY7zE-_-NlLg';

export interface RouteStep {
  instruction: string;
  distance: number;
  duration: number;
  maneuver: {
    type: string;
    modifier?: string;
  };
}

export interface RouteInfo {
  distance: number; // in meters
  duration: number; // in seconds
  geometry: GeoJSON.LineString;
  steps: RouteStep[];
}

export interface DirectionsResult {
  route: RouteInfo | null;
  isLoading: boolean;
  error: string | null;
}

export const useDirections = () => {
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getDirections = useCallback(async (
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    profile: 'driving' | 'walking' | 'cycling' = 'driving'
  ): Promise<RouteInfo | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const url = new URL(`https://api.mapbox.com/directions/v5/mapbox/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}`);
      url.searchParams.set('access_token', MAPBOX_TOKEN);
      url.searchParams.set('geometries', 'geojson');
      url.searchParams.set('overview', 'full');
      url.searchParams.set('steps', 'true');
      url.searchParams.set('language', 'pt-BR');

      const response = await fetch(url.toString());
      
      if (!response.ok) {
        throw new Error('Falha ao obter direções');
      }

      const data = await response.json();

      if (!data.routes || data.routes.length === 0) {
        throw new Error('Nenhuma rota encontrada');
      }

      const routeData = data.routes[0];
      
      const routeInfo: RouteInfo = {
        distance: routeData.distance,
        duration: routeData.duration,
        geometry: routeData.geometry,
        steps: routeData.legs[0].steps.map((step: any) => ({
          instruction: step.maneuver.instruction,
          distance: step.distance,
          duration: step.duration,
          maneuver: {
            type: step.maneuver.type,
            modifier: step.maneuver.modifier,
          },
        })),
      };

      setRoute(routeInfo);
      return routeInfo;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearRoute = useCallback(() => {
    setRoute(null);
    setError(null);
  }, []);

  return {
    route,
    isLoading,
    error,
    getDirections,
    clearRoute,
  };
};

// Helper functions
export const formatDistance = (meters: number): string => {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
};

export const formatDuration = (seconds: number): string => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}min`;
};

export const getManeuverEmoji = (type: string, modifier?: string): string => {
  switch (type) {
    case 'turn':
      if (modifier === 'left' || modifier === 'sharp left' || modifier === 'slight left') return '⬅️';
      if (modifier === 'right' || modifier === 'sharp right' || modifier === 'slight right') return '➡️';
      return '↗️';
    case 'depart':
      return '🚗';
    case 'arrive':
      return '🏁';
    case 'merge':
      return '🔀';
    case 'roundabout':
    case 'rotary':
      return '🔄';
    case 'fork':
      return '🔱';
    case 'end of road':
      return '🛑';
    default:
      return '➡️';
  }
};
