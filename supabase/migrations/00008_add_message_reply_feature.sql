
-- 添加回复功能字段
ALTER TABLE messages ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES messages(id) ON DELETE CASCADE;

-- 创建索引提高查询性能
CREATE INDEX IF NOT EXISTS idx_messages_parent_id ON messages(parent_id);

-- 修改messages表，to_user_id改为可空（因为不再需要指定接收人）
ALTER TABLE messages ALTER COLUMN to_user_id DROP NOT NULL;

-- 更新RLS策略：所有空间成员都可以查看未隐藏的留言
DROP POLICY IF EXISTS "用户可以查看有权访问的空间的留言" ON messages;
CREATE POLICY "用户可以查看有权访问的空间的留言"
  ON messages FOR SELECT
  USING (
    can_access_space(auth.uid(), space_owner_id)
    AND NOT is_hidden
  );

-- 更新RLS策略：所有空间成员都可以创建留言
DROP POLICY IF EXISTS "用户可以在有权访问的空间创建留言" ON messages;
CREATE POLICY "用户可以在有权访问的空间创建留言"
  ON messages FOR INSERT
  WITH CHECK (can_access_space(auth.uid(), space_owner_id));

-- 更新RLS策略：只有留言创建者可以更新自己的留言（用于隐藏/显示）
DROP POLICY IF EXISTS "用户可以更新有权访问的空间的留言" ON messages;
CREATE POLICY "用户可以更新自己的留言"
  ON messages FOR UPDATE
  USING (from_user_id = auth.uid());

-- 添加删除策略：只有留言创建者可以删除自己的留言
DROP POLICY IF EXISTS "用户可以删除自己的留言" ON messages;
CREATE POLICY "用户可以删除自己的留言"
  ON messages FOR DELETE
  USING (from_user_id = auth.uid());
