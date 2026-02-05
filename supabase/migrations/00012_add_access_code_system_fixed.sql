
-- 为profiles表添加访问控制字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS has_access BOOLEAN DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- 创建access_codes表存储密码锁
CREATE TABLE IF NOT EXISTS access_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  used_count INTEGER DEFAULT 0,
  max_uses INTEGER DEFAULT NULL
);

-- 添加索引
CREATE INDEX IF NOT EXISTS idx_access_codes_code ON access_codes(code);
CREATE INDEX IF NOT EXISTS idx_access_codes_is_active ON access_codes(is_active);

-- RLS策略：access_codes表
ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;

-- 删除旧策略（如果存在）
DROP POLICY IF EXISTS "管理员可以查看所有密码锁" ON access_codes;
DROP POLICY IF EXISTS "管理员可以创建密码锁" ON access_codes;
DROP POLICY IF EXISTS "管理员可以更新密码锁" ON access_codes;
DROP POLICY IF EXISTS "管理员可以删除密码锁" ON access_codes;

-- 管理员可以查看所有密码锁
CREATE POLICY "管理员可以查看所有密码锁"
  ON access_codes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = TRUE
    )
  );

-- 管理员可以创建密码锁
CREATE POLICY "管理员可以创建密码锁"
  ON access_codes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = TRUE
    )
  );

-- 管理员可以更新密码锁
CREATE POLICY "管理员可以更新密码锁"
  ON access_codes FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = TRUE
    )
  );

-- 管理员可以删除密码锁
CREATE POLICY "管理员可以删除密码锁"
  ON access_codes FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = TRUE
    )
  );

-- 创建验证密码锁的函数
CREATE OR REPLACE FUNCTION verify_access_code(input_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  code_record access_codes;
  user_id UUID;
BEGIN
  user_id := auth.uid();
  IF user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT * INTO code_record
  FROM access_codes
  WHERE code = input_code
    AND is_active = TRUE
    AND (expires_at IS NULL OR expires_at > NOW())
    AND (max_uses IS NULL OR used_count < max_uses);

  IF FOUND THEN
    UPDATE profiles
    SET has_access = TRUE
    WHERE id = user_id;

    UPDATE access_codes
    SET used_count = used_count + 1
    WHERE id = code_record.id;

    RETURN TRUE;
  ELSE
    RETURN FALSE;
  END IF;
END;
$$;

-- 创建生成随机密码锁的函数
CREATE OR REPLACE FUNCTION generate_access_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- 设置zxc9802为管理员（如果存在）
UPDATE profiles
SET is_admin = TRUE, has_access = TRUE
WHERE username = 'zxc9802';
