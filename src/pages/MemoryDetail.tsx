import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMemoryById, getMemoryReplies, createMemoryReply, deleteMemoryReply, deleteMemory } from '@/db/api';
import { useAuth } from '@/components/auth/AuthProvider';
import type { MemoryWithUser, MemoryReplyWithUser } from '@/types/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Calendar, Tag, Heart, Mic, Edit, Trash2, Send, MessageCircle, Reply } from 'lucide-react';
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

export default function MemoryDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();

  const [memory, setMemory] = useState<MemoryWithUser | null>(null);
  const [replies, setReplies] = useState<MemoryReplyWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteReplyId, setDeleteReplyId] = useState<string | null>(null);
  const [deleteMemoryDialogOpen, setDeleteMemoryDialogOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [nestedReplyContent, setNestedReplyContent] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id) {
      loadMemoryAndReplies();
    }
  }, [id]);

  const loadMemoryAndReplies = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const [memoryData, repliesData] = await Promise.all([
        getMemoryById(id),
        getMemoryReplies(id),
      ]);

      setMemory(memoryData);
      setReplies(repliesData);
    } catch (error) {
      console.error('加载回忆详情失败:', error);
      toast({
        title: '加载失败',
        description: '无法加载回忆详情',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReply = async () => {
    if (!replyContent.trim() || !id) {
      toast({
        title: '提示',
        description: '请输入回复内容',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSubmitting(true);
      await createMemoryReply({
        memory_id: id,
        content: replyContent.trim(),
      });

      toast({
        title: '成功',
        description: '回复发送成功',
      });

      setReplyContent('');
      await loadMemoryAndReplies();
    } catch (error) {
      console.error('发送回复失败:', error);
      toast({
        title: '发送失败',
        description: '无法发送回复',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitNestedReply = async (parentId: string) => {
    const content = nestedReplyContent[parentId]?.trim();
    if (!content || !id) {
      toast({
        title: '提示',
        description: '请输入回复内容',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSubmitting(true);
      await createMemoryReply({
        memory_id: id,
        content,
        parent_id: parentId,
      });

      toast({
        title: '成功',
        description: '回复发送成功',
      });

      setNestedReplyContent((prev) => ({ ...prev, [parentId]: '' }));
      setReplyingTo(null);
      await loadMemoryAndReplies();
    } catch (error) {
      console.error('发送回复失败:', error);
      toast({
        title: '发送失败',
        description: '无法发送回复',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReply = async () => {
    if (!deleteReplyId) return;

    try {
      await deleteMemoryReply(deleteReplyId);
      toast({
        title: '成功',
        description: '回复已删除',
      });
      setDeleteDialogOpen(false);
      setDeleteReplyId(null);
      await loadMemoryAndReplies();
    } catch (error) {
      console.error('删除回复失败:', error);
      toast({
        title: '删除失败',
        description: '无法删除回复',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteMemory = async () => {
    if (!id) return;

    try {
      await deleteMemory(id);
      toast({
        title: '成功',
        description: '回忆已删除',
      });
      navigate('/');
    } catch (error) {
      console.error('删除回忆失败:', error);
      toast({
        title: '删除失败',
        description: '无法删除回忆',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="text-center py-12">
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  if (!memory) {
    return (
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="text-center py-12">
          <p className="text-muted-foreground">回忆不存在</p>
          <Button onClick={() => navigate('/')} className="mt-4">
            返回首页
          </Button>
        </div>
      </div>
    );
  }

  const isOwner = memory.user_id === profile?.id;

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      {/* 返回按钮 */}
      <Button
        variant="ghost"
        onClick={() => navigate('/')}
        className="mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        返回
      </Button>

      {/* 回忆内容 */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-2xl mb-2">{memory.title || '无标题'}</CardTitle>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={memory.user?.avatar_url || undefined} />
                    <AvatarFallback>{memory.user?.nickname?.[0] || '?'}</AvatarFallback>
                  </Avatar>
                  <span>{memory.user?.nickname || '未知用户'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(memory.memory_date), 'yyyy年MM月dd日', { locale: zhCN })}</span>
                </div>
              </div>
            </div>
            {isOwner && (
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate(`/edit/${memory.id}`)}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteMemoryDialogOpen(true)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 心情 */}
          {memory.mood && (
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-primary" />
              <span className="text-2xl">{moodEmojis[memory.mood]}</span>
              <span className="text-sm text-muted-foreground">心情</span>
            </div>
          )}

          {/* 内容 */}
          {memory.content && (
            <p className="whitespace-pre-wrap text-base leading-relaxed">{memory.content}</p>
          )}

          {/* 图片 */}
          {memory.images && memory.images.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {memory.images.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`回忆图片 ${index + 1}`}
                  className="w-full h-48 object-cover rounded-lg"
                />
              ))}
            </div>
          )}

          {/* 语音 */}
          {memory.audio_url && (
            <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
              <Mic className="w-4 h-4 text-primary" />
              <audio controls src={memory.audio_url} className="flex-1">
                您的浏览器不支持音频播放
              </audio>
            </div>
          )}

          {/* 语音文字 */}
          {memory.audio_text && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">语音转文字：</p>
              <p className="text-sm">{memory.audio_text}</p>
            </div>
          )}

          {/* 标签 */}
          {memory.tags && memory.tags.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <Tag className="w-4 h-4 text-muted-foreground" />
              {memory.tags.map((tag, index) => (
                <Badge key={index} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 回复区域 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            回复 ({replies.reduce((count, reply) => count + 1 + (reply.replies?.length || 0), 0)})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 回复列表 */}
          {replies.length > 0 ? (
            <div className="space-y-4">
              {replies.map((reply) => {
                const isReplyOwner = reply.user_id === profile?.id;
                const isReplying = replyingTo === reply.id;
                
                return (
                  <div key={reply.id} className="space-y-3">
                    {/* 主回复 */}
                    <div className="flex gap-3 p-4 bg-muted rounded-lg">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={reply.user?.avatar_url || undefined} />
                        <AvatarFallback>{reply.user?.nickname?.[0] || '?'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{reply.user?.nickname || reply.user?.username || '未知用户'}</span>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(reply.created_at), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                            </span>
                          </div>
                          {isReplyOwner && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setDeleteReplyId(reply.id);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{reply.content}</p>
                        
                        {/* 回复按钮 */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setReplyingTo(isReplying ? null : reply.id)}
                        >
                          <Reply className="w-3 h-3 mr-1" />
                          回复 {reply.replies && reply.replies.length > 0 && `(${reply.replies.length})`}
                        </Button>
                      </div>
                    </div>

                    {/* 嵌套回复列表 */}
                    {reply.replies && reply.replies.length > 0 && (
                      <div className="ml-8 space-y-2 pl-4 border-l-2 border-muted">
                        {reply.replies.map((nestedReply) => {
                          const isNestedReplyOwner = nestedReply.user_id === profile?.id;
                          
                          return (
                            <div key={nestedReply.id} className="flex gap-2 p-3 bg-muted/50 rounded-lg">
                              <Avatar className="w-6 h-6">
                                <AvatarImage src={nestedReply.user?.avatar_url || undefined} />
                                <AvatarFallback className="text-xs">
                                  {nestedReply.user?.nickname?.[0] || nestedReply.user?.username?.[0] || '?'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium">
                                      {nestedReply.user?.nickname || nestedReply.user?.username || '未知用户'}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {format(new Date(nestedReply.created_at), 'MM-dd HH:mm', { locale: zhCN })}
                                    </span>
                                  </div>
                                  {isNestedReplyOwner && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setDeleteReplyId(nestedReply.id);
                                        setDeleteDialogOpen(true);
                                      }}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  )}
                                </div>
                                <p className="text-xs whitespace-pre-wrap">{nestedReply.content}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 嵌套回复输入框 */}
                    {isReplying && (
                      <div className="ml-8 space-y-2 pl-4 border-l-2 border-primary">
                        <Textarea
                          placeholder="写下你的回复..."
                          value={nestedReplyContent[reply.id] || ''}
                          onChange={(e) =>
                            setNestedReplyContent((prev) => ({ ...prev, [reply.id]: e.target.value }))
                          }
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSubmitNestedReply(reply.id)}
                            disabled={submitting || !nestedReplyContent[reply.id]?.trim()}
                          >
                            <Send className="w-3 h-3 mr-1" />
                            发送回复
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setReplyingTo(null);
                              setNestedReplyContent((prev) => ({ ...prev, [reply.id]: '' }));
                            }}
                          >
                            取消
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">暂无回复</p>
          )}

          {/* 主回复输入框 */}
          <div className="space-y-2">
            <Textarea
              placeholder="写下你的回复..."
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              rows={3}
            />
            <div className="flex justify-end">
              <Button
                onClick={handleSubmitReply}
                disabled={submitting || !replyContent.trim()}
              >
                <Send className="w-4 h-4 mr-2" />
                发送回复
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 删除回复确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条回复吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteReply}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 删除回忆确认对话框 */}
      <AlertDialog open={deleteMemoryDialogOpen} onOpenChange={setDeleteMemoryDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条回忆吗？此操作无法撤销，所有回复也将被删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMemory}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
