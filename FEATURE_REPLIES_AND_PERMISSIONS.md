# 新功能说明 - 留言权限控制和回忆回复功能

## 功能概述

### 1. 留言板权限控制
- **所有进入空间的人都可以发送留言**
- **只能编辑/删除自己的留言**
- **不能编辑/删除其他人的留言**

### 2. 回忆回复功能
- **所有进入空间的人都可以回复回忆**
- **显示回复人的头像和昵称**
- **只能删除自己的回复**
- **回忆创建者可以删除整个回忆（包括所有回复）**

## 数据库设计

### 新增表：memory_replies

```sql
CREATE TABLE memory_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  space_owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**字段说明**：
- `id` - 回复唯一标识
- `memory_id` - 关联的回忆ID（级联删除）
- `user_id` - 回复人ID
- `space_owner_id` - 空间所有者ID（用于权限控制）
- `content` - 回复内容
- `created_at` - 创建时间
- `updated_at` - 更新时间

**索引**：
- `idx_memory_replies_memory_id` - 按回忆ID查询
- `idx_memory_replies_space_owner_id` - 按空间所有者查询
- `idx_memory_replies_user_id` - 按用户ID查询

### RLS策略

#### memory_replies表策略

1. **SELECT策略**：用户可以查看有权访问的空间的回复
   ```sql
   USING (can_access_space(auth.uid(), space_owner_id))
   ```

2. **INSERT策略**：用户可以在有权访问的空间创建回复
   ```sql
   WITH CHECK (
     can_access_space(auth.uid(), space_owner_id)
     AND user_id = auth.uid()
   )
   ```

3. **UPDATE策略**：用户只能更新自己的回复
   ```sql
   USING (user_id = auth.uid())
   ```

4. **DELETE策略**：用户只能删除自己的回复
   ```sql
   USING (user_id = auth.uid())
   ```

#### messages表策略修改

**修改前**：用户可以更新/删除有权访问的空间的所有留言

**修改后**：
1. **UPDATE策略**：用户只能更新自己的留言
   ```sql
   USING (from_user_id = auth.uid())
   ```

2. **DELETE策略**：用户只能删除自己的留言
   ```sql
   USING (from_user_id = auth.uid())
   ```

## 类型定义

### 新增类型

```typescript
// 回忆回复
export interface MemoryReply {
  id: string;
  memory_id: string;
  user_id: string;
  space_owner_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

// 回忆回复（包含用户信息）
export interface MemoryReplyWithUser extends MemoryReply {
  user?: Profile;
}

// 创建回复输入
export interface CreateMemoryReplyInput {
  memory_id: string;
  content: string;
}
```

## API函数

### 回复相关API

#### 1. getMemoryReplies(memoryId)
**功能**：获取指定回忆的所有回复

**参数**：
- `memoryId` (string) - 回忆ID

**返回**：`Promise<MemoryReplyWithUser[]>`

**查询**：
```typescript
.select(`
  *,
  user:profiles!memory_replies_user_id_fkey(*)
`)
.eq('memory_id', memoryId)
.order('created_at', { ascending: true })
```

#### 2. createMemoryReply(input)
**功能**：创建回复

**参数**：
- `input` (CreateMemoryReplyInput) - 回复内容

**返回**：`Promise<MemoryReply | null>`

**逻辑**：
1. 获取当前用户
2. 获取当前空间所有者ID
3. 插入回复记录

#### 3. updateMemoryReply(id, content)
**功能**：更新回复内容

**参数**：
- `id` (string) - 回复ID
- `content` (string) - 新内容

**返回**：`Promise<MemoryReply | null>`

**权限**：只能更新自己的回复（RLS策略控制）

#### 4. deleteMemoryReply(id)
**功能**：删除回复

**参数**：
- `id` (string) - 回复ID

**返回**：`Promise<void>`

**权限**：只能删除自己的回复（RLS策略控制）

## 前端实现

### 新增页面：MemoryDetail

**路由**：`/memory/:id`

**功能**：
1. 显示回忆完整内容
2. 显示所有回复
3. 提供回复输入框
4. 只有回复创建者可以删除自己的回复
5. 只有回忆创建者可以编辑/删除回忆

**组件结构**：
```
MemoryDetail
├── 返回按钮
├── 回忆内容卡片
│   ├── 标题和创建者信息
│   ├── 编辑/删除按钮（仅创建者可见）
│   ├── 心情
│   ├── 内容
│   ├── 图片
│   ├── 语音
│   └── 标签
└── 回复区域卡片
    ├── 回复列表
    │   └── 每条回复
    │       ├── 用户头像
    │       ├── 用户昵称
    │       ├── 回复时间
    │       ├── 回复内容
    │       └── 删除按钮（仅创建者可见）
    └── 回复输入框
        ├── 文本输入框
        └── 发送按钮
```

**权限控制**：
```typescript
// 判断是否是回忆创建者
const isOwner = memory.user_id === profile?.id;

// 判断是否是回复创建者
const isReplyOwner = reply.user_id === profile?.id;
```

### 修改页面：Home

**修改内容**：
- 回忆标题添加链接，点击进入详情页
- 标题hover时显示主色调
- 保持原有的编辑/删除功能

**代码**：
```tsx
{memory.title && (
  <Link to={`/memory/${memory.id}`}>
    <h3 className="text-xl font-semibold mb-3 hover:text-primary transition-colors cursor-pointer">
      {memory.title}
    </h3>
  </Link>
)}
```

### 修改页面：Messages

**权限控制**：
- 已有的隐藏按钮只对发送者显示
- 使用`isSentByMe`判断是否是自己的留言
- RLS策略确保只能编辑/删除自己的留言

**现有代码**：
```tsx
{isSentByMe && (
  <Button
    variant="ghost"
    size="icon"
    onClick={(e) => {
      e.stopPropagation();
      handleToggleHidden(message.id, message.is_hidden);
    }}
  >
    {message.is_hidden ? <EyeOff /> : <Eye />}
  </Button>
)}
```

## 用户体验

### 回忆详情页

**查看回忆**：
1. 在首页点击回忆标题
2. 进入回忆详情页
3. 查看完整的回忆内容和所有回复

**发送回复**：
1. 在回复输入框输入内容
2. 点击"发送回复"按钮
3. 回复立即显示在列表中

**删除回复**：
1. 只有自己的回复才显示删除按钮
2. 点击删除按钮
3. 确认后删除回复

**编辑/删除回忆**：
1. 只有回忆创建者才能看到编辑/删除按钮
2. 点击编辑按钮进入编辑页面
3. 点击删除按钮确认后删除回忆（包括所有回复）

### 留言板

**发送留言**：
1. 所有进入空间的人都可以发送留言
2. 在输入框输入内容
3. 点击"发送"按钮

**管理留言**：
1. 只有自己的留言才显示隐藏按钮
2. 点击眼睛图标切换隐藏状态
3. 隐藏的留言对其他成员不可见

## 权限矩阵

### 回忆功能

| 操作 | 回忆创建者 | 空间成员 | 说明 |
|------|-----------|---------|------|
| 查看回忆 | ✅ | ✅ | 所有人可查看 |
| 编辑回忆 | ✅ | ❌ | 仅创建者 |
| 删除回忆 | ✅ | ❌ | 仅创建者 |
| 发送回复 | ✅ | ✅ | 所有人可回复 |
| 删除自己的回复 | ✅ | ✅ | 仅自己的回复 |
| 删除他人的回复 | ❌ | ❌ | 不允许 |

### 留言功能

| 操作 | 留言发送者 | 空间成员 | 说明 |
|------|-----------|---------|------|
| 查看留言 | ✅ | ✅ | 所有人可查看（未隐藏） |
| 发送留言 | ✅ | ✅ | 所有人可发送 |
| 编辑自己的留言 | ✅ | ❌ | 仅发送者 |
| 删除自己的留言 | ✅ | ❌ | 仅发送者 |
| 隐藏自己的留言 | ✅ | ❌ | 仅发送者 |
| 编辑他人的留言 | ❌ | ❌ | 不允许 |
| 删除他人的留言 | ❌ | ❌ | 不允许 |

## 技术细节

### 级联删除

**回忆删除**：
- 删除回忆时，所有相关回复自动删除
- 使用`ON DELETE CASCADE`外键约束
- 确保数据一致性

```sql
memory_id UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE
```

### 更新时间触发器

**自动更新updated_at**：
```sql
CREATE TRIGGER update_memory_replies_updated_at
  BEFORE UPDATE ON memory_replies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### 外键关系明确指定

**避免歧义**：
```typescript
user:profiles!memory_replies_user_id_fkey(*)
```

### 权限验证

**双重保护**：
1. **前端**：根据用户ID显示/隐藏操作按钮
2. **后端**：RLS策略确保数据库级别的权限控制

## 测试场景

### 场景1：回复回忆

**步骤**：
1. 用户A创建回忆
2. 用户B进入用户A的空间
3. 用户B点击回忆标题进入详情页
4. 用户B在回复框输入内容
5. 用户B点击"发送回复"

**预期结果**：
- ✅ 回复成功创建
- ✅ 回复显示用户B的头像和昵称
- ✅ 回复时间正确显示
- ✅ 用户B只能看到自己回复的删除按钮

### 场景2：删除回复

**步骤**：
1. 用户B查看自己的回复
2. 用户B点击删除按钮
3. 确认删除

**预期结果**：
- ✅ 回复被删除
- ✅ 回复列表更新
- ✅ 用户B不能删除其他人的回复

### 场景3：删除回忆

**步骤**：
1. 用户A查看自己创建的回忆
2. 用户A点击删除按钮
3. 确认删除

**预期结果**：
- ✅ 回忆被删除
- ✅ 所有回复被级联删除
- ✅ 返回首页
- ✅ 用户B不能删除用户A的回忆

### 场景4：留言权限

**步骤**：
1. 用户B在用户A的空间发送留言
2. 用户B查看自己的留言
3. 用户B尝试隐藏自己的留言
4. 用户B查看用户A的留言

**预期结果**：
- ✅ 用户B可以发送留言
- ✅ 用户B可以隐藏自己的留言
- ✅ 用户B看不到用户A留言的隐藏按钮
- ✅ 用户B不能编辑/删除用户A的留言

## 文件清单

### 数据库迁移
- `supabase/migrations/xxx_add_memory_replies_and_fix_permissions.sql`
  - 创建memory_replies表
  - 添加索引和RLS策略
  - 修改messages表的UPDATE和DELETE策略
  - 添加更新时间触发器

### 类型定义
- `src/types/types.ts`
  - 添加MemoryReply接口
  - 添加MemoryReplyWithUser接口
  - 添加CreateMemoryReplyInput接口

### API函数
- `src/db/api.ts`
  - getMemoryReplies() - 获取回复列表
  - createMemoryReply() - 创建回复
  - updateMemoryReply() - 更新回复
  - deleteMemoryReply() - 删除回复

### 页面组件
- `src/pages/MemoryDetail.tsx` - 新增回忆详情页
- `src/pages/Home.tsx` - 修改回忆标题为可点击链接
- `src/routes.tsx` - 添加回忆详情路由

## 验证结果

- ✅ ESLint检查通过（87个文件）
- ✅ TypeScript类型检查通过
- ✅ 数据库迁移成功
- ✅ RLS策略正确配置
- ✅ 前端权限控制正确
- ✅ 回复功能正常工作
- ✅ 留言权限控制正确

---

功能实现完成！现在用户可以：
1. ✅ 在回忆详情页查看和发送回复
2. ✅ 只能删除自己的回复
3. ✅ 回复显示创建者的头像和昵称
4. ✅ 在留言板发送留言
5. ✅ 只能编辑/删除自己的留言
6. ✅ 享受完整的社交互动体验
