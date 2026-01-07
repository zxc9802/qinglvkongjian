-- ============================================
-- MEMORIES表的RLS策略
-- ============================================

-- 删除旧策略
DROP POLICY IF EXISTS "用户可以查看自己和伴侣的回忆" ON memories;
DROP POLICY IF EXISTS "用户可以创建自己的回忆" ON memories;
DROP POLICY IF EXISTS "用户可以更新自己的回忆" ON memories;
DROP POLICY IF EXISTS "用户可以删除自己的回忆" ON memories;
DROP POLICY IF EXISTS "Users can view accessible memories" ON memories;
DROP POLICY IF EXISTS "Users can update own memories" ON memories;

-- 新策略：查看回忆
CREATE POLICY "用户可以查看有权访问的空间的回忆"
  ON memories
  FOR SELECT
  USING (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
    -- 并且回忆未被隐藏，或者是自己创建的
    AND (NOT is_hidden OR user_id = auth.uid())
  );

-- 新策略：创建回忆
CREATE POLICY "用户可以在有权访问的空间创建回忆"
  ON memories
  FOR INSERT
  WITH CHECK (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
  );

-- 新策略：更新回忆
CREATE POLICY "用户可以更新有权访问的空间的回忆"
  ON memories
  FOR UPDATE
  USING (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
  );

-- 新策略：删除回忆
CREATE POLICY "用户可以删除有权访问的空间的回忆"
  ON memories
  FOR DELETE
  USING (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
  );

-- ============================================
-- MESSAGES表的RLS策略
-- ============================================

-- 删除旧策略
DROP POLICY IF EXISTS "用户可以查看与自己相关的留言" ON messages;
DROP POLICY IF EXISTS "用户可以发送留言给伴侣" ON messages;
DROP POLICY IF EXISTS "用户可以更新收到的留言的已读状态" ON messages;
DROP POLICY IF EXISTS "Users can view accessible messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages to space members" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;

-- 新策略：查看留言
CREATE POLICY "用户可以查看有权访问的空间的留言"
  ON messages
  FOR SELECT
  USING (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
    -- 并且留言未被隐藏，或者是自己发送的，或者是发给自己的
    AND (NOT is_hidden OR from_user_id = auth.uid() OR to_user_id = auth.uid())
  );

-- 新策略：创建留言
CREATE POLICY "用户可以在有权访问的空间发送留言"
  ON messages
  FOR INSERT
  WITH CHECK (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
    -- 并且是自己发送的
    AND from_user_id = auth.uid()
  );

-- 新策略：更新留言
CREATE POLICY "用户可以更新有权访问的空间的留言"
  ON messages
  FOR UPDATE
  USING (
    -- 可以访问该空间
    can_access_space(auth.uid(), space_owner_id)
    -- 并且是自己发送的或发给自己的
    AND (from_user_id = auth.uid() OR to_user_id = auth.uid())
  );

-- ============================================
-- IMPORTANT_DATES表的RLS策略
-- ============================================

-- 删除旧策略
DROP POLICY IF EXISTS "用户可以查看自己和伴侣的重要日期" ON important_dates;
DROP POLICY IF EXISTS "用户可以创建自己的重要日期" ON important_dates;
DROP POLICY IF EXISTS "用户可以更新自己的重要日期" ON important_dates;
DROP POLICY IF EXISTS "用户可以删除自己的重要日期" ON important_dates;

-- 新策略：查看重要日期
CREATE POLICY "用户可以查看有权访问的空间的重要日期"
  ON important_dates
  FOR SELECT
  USING (
    can_access_space(auth.uid(), space_owner_id)
  );

-- 新策略：创建重要日期
CREATE POLICY "用户可以在有权访问的空间创建重要日期"
  ON important_dates
  FOR INSERT
  WITH CHECK (
    can_access_space(auth.uid(), space_owner_id)
  );

-- 新策略：更新重要日期
CREATE POLICY "用户可以更新有权访问的空间的重要日期"
  ON important_dates
  FOR UPDATE
  USING (
    can_access_space(auth.uid(), space_owner_id)
  );

-- 新策略：删除重要日期
CREATE POLICY "用户可以删除有权访问的空间的重要日期"
  ON important_dates
  FOR DELETE
  USING (
    can_access_space(auth.uid(), space_owner_id)
  );