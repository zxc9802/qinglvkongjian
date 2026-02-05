// 数据库类型定义

export type UserRole = 'user' | 'admin';
export type InvitationStatus = 'pending' | 'accepted' | 'rejected';

export interface Profile {
  id: string;
  username: string;
  nickname: string | null;
  avatar_url: string | null;
  role: UserRole;
  partner_id: string | null;
  hide_memories: boolean;
  hide_messages: boolean;
  has_access: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface Invitation {
  id: string;
  inviter_id: string;
  invitee_id: string;
  status: InvitationStatus;
  created_at: string;
  updated_at: string;
}

export interface Memory {
  id: string;
  user_id: string;
  space_owner_id: string;
  title: string | null;
  content: string | null;
  mood: string | null;
  images: string[] | null;
  audio_url: string | null;
  audio_text: string | null;
  tags: string[] | null;
  memory_date: string;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
}

export interface ImportantDate {
  id: string;
  user_id: string;
  space_owner_id: string;
  title: string;
  date: string;
  repeat_yearly: boolean;
  description: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  from_user_id: string;
  to_user_id: string | null;
  space_owner_id: string;
  content: string;
  is_read: boolean;
  is_hidden: boolean;
  parent_id: string | null;
  created_at: string;
}

export interface MemoryReply {
  id: string;
  memory_id: string;
  user_id: string;
  space_owner_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  parent_id?: string;
}

// 扩展类型（包含关联数据）
export interface MemoryWithUser extends Memory {
  user?: Profile;
}

export interface MemoryReplyWithUser extends MemoryReply {
  user?: Profile;
  replies?: MemoryReplyWithUser[];
}

export interface MessageWithUsers extends Message {
  from_user?: Profile;
  to_user?: Profile;
  replies?: MessageWithUsers[];
}

export interface InvitationWithUsers extends Invitation {
  inviter?: Profile;
  invitee?: Profile;
}

export interface AccessCode {
  id: string;
  code: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  used_count: number;
  max_uses: number | null;
}

export interface AccessCodeWithCreator extends AccessCode {
  creator?: Profile;
}

// 表单类型
export interface CreateMemoryInput {
  title?: string;
  content?: string;
  mood?: string;
  images?: string[];
  audio_url?: string;
  audio_text?: string;
  tags?: string[];
  memory_date: string;
}

export interface CreateImportantDateInput {
  title: string;
  date: string;
  repeat_yearly?: boolean;
  description?: string;
}

export interface CreateMessageInput {
  to_user_id: string;
  content: string;
  parent_id?: string;
}

export interface CreateMemoryReplyInput {
  memory_id: string;
  content: string;
  parent_id?: string;
}

export interface UpdateProfileInput {
  nickname?: string;
  avatar_url?: string;
  partner_id?: string;
  hide_memories?: boolean;
  hide_messages?: boolean;
}

export interface CreateInvitationInput {
  invitee_username: string;
}

export interface UpdateMemoryInput {
  title?: string;
  content?: string;
  mood?: string;
  images?: string[];
  audio_url?: string;
  audio_text?: string;
  tags?: string[];
  memory_date?: string;
  is_hidden?: boolean;
}

export interface UpdateMessageInput {
  is_hidden?: boolean;
}
