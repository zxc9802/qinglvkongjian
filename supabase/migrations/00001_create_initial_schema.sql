/*
# 创建初始数据库结构

## 1. 新建表

### profiles 表
用户信息表，存储情侣用户的基本信息
- `id` (uuid, 主键, 引用 auth.users)
- `username` (text, 唯一, 非空) - 用户名
- `nickname` (text) - 昵称
- `avatar_url` (text) - 头像URL
- `role` (user_role, 默认: 'user', 非空) - 用户角色
- `partner_id` (uuid, 引用 profiles.id) - 伴侣ID
- `created_at` (timestamptz, 默认: now())

### memories 表
回忆记录表，存储情侣的日记、照片、语音等回忆
- `id` (uuid, 主键, 默认: gen_random_uuid())
- `user_id` (uuid, 引用 profiles.id, 非空) - 创建者ID
- `title` (text) - 标题
- `content` (text) - 文字内容
- `mood` (text) - 心情（happy, love, sad, excited, calm等）
- `images` (text[]) - 图片URL数组
- `audio_url` (text) - 语音URL
- `audio_text` (text) - 语音转文字内容
- `tags` (text[]) - 标签数组
- `memory_date` (date, 非空) - 回忆日期
- `created_at` (timestamptz, 默认: now())
- `updated_at` (timestamptz, 默认: now())

### important_dates 表
重要日期表，存储纪念日、生日等特殊日子
- `id` (uuid, 主键, 默认: gen_random_uuid())
- `user_id` (uuid, 引用 profiles.id, 非空) - 创建者ID
- `title` (text, 非空) - 日期名称
- `date` (date, 非空) - 日期
- `repeat_yearly` (boolean, 默认: true) - 是否每年重复
- `description` (text) - 描述
- `created_at` (timestamptz, 默认: now())

### messages 表
留言表，情侣间的互动留言
- `id` (uuid, 主键, 默认: gen_random_uuid())
- `from_user_id` (uuid, 引用 profiles.id, 非空) - 发送者ID
- `to_user_id` (uuid, 引用 profiles.id, 非空) - 接收者ID
- `content` (text, 非空) - 留言内容
- `is_read` (boolean, 默认: false) - 是否已读
- `created_at` (timestamptz, 默认: now())

## 2. 安全策略

### profiles 表
- 启用 RLS
- 管理员可以查看和修改所有用户信息
- 用户可以查看自己和伴侣的信息
- 用户可以更新自己的信息（除了role字段）

### memories 表
- 启用 RLS
- 用户可以查看自己和伴侣创建的回忆
- 用户只能创建、更新、删除自己的回忆

### important_dates 表
- 启用 RLS
- 用户可以查看自己和伴侣创建的重要日期
- 用户只能创建、更新、删除自己的重要日期

### messages 表
- 启用 RLS
- 用户可以查看发送给自己或自己发送的留言
- 用户只能创建发送给伴侣的留言
- 用户可以更新自己收到的留言的已读状态

## 3. 存储桶

创建两个存储桶：
- `app-7spbvzhhmz29_images` - 存储照片和AI生成的图片
- `app-7spbvzhhmz29_audio` - 存储语音文件

## 4. 辅助函数

- `is_admin` - 检查用户是否为管理员
- `get_partner_id` - 获取用户的伴侣ID
- `handle_new_user` - 处理新用户注册的触发器函数
*/

-- 创建用户角色枚举
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- 创建 profiles 表
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  nickname text,
  avatar_url text,
  role user_role DEFAULT 'user'::user_role NOT NULL,
  partner_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- 创建 memories 表
CREATE TABLE IF NOT EXISTS memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text,
  content text,
  mood text,
  images text[],
  audio_url text,
  audio_text text,
  tags text[],
  memory_date date NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建 important_dates 表
CREATE TABLE IF NOT EXISTS important_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  date date NOT NULL,
  repeat_yearly boolean DEFAULT true,
  description text,
  created_at timestamptz DEFAULT now()
);

-- 创建 messages 表
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  to_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_memory_date ON memories(memory_date DESC);
CREATE INDEX IF NOT EXISTS idx_important_dates_user_id ON important_dates(user_id);
CREATE INDEX IF NOT EXISTS idx_important_dates_date ON important_dates(date);
CREATE INDEX IF NOT EXISTS idx_messages_to_user_id ON messages(to_user_id);
CREATE INDEX IF NOT EXISTS idx_messages_from_user_id ON messages(from_user_id);

