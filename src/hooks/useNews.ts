import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  category: 'alert' | 'news' | 'weather';
  imageUrl?: string;
  publishedAt: string;
}

interface DbNews {
  id: string;
  title: string;
  summary: string;
  category: string;
  image_url: string | null;
  published_at: string;
}

// Fallback news data when database is empty
const FALLBACK_NEWS: NewsItem[] = [
  {
    id: 'alert-1',
    title: '⚠️ Alerta de Tubarão - Praia de Boa Viagem',
    summary: 'A Prefeitura do Recife reforça o alerta sobre a presença de tubarões na região. Evite banho de mar nas áreas sem proteção de recifes, especialmente durante o amanhecer, entardecer e à noite.',
    category: 'alert',
    publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-2',
    title: '🚫 Praia de Brasília Teimosa imprópria para banho',
    summary: 'A CPRH identificou níveis elevados de coliformes fecais. Recomenda-se evitar o banho até nova avaliação da qualidade da água.',
    category: 'alert',
    publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'weather-1',
    title: '☀️ Índice UV muito alto - use protetor solar',
    summary: 'O índice ultravioleta está em nível muito alto (11) hoje em Recife. Evite exposição ao sol entre 10h e 16h e use protetor FPS 50+.',
    category: 'weather',
    publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'weather-2',
    title: '🌧️ Previsão de chuvas para o fim de semana',
    summary: 'O APAC prevê pancadas de chuva isoladas para o litoral pernambucano. Recomenda-se atenção às condições do mar.',
    category: 'weather',
    publishedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'news-1',
    title: '🛟 Novo posto de salva-vidas em Piedade',
    summary: 'A Prefeitura de Jaboatão dos Guararapes inaugurou novo posto de salva-vidas na Praia de Piedade, aumentando a segurança dos banhistas.',
    category: 'news',
    publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'news-2',
    title: '🏖️ Monitoramento 24h nas praias de Recife',
    summary: 'As principais praias da capital contarão com monitoramento ampliado no verão, incluindo drones e câmeras de segurança.',
    category: 'news',
    publishedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'news-3',
    title: '🚴 Bike PE: novas estações na orla',
    summary: '5 novas estações do sistema de bicicletas compartilhadas foram instaladas ao longo da Av. Boa Viagem.',
    category: 'news',
    publishedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'news-4',
    title: '🐢 Temporada de desova de tartarugas',
    summary: 'O Projeto Tamar alerta banhistas para não perturbar ninhos nas praias. Caso encontre uma tartaruga, entre em contato.',
    category: 'news',
    publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'news-5',
    title: '♿ Praias acessíveis para PCDs',
    summary: 'Esteiras de acesso e cadeiras anfíbias estarão disponíveis em Boa Viagem e Pina durante toda a temporada de verão.',
    category: 'news',
    publishedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const mapDbNewsToNews = (dbNews: DbNews): NewsItem => ({
  id: dbNews.id,
  title: dbNews.title,
  summary: dbNews.summary,
  category: dbNews.category as NewsItem['category'],
  imageUrl: dbNews.image_url || undefined,
  publishedAt: dbNews.published_at,
});

export const useNews = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const { data, error } = await supabase
          .from('news')
          .select('*')
          .order('published_at', { ascending: false });

        if (error) throw error;

        const newsData = (data as DbNews[]).map(mapDbNewsToNews);
        
        // Use fallback if database is empty
        if (newsData.length === 0) {
          setNews(FALLBACK_NEWS);
        } else {
          setNews(newsData);
        }
      } catch (err) {
        console.error('Error fetching news:', err);
        // Use fallback data on error
        setNews(FALLBACK_NEWS);
        setError('Erro ao carregar notícias');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('news-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'news',
        },
        (payload) => {
          console.log('News updated:', payload);
          
          if (payload.eventType === 'INSERT') {
            const newItem = mapDbNewsToNews(payload.new as DbNews);
            setNews((prev) => [newItem, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            const updatedItem = mapDbNewsToNews(payload.new as DbNews);
            setNews((prev) =>
              prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
            );
          } else if (payload.eventType === 'DELETE') {
            setNews((prev) => prev.filter((item) => item.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { news, loading, error };
};
