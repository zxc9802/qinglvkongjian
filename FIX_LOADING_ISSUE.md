# 修复说明 - 回忆列表加载问题

## 问题描述

用户反馈：
1. 展示"无法加载回忆列表"
2. 新建的回忆也无法展示

## 根本原因

### 问题1：SpaceContext外键查询错误
**错误代码**：
```typescript
const { data } = await supabase
  .from('invitations')
  .select('inviter_id, profiles!invitations_inviter_id_fkey(*)')
  .eq('invitee_id', profile.id)
  .eq('status', 'accepted');
```

**错误信息**：
```
Could not find a relationship between 'invitations' and 'profiles' 
using the hint 'invitations_inviter_id_fkey'
```

**原因**：
- Supabase的外键关系提示不正确
- 数据库中可能没有这个外键名称
- 或者Supabase的schema cache没有更新

**解决方案**：
改为两步查询：
```typescript
// 1. 先获取inviter_id列表
const { data: acceptedInvitations } = await supabase
  .from('invitations')
  .select('inviter_id')
  .eq('invitee_id', profile.id)
  .eq('status', 'accepted');

// 2. 再查询profiles表
const inviterIds = acceptedInvitations.map(inv => inv.inviter_id);
const { data: inviterProfiles } = await supabase
  .from('profiles')
  .select('*')
  .in('id', inviterIds);
```

### 问题2：getCurrentSpaceOwnerId抛出错误
**错误代码**：
```typescript
function getCurrentSpaceOwnerId(): string {
  const spaceOwnerId = localStorage.getItem('currentSpaceOwnerId');
  if (!spaceOwnerId) {
    throw new Error('未找到当前空间信息，请刷新页面');
  }
  return spaceOwnerId;
}
```

**问题**：
- 首次登录时localStorage中没有currentSpaceOwnerId
- 函数直接抛出错误，导致所有数据加载失败
- 用户看到"无法加载回忆列表"

**解决方案**：
改为自动初始化：
```typescript
async function getCurrentSpaceOwnerId(): Promise<string> {
  const spaceOwnerId = localStorage.getItem('currentSpaceOwnerId');
  if (spaceOwnerId) {
    return spaceOwnerId;
  }
  
  // 如果localStorage中没有，使用当前用户的ID
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('用户未登录');
  }
  
  // 保存到localStorage
  localStorage.setItem('currentSpaceOwnerId', user.id);
  return user.id;
}
```

**改进点**：
- 首次访问时自动使用当前用户ID
- 自动保存到localStorage
- 后续访问直接从localStorage读取
- 不再抛出错误，保证数据正常加载

## 修复内容

### 1. SpaceContext.tsx
**修改**：将外键查询改为两步查询

**影响**：
- 修复"获取已接受的邀请失败"错误
- 空间列表可以正常加载
- 空间切换器可以正常显示

### 2. api.ts
**修改1**：getCurrentSpaceOwnerId改为async函数，自动初始化

**修改2**：所有使用getCurrentSpaceOwnerId的函数添加await

**影响的函数**：
- ✅ `getMemories()` - 获取回忆列表
- ✅ `createMemory()` - 创建回忆
- ✅ `getImportantDates()` - 获取重要日期
- ✅ `createImportantDate()` - 创建重要日期
- ✅ `getMessages()` - 获取留言
- ✅ `getUnreadMessageCount()` - 获取未读留言数
- ✅ `createMessage()` - 创建留言

## 测试验证

### 测试场景1：首次登录
**步骤**：
1. 清除localStorage
2. 登录系统
3. 访问首页

**预期结果**：
- ✅ 自动初始化currentSpaceOwnerId为当前用户ID
- ✅ 回忆列表正常加载
- ✅ 不显示错误信息

### 测试场景2：创建回忆
**步骤**：
1. 点击"创建回忆"
2. 填写回忆信息
3. 点击"保存"

**预期结果**：
- ✅ 回忆创建成功
- ✅ 自动添加space_owner_id字段
- ✅ 返回首页后可以看到新创建的回忆

### 测试场景3：空间切换
**步骤**：
1. 接受其他人的邀请
2. 使用空间切换器切换到其他人的空间
3. 查看回忆列表

**预期结果**：
- ✅ 空间列表正常加载
- ✅ 切换后显示该空间的回忆
- ✅ 不显示其他空间的回忆

## 技术细节

### localStorage初始化流程

```
用户登录
  ↓
SpaceContext初始化
  ↓
从localStorage读取currentSpaceOwnerId
  ↓
如果没有 → 设置为当前用户ID → 保存到localStorage
  ↓
如果有 → 直接使用
  ↓
加载空间列表
  ↓
验证currentSpaceOwnerId是否在可用空间列表中
  ↓
如果不在 → 重置为当前用户ID
  ↓
完成初始化
```

### 数据查询流程

```
组件调用getMemories()
  ↓
调用getCurrentSpaceOwnerId()
  ↓
从localStorage读取currentSpaceOwnerId
  ↓
如果没有 → 获取当前用户ID → 保存到localStorage
  ↓
使用space_owner_id过滤数据
  ↓
返回当前空间的回忆列表
```

## 注意事项

### 1. 首次登录
- 系统会自动将currentSpaceOwnerId设置为当前用户ID
- 用户看到的是自己的空间
- 不需要手动初始化

### 2. 接受邀请后
- 需要调用loadSpaces()重新加载空间列表
- 空间切换器会显示新的空间
- 可以手动切换到其他人的空间

### 3. 数据隔离
- 每个空间的数据是独立的
- 切换空间后只能看到该空间的数据
- 创建的数据自动属于当前空间

### 4. 性能考虑
- localStorage读取是同步的，速度很快
- 只在没有值时才查询数据库
- 避免重复初始化

## 常见问题

### Q1: 为什么首次登录看不到回忆？
A: 首次登录时，currentSpaceOwnerId会自动设置为你的用户ID，你看到的是自己的空间。如果你还没有创建回忆，列表会是空的。

### Q2: 切换空间后为什么要刷新页面？
A: 为了确保所有组件都使用新的space_owner_id加载数据。刷新页面是最简单可靠的方式。

### Q3: 如果localStorage被清除会怎样？
A: 系统会自动重新初始化，将currentSpaceOwnerId设置为当前用户ID，不会影响使用。

### Q4: 为什么不使用外键关系查询？
A: Supabase的外键关系提示在某些情况下不可靠，两步查询更稳定，虽然多了一次请求，但数据量小，性能影响可以忽略。

### Q5: 如何确认当前在哪个空间？
A: 查看顶部的空间切换器，显示的就是当前空间。如果显示"我的空间"，说明在自己的空间；如果显示"XX的空间"，说明在别人的空间。

---

修复完成！现在回忆列表可以正常加载，新建的回忆也可以正常显示。✨
