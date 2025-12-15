import { useState, useCallback } from 'react';

export interface PointOfInterest {
  id: string;
  name: string;
  type: POIType;
  latitude: number;
  longitude: number;
  address?: string;
  tags?: Record<string, string>;
}

export type POIType = 
  | 'restaurant'
  | 'cafe'
  | 'bar'
  | 'ice_cream'
  | 'kiosk'
  | 'bicycle_rental'
  | 'bicycle_parking'
  | 'fast_food'
  | 'beach_bar';

export interface POICategory {
  type: POIType;
  label: string;
  emoji: string;
  color: string;
  query: string; // Overpass query filter
}

export const POI_CATEGORIES: POICategory[] = [
  {
    type: 'restaurant',
    label: 'Restaurantes',
    emoji: '🍽️',
    color: '#ef4444',
    query: 'node["amenity"="restaurant"]',
  },
  {
    type: 'kiosk',
    label: 'Quiosques',
    emoji: '🏖️',
    color: '#f59e0b',
    query: 'node["amenity"="cafe"]["outdoor_seating"="yes"];node["shop"="kiosk"];node["amenity"="bar"]["outdoor_seating"="yes"]',
  },
  {
    type: 'ice_cream',
    label: 'Sorveterias',
    emoji: '🍦',
    color: '#ec4899',
    query: 'node["amenity"="ice_cream"];node["cuisine"="ice_cream"];node["shop"="ice_cream"]',
  },
  {
    type: 'cafe',
    label: 'Cafés',
    emoji: '☕',
    color: '#8b5cf6',
    query: 'node["amenity"="cafe"]',
  },
  {
    type: 'bar',
    label: 'Bares',
    emoji: '🍺',
    color: '#06b6d4',
    query: 'node["amenity"="bar"]',
  },
  {
    type: 'fast_food',
    label: 'Fast Food',
    emoji: '🍔',
    color: '#f97316',
    query: 'node["amenity"="fast_food"]',
  },
  {
    type: 'bicycle_rental',
    label: 'Bicicletários',
    emoji: '🚲',
    color: '#22c55e',
    query: 'node["amenity"="bicycle_rental"];node["amenity"="bicycle_parking"]',
  },
];

const OVERPASS_API = 'https://overpass-api.de/api/interpreter';

