import { AppLayout } from '@/components/layout/AppLayout';
import { BeachStatusSummary } from '@/components/beach/BeachStatusSummary';
import { WeatherAlert } from '@/components/weather/WeatherAlert';
import { NewsCard } from '@/components/news/NewsCard';
import { BeachCard } from '@/components/beach/BeachCard';
import { useBeaches } from '@/hooks/useBeaches';
import { useBeachLikes } from '@/hooks/useBeachLikes';
import { useNews } from '@/hooks/useNews';
import { useNavigate } from 'react-router-dom';
import { Star, Loader2, AlertTriangle, Newspaper, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const Home = () => {
  const navigate = useNavigate();
  const { beaches } = useBeaches();
  const { likedBeachIds } = useBeachLikes();
  const { news, loading: newsLoading } = useNews();
  
  // Get user's liked beaches
  const favoriteBeaches = beaches.filter((b) => likedBeachIds.includes(b.id));

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        {/* Status Summary */}
        <BeachStatusSummary />

        {/* Weather Alert */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">
            Previsão do Tempo
          </h2>
          <WeatherAlert />
        </section>

        {/* Favorite Beaches */}
        {favoriteBeaches.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Star className="w-5 h-5 text-status-warning fill-status-warning" />
              <h2 className="text-lg font-semibold text-foreground">
                Suas Praias Favoritas
              </h2>
            </div>
            <div className="space-y-3">
              {favoriteBeaches.map((beach) => (
                <BeachCard
                  key={beach.id}
                  beach={beach}
                  isFavorite
                  compact
                  onClick={() => navigate(`/mapa?beach=${beach.id}`)}
                />
              ))}
            </div>
          </section>
        )}

        {/* News Section */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">
            Notícias e Alertas
          </h2>
          
          {newsLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : news.length > 0 ? (
            <div className="space-y-4">
              {/* Alerts Section - Show first */}
              {news.filter(n => n.category === 'alert').length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    <span className="text-sm font-semibold text-red-600">Alertas Importantes</span>
                    <Badge variant="destructive" className="text-[10px] h-5">
                      {news.filter(n => n.category === 'alert').length}
                    </Badge>
                  </div>
                  {news.filter(n => n.category === 'alert').slice(0, 2).map((item) => (
                    <Card key={item.id} className="border-red-200 bg-red-50/50 hover:bg-red-50 transition-colors cursor-pointer">
                      <CardContent className="p-3">
                        <div className="flex items-start gap-3">
                          <div className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-sm">
                            <AlertTriangle className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] text-red-500 font-medium uppercase tracking-wide">
                                {new Date(item.publishedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <h3 className="font-semibold text-red-900 text-sm leading-snug mb-1">
                              {item.title}
                            </h3>
                            <p className="text-xs text-red-700/80 line-clamp-2">
                              {item.summary}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-red-300 shrink-0 mt-3" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Other News */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <Newspaper className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">Últimas Notícias</span>
                </div>
                {news.filter(n => n.category !== 'alert').slice(0, 5).map((item) => (
                  <NewsCard key={item.id} news={item} />
                ))}
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">Nenhuma notícia disponível.</p>
          )}
        </section>
      </div>
    </AppLayout>
  );
};

export default Home;
