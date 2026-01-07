import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getSentInvitations,
  getReceivedInvitations,
  createInvitation,
  acceptInvitation,
  rejectInvitation,
  cancelInvitation,
  getSpaceMembers,
} from '@/db/api';
import { useSpace } from '@/contexts/SpaceContext';
import type { InvitationWithUsers, Profile } from '@/types/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { UserPlus, Check, X, Users, Send, Loader2, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function Invitations() {
  const navigate = useNavigate();
  const { loadSpaces } = useSpace();
  const [sentInvitations, setSentInvitations] = useState<InvitationWithUsers[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<InvitationWithUsers[]>([]);
  const [spaceMembers, setSpaceMembers] = useState<Profile[]>([]);
  const [inviteeUsername, setInviteeUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [sent, received, members] = await Promise.all([
        getSentInvitations(),
        getReceivedInvitations(),
        getSpaceMembers(),
      ]);
      setSentInvitations(sent);
      setReceivedInvitations(received);
      setSpaceMembers(members);
    } catch (error) {
      console.error('加载数据失败:', error);
      toast({
        title: '加载失败',
        description: error instanceof Error ? error.message : '加载数据时出现错误',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvitation = async () => {
    if (!inviteeUsername.trim()) {
      toast({
        title: '请输入用户名',
        description: '请输入要邀请的用户名',
        variant: 'destructive',
      });
      return;
    }

    setSending(true);
    try {
      await createInvitation(inviteeUsername.trim());
      toast({
        title: '邀请已发送',
        description: `已向 ${inviteeUsername} 发送邀请`,
      });
      setInviteeUsername('');
      loadData();
    } catch (error) {
      console.error('发送邀请失败:', error);
      toast({
        title: '发送失败',
        description: error instanceof Error ? error.message : '发送邀请时出现错误',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleAccept = async (invitationId: string) => {
    try {
      await acceptInvitation(invitationId);
      toast({
        title: '已接受邀请',
        description: '你已加入对方的空间，可以在顶部切换空间',
      });
      loadData();
      // 重新加载可用空间列表
      await loadSpaces();
    } catch (error) {
      console.error('接受邀请失败:', error);
      toast({
        title: '操作失败',
        description: error instanceof Error ? error.message : '接受邀请时出现错误',
        variant: 'destructive',
      });
    }
  };

  const handleReject = async (invitationId: string) => {
    try {
      await rejectInvitation(invitationId);
      toast({
        title: '已拒绝邀请',
        description: '邀请已拒绝',
      });
      loadData();
    } catch (error) {
      console.error('拒绝邀请失败:', error);
      toast({
        title: '操作失败',
        description: error instanceof Error ? error.message : '拒绝邀请时出现错误',
        variant: 'destructive',
      });
    }
  };

  const handleCancel = async (invitationId: string) => {
    try {
      await cancelInvitation(invitationId);
      toast({
        title: '已取消邀请',
        description: '邀请已取消',
      });
      loadData();
    } catch (error) {
      console.error('取消邀请失败:', error);
      toast({
        title: '操作失败',
        description: error instanceof Error ? error.message : '取消邀请时出现错误',
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">等待回应</Badge>;
      case 'accepted':
        return <Badge className="bg-green-500">已接受</Badge>;
      case 'rejected':
        return <Badge variant="destructive">已拒绝</Badge>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl xl:text-4xl font-bold gradient-text mb-8">空间管理</h1>

        {/* 发送邀请 */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              邀请新成员
            </CardTitle>
            <CardDescription>输入用户名邀请对方加入你的空间</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <div className="flex-1">
                <Label htmlFor="username" className="sr-only">
                  用户名
                </Label>
                <Input
                  id="username"
                  placeholder="输入用户名"
                  value={inviteeUsername}
                  onChange={(e) => setInviteeUsername(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleSendInvitation();
                    }
                  }}
                />
              </div>
              <Button onClick={handleSendInvitation} disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    发送中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    发送邀请
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 标签页 */}
        <Tabs defaultValue="members" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="members">
              空间成员 ({spaceMembers.length})
            </TabsTrigger>
            <TabsTrigger value="received">
              收到的邀请 ({receivedInvitations.filter((i) => i.status === 'pending').length})
            </TabsTrigger>
            <TabsTrigger value="sent">
              发出的邀请 ({sentInvitations.length})
            </TabsTrigger>
          </TabsList>

          {/* 空间成员 */}
          <TabsContent value="members">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  空间成员
                </CardTitle>
                <CardDescription>已加入你空间的成员</CardDescription>
              </CardHeader>
              <CardContent>
                {spaceMembers.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>还没有成员</p>
                    <p className="text-sm mt-2">发送邀请让其他人加入你的空间</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {spaceMembers.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30"
                      >
                        <Avatar>
                          <AvatarImage src={member.avatar_url || undefined} />
                          <AvatarFallback>
                            {member.nickname?.[0] || member.username[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">{member.nickname || member.username}</p>
                          <p className="text-sm text-muted-foreground">@{member.username}</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/member/${member.id}`)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          查看空间
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 收到的邀请 */}
          <TabsContent value="received">
            <Card>
              <CardHeader>
                <CardTitle>收到的邀请</CardTitle>
                <CardDescription>其他用户邀请你加入他们的空间</CardDescription>
              </CardHeader>
              <CardContent>
                {receivedInvitations.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <UserPlus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>暂无邀请</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {receivedInvitations.map((invitation) => (
                      <div
                        key={invitation.id}
                        className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30"
                      >
                        <Avatar>
                          <AvatarImage src={invitation.inviter?.avatar_url || undefined} />
                          <AvatarFallback>
                            {invitation.inviter?.nickname?.[0] ||
                              invitation.inviter?.username[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">
                            {invitation.inviter?.nickname || invitation.inviter?.username}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            @{invitation.inviter?.username}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(invitation.created_at), 'yyyy年MM月dd日 HH:mm', {
                              locale: zhCN,
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/member/${invitation.inviter_id}`)}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            查看空间
                          </Button>
                          {getStatusBadge(invitation.status)}
                          {invitation.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleAccept(invitation.id)}
                              >
                                <Check className="w-4 h-4 mr-1" />
                                接受
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReject(invitation.id)}
                              >
                                <X className="w-4 h-4 mr-1" />
                                拒绝
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 发出的邀请 */}
          <TabsContent value="sent">
            <Card>
              <CardHeader>
                <CardTitle>发出的邀请</CardTitle>
                <CardDescription>你发送给其他用户的邀请</CardDescription>
              </CardHeader>
              <CardContent>
                {sentInvitations.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Send className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>暂无邀请</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sentInvitations.map((invitation) => (
                      <div
                        key={invitation.id}
                        className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30"
                      >
                        <Avatar>
                          <AvatarImage src={invitation.invitee?.avatar_url || undefined} />
                          <AvatarFallback>
                            {invitation.invitee?.nickname?.[0] ||
                              invitation.invitee?.username[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">
                            {invitation.invitee?.nickname || invitation.invitee?.username}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            @{invitation.invitee?.username}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(invitation.created_at), 'yyyy年MM月dd日 HH:mm', {
                              locale: zhCN,
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(invitation.status)}
                          {invitation.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCancel(invitation.id)}
                            >
                              <X className="w-4 h-4 mr-1" />
                              取消
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