// Cache to avoid repeated API calls
const poiCache = new Map<string, { data: PointOfInterest[]; timestamp: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

export const useNearbyPOIs = () => {
  const [pois, setPois] = useState<PointOfInterest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategories, setActiveCategories] = useState<POIType[]>([]);

  const fetchPOIs = useCallback(async (
    center: { lat: number; lng: number },
    radius: number = 1000, // meters
    categories: POIType[] = ['restaurant', 'kiosk', 'ice_cream', 'bicycle_rental']
  ): Promise<PointOfInterest[]> => {
    const cacheKey = `${center.lat.toFixed(3)},${center.lng.toFixed(3)}-${radius}-${categories.sort().join(',')}`;
    const cached = poiCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      setPois(cached.data);
      setActiveCategories(categories);
      return cached.data;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Build a simple, correct Overpass query
      const queryParts: string[] = [];
      
      categories.forEach(cat => {
        const category = POI_CATEGORIES.find(c => c.type === cat);
        if (category) {
          // Split the query string by semicolon and add each part
          category.query.split(';').forEach(part => {
            const trimmed = part.trim();
            if (trimmed) {
              queryParts.push(`${trimmed}(around:${radius},${center.lat},${center.lng});`);
            }
          });
        }
      });

      const query = `
[out:json][timeout:25];
(
  ${queryParts.join('\n  ')}
);
out body;
`;
      
      console.log('Overpass Query:', query);

      const response = await fetch(OVERPASS_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`,
      });

      console.log('Overpass Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Overpass Error:', errorText);
        throw new Error('Falha ao buscar pontos de interesse');
      }

      const data = await response.json();
      console.log('Overpass Data:', data);

      const results: PointOfInterest[] = data.elements
        .filter((el: any) => el.lat && el.lon)
        .map((el: any) => {
          // Determine POI type from tags
          let type: POIType = 'restaurant';
          const tags = el.tags || {};
          
          if (tags.amenity === 'bicycle_rental' || tags.amenity === 'bicycle_parking') {
            type = 'bicycle_rental';
          } else if (tags.amenity === 'ice_cream' || tags.cuisine === 'ice_cream' || tags.shop === 'ice_cream') {
            type = 'ice_cream';
          } else if (tags.shop === 'kiosk' || (tags.outdoor_seating === 'yes' && (tags.amenity === 'cafe' || tags.amenity === 'bar'))) {
            type = 'kiosk';
          } else if (tags.amenity === 'cafe') {
            type = 'cafe';
          } else if (tags.amenity === 'bar') {
            type = 'bar';
          } else if (tags.amenity === 'fast_food') {
            type = 'fast_food';
          } else if (tags.amenity === 'restaurant') {
            type = 'restaurant';
          }

          return {
            id: `osm-${el.id}`,
            name: tags.name || tags['name:pt'] || getCategoryLabel(type),
            type,
            latitude: el.lat,
            longitude: el.lon,
            address: tags['addr:street'] ? `${tags['addr:street']}, ${tags['addr:housenumber'] || ''}`.trim() : undefined,
            tags,
          };
        });

      poiCache.set(cacheKey, { data: results, timestamp: Date.now() });
      setPois(results);
      setActiveCategories(categories);
      return results;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearPOIs = useCallback(() => {
    setPois([]);
    setActiveCategories([]);
  }, []);

  const toggleCategory = useCallback((category: POIType) => {
    setActiveCategories(prev => 
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  }, []);

  return {
    pois,
    isLoading,
    error,
    activeCategories,
    fetchPOIs,
    clearPOIs,
    toggleCategory,
  };
};

// Helper functions
export const getCategoryLabel = (type: POIType): string => {
  return POI_CATEGORIES.find(c => c.type === type)?.label || 'Local';
};

export const getCategoryEmoji = (type: POIType): string => {
  return POI_CATEGORIES.find(c => c.type === type)?.emoji || '📍';
};

export const getCategoryColor = (type: POIType): string => {
  return POI_CATEGORIES.find(c => c.type === type)?.color || '#6b7280';
};

// Fetch POIs near a specific beach
export const fetchPOIsNearBeach = async (
  beachCoords: { lat: number; lng: number },
  radius: number = 500
): Promise<PointOfInterest[]> => {
  const cacheKey = `beach-${beachCoords.lat.toFixed(3)},${beachCoords.lng.toFixed(3)}-${radius}`;
  const cached = poiCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="restaurant"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["amenity"="cafe"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["amenity"="bar"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["amenity"="ice_cream"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["amenity"="fast_food"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["shop"="kiosk"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["amenity"="bicycle_rental"](around:${radius},${beachCoords.lat},${beachCoords.lng});
        node["amenity"="bicycle_parking"](around:${radius},${beachCoords.lat},${beachCoords.lng});
      );
      out body;
    `;

    const response = await fetch(OVERPASS_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (!response.ok) {
      throw new Error('Failed to fetch POIs');
    }

    const data = await response.json();

    const results: PointOfInterest[] = data.elements
      .filter((el: any) => el.lat && el.lon)
      .map((el: any) => {
        const tags = el.tags || {};
        let type: POIType = 'restaurant';
        
        if (tags.amenity === 'bicycle_rental' || tags.amenity === 'bicycle_parking') {
          type = 'bicycle_rental';
        } else if (tags.amenity === 'ice_cream' || tags.cuisine === 'ice_cream') {
          type = 'ice_cream';
        } else if (tags.shop === 'kiosk') {
          type = 'kiosk';
        } else if (tags.amenity === 'cafe') {
          type = 'cafe';
        } else if (tags.amenity === 'bar') {
          type = 'bar';
        } else if (tags.amenity === 'fast_food') {
          type = 'fast_food';
        }

        return {
          id: `osm-${el.id}`,
          name: tags.name || tags['name:pt'] || getCategoryLabel(type),
          type,
          latitude: el.lat,
          longitude: el.lon,
          address: tags['addr:street'],
          tags,
        };
      });

    poiCache.set(cacheKey, { data: results, timestamp: Date.now() });
    return results;
  } catch (err) {
    console.error('Error fetching POIs:', err);
    return [];
  }
};
