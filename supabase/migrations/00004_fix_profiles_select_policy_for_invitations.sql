-- 删除旧的SELECT策略
DROP POLICY IF EXISTS "用户可以查看自己和伴侣的信息" ON profiles;
DROP POLICY IF EXISTS "管理员可以查看所有用户" ON profiles;

-- 创建新的SELECT策略：所有认证用户都可以查看所有用户的基本信息
CREATE POLICY "认证用户可以查看所有用户"
  ON profiles
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- 保持UPDATE策略不变（只能更新自己的信息或管理员可以更新所有）
-- 这些策略应该已经存在，不需要修改