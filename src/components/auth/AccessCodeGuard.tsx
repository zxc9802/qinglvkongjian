import { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { verifyAccessCode } from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Lock, Loader2 } from 'lucide-react';

interface AccessCodeGuardProps {
  children: React.ReactNode;
}

export default function AccessCodeGuard({ children }: AccessCodeGuardProps) {
  const { profile, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // 等待认证加载完成
    if (!authLoading) {
      setChecking(false);
    }
  }, [authLoading]);

  const handleVerify = async () => {
    if (!code.trim()) {
      toast({
        title: '请输入密码锁',
        variant: 'destructive',
      });
      return;
    }

    try {
      setVerifying(true);
      const isValid = await verifyAccessCode(code);

      if (isValid) {
        toast({
          title: '验证成功',
          description: '欢迎使用甜蜜时光 ❤️',
        });
        // 刷新页面以更新profile
        window.location.reload();
      } else {
        toast({
          title: '密码锁错误',
          description: '请输入正确的密码锁',
          variant: 'destructive',
        });
        setCode('');
      }
    } catch (error) {
      console.error('验证密码锁失败:', error);
      toast({
        title: '验证失败',
        description: '验证密码锁时出现错误',
        variant: 'destructive',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleVerify();
    }
  };

  // 正在检查认证状态
  if (checking || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-pink-50 to-purple-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  // 未登录或管理员或已验证密码锁 - 显示内容
  if (!profile || profile.is_admin || profile.has_access) {
    return <>{children}</>;
  }

  // 需要验证密码锁
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-pink-50 to-purple-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">需要密码锁</CardTitle>
          <CardDescription>
            请输入密码锁以访问甜蜜时光
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Input
              type="text"
              placeholder="请输入密码锁"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyPress={handleKeyPress}
              disabled={verifying}
              className="text-center text-lg tracking-wider"
              maxLength={20}
            />
            <p className="text-xs text-muted-foreground text-center">
              密码锁不区分大小写
            </p>
          </div>
          <Button
            onClick={handleVerify}
            disabled={verifying || !code.trim()}
            className="w-full"
          >
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                验证中...
              </>
            ) : (
              '验证密码锁'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
