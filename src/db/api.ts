import { supabase } from './supabase';
import type {
  Profile,
  Memory,
  ImportantDate,
  Message,
  Invitation,
  MemoryWithUser,
  MessageWithUsers,
  InvitationWithUsers,
  CreateMemoryInput,
  CreateImportantDateInput,
  CreateMessageInput,
  CreateInvitationInput,
  UpdateProfileInput,
  UpdateMemoryInput,
  UpdateMessageInput,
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

// ==================== Invitation API ====================

// 创建邀请
export async function createInvitation(inviteeUsername: string): Promise<Invitation> {
  // 先查找被邀请人的ID
  const { data: inviteeProfile, error: findError } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', inviteeUsername)
    .maybeSingle();

  if (findError) {
    console.error('查找用户失败:', findError);
    throw new Error('查找用户失败');
  }

  if (!inviteeProfile) {
    throw new Error('用户不存在');
  }

  // 检查是否已经有邀请
  const { data: existingInvitation } = await supabase
    .from('invitations')
    .select('*')
    .eq('inviter_id', (await supabase.auth.getUser()).data.user!.id)
    .eq('invitee_id', inviteeProfile.id)
    .maybeSingle();

  if (existingInvitation) {
    if (existingInvitation.status === 'pending') {
      throw new Error('已经发送过邀请，请等待对方回应');
    } else if (existingInvitation.status === 'accepted') {
      throw new Error('对方已经在你的空间中');
    } else {
      // rejected，可以重新邀请
      const { data, error } = await supabase
        .from('invitations')
        .update({ status: 'pending', updated_at: new Date().toISOString() })
        .eq('id', existingInvitation.id)
        .select()
        .single();

      if (error) {
        console.error('更新邀请失败:', error);
        throw error;
      }

      return data;
    }
  }

  // 创建新邀请
  const userId = (await supabase.auth.getUser()).data.user!.id;
  
  const { data, error } = await supabase
    .from('invitations')
    .insert({
      inviter_id: userId,
      invitee_id: inviteeProfile.id,
    })
    .select()
    .single();

  if (error) {
    console.error('创建邀请失败:', error);
    throw error;
  }

  return data;
}

// 获取发出的邀请
export async function getSentInvitations(): Promise<InvitationWithUsers[]> {
  const userId = (await supabase.auth.getUser()).data.user!.id;
  
  const { data: invitations, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('inviter_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('获取发出的邀请失败:', error);
    throw error;
  }

  if (!invitations || invitations.length === 0) {
    return [];
  }

  // 获取所有被邀请人的ID
  const inviteeIds = invitations.map(inv => inv.invitee_id);

  // 查询被邀请人的信息
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, username, nickname, avatar_url')
    .in('id', inviteeIds);

  if (profilesError) {
    console.error('获取用户信息失败:', profilesError);
    throw profilesError;
  }

  // 组合数据
  return invitations.map(invitation => ({
    ...invitation,
    invitee: profiles?.find(p => p.id === invitation.invitee_id),
  })) as InvitationWithUsers[];
}

// 获取收到的邀请
export async function getReceivedInvitations(): Promise<InvitationWithUsers[]> {
  const userId = (await supabase.auth.getUser()).data.user!.id;
  
  const { data: invitations, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('invitee_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('获取收到的邀请失败:', error);
    throw error;
  }

  if (!invitations || invitations.length === 0) {
    return [];
  }

  // 获取所有邀请人的ID
  const inviterIds = invitations.map(inv => inv.inviter_id);

  // 查询邀请人的信息
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, username, nickname, avatar_url')
    .in('id', inviterIds);

  if (profilesError) {
    console.error('获取用户信息失败:', profilesError);
    throw profilesError;
  }

  // 组合数据
  return invitations.map(invitation => ({
    ...invitation,
    inviter: profiles?.find(p => p.id === invitation.inviter_id),
  })) as InvitationWithUsers[];
}

// 接受邀请
export async function acceptInvitation(invitationId: string): Promise<Invitation> {
  const { data, error } = await supabase
    .from('invitations')
    .update({ status: 'accepted', updated_at: new Date().toISOString() })
    .eq('id', invitationId)
    .select()
    .single();

  if (error) {
    console.error('接受邀请失败:', error);
    throw error;
  }

  return data;
}

// 拒绝邀请
export async function rejectInvitation(invitationId: string): Promise<Invitation> {
  const { data, error } = await supabase
    .from('invitations')
    .update({ status: 'rejected', updated_at: new Date().toISOString() })
    .eq('id', invitationId)
    .select()
    .single();

  if (error) {
    console.error('拒绝邀请失败:', error);
    throw error;
  }

  return data;
}

// 取消邀请
export async function cancelInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase
    .from('invitations')
    .delete()
    .eq('id', invitationId);

  if (error) {
    console.error('取消邀请失败:', error);
    throw error;
  }
}

// 获取空间成员列表
export async function getSpaceMembers(): Promise<Profile[]> {
  const userId = (await supabase.auth.getUser()).data.user!.id;

  // 获取所有已接受的邀请
  const { data: invitations, error } = await supabase
    .from('invitations')
    .select('inviter_id, invitee_id')
    .eq('status', 'accepted')
    .or(`inviter_id.eq.${userId},invitee_id.eq.${userId}`);

  if (error) {
    console.error('获取空间成员失败:', error);
    throw error;
  }

  if (!invitations || invitations.length === 0) {
    return [];
  }

  // 提取成员ID
  const memberIds = invitations.map(inv => 
    inv.inviter_id === userId ? inv.invitee_id : inv.inviter_id
  );

  // 获取成员信息
  const { data: members, error: membersError } = await supabase
    .from('profiles')
    .select('*')
    .in('id', memberIds);

  if (membersError) {
    console.error('获取成员信息失败:', membersError);
    throw membersError;
  }

  return members || [];
}

// 获取用户可以访问的所有空间
export async function getAccessibleSpaces(): Promise<Profile[]> {
  const userId = (await supabase.auth.getUser()).data.user!.id;

  // 获取当前用户的profile
  const { data: currentProfile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (profileError) {
    console.error('获取当前用户信息失败:', profileError);
    throw profileError;
  }

  // 获取所有已接受的邀请（作为被邀请人）
  const { data: acceptedInvitations, error: invitationsError } = await supabase
    .from('invitations')
    .select('inviter_id')
    .eq('invitee_id', userId)
    .eq('status', 'accepted');

  if (invitationsError) {
    console.error('获取已接受的邀请失败:', invitationsError);
    throw invitationsError;
  }

  const spaces: Profile[] = [currentProfile]; // 自己的空间

  if (acceptedInvitations && acceptedInvitations.length > 0) {
    // 获取邀请人的信息（这些是用户可以访问的其他空间）
    const inviterIds = acceptedInvitations.map(inv => inv.inviter_id);

    const { data: inviterProfiles, error: inviterError } = await supabase
      .from('profiles')
      .select('*')
      .in('id', inviterIds);

    if (inviterError) {
      console.error('获取空间所有者信息失败:', inviterError);
      throw inviterError;
    }

    if (inviterProfiles) {
      spaces.push(...inviterProfiles);
    }
  }

  return spaces;
}

// 更新回忆隐藏状态
export async function updateMemoryHidden(memoryId: string, isHidden: boolean): Promise<Memory> {
  const { data, error } = await supabase
    .from('memories')
    .update({ is_hidden: isHidden })
    .eq('id', memoryId)
    .select()
    .single();

  if (error) {
    console.error('更新回忆隐藏状态失败:', error);
    throw error;
  }

  return data;
}

// 更新留言隐藏状态
export async function updateMessageHidden(messageId: string, isHidden: boolean): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .update({ is_hidden: isHidden })
    .eq('id', messageId)
    .select()
    .single();

  if (error) {
    console.error('更新留言隐藏状态失败:', error);
    throw error;
  }

  return data;
}
