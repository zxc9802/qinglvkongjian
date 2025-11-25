import { supabase } from './supabase';
import type {
  Profile,
  Memory,
  ImportantDate,
  Message,
  MemoryWithUser,
  MessageWithUsers,
  CreateMemoryInput,
  CreateImportantDateInput,
  CreateMessageInput,
  UpdateProfileInput,
} from '@/types/types';

// ==================== Profile API ====================

export async function getCurrentUser(): Promise<Profile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('获取当前用户失败:', error);
    return null;
  }

  return data;
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('获取用户信息失败:', error);
    return null;
  }

  return data;
}

export async function updateProfile(updates: UpdateProfileInput): Promise<Profile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
    .select()
    .maybeSingle();

  if (error) {
    console.error('更新用户信息失败:', error);
    throw error;
  }

  return data;
}

export async function getAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('获取所有用户失败:', error);
    return [];
  }

  return Array.isArray(data) ? data : [];
}

export async function updateUserRole(userId: string, role: 'user' | 'admin'): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId);

  if (error) {
    console.error('更新用户角色失败:', error);
    throw error;
  }
}

// ==================== Memory API ====================

export async function getMemories(page = 1, pageSize = 20): Promise<MemoryWithUser[]> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await supabase
    .from('memories')
    .select(`
      *,
      user:profiles(*)
    `)
    .order('memory_date', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    console.error('获取回忆列表失败:', error);
    return [];
  }

  return Array.isArray(data) ? data : [];
}

export async function getMemoryById(id: string): Promise<MemoryWithUser | null> {
  const { data, error } = await supabase
    .from('memories')
    .select(`
      *,
      user:profiles(*)
    `)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('获取回忆详情失败:', error);
    return null;
  }

  return data;
}

export async function createMemory(input: CreateMemoryInput): Promise<Memory | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('memories')
    .insert({
      user_id: user.id,
      ...input,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('创建回忆失败:', error);
    throw error;
  }

  return data;
}

export async function updateMemory(id: string, updates: Partial<CreateMemoryInput>): Promise<Memory | null> {
  const { data, error } = await supabase
    .from('memories')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    console.error('更新回忆失败:', error);
    throw error;
  }

  return data;
}

export async function deleteMemory(id: string): Promise<void> {
  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('删除回忆失败:', error);
    throw error;
  }
}

export async function searchMemories(query: string): Promise<MemoryWithUser[]> {
  const { data, error } = await supabase
    .from('memories')
    .select(`
      *,
      user:profiles(*)
    `)
    .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
    .order('memory_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('搜索回忆失败:', error);
    return [];
  }

  return Array.isArray(data) ? data : [];
}

// ==================== Important Date API ====================

export async function getImportantDates(): Promise<ImportantDate[]> {
  const { data, error } = await supabase
    .from('important_dates')
    .select('*')
    .order('date', { ascending: true });

  if (error) {
    console.error('获取重要日期失败:', error);
    return [];
  }

  return Array.isArray(data) ? data : [];
}

export async function createImportantDate(input: CreateImportantDateInput): Promise<ImportantDate | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('important_dates')
    .insert({
      user_id: user.id,
      ...input,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('创建重要日期失败:', error);
    throw error;
  }

  return data;
}

export async function updateImportantDate(id: string, updates: Partial<CreateImportantDateInput>): Promise<ImportantDate | null> {
  const { data, error } = await supabase
    .from('important_dates')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    console.error('更新重要日期失败:', error);
    throw error;
  }

  return data;
}

export async function deleteImportantDate(id: string): Promise<void> {
  const { error } = await supabase
    .from('important_dates')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('删除重要日期失败:', error);
    throw error;
  }
}

// ==================== Message API ====================

export async function getMessages(page = 1, pageSize = 50): Promise<MessageWithUsers[]> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      from_user:profiles!messages_from_user_id_fkey(*),
      to_user:profiles!messages_to_user_id_fkey(*)
    `)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    console.error('获取留言列表失败:', error);
    return [];
  }

  return Array.isArray(data) ? data : [];
}

export async function getUnreadMessageCount(): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count, error } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('to_user_id', user.id)
    .eq('is_read', false);

  if (error) {
    console.error('获取未读留言数失败:', error);
    return 0;
  }

  return count || 0;
}

export async function createMessage(input: CreateMessageInput): Promise<Message | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('messages')
    .insert({
      from_user_id: user.id,
      ...input,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('发送留言失败:', error);
    throw error;
  }

  return data;
}

export async function markMessageAsRead(id: string): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('id', id);

  if (error) {
    console.error('标记留言已读失败:', error);
    throw error;
  }
}

export async function markAllMessagesAsRead(): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('to_user_id', user.id)
    .eq('is_read', false);

  if (error) {
    console.error('标记所有留言已读失败:', error);
    throw error;
  }
}

// ==================== Storage API ====================

export async function uploadImage(file: File): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('未登录');

  // 生成唯一文件名
  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/${Date.now()}.${fileExt}`;

  const { data, error } = await supabase.storage
    .from('app-7spbvzhhmz29_images')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error('上传图片失败:', error);
    throw error;
  }

  const { data: { publicUrl } } = supabase.storage
    .from('app-7spbvzhhmz29_images')
    .getPublicUrl(data.path);

  return publicUrl;
}

export async function uploadAudio(file: File): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('未登录');

  // 生成唯一文件名
  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/${Date.now()}.${fileExt}`;

  const { data, error } = await supabase.storage
    .from('app-7spbvzhhmz29_audio')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error('上传语音失败:', error);
    throw error;
  }

  const { data: { publicUrl } } = supabase.storage
    .from('app-7spbvzhhmz29_audio')
    .getPublicUrl(data.path);

  return publicUrl;
}

export async function deleteFile(bucketName: string, filePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(bucketName)
    .remove([filePath]);

  if (error) {
    console.error('删除文件失败:', error);
    throw error;
  }
}
