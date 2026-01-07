
-- 创建回忆回复表
CREATE TABLE IF NOT EXISTS memory_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  space_owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_memory_replies_memory_id ON memory_replies(memory_id);
CREATE INDEX IF NOT EXISTS idx_memory_replies_space_owner_id ON memory_replies(space_owner_id);
CREATE INDEX IF NOT EXISTS idx_memory_replies_user_id ON memory_replies(user_id);

-- 启用RLS
ALTER TABLE memory_replies ENABLE ROW LEVEL SECURITY;

-- 回复表RLS策略
CREATE POLICY "用户可以查看有权访问的空间的回复"
  ON memory_replies FOR SELECT
  USING (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以在有权访问的空间创建回复"
  ON memory_replies FOR INSERT
  WITH CHECK (
    can_access_space(auth.uid(), space_owner_id)
    AND user_id = auth.uid()
  );

CREATE POLICY "用户只能更新自己的回复"
  ON memory_replies FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "用户只能删除自己的回复"
  ON memory_replies FOR DELETE
  USING (user_id = auth.uid());

-- 修改留言表的UPDATE和DELETE策略，只允许操作自己的留言
DROP POLICY IF EXISTS "用户可以更新有权访问的空间的留言" ON messages;
DROP POLICY IF EXISTS "用户可以删除有权访问的空间的留言" ON messages;

CREATE POLICY "用户只能更新自己的留言"
  ON messages FOR UPDATE
  USING (from_user_id = auth.uid());

CREATE POLICY "用户只能删除自己的留言"
  ON messages FOR DELETE
  USING (from_user_id = auth.uid());

-- 添加更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_memory_replies_updated_at
  BEFORE UPDATE ON memory_replies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
