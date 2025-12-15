import { useState, useEffect, useCallback } from 'react';

// WMO Weather interpretation codes
const weatherCodeDescriptions: Record<number, { description: string; icon: 'sun' | 'cloud' | 'rain' | 'storm' | 'fog' }> = {
  0: { description: 'Céu limpo', icon: 'sun' },
  1: { description: 'Parcialmente limpo', icon: 'sun' },
  2: { description: 'Parcialmente nublado', icon: 'cloud' },
  3: { description: 'Nublado', icon: 'cloud' },
  45: { description: 'Neblina', icon: 'fog' },
  48: { description: 'Neblina densa', icon: 'fog' },
  51: { description: 'Chuvisco leve', icon: 'rain' },
  53: { description: 'Chuvisco', icon: 'rain' },
  55: { description: 'Chuvisco denso', icon: 'rain' },
  56: { description: 'Chuvisco gelado', icon: 'rain' },
  57: { description: 'Chuvisco gelado denso', icon: 'rain' },
  61: { description: 'Chuva leve', icon: 'rain' },
  63: { description: 'Chuva', icon: 'rain' },
  65: { description: 'Chuva forte', icon: 'rain' },
  66: { description: 'Chuva gelada', icon: 'rain' },
  67: { description: 'Chuva gelada forte', icon: 'rain' },
  71: { description: 'Neve leve', icon: 'cloud' },
  73: { description: 'Neve', icon: 'cloud' },
  75: { description: 'Neve forte', icon: 'cloud' },
  77: { description: 'Grãos de neve', icon: 'cloud' },
  80: { description: 'Pancadas leves', icon: 'rain' },
  81: { description: 'Pancadas', icon: 'rain' },
  82: { description: 'Pancadas fortes', icon: 'rain' },
  85: { description: 'Neve leve', icon: 'cloud' },
  86: { description: 'Neve forte', icon: 'cloud' },
  95: { description: 'Tempestade', icon: 'storm' },
  96: { description: 'Tempestade com granizo', icon: 'storm' },
  99: { description: 'Tempestade com granizo forte', icon: 'storm' },
};

export interface WeatherData {
  temperature: number;
  weatherCode: number;
  weatherDescription: string;
  weatherIcon: 'sun' | 'cloud' | 'rain' | 'storm' | 'fog';
  uvIndex: number;
  uvLabel: string;
  humidity?: number;
  windSpeed?: number;
}

export interface AirQualityData {
  aqi: number;
  aqiLabel: string;
  aqiColor: string;
  pm25: number;
  pm10: number;
  uvIndex?: number;
}

export interface WeatherResult {
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  isLoading: boolean;
  error: string | null;
}

const getUvLabel = (uvIndex: number): string => {
  if (uvIndex <= 2) return 'Baixo';
  if (uvIndex <= 5) return 'Moderado';
  if (uvIndex <= 7) return 'Alto';
  if (uvIndex <= 10) return 'Muito Alto';
  return 'Extremo';
};

const getAqiInfo = (aqi: number): { label: string; color: string } => {
  if (aqi <= 20) return { label: 'Boa', color: 'text-emerald-600 bg-emerald-50' };
  if (aqi <= 40) return { label: 'Razoável', color: 'text-yellow-600 bg-yellow-50' };
  if (aqi <= 60) return { label: 'Moderada', color: 'text-orange-500 bg-orange-50' };
  if (aqi <= 80) return { label: 'Ruim', color: 'text-red-500 bg-red-50' };
  if (aqi <= 100) return { label: 'Muito Ruim', color: 'text-red-700 bg-red-100' };
  return { label: 'Perigosa', color: 'text-purple-700 bg-purple-100' };
};

