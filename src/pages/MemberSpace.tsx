import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/auth/AuthProvider';
import { supabase } from '@/db/supabase';
import type { Profile, Memory } from '@/types/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Heart, Calendar, Image as ImageIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function MemberSpace() {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();
  const { profile: currentUser } = useAuth();
  const [member, setMember] = useState<Profile | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (memberId) {
      loadMemberData();
    }
  }, [memberId]);

  const loadMemberData = async () => {
    if (!memberId) return;

    try {
      setLoading(true);

      // 获取成员信息
      const { data: memberData, error: memberError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', memberId)
        .single();

      if (memberError) throw memberError;
      setMember(memberData);

      // 获取成员的回忆（排除隐藏的）
      const { data: memoriesData, error: memoriesError } = await supabase
        .from('memories')
        .select('*')
        .eq('user_id', memberId)
        .eq('is_hidden', false)
        .order('date', { ascending: false });

      if (memoriesError) throw memoriesError;
      setMemories(memoriesData || []);
    } catch (error) {
      console.error('加载成员数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">未找到该成员</p>
            <Button onClick={() => navigate('/invitations')} className="mt-4">
              返回空间管理
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isOwnSpace = currentUser?.id === memberId;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 返回按钮 */}
      <Button
        variant="ghost"
        onClick={() => navigate('/invitations')}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        返回空间管理
      </Button>

      {/* 成员信息卡片 */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="w-20 h-20">
              <AvatarImage src={member.avatar_url || undefined} />
              <AvatarFallback className="text-2xl">
                {member.nickname?.[0] || member.username?.[0] || '?'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <CardTitle className="text-2xl mb-2">
                {isOwnSpace ? '我的空间' : `${member.nickname || member.username}的空间`}
              </CardTitle>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="secondary">
                  {member.role === 'admin' ? '管理员' : '成员'}
                </Badge>
                {member.partner_id && (
                  <Badge variant="outline">
                    <Heart className="w-3 h-3 mr-1" fill="currentColor" />
                    已绑定伴侣
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* 回忆列表 */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {isOwnSpace ? '我的回忆' : 'TA的回忆'}
          </h2>
          <Badge variant="secondary">
            {memories.length} 条回忆
          </Badge>
        </div>

        {memories.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                {isOwnSpace ? '还没有创建回忆' : 'TA还没有公开的回忆'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {memories.map((memory) => (
              <Card key={memory.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-2">{memory.title}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(memory.memory_date), 'yyyy年MM月dd日', { locale: zhCN })}
                        </div>
                        {memory.mood && (
                          <Badge variant="outline">{memory.mood}</Badge>
                        )}
                        {memory.tags && memory.tags.length > 0 && (
                          <div className="flex gap-1">
                            {memory.tags.map((tag, index) => (
                              <Badge key={index} variant="secondary">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {memory.content && (
                    <p className="text-foreground/80 mb-4 whitespace-pre-wrap">
                      {memory.content}
                    </p>
                  )}
                  {memory.images && memory.images.length > 0 && (
                    <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                      {memory.images.map((image, index) => (
                        <div
                          key={index}
                          className="relative aspect-square rounded-lg overflow-hidden bg-muted group cursor-pointer"
                        >
                          <img
                            src={image}
                            alt={`回忆图片 ${index + 1}`}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <ImageIcon className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {memory.audio_url && (
                    <div className="mt-4 p-4 bg-accent rounded-lg">
                      <audio controls className="w-full">
                        <source src={memory.audio_url} type="audio/webm" />
                        您的浏览器不支持音频播放
                      </audio>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
