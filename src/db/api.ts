import { supabase } from './supabase';
import type {
  Profile,
  Memory,
  MemoryReply,
  ImportantDate,
  Message,
  Invitation,
  AccessCode,
  MemoryWithUser,
  MemoryReplyWithUser,
  MessageWithUsers,
  InvitationWithUsers,
  CreateMemoryInput,
  CreateMemoryReplyInput,
  CreateImportantDateInput,
  CreateMessageInput,
  CreateInvitationInput,
  UpdateProfileInput,
  UpdateMemoryInput,
  UpdateMessageInput,
} from '@/types/types';

// 获取当前空间的owner_id（从localStorage）
async function getCurrentSpaceOwnerId(): Promise<string> {
  const spaceOwnerId = localStorage.getItem('currentSpaceOwnerId');
  if (spaceOwnerId) {
    return spaceOwnerId;
  }
  
  // 如果localStorage中没有，使用当前用户的ID
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('用户未登录');
  }
  
  // 保存到localStorage
  localStorage.setItem('currentSpaceOwnerId', user.id);
  return user.id;
}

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
  const spaceOwnerId = await getCurrentSpaceOwnerId();

  const { data, error } = await supabase
    .from('memories')
    .select(`
      *,
      user:profiles!memories_user_id_fkey(*)
    `)
    .eq('space_owner_id', spaceOwnerId)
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
      user:profiles!memories_user_id_fkey(*)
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

  const spaceOwnerId = await getCurrentSpaceOwnerId();

  const { data, error } = await supabase
    .from('memories')
    .insert({
      user_id: user.id,
      space_owner_id: spaceOwnerId,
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
      user:profiles!memories_user_id_fkey(*)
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
  const spaceOwnerId = await getCurrentSpaceOwnerId();
  
  const { data, error } = await supabase
    .from('important_dates')
    .select('*')
    .eq('space_owner_id', spaceOwnerId)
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

  const spaceOwnerId = await getCurrentSpaceOwnerId();

  const { data, error } = await supabase
    .from('important_dates')
    .insert({
      user_id: user.id,
      space_owner_id: spaceOwnerId,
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
  const spaceOwnerId = await getCurrentSpaceOwnerId();

  // 获取所有留言（包括主留言和回复）
  const { data: allMessages, error } = await supabase
    .from('messages')
    .select(`
      *,
      from_user:profiles!messages_from_user_id_fkey(*),
      to_user:profiles!messages_to_user_id_fkey(*)
    `)
    .eq('space_owner_id', spaceOwnerId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('获取留言列表失败:', error);
    return [];
  }

  if (!Array.isArray(allMessages)) return [];

  // 分离主留言和回复
  const mainMessages = allMessages.filter(msg => !msg.parent_id);
  const replies = allMessages.filter(msg => msg.parent_id);

  // 为每个主留言添加回复
  const messagesWithReplies = mainMessages.map(msg => ({
    ...msg,
    replies: replies
      .filter(reply => reply.parent_id === msg.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  }));

  // 应用分页
  return messagesWithReplies.slice(from, to + 1);
}

export async function getUnreadMessageCount(): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const spaceOwnerId = await getCurrentSpaceOwnerId();

  const { count, error } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('space_owner_id', spaceOwnerId)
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

  const spaceOwnerId = await getCurrentSpaceOwnerId();

  const { data, error } = await supabase
    .from('messages')
    .insert({
      from_user_id: user.id,
      space_owner_id: spaceOwnerId,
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

// ==================== Memory Reply API ====================

export async function getMemoryReplies(memoryId: string): Promise<MemoryReplyWithUser[]> {
  // 获取所有回复（包括主回复和嵌套回复）
  const { data: allReplies, error } = await supabase
    .from('memory_replies')
    .select(`
      *,
      user:profiles!memory_replies_user_id_fkey(*)
    `)
    .eq('memory_id', memoryId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('获取回复列表失败:', error);
    return [];
  }

  if (!Array.isArray(allReplies)) return [];

  // 分离主回复和嵌套回复
  const mainReplies = allReplies.filter(reply => !reply.parent_id);
  const nestedReplies = allReplies.filter(reply => reply.parent_id);

  // 为每个主回复添加嵌套回复
  const repliesWithNested = mainReplies.map(reply => ({
    ...reply,
    replies: nestedReplies
      .filter(nested => nested.parent_id === reply.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  }));

  return repliesWithNested;
}

export async function createMemoryReply(input: CreateMemoryReplyInput): Promise<MemoryReply | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const spaceOwnerId = await getCurrentSpaceOwnerId();

  const { data, error } = await supabase
    .from('memory_replies')
    .insert({
      memory_id: input.memory_id,
      user_id: user.id,
      space_owner_id: spaceOwnerId,
      content: input.content,
    })
    .select()
    .single();

  if (error) {
    console.error('创建回复失败:', error);
    throw error;
  }

  return data;
}

export async function updateMemoryReply(id: string, content: string): Promise<MemoryReply | null> {
  const { data, error } = await supabase
    .from('memory_replies')
    .update({ content })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('更新回复失败:', error);
    throw error;
  }

  return data;
}

export async function deleteMemoryReply(id: string): Promise<void> {
  const { error } = await supabase
    .from('memory_replies')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('删除回复失败:', error);
    throw error;
  }
}

// ==================== Access Code API ====================

export async function verifyAccessCode(code: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_access_code', {
    input_code: code.toUpperCase().trim(),
  });

  if (error) {
    console.error('验证密码锁失败:', error);
    throw error;
  }

  return data === true;
}

export async function getAccessCodes(): Promise<AccessCode[]> {
  const { data, error } = await supabase
    .from('access_codes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('获取密码锁列表失败:', error);
    return [];
  }

  return Array.isArray(data) ? data : [];
}

export async function createAccessCode(options?: {
  code?: string;
  expiresAt?: string;
  maxUses?: number;
}): Promise<AccessCode | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // 如果没有提供code，生成随机code
  let finalCode: string;
  if (options?.code) {
    finalCode = options.code;
  } else {
    const { data: generatedCode } = await supabase.rpc('generate_access_code');
    if (!generatedCode) {
      throw new Error('生成密码锁失败');
    }
    finalCode = generatedCode;
  }

  const { data, error } = await supabase
    .from('access_codes')
    .insert({
      code: finalCode.toUpperCase().trim(),
      created_by: user.id,
      expires_at: options?.expiresAt || null,
      max_uses: options?.maxUses || null,
    })
    .select()
    .single();

  if (error) {
    console.error('创建密码锁失败:', error);
    throw error;
  }

  return data;
}

export async function updateAccessCode(
  id: string,
  updates: { is_active?: boolean; expires_at?: string | null; max_uses?: number | null }
): Promise<void> {
  const { error } = await supabase
    .from('access_codes')
    .update(updates)
    .eq('id', id);

  if (error) {
    console.error('更新密码锁失败:', error);
    throw error;
  }
}

export async function deleteAccessCode(id: string): Promise<void> {
  const { error } = await supabase
    .from('access_codes')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('删除密码锁失败:', error);
    throw error;
  }
}
