import { useState, useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { AppLayout } from '@/components/layout/AppLayout';
import { lifeguardPosts } from '@/data/mockBeaches';
import { useBeaches, getStatusColor } from '@/hooks/useBeaches';
import { useBeachGeocoding } from '@/hooks/useBeachGeocoding';
import { UnifiedBeach } from '@/types/beach';
import { Navigation, Loader2, MapPin, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { EmergencyButton } from '@/components/map/EmergencyButton';
import { BeachDetailsPanel } from '@/components/map/BeachDetailsPanel';
import { BeachSearchBar } from '@/components/map/BeachSearchBar';
import { useBeachLikes } from '@/hooks/useBeachLikes';
import { useDirections } from '@/hooks/useDirections';
import { useNearbyPOIs, POI_CATEGORIES, getCategoryEmoji, getCategoryColor, POIType, PointOfInterest } from '@/hooks/useNearbyPOIs';

mapboxgl.accessToken = 'pk.eyJ1IjoicGhzcDIiLCJhIjoiY21pdnpydWloMXVuaDNkcTJoMTBiaXNjdSJ9.VgPr50l5WyLY7zE-_-NlLg';

const MapView = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const userMarker = useRef<mapboxgl.Marker | null>(null);
  const beachMarkers = useRef<mapboxgl.Marker[]>([]);
  const lifeguardMarkers = useRef<mapboxgl.Marker[]>([]);
  const searchMarker = useRef<mapboxgl.Marker | null>(null);
  const poiMarkers = useRef<mapboxgl.Marker[]>([]);

  const { beaches, loading: beachesLoading } = useBeaches();
  const { searchBeaches, searchResults, isSearching, clearResults } = useBeachGeocoding({ supabaseBeaches: beaches });
  const { pois, isLoading: poisLoading, fetchPOIs, clearPOIs, activeCategories } = useNearbyPOIs();
  
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [selectedBeach, setSelectedBeach] = useState<UnifiedBeach | null>(null);
  const [selectedPOI, setSelectedPOI] = useState<PointOfInterest | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [showPOIs, setShowPOIs] = useState(false);
  const [selectedPOICategories, setSelectedPOICategories] = useState<POIType[]>(['restaurant', 'kiosk', 'ice_cream', 'bicycle_rental']);
  
  const { getLikeData, toggleLike } = useBeachLikes();
  const { route, isLoading: isLoadingRoute, getDirections, clearRoute } = useDirections();

  const getStatusMarkerColor = (status?: UnifiedBeach['status']) => {
    switch (status) {
      case 'safe':
        return '#22c55e';
      case 'warning':
        return '#eab308';
      case 'danger':
        return '#ef4444';
      default:
        return '#22c55e'; // Default to safe for unknown beaches
    }
  };

  const getUserLocation = () => {
    setLoadingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(coords);
          setLoadingLocation(false);
          
          if (map.current) {
            map.current.flyTo({
              center: [coords.lng, coords.lat],
              zoom: 14,
              duration: 1500,
            });
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          const fallback = { lat: -8.1193, lng: -34.8953 };
          setUserLocation(fallback);
          setLoadingLocation(false);
        }
      );
    } else {
      const fallback = { lat: -8.1193, lng: -34.8953 };
      setUserLocation(fallback);
      setLoadingLocation(false);
    }
  };

  const calculateDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const sortedBeaches = userLocation
    ? [...beaches].sort((a, b) => {
        const distA = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          a.coordinates.lat,
          a.coordinates.lng
        );
        const distB = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          b.coordinates.lat,
          b.coordinates.lng
        );
        return distA - distB;
      })
    : beaches;

  // Handle getting directions to selected beach
  const handleGetDirections = useCallback(async (profile: 'driving' | 'walking' | 'cycling') => {
    if (!userLocation || !selectedBeach) return;
    
    await getDirections(
      userLocation,
      { lat: selectedBeach.coordinates.lat, lng: selectedBeach.coordinates.lng },
      profile
    );
  }, [userLocation, selectedBeach, getDirections]);

  // Clear route when beach is deselected
  const handleCloseBeach = useCallback(() => {
    setSelectedBeach(null);
    clearRoute();
  }, [clearRoute]);

  // Draw route on map
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const sourceId = 'route';
    const layerId = 'route-line';

    // Remove existing route
    if (map.current.getLayer(layerId)) {
      map.current.removeLayer(layerId);
    }
    if (map.current.getSource(sourceId)) {
      map.current.removeSource(sourceId);
    }

    // Draw new route if available
    if (route?.geometry) {
      map.current.addSource(sourceId, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: route.geometry,
        },
      });

      map.current.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#3b82f6',
          'line-width': 5,
          'line-opacity': 0.8,
        },
      });

      // Fit map to show the entire route
      const coordinates = route.geometry.coordinates as [number, number][];
      const bounds = coordinates.reduce(
        (bounds, coord) => bounds.extend(coord as mapboxgl.LngLatLike),
        new mapboxgl.LngLatBounds(coordinates[0], coordinates[0])
      );

      map.current.fitBounds(bounds, {
        padding: { top: 100, bottom: 300, left: 50, right: 50 },
        duration: 1000,
      });
    }
  }, [route, mapLoaded]);


  // Initialize map - focused on Recife beaches
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-34.8870, -8.1100], // Centro das praias de Recife
      zoom: 13.5,
      minZoom: 2,
      maxZoom: 18,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: false }),
      'top-right'
    );

    map.current.on('load', () => {
      // Remove POI labels (commercial, tourist points) - keep only our custom markers
      const layersToHide = [
        'poi-label',
        'transit-label',
        'airport-label',
        'settlement-subdivision-label',
        'natural-point-label'
      ];
      
      layersToHide.forEach(layerId => {
        if (map.current?.getLayer(layerId)) {
          map.current.setLayoutProperty(layerId, 'visibility', 'none');
        }
      });
      
      setMapLoaded(true);
    });

    return () => {
      searchMarker.current?.remove();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Add beach markers
  useEffect(() => {
    if (!map.current || !mapLoaded || beaches.length === 0) return;

    // Clear existing markers
    beachMarkers.current.forEach(marker => marker.remove());
    beachMarkers.current = [];

    beaches.forEach((beach) => {
      // Create wave icon marker
      const el = document.createElement('div');
      el.className = 'beach-marker';
      el.innerHTML = `
        <div style="
          width: 40px;
          height: 40px;
          background-color: ${getStatusMarkerColor(beach.status)};
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.2s;
          font-size: 20px;
        ">
          🌊
        </div>
      `;
      
      el.addEventListener('mouseenter', () => {
        el.querySelector('div')!.style.transform = 'scale(1.2)';
      });
      el.addEventListener('mouseleave', () => {
        el.querySelector('div')!.style.transform = 'scale(1)';
      });
      el.addEventListener('click', () => {
        // Convert Beach to UnifiedBeach
        const unifiedBeach: UnifiedBeach = {
          id: `supabase-${beach.id}`,
          name: beach.name,
          neighborhood: beach.neighborhood,
          coordinates: beach.coordinates,
          status: beach.status,
          waveHeight: beach.waveHeight,
          sharkRisk: beach.sharkRisk,
          waterTemperature: beach.waterTemperature,
          coliformLevel: beach.coliformLevel,
          description: beach.description,
          amenities: beach.amenities,
          lastUpdate: beach.lastUpdate,
          source: 'supabase',
          supabaseId: beach.id,
        };
        setSelectedBeach(unifiedBeach);
        map.current?.flyTo({
          center: [beach.coordinates.lng, beach.coordinates.lat],
          zoom: 14,
          duration: 1000,
        });
      });

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([beach.coordinates.lng, beach.coordinates.lat])
        .addTo(map.current!);

      beachMarkers.current.push(marker);
    });
  }, [mapLoaded, beaches]);

  // Add lifeguard markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    lifeguardMarkers.current.forEach(marker => marker.remove());
    lifeguardMarkers.current = [];

    lifeguardPosts.forEach((post) => {
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="
          width: 32px;
          height: 32px;
          background-color: ${post.active ? '#0ea5e9' : '#9ca3af'};
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
        ">
          🛟
        </div>
      `;

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="padding: 8px;">
          <strong>${post.name}</strong>
          <p style="margin: 4px 0 0; color: ${post.active ? 'green' : 'gray'};">
            ${post.active ? '✓ Ativo' : '✗ Inativo'}
          </p>
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([post.coordinates.lng, post.coordinates.lat])
        .setPopup(popup)
        .addTo(map.current!);

      lifeguardMarkers.current.push(marker);
    });
  }, [mapLoaded]);

  // Add POI markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing POI markers
    poiMarkers.current.forEach(marker => marker.remove());
    poiMarkers.current = [];

    if (!showPOIs || pois.length === 0) {
      console.log('Not showing POIs:', { showPOIs, poisCount: pois.length });
      return;
    }

    console.log('Creating POI markers for', pois.length, 'POIs');
    
    pois.forEach((poi) => {
      const color = getCategoryColor(poi.type);
      const emoji = getCategoryEmoji(poi.type);
      const category = POI_CATEGORIES.find(c => c.type === poi.type);
      
      const el = document.createElement('div');
      el.className = 'poi-marker';
      el.innerHTML = `
        <div class="poi-marker-inner" style="
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          transition: transform 0.15s ease;
        ">
          <div style="
            width: 36px;
            height: 36px;
            background: linear-gradient(135deg, ${color}, ${color}dd);
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 3px 12px ${color}40;
            border: 2.5px solid white;
          ">
            <span style="
              transform: rotate(45deg);
              font-size: 16px;
              filter: grayscale(0) brightness(1.1);
            ">${emoji}</span>
          </div>
        </div>
      `;
      
      el.addEventListener('mouseenter', () => {
        const inner = el.querySelector('.poi-marker-inner') as HTMLElement;
        if (inner) inner.style.transform = 'scale(1.2) translateY(-4px)';
      });
      el.addEventListener('mouseleave', () => {
        const inner = el.querySelector('.poi-marker-inner') as HTMLElement;
        if (inner) inner.style.transform = 'scale(1) translateY(0)';
      });

      const popupContent = document.createElement('div');
      popupContent.innerHTML = `
        <div style="padding: 16px; min-width: 220px; font-family: system-ui, -apple-system, sans-serif;">
          <div style="
            width: 56px;
            height: 56px;
            background: linear-gradient(135deg, ${color}15, ${color}30);
            border-radius: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 12px;
          ">
            <span style="font-size: 28px;">${emoji}</span>
          </div>
          <h3 style="
            font-size: 15px;
            font-weight: 700;
            color: #1a1a1a;
            margin: 0 0 8px;
            text-align: center;
            line-height: 1.3;
          ">${poi.name}</h3>
          <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            margin-bottom: 12px;
          ">
            <span style="
              display: inline-flex;
              align-items: center;
              gap: 4px;
              background: ${color}15;
              color: ${color};
              padding: 4px 10px;
              border-radius: 20px;
              font-size: 11px;
              font-weight: 600;
            ">
              <span style="width: 6px; height: 6px; background: ${color}; border-radius: 50%;"></span>
              ${category?.label || 'Local'}
            </span>
          </div>
          ${poi.address ? `
            <p style="
              margin: 0 0 12px;
              font-size: 12px;
              color: #666;
              text-align: center;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 4px;
            ">
              <span style="opacity: 0.7;">📍</span> ${poi.address}
            </p>
          ` : ''}
          <button id="directions-btn-${poi.id}" style="
            width: 100%;
            padding: 12px 16px;
            background: linear-gradient(135deg, #2563eb, #1d4ed8);
            color: white;
            border: none;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
            transition: all 0.2s ease;
          " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 6px 16px rgba(37, 99, 235, 0.4)';"
             onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(37, 99, 235, 0.3)';">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
            </svg>
            Como Chegar
          </button>
        </div>
      `;
      
      const popup = new mapboxgl.Popup({ offset: 25, closeButton: true })
        .setDOMContent(popupContent);
      
      popup.on('open', () => {
        const btn = document.getElementById(`directions-btn-${poi.id}`);
        if (btn) {
          btn.addEventListener('click', () => {
            if (userLocation) {
              getDirections(
                { lat: userLocation.lat, lng: userLocation.lng },
                { lat: poi.latitude, lng: poi.longitude },
                'walking'
              );
              popup.remove();
            } else {
              // Try to get location first
              getUserLocation();
              alert('Ative sua localização para traçar a rota');
            }
          });
        }
      });

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([poi.longitude, poi.latitude])
        .setPopup(popup)
        .addTo(map.current!);

      poiMarkers.current.push(marker);
    });
    
    console.log('Created', poiMarkers.current.length, 'POI markers');
  }, [mapLoaded, pois, showPOIs]);

  // Fetch POIs when toggled on or categories change
  useEffect(() => {
    if (!showPOIs || !map.current) {
      // Clear POIs when disabled
      poiMarkers.current.forEach(marker => marker.remove());
      poiMarkers.current = [];
      return;
    }
    
    const center = map.current.getCenter();
    console.log('Fetching POIs at:', center.lat, center.lng, 'Categories:', selectedPOICategories);
    
    fetchPOIs(
      { lat: center.lat, lng: center.lng },
      3000, // 3km radius for better coverage
      selectedPOICategories
    ).then(results => {
      console.log('POIs fetched:', results.length, results);
    });
  }, [showPOIs, selectedPOICategories, fetchPOIs]);

  // Update user location marker
  useEffect(() => {
    if (!map.current || !mapLoaded || !userLocation) return;

    if (userMarker.current) {
      userMarker.current.setLngLat([userLocation.lng, userLocation.lat]);
    } else {
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="
          width: 20px;
          height: 20px;
          background-color: #2563eb;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 0 0 8px rgba(37, 99, 235, 0.3);
        "></div>
      `;

      userMarker.current = new mapboxgl.Marker({ element: el })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map.current);
    }
  }, [userLocation, mapLoaded]);

  // Get user location on mount
  useEffect(() => {
    getUserLocation();
  }, []);

  // Render a marker for searched beaches that are not already covered by Supabase markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear previous search marker
    if (searchMarker.current) {
      searchMarker.current.remove();
      searchMarker.current = null;
    }

    if (!selectedBeach) return;

    const hasSupabaseMarker = Boolean(
      selectedBeach.supabaseId && beaches.some((beach) => beach.id === selectedBeach.supabaseId)
    );

    if (hasSupabaseMarker) return;

    const el = document.createElement('div');
    el.innerHTML = `
      <div style="
        width: 28px;
        height: 28px;
        background-color: #2563eb;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
      ">
        📍
      </div>
    `;

    searchMarker.current = new mapboxgl.Marker({ element: el })
      .setLngLat([selectedBeach.coordinates.lng, selectedBeach.coordinates.lat])
      .addTo(map.current);
  }, [selectedBeach, mapLoaded, beaches]);

  // Highlight up to 5 nearby Supabase beaches around the selected point
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

  }, [selectedBeach, mapLoaded, beaches]);

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-7.5rem)]">
        {/* Map Container */}
        <div className="relative flex-1">
          <div ref={mapContainer} className="absolute inset-0" />

          {/* Floating Search Bar */}
          <BeachSearchBar
            searchResults={searchResults}
            isSearching={isSearching}
            onSearch={searchBeaches}
            onSelectBeach={(beach: UnifiedBeach) => {
              setSelectedBeach(beach);
              map.current?.flyTo({
                center: [beach.coordinates.lng, beach.coordinates.lat],
                zoom: 15,
                duration: 1500,
              });
            }}
            onClear={clearResults}
          />

          {/* Emergency Button - More prominent */}
          <div className="absolute top-16 right-4 z-10">
            <EmergencyButton />
          </div>

          {/* Location button */}
          <Button
            variant="secondary"
            size="icon"
            className="absolute bottom-4 right-4 shadow-lg z-10 bg-white hover:bg-gray-50"
            onClick={getUserLocation}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Navigation className="w-5 h-5 text-primary" />
            )}
          </Button>

          {/* POI Toggle Button */}
          <Button
            variant={showPOIs ? "default" : "secondary"}
            size="icon"
            className={cn(
              "absolute bottom-4 right-16 shadow-lg z-10",
              showPOIs ? "bg-primary hover:bg-primary/90" : "bg-white hover:bg-gray-50"
            )}
            onClick={() => setShowPOIs(!showPOIs)}
            disabled={poisLoading}
          >
            {poisLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Store className={cn("w-5 h-5", showPOIs ? "text-white" : "text-primary")} />
            )}
          </Button>

          {/* POI Category Filter */}
          {showPOIs && (
            <Card className="absolute bottom-16 right-4 bg-white/95 backdrop-blur-md shadow-xl border-0 z-10 animate-in slide-in-from-bottom-2 duration-300">
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-foreground">
                    Pontos de Interesse
                  </p>
                  <Badge variant="secondary" className="text-[10px] h-5 px-2 bg-primary/10 text-primary">
                    {pois.length} locais
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POI_CATEGORIES.map((category) => {
                    const isSelected = selectedPOICategories.includes(category.type);
                    const count = pois.filter(p => p.type === category.type).length;
                    return (
                      <button
                        key={category.type}
                        onClick={() => {
                          setSelectedPOICategories(prev =>
                            prev.includes(category.type)
                              ? prev.filter(c => c !== category.type)
                              : [...prev, category.type]
                          );
                        }}
                        className={cn(
                          "flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs transition-all border",
                          isSelected
                            ? "border-transparent shadow-sm"
                            : "border-border/50 hover:border-border hover:bg-muted/30 text-muted-foreground"
                        )}
                        style={isSelected ? {
                          background: `${category.color}15`,
                          color: category.color,
                          fontWeight: 600,
                        } : {}}
                      >
                        <span className="text-sm">{category.emoji}</span>
                        <span>{category.label}</span>
                        {isSelected && count > 0 && (
                          <span className="ml-0.5 text-[10px] opacity-70">({count})</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/30">
                  <button
                    onClick={() => setSelectedPOICategories(POI_CATEGORIES.map(c => c.type))}
                    className="text-[10px] text-primary hover:underline font-medium"
                  >
                    Selecionar todos
                  </button>
                  <button
                    onClick={() => setSelectedPOICategories([])}
                    className="text-[10px] text-muted-foreground hover:text-foreground"
                  >
                    Limpar
                  </button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Legend - Ultra Compact */}
          <Card className="absolute top-4 left-4 bg-white/95 backdrop-blur-md shadow-lg border-0 z-10">
            <CardContent className="p-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" title="Própria para banho">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-green-400 to-green-500 flex items-center justify-center shadow-sm">
                    <span className="text-[10px]">🌊</span>
                  </div>
                  <span className="text-[10px] font-medium text-green-700">Própria</span>
                </div>
                <div className="flex items-center gap-1.5" title="Atenção">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-sm">
                    <span className="text-[10px]">🌊</span>
                  </div>
                  <span className="text-[10px] font-medium text-amber-700">Atenção</span>
                </div>
                <div className="flex items-center gap-1.5" title="Imprópria para banho">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-red-400 to-red-500 flex items-center justify-center shadow-sm">
                    <span className="text-[10px]">🌊</span>
                  </div>
                  <span className="text-[10px] font-medium text-red-700">Imprópria</span>
                </div>
                <div className="w-px h-4 bg-border/50" />
                <div className="flex items-center gap-1.5" title="Posto de salva-vidas">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center shadow-sm">
                    <span className="text-[10px]">🛟</span>
                  </div>
                  <span className="text-[10px] font-medium text-orange-700">Salva-vidas</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Beach Details Panel */}
        {selectedBeach ? (
          <BeachDetailsPanel
            beach={selectedBeach}
            distance={
              userLocation
                ? calculateDistance(
                    userLocation.lat,
                    userLocation.lng,
                    selectedBeach.coordinates.lat,
                    selectedBeach.coordinates.lng
                  )
                : undefined
            }
            likeCount={getLikeData(selectedBeach.supabaseId || selectedBeach.id).count}
            userLiked={getLikeData(selectedBeach.supabaseId || selectedBeach.id).userLiked}
            onToggleLike={toggleLike}
            onClose={handleCloseBeach}
            userLocation={userLocation}
            onGetDirections={handleGetDirections}
            onClearRoute={clearRoute}
            route={route}
            isLoadingRoute={isLoadingRoute}
          />
        ) : (
          <div className="bg-gradient-to-t from-card via-card to-card/95 border-t border-border/50 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-foreground">
                🏖️ Praias Próximas
              </h3>
              <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                {sortedBeaches.length} praias
              </span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x snap-mandatory">
              {sortedBeaches.slice(0, 5).map((beach, index) => (
                <div
                  key={beach.id}
                  className="shrink-0 w-36 snap-start"
                  onClick={() => {
                    // Convert Beach to UnifiedBeach
                    const unifiedBeach: UnifiedBeach = {
                      id: `supabase-${beach.id}`,
                      name: beach.name,
                      neighborhood: beach.neighborhood,
                      coordinates: beach.coordinates,
                      status: beach.status,
                      waveHeight: beach.waveHeight,
                      sharkRisk: beach.sharkRisk,
                      waterTemperature: beach.waterTemperature,
                      coliformLevel: beach.coliformLevel,
                      description: beach.description,
                      amenities: beach.amenities,
                      lastUpdate: beach.lastUpdate,
                      source: 'supabase',
                      supabaseId: beach.id,
                    };
                    setSelectedBeach(unifiedBeach);
                    map.current?.flyTo({
                      center: [beach.coordinates.lng, beach.coordinates.lat],
                      zoom: 14,
                      duration: 1000,
                    });
                  }}
                >
                  <Card className={cn(
                    "cursor-pointer transition-all hover:shadow-lg hover:-translate-y-1 border-0 overflow-hidden",
                    beach.status === 'safe' && "bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30",
                    beach.status === 'warning' && "bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/30 dark:to-amber-950/30",
                    beach.status === 'danger' && "bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30"
                  )}>
                    <div className={cn(
                      "h-1 w-full",
                      beach.status === 'safe' && "bg-gradient-to-r from-green-400 to-emerald-500",
                      beach.status === 'warning' && "bg-gradient-to-r from-yellow-400 to-amber-500",
                      beach.status === 'danger' && "bg-gradient-to-r from-red-400 to-rose-500"
                    )} />
                    <CardContent className="p-3">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          getStatusColor(beach.status)
                        )} />
                        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                          {beach.status === 'safe' ? 'Própria' : beach.status === 'warning' ? 'Atenção' : 'Imprópria'}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-foreground leading-tight line-clamp-2">
                        {beach.name.replace('Praia de ', '').replace('Praia do ', '').replace('Praia da ', '')}
                      </p>
                      {userLocation && (
                        <div className="flex items-center gap-1 mt-2">
                          <span className="text-xs">📍</span>
                          <span className="text-xs text-muted-foreground font-medium">
                            {calculateDistance(
                              userLocation.lat,
                              userLocation.lng,
                              beach.coordinates.lat,
                              beach.coordinates.lng
                            ).toFixed(1)} km
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default MapView;
