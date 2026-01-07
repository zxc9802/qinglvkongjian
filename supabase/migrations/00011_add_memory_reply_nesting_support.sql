
-- 为memory_replies表添加parent_id字段，支持嵌套回复
ALTER TABLE memory_replies ADD COLUMN parent_id UUID REFERENCES memory_replies(id) ON DELETE CASCADE;

-- 添加索引优化查询性能
CREATE INDEX IF NOT EXISTS idx_memory_replies_parent_id ON memory_replies(parent_id);

-- 添加辅助函数：获取回复的回复数量
CREATE OR REPLACE FUNCTION get_memory_reply_count(reply_id UUID)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER
  FROM memory_replies
  WHERE parent_id = reply_id;
$$ LANGUAGE SQL STABLE;
