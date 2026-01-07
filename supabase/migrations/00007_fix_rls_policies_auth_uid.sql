
-- 修复RLS策略，使用auth.uid()而不是uid()

-- 删除旧的memories表策略
DROP POLICY IF EXISTS "用户可以查看有权访问的空间的回忆" ON memories;
DROP POLICY IF EXISTS "用户可以在有权访问的空间创建回忆" ON memories;
DROP POLICY IF EXISTS "用户可以更新有权访问的空间的回忆" ON memories;
DROP POLICY IF EXISTS "用户可以删除有权访问的空间的回忆" ON memories;

-- 创建新的memories表策略（使用auth.uid()）
CREATE POLICY "用户可以查看有权访问的空间的回忆"
  ON memories FOR SELECT
  USING (
    can_access_space(auth.uid(), space_owner_id)
    AND (NOT is_hidden OR user_id = auth.uid())
  );

CREATE POLICY "用户可以在有权访问的空间创建回忆"
  ON memories FOR INSERT
  WITH CHECK (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以更新有权访问的空间的回忆"
  ON memories FOR UPDATE
  USING (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以删除有权访问的空间的回忆"
  ON memories FOR DELETE
  USING (can_access_space(auth.uid(), space_owner_id));

-- 删除旧的messages表策略
DROP POLICY IF EXISTS "用户可以查看有权访问的空间的留言" ON messages;
DROP POLICY IF EXISTS "用户可以在有权访问的空间创建留言" ON messages;
DROP POLICY IF EXISTS "用户可以更新有权访问的空间的留言" ON messages;

-- 创建新的messages表策略（使用auth.uid()）
CREATE POLICY "用户可以查看有权访问的空间的留言"
  ON messages FOR SELECT
  USING (
    can_access_space(auth.uid(), space_owner_id)
    AND (NOT is_hidden OR from_user_id = auth.uid() OR to_user_id = auth.uid())
  );

CREATE POLICY "用户可以在有权访问的空间创建留言"
  ON messages FOR INSERT
  WITH CHECK (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以更新有权访问的空间的留言"
  ON messages FOR UPDATE
  USING (can_access_space(auth.uid(), space_owner_id));

-- 删除旧的important_dates表策略
DROP POLICY IF EXISTS "用户可以查看有权访问的空间的重要日期" ON important_dates;
DROP POLICY IF EXISTS "用户可以在有权访问的空间创建重要日期" ON important_dates;
DROP POLICY IF EXISTS "用户可以更新有权访问的空间的重要日期" ON important_dates;
DROP POLICY IF EXISTS "用户可以删除有权访问的空间的重要日期" ON important_dates;

-- 创建新的important_dates表策略（使用auth.uid()）
CREATE POLICY "用户可以查看有权访问的空间的重要日期"
  ON important_dates FOR SELECT
  USING (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以在有权访问的空间创建重要日期"
  ON important_dates FOR INSERT
  WITH CHECK (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以更新有权访问的空间的重要日期"
  ON important_dates FOR UPDATE
  USING (can_access_space(auth.uid(), space_owner_id));

CREATE POLICY "用户可以删除有权访问的空间的重要日期"
  ON important_dates FOR DELETE
  USING (can_access_space(auth.uid(), space_owner_id));
