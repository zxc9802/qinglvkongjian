-- 创建邀请状态枚举
CREATE TYPE invitation_status AS ENUM ('pending', 'accepted', 'rejected');

-- 创建邀请表
CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status invitation_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(inviter_id, invitee_id)
);

-- 为 profiles 表添加隐私设置字段
ALTER TABLE profiles ADD COLUMN hide_memories BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN hide_messages BOOLEAN NOT NULL DEFAULT false;

-- 为 memories 表添加隐藏字段
ALTER TABLE memories ADD COLUMN is_hidden BOOLEAN NOT NULL DEFAULT false;

-- 为 messages 表添加隐藏字段
ALTER TABLE messages ADD COLUMN is_hidden BOOLEAN NOT NULL DEFAULT false;

-- 创建索引
CREATE INDEX idx_invitations_inviter ON invitations(inviter_id);
CREATE INDEX idx_invitations_invitee ON invitations(invitee_id);
CREATE INDEX idx_invitations_status ON invitations(status);

-- 启用 RLS
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- 邀请表的 RLS 策略
-- 用户可以查看自己发出的和收到的邀请
CREATE POLICY "Users can view their own invitations"
  ON invitations FOR SELECT
  USING (auth.uid() = inviter_id OR auth.uid() = invitee_id);

-- 用户可以创建邀请
CREATE POLICY "Users can create invitations"
  ON invitations FOR INSERT
  WITH CHECK (auth.uid() = inviter_id);

-- 用户可以更新自己收到的邀请（接受/拒绝）
CREATE POLICY "Users can update received invitations"
  ON invitations FOR UPDATE
  USING (auth.uid() = invitee_id);

-- 用户可以删除自己发出的邀请
CREATE POLICY "Users can delete sent invitations"
  ON invitations FOR DELETE
  USING (auth.uid() = inviter_id);

-- 创建函数：获取用户的空间成员（已接受邀请的用户）
CREATE OR REPLACE FUNCTION get_space_members(user_id UUID)
RETURNS TABLE(member_id UUID) AS $$
BEGIN
  RETURN QUERY
  SELECT invitee_id FROM invitations 
  WHERE inviter_id = user_id AND status = 'accepted'
  UNION
  SELECT inviter_id FROM invitations 
  WHERE invitee_id = user_id AND status = 'accepted';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 更新 memories 表的查询策略
DROP POLICY IF EXISTS "Users can view own and partner memories" ON memories;
CREATE POLICY "Users can view accessible memories"
  ON memories FOR SELECT
  USING (
    user_id = auth.uid() 
    OR (
      user_id IN (SELECT member_id FROM get_space_members(auth.uid()))
      AND is_hidden = false
      AND (SELECT hide_memories FROM profiles WHERE id = user_id) = false
    )
  );

-- 更新 messages 表的查询策略
DROP POLICY IF EXISTS "Users can view messages with partner" ON messages;
CREATE POLICY "Users can view accessible messages"
  ON messages FOR SELECT
  USING (
    (from_user_id = auth.uid() OR to_user_id = auth.uid())
    AND is_hidden = false
    AND (SELECT hide_messages FROM profiles WHERE id = from_user_id) = false
  );

-- 更新 messages 表的插入策略
DROP POLICY IF EXISTS "Users can send messages to partner" ON messages;
CREATE POLICY "Users can send messages to space members"
  ON messages FOR INSERT
  WITH CHECK (
    from_user_id = auth.uid()
    AND to_user_id IN (SELECT member_id FROM get_space_members(auth.uid()))
  );

-- 用户可以更新自己的回忆
CREATE POLICY "Users can update own memories"
  ON memories FOR UPDATE
  USING (user_id = auth.uid());

-- 用户可以更新自己发送的消息
CREATE POLICY "Users can update own messages"
  ON messages FOR UPDATE
  USING (from_user_id = auth.uid());