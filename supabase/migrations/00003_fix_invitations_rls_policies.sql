-- 删除旧的RLS策略
DROP POLICY IF EXISTS "Users can view their own invitations" ON invitations;
DROP POLICY IF EXISTS "Users can create invitations" ON invitations;
DROP POLICY IF EXISTS "Users can update received invitations" ON invitations;
DROP POLICY IF EXISTS "Users can delete sent invitations" ON invitations;

-- 创建新的RLS策略，使用auth.uid()
-- 1. 查看策略：用户可以查看自己发出或收到的邀请
CREATE POLICY "Users can view their own invitations"
  ON invitations
  FOR SELECT
  USING (
    auth.uid() = inviter_id OR auth.uid() = invitee_id
  );

-- 2. 插入策略：用户可以创建邀请（自己作为邀请人）
CREATE POLICY "Users can create invitations"
  ON invitations
  FOR INSERT
  WITH CHECK (
    auth.uid() = inviter_id
  );

-- 3. 更新策略：用户可以更新收到的邀请（接受/拒绝）
CREATE POLICY "Users can update received invitations"
  ON invitations
  FOR UPDATE
  USING (
    auth.uid() = invitee_id
  );

-- 4. 删除策略：用户可以删除自己发出的邀请
CREATE POLICY "Users can delete sent invitations"
  ON invitations
  FOR DELETE
  USING (
    auth.uid() = inviter_id
  );