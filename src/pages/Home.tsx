import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMemories } from '@/db/api';
import type { MemoryWithUser } from '@/types/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, Calendar, Tag, Plus, Image as ImageIcon, Mic } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const moodEmojis: Record<string, string> = {
  happy: '😊',
  love: '❤️',
  sad: '😢',
  excited: '🎉',
  calm: '😌',
  romantic: '💕',
  sweet: '🍬',
};

export default function Home() {
  const [memories, setMemories] = useState<MemoryWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { toast } = useToast();

  const loadMemories = async (pageNum: number) => {
    try {
      setLoading(true);
      const data = await getMemories(pageNum, 20);
      
      if (pageNum === 1) {
        setMemories(data);
      } else {
        setMemories(prev => [...prev, ...data]);
      }
      
      setHasMore(data.length === 20);
    } catch (error) {
      console.error('加载回忆失败:', error);
      toast({
        title: '加载失败',
        description: '无法加载回忆列表',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemories(1);
  }, []);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadMemories(nextPage);
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* 头部 */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl xl:text-4xl font-bold gradient-text mb-2">我们的时光</h1>
            <p className="text-muted-foreground">珍藏每一个美好瞬间</p>
          </div>
          <Link to="/create">
            <Button size="lg" className="w-full xl:w-auto">
              <Plus className="w-5 h-5 mr-2" />
              创建回忆
            </Button>
          </Link>
        </div>

        {/* 时间轴 */}
        <div className="relative">
          {/* 时间轴线 */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-border hidden xl:block" />

          {loading && page === 1 ? (
            <div className="text-center py-12">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
              <p className="mt-4 text-muted-foreground">加载中...</p>
            </div>
          ) : memories.length === 0 ? (
            <div className="text-center py-12">
              <Heart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">还没有回忆记录</p>
              <Link to="/create">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  创建第一个回忆
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              {memories.map((memory) => (
                <div key={memory.id} className="relative">
                  {/* 时间轴节点 */}
                  <div className="absolute left-6 top-6 w-5 h-5 rounded-full bg-primary border-4 border-background hidden xl:block" />

                  <Card className="xl:ml-20 card-hover">
                    <CardContent className="p-6">
                      {/* 日期和心情 */}
                      <div className="flex flex-wrap items-center gap-3 mb-4">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Calendar className="w-4 h-4 mr-1" />
                          {format(new Date(memory.memory_date), 'yyyy年MM月dd日', { locale: zhCN })}
                        </div>
                        {memory.mood && (
                          <Badge variant="secondary" className="text-base">
                            {moodEmojis[memory.mood] || '😊'} {memory.mood}
                          </Badge>
                        )}
                        <div className="text-sm text-muted-foreground">
                          by {memory.user?.nickname || memory.user?.username}
                        </div>
                      </div>

                      {/* 标题 */}
                      {memory.title && (
                        <h3 className="text-xl font-semibold mb-3">{memory.title}</h3>
                      )}

                      {/* 内容 */}
                      {memory.content && (
                        <p className="text-foreground/90 mb-4 whitespace-pre-wrap">{memory.content}</p>
                      )}

                      {/* 图片网格 */}
                      {memory.images && memory.images.length > 0 && (
                        <div className={`grid gap-3 mb-4 ${
                          memory.images.length === 1 ? 'grid-cols-1' :
                          memory.images.length === 2 ? 'grid-cols-2' :
                          memory.images.length === 3 ? 'grid-cols-3' :
                          'grid-cols-2 xl:grid-cols-3'
                        }`}>
                          {memory.images.map((img, idx) => (
                            <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                              <img
                                src={img}
                                alt={`回忆图片 ${idx + 1}`}
                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 语音 */}
                      {memory.audio_url && (
                        <div className="bg-secondary/30 rounded-lg p-4 mb-4">
                          <div className="flex items-center gap-3 mb-2">
                            <Mic className="w-5 h-5 text-primary" />
                            <span className="font-medium">语音消息</span>
                          </div>
                          <audio controls className="w-full">
                            <source src={memory.audio_url} />
                            您的浏览器不支持音频播放
                          </audio>
                          {memory.audio_text && (
                            <p className="text-sm text-muted-foreground mt-2">"{memory.audio_text}"</p>
                          )}
                        </div>
                      )}

                      {/* 标签 */}
                      {memory.tags && memory.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag className="w-4 h-4 text-muted-foreground" />
                          {memory.tags.map((tag, idx) => (
                            <Badge key={idx} variant="outline">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          )}

          {/* 加载更多 */}
          {!loading && hasMore && memories.length > 0 && (
            <div className="text-center mt-8">
              <Button variant="outline" onClick={loadMore} disabled={loading}>
                {loading ? '加载中...' : '加载更多'}
              </Button>
            </div>
          )}

          {!loading && !hasMore && memories.length > 0 && (
            <div className="text-center mt-8 text-muted-foreground">
              <Heart className="w-6 h-6 mx-auto mb-2" />
              <p>已经到底啦</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