-- 创建辅助函数：检查是否为管理员
CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

-- 创建辅助函数：获取伴侣ID
CREATE OR REPLACE FUNCTION get_partner_id(uid uuid)
RETURNS uuid LANGUAGE sql SECURITY DEFINER AS $$
  SELECT partner_id FROM profiles WHERE id = uid;
$$;

-- 创建触发器函数：处理新用户注册
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
  extracted_username text;
BEGIN
  -- 只在用户经过验证后再插入profiles
  IF OLD IS DISTINCT FROM NULL AND OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL THEN
    -- 判断 profiles 表里有多少用户
    SELECT COUNT(*) INTO user_count FROM profiles;
    
    -- 从email中提取用户名（去掉@miaoda.com后缀）
    extracted_username := REPLACE(NEW.email, '@miaoda.com', '');
    
    -- 插入 profiles，首位用户给 admin 角色
    INSERT INTO profiles (id, username, role)
    VALUES (
      NEW.id,
      extracted_username,
      CASE WHEN user_count = 0 THEN 'admin'::user_role ELSE 'user'::user_role END
    );
  END IF;
  RETURN NEW;
END;
$$;

-- 绑定触发器到 auth.users 表
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- 启用 RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE important_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- profiles 表的 RLS 策略
CREATE POLICY "管理员可以查看所有用户" ON profiles
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "用户可以查看自己和伴侣的信息" ON profiles
  FOR SELECT TO authenticated USING (
    auth.uid() = id OR auth.uid() = partner_id OR id = get_partner_id(auth.uid())
  );

CREATE POLICY "用户可以更新自己的信息" ON profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM (SELECT role FROM profiles WHERE id = auth.uid()));

CREATE POLICY "管理员可以更新所有用户信息" ON profiles
  FOR UPDATE TO authenticated USING (is_admin(auth.uid()));

-- memories 表的 RLS 策略
CREATE POLICY "用户可以查看自己和伴侣的回忆" ON memories
  FOR SELECT TO authenticated USING (
    user_id = auth.uid() OR user_id = get_partner_id(auth.uid())
  );

CREATE POLICY "用户可以创建自己的回忆" ON memories
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "用户可以更新自己的回忆" ON memories
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "用户可以删除自己的回忆" ON memories
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- important_dates 表的 RLS 策略
CREATE POLICY "用户可以查看自己和伴侣的重要日期" ON important_dates
  FOR SELECT TO authenticated USING (
    user_id = auth.uid() OR user_id = get_partner_id(auth.uid())
  );

CREATE POLICY "用户可以创建自己的重要日期" ON important_dates
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "用户可以更新自己的重要日期" ON important_dates
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "用户可以删除自己的重要日期" ON important_dates
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- messages 表的 RLS 策略
CREATE POLICY "用户可以查看与自己相关的留言" ON messages
  FOR SELECT TO authenticated USING (
    from_user_id = auth.uid() OR to_user_id = auth.uid()
  );

CREATE POLICY "用户可以发送留言给伴侣" ON messages
  FOR INSERT TO authenticated WITH CHECK (
    from_user_id = auth.uid() AND to_user_id = get_partner_id(auth.uid())
  );

CREATE POLICY "用户可以更新收到的留言的已读状态" ON messages
  FOR UPDATE TO authenticated USING (to_user_id = auth.uid())
  WITH CHECK (to_user_id = auth.uid());

-- 创建存储桶
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('app-7spbvzhhmz29_images', 'app-7spbvzhhmz29_images', true),
  ('app-7spbvzhhmz29_audio', 'app-7spbvzhhmz29_audio', true)
ON CONFLICT (id) DO NOTHING;

-- 存储桶策略：所有认证用户可以上传和查看
CREATE POLICY "认证用户可以上传图片" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'app-7spbvzhhmz29_images');

CREATE POLICY "所有人可以查看图片" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'app-7spbvzhhmz29_images');

CREATE POLICY "用户可以删除自己上传的图片" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'app-7spbvzhhmz29_images' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "认证用户可以上传语音" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'app-7spbvzhhmz29_audio');

CREATE POLICY "所有人可以查看语音" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'app-7spbvzhhmz29_audio');

CREATE POLICY "用户可以删除自己上传的语音" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'app-7spbvzhhmz29_audio' AND auth.uid()::text = (storage.foldername(name))[1]
  );
