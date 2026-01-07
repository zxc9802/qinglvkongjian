import { useEffect, useState } from 'react';
import { getImportantDates, createImportantDate, updateImportantDate, deleteImportantDate } from '@/db/api';
import { useSpace } from '@/contexts/SpaceContext';
import type { ImportantDate, CreateImportantDateInput } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Plus, Edit, Trash2, Heart } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function ImportantDates() {
  const [dates, setDates] = useState<ImportantDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<ImportantDate | null>(null);
  const [formData, setFormData] = useState<CreateImportantDateInput>({
    title: '',
    date: new Date().toISOString().split('T')[0],
    repeat_yearly: true,
    description: '',
  });
  const { currentSpaceOwnerId, isLoading: spaceLoading } = useSpace();
  const { toast } = useToast();

  const loadDates = async () => {
    try {
      setLoading(true);
      const data = await getImportantDates();
      setDates(data);
    } catch (error) {
      console.error('加载重要日期失败:', error);
      toast({
        title: '加载失败',
        description: '无法加载重要日期列表',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 等待SpaceContext初始化完成
    if (!spaceLoading && currentSpaceOwnerId) {
      loadDates();
    }
  }, [spaceLoading, currentSpaceOwnerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingDate) {
        await updateImportantDate(editingDate.id, formData);
        toast({
          title: '更新成功',
          description: '重要日期已更新',
        });
      } else {
        await createImportantDate(formData);
        toast({
          title: '添加成功',
          description: '重要日期已添加',
        });
      }

      setDialogOpen(false);
      resetForm();
      loadDates();
    } catch (error) {
      console.error('保存失败:', error);
      toast({
        title: '保存失败',
        description: error instanceof Error ? error.message : '保存重要日期时出现错误',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (date: ImportantDate) => {
    setEditingDate(date);
    setFormData({
      title: date.title,
      date: date.date,
      repeat_yearly: date.repeat_yearly,
      description: date.description || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个重要日期吗？')) return;

    try {
      await deleteImportantDate(id);
      toast({
        title: '删除成功',
        description: '重要日期已删除',
      });
      loadDates();
    } catch (error) {
      console.error('删除失败:', error);
      toast({
        title: '删除失败',
        description: error instanceof Error ? error.message : '删除重要日期时出现错误',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setEditingDate(null);
    setFormData({
      title: '',
      date: new Date().toISOString().split('T')[0],
      repeat_yearly: true,
      description: '',
    });
  };

  const getDaysUntil = (dateStr: string): number => {
    const targetDate = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);
    return differenceInDays(targetDate, today);
  };

  const getDateStatus = (dateStr: string, repeatYearly: boolean) => {
    const daysUntil = getDaysUntil(dateStr);
    
    if (daysUntil === 0) {
      return { text: '今天', color: 'text-primary' };
    } else if (daysUntil > 0) {
      return { text: `还有 ${daysUntil} 天`, color: 'text-foreground' };
    } else if (repeatYearly) {
      // 计算下一年的日期
      const targetDate = new Date(dateStr);
      const nextYear = new Date(targetDate);
      nextYear.setFullYear(new Date().getFullYear() + 1);
      const daysUntilNext = differenceInDays(nextYear, new Date());
      return { text: `还有 ${daysUntilNext} 天`, color: 'text-foreground' };
    } else {
      return { text: '已过去', color: 'text-muted-foreground' };
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl xl:text-4xl font-bold gradient-text mb-2">重要日期</h1>
            <p className="text-muted-foreground">记录值得纪念的特殊日子</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button size="lg" className="w-full xl:w-auto">
                <Plus className="w-5 h-5 mr-2" />
                添加日期
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingDate ? '编辑日期' : '添加日期'}</DialogTitle>
                <DialogDescription>记录一个重要的日子</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">名称 *</Label>
                  <Input
                    id="title"
                    placeholder="例如：恋爱纪念日"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">日期 *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="repeat">每年重复</Label>
                  <Switch
                    id="repeat"
                    checked={formData.repeat_yearly}
                    onCheckedChange={(checked) => setFormData({ ...formData, repeat_yearly: checked })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">描述</Label>
                  <Textarea
                    id="description"
                    placeholder="添加一些描述..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">
                    取消
                  </Button>
                  <Button type="submit" className="flex-1">
                    {editingDate ? '更新' : '添加'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
            <p className="mt-4 text-muted-foreground">加载中...</p>
          </div>
        ) : dates.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">还没有添加重要日期</p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              添加第一个日期
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {dates.map((date) => {
              const status = getDateStatus(date.date, date.repeat_yearly);
              return (
                <Card key={date.id} className="card-hover">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          <Heart className="w-5 h-5 text-primary" fill="currentColor" />
                          {date.title}
                        </CardTitle>
                        <CardDescription className="mt-2">
                          {format(new Date(date.date), 'yyyy年MM月dd日', { locale: zhCN })}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(date)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(date.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {(date.description || status) && (
                    <CardContent>
                      {date.description && (
                        <p className="text-sm text-muted-foreground mb-2">{date.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-medium ${status.color}`}>{status.text}</span>
                        {date.repeat_yearly && (
                          <span className="text-xs text-muted-foreground">每年重复</span>
                        )}
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
