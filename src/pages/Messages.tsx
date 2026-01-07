import { useEffect, useState } from 'react';
import { getMessages, createMessage, markMessageAsRead, markAllMessagesAsRead, getUnreadMessageCount, updateMessageHidden } from '@/db/api';
import { useAuth } from '@/components/auth/AuthProvider';
import { useSpace } from '@/contexts/SpaceContext';
import type { MessageWithUsers } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { MessageCircle, Send, CheckCheck, Eye, EyeOff } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function Messages() {
  const [messages, setMessages] = useState<MessageWithUsers[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { profile } = useAuth();
  const { currentSpaceOwnerId, isLoading: spaceLoading } = useSpace();
  const { toast } = useToast();

  const loadMessages = async () => {
    try {
      setLoading(true);
      const data = await getMessages();
      setMessages(data);
      
      const count = await getUnreadMessageCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('加载留言失败:', error);
      toast({
        title: '加载失败',
        description: '无法加载留言列表',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 等待SpaceContext初始化完成
    if (!spaceLoading && currentSpaceOwnerId) {
      loadMessages();
    }
  }, [spaceLoading, currentSpaceOwnerId]);

  const handleSend = async () => {
    if (!newMessage.trim()) {
      toast({
        title: '请输入留言内容',
        variant: 'destructive',
      });
      return;
    }

    if (!currentSpaceOwnerId) {
      toast({
        title: '无法发送',
        description: '空间信息加载中，请稍后再试',
        variant: 'destructive',
      });
      return;
    }

    setSending(true);
    try {
      await createMessage({
        to_user_id: currentSpaceOwnerId,
        content: newMessage,
      });

      toast({
        title: '发送成功',
        description: '留言已发送 ❤️',
      });

      setNewMessage('');
      loadMessages();
    } catch (error) {
      console.error('发送留言失败:', error);
      toast({
        title: '发送失败',
        description: error instanceof Error ? error.message : '发送留言时出现错误',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleMarkAsRead = async (messageId: string) => {
    try {
      await markMessageAsRead(messageId);
      loadMessages();
    } catch (error) {
      console.error('标记已读失败:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllMessagesAsRead();
      toast({
        title: '已全部标记为已读',
      });
      loadMessages();
    } catch (error) {
      console.error('标记全部已读失败:', error);
      toast({
        title: '操作失败',
        variant: 'destructive',
      });
    }
  };

  const handleToggleHidden = async (messageId: string, currentHidden: boolean) => {
    try {
      await updateMessageHidden(messageId, !currentHidden);
      toast({
        title: currentHidden ? '已显示' : '已隐藏',
        description: currentHidden ? '留言已对其他成员显示' : '留言已对其他成员隐藏',
      });
      // 更新本地状态
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, is_hidden: !currentHidden } : m))
      );
    } catch (error) {
      console.error('更新隐藏状态失败:', error);
      toast({
        title: '操作失败',
        description: error instanceof Error ? error.message : '更新隐藏状态时出现错误',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl xl:text-4xl font-bold gradient-text mb-2">留言板</h1>
            <p className="text-muted-foreground">在这里分享你的心情和想法</p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" onClick={handleMarkAllAsRead}>
              <CheckCheck className="w-4 h-4 mr-2" />
              全部标记已读
            </Button>
          )}
        </div>

        {/* 发送留言 */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>发送留言</CardTitle>
            <CardDescription>留下你的想法和心情</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="写下你想说的话..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              rows={4}
            />
            <Button onClick={handleSend} disabled={sending || !newMessage.trim()} className="w-full">
              <Send className="w-4 h-4 mr-2" />
              {sending ? '发送中...' : '发送留言'}
            </Button>
          </CardContent>
        </Card>

        {/* 留言列表 */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">还没有留言</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isReceived = message.to_user_id === profile?.id;
              const isUnread = isReceived && !message.is_read;
              const isSentByMe = message.from_user_id === profile?.id;

              return (
                <Card
                  key={message.id}
                  className={`card-hover ${isUnread ? 'border-primary' : ''}`}
                  onClick={() => {
                    if (isUnread) {
                      handleMarkAsRead(message.id);
                    }
                  }}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">
                            {isReceived ? (
                              <>来自 {message.from_user?.nickname || message.from_user?.username}</>
                            ) : (
                              <>发送给 {message.to_user?.nickname || message.to_user?.username}</>
                            )}
                          </span>
                          {isUnread && <Badge variant="default">未读</Badge>}
                          {message.is_hidden && <Badge variant="secondary">已隐藏</Badge>}
                        </div>
                        <CardDescription>
                          {format(new Date(message.created_at), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                        </CardDescription>
                      </div>
                      {/* 隐藏按钮 - 只对自己发送的留言显示 */}
                      {isSentByMe && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleHidden(message.id, message.is_hidden);
                          }}
                          title={message.is_hidden ? '显示给其他成员' : '对其他成员隐藏'}
                        >
                          {message.is_hidden ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
