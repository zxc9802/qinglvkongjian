
-- 删除重复的UPDATE策略
DROP POLICY IF EXISTS "用户可以更新自己的留言" ON messages;

-- 添加新策略：接收者可以标记留言为已读
CREATE POLICY "接收者可以标记留言为已读"
  ON messages FOR UPDATE
  USING (to_user_id = auth.uid())
  WITH CHECK (to_user_id = auth.uid());

-- 确保messages表的parent_id字段存在（用于回复功能）
-- 如果字段不存在，添加它
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'messages' AND column_name = 'parent_id'
  ) THEN
    ALTER TABLE messages ADD COLUMN parent_id UUID REFERENCES messages(id) ON DELETE CASCADE;
    CREATE INDEX IF NOT EXISTS idx_messages_parent_id ON messages(parent_id);
  END IF;
END $$;

-- 添加回复计数的辅助函数（可选，用于优化性能）
CREATE OR REPLACE FUNCTION get_message_reply_count(message_id UUID)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER
  FROM messages
  WHERE parent_id = message_id;
$$ LANGUAGE SQL STABLE;
