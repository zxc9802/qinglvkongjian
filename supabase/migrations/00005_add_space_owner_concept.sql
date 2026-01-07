-- 为memories表添加space_owner_id字段（表示这条回忆属于哪个空间）
ALTER TABLE memories ADD COLUMN IF NOT EXISTS space_owner_id UUID REFERENCES profiles(id);

-- 为现有数据设置space_owner_id（默认为创建者的ID）
UPDATE memories SET space_owner_id = user_id WHERE space_owner_id IS NULL;

-- 设置space_owner_id为NOT NULL
ALTER TABLE memories ALTER COLUMN space_owner_id SET NOT NULL;

-- 为messages表添加space_owner_id字段
ALTER TABLE messages ADD COLUMN IF NOT EXISTS space_owner_id UUID REFERENCES profiles(id);

-- 为现有留言设置space_owner_id（默认为发送者的ID）
UPDATE messages SET space_owner_id = from_user_id WHERE space_owner_id IS NULL;

-- 设置space_owner_id为NOT NULL
ALTER TABLE messages ALTER COLUMN space_owner_id SET NOT NULL;

-- 为important_dates表添加space_owner_id字段
ALTER TABLE important_dates ADD COLUMN IF NOT EXISTS space_owner_id UUID REFERENCES profiles(id);

-- 为现有日期设置space_owner_id（默认为创建者的ID）
UPDATE important_dates SET space_owner_id = user_id WHERE space_owner_id IS NULL;

-- 设置space_owner_id为NOT NULL
ALTER TABLE important_dates ALTER COLUMN space_owner_id SET NOT NULL;

-- 创建函数：检查用户是否可以访问某个空间
CREATE OR REPLACE FUNCTION can_access_space(user_id UUID, owner_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  -- 用户可以访问自己的空间
  SELECT user_id = owner_id
  -- 或者用户被邀请并接受了邀请
  OR EXISTS (
    SELECT 1 FROM invitations
    WHERE inviter_id = owner_id
      AND invitee_id = user_id
      AND status = 'accepted'
  );
$$;

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_memories_space_owner ON memories(space_owner_id);
CREATE INDEX IF NOT EXISTS idx_messages_space_owner ON messages(space_owner_id);
CREATE INDEX IF NOT EXISTS idx_important_dates_space_owner ON important_dates(space_owner_id);
CREATE INDEX IF NOT EXISTS idx_invitations_lookup ON invitations(inviter_id, invitee_id, status);