// Cache to avoid repeated API calls
const weatherCache = new Map<string, { data: WeatherData; timestamp: number }>();
const airQualityCache = new Map<string, { data: AirQualityData; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export const useWeather = (latitude?: number, longitude?: number): WeatherResult => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = useCallback(async (lat: number, lon: number) => {
    const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const cached = weatherCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }

    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', lat.toString());
    url.searchParams.set('longitude', lon.toString());
    url.searchParams.set('current', 'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m');
    url.searchParams.set('daily', 'uv_index_max');
    url.searchParams.set('timezone', 'America/Recife');
    url.searchParams.set('forecast_days', '1');

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      throw new Error('Failed to fetch weather data');
    }

    const data = await response.json();
    
    const weatherCode = data.current.weather_code;
    const weatherInfo = weatherCodeDescriptions[weatherCode] || { 
      description: 'Desconhecido', 
      icon: 'cloud' as const 
    };
    
    const uvIndex = data.daily?.uv_index_max?.[0] ?? 0;

    const weatherData: WeatherData = {
      temperature: Math.round(data.current.temperature_2m),
      weatherCode,
      weatherDescription: weatherInfo.description,
      weatherIcon: weatherInfo.icon,
      uvIndex: Math.round(uvIndex),
      uvLabel: getUvLabel(uvIndex),
      humidity: data.current.relative_humidity_2m,
      windSpeed: data.current.wind_speed_10m,
    };

    weatherCache.set(cacheKey, { data: weatherData, timestamp: Date.now() });
    return weatherData;
  }, []);

  const fetchAirQuality = useCallback(async (lat: number, lon: number) => {
    const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const cached = airQualityCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }

    const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
    url.searchParams.set('latitude', lat.toString());
    url.searchParams.set('longitude', lon.toString());
    url.searchParams.set('current', 'european_aqi,pm2_5,pm10,uv_index');
    url.searchParams.set('timezone', 'America/Recife');

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      throw new Error('Failed to fetch air quality data');
    }

    const data = await response.json();
    
    const aqi = data.current?.european_aqi ?? 0;
    const aqiInfo = getAqiInfo(aqi);

    const airQualityData: AirQualityData = {
      aqi: Math.round(aqi),
      aqiLabel: aqiInfo.label,
      aqiColor: aqiInfo.color,
      pm25: Math.round(data.current?.pm2_5 ?? 0),
      pm10: Math.round(data.current?.pm10 ?? 0),
      uvIndex: data.current?.uv_index,
    };

    airQualityCache.set(cacheKey, { data: airQualityData, timestamp: Date.now() });
    return airQualityData;
  }, []);

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) {
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const fetchData = async () => {
      try {
        const [weatherData, airQualityData] = await Promise.all([
          fetchWeather(latitude, longitude),
          fetchAirQuality(latitude, longitude),
        ]);

        if (!cancelled) {
          setWeather(weatherData);
          setAirQuality(airQualityData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, fetchWeather, fetchAirQuality]);

  return { weather, airQuality, isLoading, error };
};

// Batch weather fetching for multiple coordinates
export const fetchWeatherBatch = async (
  coordinates: Array<{ id: string; latitude: number; longitude: number }>
): Promise<Map<string, { weather: WeatherData; airQuality: AirQualityData }>> => {
  const results = new Map<string, { weather: WeatherData; airQuality: AirQualityData }>();
  
  // Deduplicate coordinates (round to 3 decimals to group nearby beaches)
  const uniqueCoords = new Map<string, { id: string; lat: number; lon: number }[]>();
  
  for (const coord of coordinates) {
    const key = `${coord.latitude.toFixed(3)},${coord.longitude.toFixed(3)}`;
    if (!uniqueCoords.has(key)) {
      uniqueCoords.set(key, []);
    }
    uniqueCoords.get(key)!.push({ 
      id: coord.id, 
      lat: coord.latitude, 
      lon: coord.longitude 
    });
  }

  // Fetch in batches to avoid rate limiting
  const entries = Array.from(uniqueCoords.entries());
  
  for (const [_, beachGroup] of entries) {
    const { lat, lon } = beachGroup[0];
    
    try {
      // Check cache first
      const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}`;
      const cachedWeather = weatherCache.get(cacheKey);
      const cachedAirQuality = airQualityCache.get(cacheKey);
      
      let weather: WeatherData;
      let airQuality: AirQualityData;
      
      if (cachedWeather && Date.now() - cachedWeather.timestamp < CACHE_TTL) {
        weather = cachedWeather.data;
      } else {
        const url = new URL('https://api.open-meteo.com/v1/forecast');
        url.searchParams.set('latitude', lat.toString());
        url.searchParams.set('longitude', lon.toString());
        url.searchParams.set('current', 'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m');
        url.searchParams.set('daily', 'uv_index_max');
        url.searchParams.set('timezone', 'America/Recife');
        url.searchParams.set('forecast_days', '1');

        const response = await fetch(url.toString());
        const data = await response.json();
        
        const weatherCode = data.current.weather_code;
        const weatherInfo = weatherCodeDescriptions[weatherCode] || { 
          description: 'Desconhecido', 
          icon: 'cloud' as const 
        };
        const uvIndex = data.daily?.uv_index_max?.[0] ?? 0;

        weather = {
          temperature: Math.round(data.current.temperature_2m),
          weatherCode,
          weatherDescription: weatherInfo.description,
          weatherIcon: weatherInfo.icon,
          uvIndex: Math.round(uvIndex),
          uvLabel: getUvLabel(uvIndex),
          humidity: data.current.relative_humidity_2m,
          windSpeed: data.current.wind_speed_10m,
        };
        
        weatherCache.set(cacheKey, { data: weather, timestamp: Date.now() });
      }
      
      if (cachedAirQuality && Date.now() - cachedAirQuality.timestamp < CACHE_TTL) {
        airQuality = cachedAirQuality.data;
      } else {
        const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
        aqUrl.searchParams.set('latitude', lat.toString());
        aqUrl.searchParams.set('longitude', lon.toString());
        aqUrl.searchParams.set('current', 'european_aqi,pm2_5,pm10,uv_index');
        aqUrl.searchParams.set('timezone', 'America/Recife');

        const aqResponse = await fetch(aqUrl.toString());
        const aqData = await aqResponse.json();
        
        const aqi = aqData.current?.european_aqi ?? 0;
        const aqiInfo = getAqiInfo(aqi);

        airQuality = {
          aqi: Math.round(aqi),
          aqiLabel: aqiInfo.label,
          aqiColor: aqiInfo.color,
          pm25: Math.round(aqData.current?.pm2_5 ?? 0),
          pm10: Math.round(aqData.current?.pm10 ?? 0),
          uvIndex: aqData.current?.uv_index,
        };
        
        airQualityCache.set(cacheKey, { data: airQuality, timestamp: Date.now() });
      }
      
      // Apply result to all beaches in this group
      for (const beach of beachGroup) {
        results.set(beach.id, { weather, airQuality });
      }
    } catch (err) {
      console.error('Failed to fetch weather for coordinates:', lat, lon, err);
    }
  }
  
  return results;
};
