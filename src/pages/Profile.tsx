import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { updateProfile, getAllProfiles, uploadImage } from '@/db/api';
import type { Profile as ProfileType } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { User, Heart, Upload, Loader2, Eye, EyeOff } from 'lucide-react';

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [nickname, setNickname] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [hideMemories, setHideMemories] = useState(false);
  const [hideMessages, setHideMessages] = useState(false);
  const [allProfiles, setAllProfiles] = useState<ProfileType[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (profile) {
      setNickname(profile.nickname || '');
      setAvatarUrl(profile.avatar_url || '');
      setPartnerId(profile.partner_id || '');
      setHideMemories(profile.hide_memories || false);
      setHideMessages(profile.hide_messages || false);
    }
  }, [profile]);

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      const profiles = await getAllProfiles();
      setAllProfiles(profiles.filter((p) => p.id !== profile?.id));
    } catch (error) {
      console.error('加载用户列表失败:', error);
    }
  };

  const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          const maxSize = 400;
          if (width > height && width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          } else if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name.replace(/\.\w+$/, '.webp'), {
                  type: 'image/webp',
                });
                resolve(compressedFile);
              } else {
                reject(new Error('压缩失败'));
              }
            },
            'image/webp',
            0.8
          );
        };
      };
      reader.onerror = reject;
    });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      let fileToUpload = file;
      if (file.size > 1024 * 1024) {
        toast({
          title: '图片过大',
          description: '正在自动压缩...',
        });
        fileToUpload = await compressImage(file);
      }

      const url = await uploadImage(fileToUpload);
      setAvatarUrl(url);
      toast({
        title: '上传成功',
        description: '头像已更新',
      });
    } catch (error) {
      console.error('上传头像失败:', error);
      toast({
        title: '上传失败',
        description: error instanceof Error ? error.message : '上传头像时出现错误',
        variant: 'destructive',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setIsUpdating(true);
    try {
      await updateProfile({
        nickname: nickname || undefined,
        avatar_url: avatarUrl || undefined,
        partner_id: partnerId || undefined,
        hide_memories: hideMemories,
        hide_messages: hideMessages,
      });

      await refreshProfile();

      toast({
        title: '更新成功',
        description: '个人信息已更新',
      });
    } catch (error) {
      console.error('更新失败:', error);
      toast({
        title: '更新失败',
        description: error instanceof Error ? error.message : '更新个人信息时出现错误',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (!profile) {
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
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl xl:text-4xl font-bold gradient-text mb-8">个人中心</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>管理你的个人资料</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 头像 */}
              <div className="flex flex-col items-center gap-4">
                <Avatar className="w-24 h-24">
                  <AvatarImage src={avatarUrl} />
                  <AvatarFallback>
                    <User className="w-12 h-12" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    id="avatar-upload"
                    disabled={uploadingAvatar}
                  />
                  <Label htmlFor="avatar-upload">
                    <Button type="button" variant="outline" disabled={uploadingAvatar} asChild>
                      <span>
                        {uploadingAvatar ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4 mr-2" />
                        )}
                        上传头像
                      </span>
                    </Button>
                  </Label>
                </div>
              </div>

              {/* 用户名 */}
              <div className="space-y-2">
                <Label>用户名</Label>
                <Input value={profile.username} disabled />
                <p className="text-sm text-muted-foreground">用户名不可修改</p>
              </div>

              {/* 昵称 */}
              <div className="space-y-2">
                <Label htmlFor="nickname">昵称</Label>
                <Input
                  id="nickname"
                  placeholder="设置一个昵称"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                />
              </div>

              {/* 角色 */}
              <div className="space-y-2">
                <Label>角色</Label>
                <Input value={profile.role === 'admin' ? '管理员' : '用户'} disabled />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary" fill="currentColor" />
                伴侣设置
              </CardTitle>
              <CardDescription>绑定你的伴侣，共享回忆空间</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="partner">选择伴侣</Label>
                <Select value={partnerId} onValueChange={setPartnerId}>
                  <SelectTrigger id="partner">
                    <SelectValue placeholder="选择一个用户" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">不绑定</SelectItem>
                    {allProfiles.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nickname || p.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  绑定后，你们可以查看彼此的回忆和留言
                </p>
              </div>

              {profile.partner_id && (
                <div className="bg-secondary/30 rounded-lg p-4">
                  <p className="text-sm font-medium mb-1">当前伴侣</p>
                  <p className="text-sm text-muted-foreground">
                    {allProfiles.find((p) => p.id === profile.partner_id)?.nickname ||
                      allProfiles.find((p) => p.id === profile.partner_id)?.username ||
                      '未知用户'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                隐私设置
              </CardTitle>
              <CardDescription>控制其他空间成员能看到的内容</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="hide-memories" className="text-base">
                    隐藏我的回忆
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    开启后，空间成员将无法看到你创建的回忆
                  </p>
                </div>
                <Switch
                  id="hide-memories"
                  checked={hideMemories}
                  onCheckedChange={setHideMemories}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="hide-messages" className="text-base">
                    隐藏我的留言
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    开启后，空间成员将无法看到你发送的留言
                  </p>
                </div>
                <Switch
                  id="hide-messages"
                  checked={hideMessages}
                  onCheckedChange={setHideMessages}
                />
              </div>

              <div className="bg-secondary/30 rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  💡 提示：隐私设置只影响其他空间成员，你自己始终可以看到所有内容
                </p>
              </div>
            </CardContent>
          </Card>

          <Button type="submit" disabled={isUpdating} className="w-full">
            {isUpdating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                更新中...
              </>
            ) : (
              '保存更改'
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
