import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/auth/AuthProvider';
import { getAccessCodes, createAccessCode, updateAccessCode, deleteAccessCode } from '@/db/api';
import type { AccessCode } from '@/types/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { ArrowLeft, Plus, Copy, Trash2, Power, PowerOff, Loader2, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function AdminPanel() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();

  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [customCode, setCustomCode] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteCodeId, setDeleteCodeId] = useState<string | null>(null);

  useEffect(() => {
    // 检查是否是管理员
    if (profile && !profile.is_admin) {
      toast({
        title: '无权访问',
        description: '只有管理员可以访问此页面',
        variant: 'destructive',
      });
      navigate('/');
      return;
    }

    if (profile?.is_admin) {
      loadCodes();
    }
  }, [profile, navigate, toast]);

  const loadCodes = async () => {
    try {
      setLoading(true);
      const data = await getAccessCodes();
      setCodes(data);
    } catch (error) {
      console.error('加载密码锁列表失败:', error);
      toast({
        title: '加载失败',
        description: '无法加载密码锁列表',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCode = async () => {
    try {
      setCreating(true);
      const options: { code?: string; maxUses?: number } = {};
      
      if (customCode.trim()) {
        options.code = customCode.trim();
      }
      
      if (maxUses.trim() && !isNaN(Number(maxUses))) {
        options.maxUses = Number(maxUses);
      }

      const newCode = await createAccessCode(options);
      
      if (newCode) {
        toast({
          title: '创建成功',
          description: `密码锁：${newCode.code}`,
        });
        setCreateDialogOpen(false);
        setCustomCode('');
        setMaxUses('');
        loadCodes();
      }
    } catch (error) {
      console.error('创建密码锁失败:', error);
      toast({
        title: '创建失败',
        description: error instanceof Error ? error.message : '创建密码锁时出现错误',
        variant: 'destructive',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (code: AccessCode) => {
    try {
      await updateAccessCode(code.id, { is_active: !code.is_active });
      toast({
        title: code.is_active ? '已禁用' : '已启用',
        description: `密码锁 ${code.code} 已${code.is_active ? '禁用' : '启用'}`,
      });
      loadCodes();
    } catch (error) {
      console.error('更新密码锁失败:', error);
      toast({
        title: '操作失败',
        description: '更新密码锁状态时出现错误',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteCode = async () => {
    if (!deleteCodeId) return;

    try {
      await deleteAccessCode(deleteCodeId);
      toast({
        title: '删除成功',
        description: '密码锁已删除',
      });
      setDeleteDialogOpen(false);
      setDeleteCodeId(null);
      loadCodes();
    } catch (error) {
      console.error('删除密码锁失败:', error);
      toast({
        title: '删除失败',
        description: '删除密码锁时出现错误',
        variant: 'destructive',
      });
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: '已复制',
      description: `密码锁 ${code} 已复制到剪贴板`,
    });
  };

  if (!profile?.is_admin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* 头部 */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate('/')}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Shield className="w-8 h-8 text-primary" />
                管理员后台
              </h1>
              <p className="text-muted-foreground mt-1">密码锁管理</p>
            </div>
          </div>
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            生成密码锁
          </Button>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>总密码锁数</CardDescription>
              <CardTitle className="text-3xl">{codes.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>活跃密码锁</CardDescription>
              <CardTitle className="text-3xl text-green-600">
                {codes.filter((c) => c.is_active).length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>总使用次数</CardDescription>
              <CardTitle className="text-3xl text-blue-600">
                {codes.reduce((sum, c) => sum + c.used_count, 0)}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* 密码锁列表 */}
        <Card>
          <CardHeader>
            <CardTitle>密码锁列表</CardTitle>
            <CardDescription>管理所有密码锁</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                <p className="mt-4 text-muted-foreground">加载中...</p>
              </div>
            ) : codes.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">还没有密码锁</p>
                <Button onClick={() => setCreateDialogOpen(true)} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  生成第一个密码锁
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>密码锁</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>使用次数</TableHead>
                      <TableHead>最大使用次数</TableHead>
                      <TableHead>创建时间</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {codes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell className="font-mono font-bold text-lg">
                          {code.code}
                        </TableCell>
                        <TableCell>
                          {code.is_active ? (
                            <Badge variant="default" className="bg-green-600">
                              <Power className="w-3 h-3 mr-1" />
                              活跃
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <PowerOff className="w-3 h-3 mr-1" />
                              禁用
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{code.used_count}</TableCell>
                        <TableCell>{code.max_uses || '无限制'}</TableCell>
                        <TableCell>
                          {format(new Date(code.created_at), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCopyCode(code.code)}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleActive(code)}
                            >
                              {code.is_active ? (
                                <PowerOff className="w-4 h-4" />
                              ) : (
                                <Power className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setDeleteCodeId(code.id);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 创建密码锁对话框 */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>生成密码锁</DialogTitle>
              <DialogDescription>
                可以自定义密码锁或留空自动生成
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">自定义密码锁（可选）</label>
                <Input
                  placeholder="留空自动生成8位密码锁"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                  maxLength={20}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">最大使用次数（可选）</label>
                <Input
                  type="number"
                  placeholder="留空表示无限制"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  min="1"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="ghost"
                onClick={() => {
                  setCreateDialogOpen(false);
                  setCustomCode('');
                  setMaxUses('');
                }}
              >
                取消
              </Button>
              <Button onClick={handleCreateCode} disabled={creating}>
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    生成中...
                  </>
                ) : (
                  '生成密码锁'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除确认对话框 */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确认删除</AlertDialogTitle>
              <AlertDialogDescription>
                确定要删除这个密码锁吗？此操作无法撤销。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteCode}>删除</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
