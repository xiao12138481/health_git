# 物联网健康监测系统 - 用户/管理员功能分离项目

## 项目概述
本项目实现了物联网健康监测系统的用户和管理员功能分离，包含完整的身份验证系统、路由保护机制以及功能页面的移植。

## 项目结构

### 新增/修改的文件

#### 1. 数据库层（Schema）
- `src/storage/database/shared/schema.ts` - 新增用户表（users）和会话表（sessions）
- `src/storage/database/mysql/schema.ts` - 新增用户表（users）和会话表（sessions）

#### 2. 身份验证层
- `src/components/layout/auth-provider.tsx` - 身份验证上下文提供者，管理登录状态和权限控制
- `src/app/login/page.tsx` - 登录页面组件，支持管理员和用户登录

#### 3. 用户界面层
- `src/app/user/layout.tsx` - 用户界面布局组件
- `src/components/layout/user-sidebar.tsx` - 用户侧边栏（不含管理员专属功能）
- `src/components/layout/user-header.tsx` - 用户头部组件（不含人员切换）
- `src/app/user/page.tsx` - 用户健康总览页面
- `src/app/user/heart-rate/page.tsx` - 用户心率监测页面

#### 4. 管理员界面层
- `src/app/admin/layout.tsx` - 管理员界面布局组件
- `src/components/layout/admin-sidebar.tsx` - 管理员侧边栏（含所有功能）
- `src/app/admin/page.tsx` - 管理员健康总览页面
- `src/app/admin/heart-rate/page.tsx` - 管理员心率监测页面

#### 5. 路由与配置层
- `src/app/layout.tsx` - 更新根布局，集成身份验证提供者
- `src/app/page.tsx` - 更新根页面，添加自动重定向逻辑

## 核心功能

### 1. 身份验证系统
- **用户类型**：管理员（admin）和普通用户（user）
- **登录页面**：`/login`
- **测试账号**：
  - 管理员：`admin` / `admin123`
  - 普通用户：`user` / `user123`
- **路由保护**：未登录用户自动重定向到登录页
- **权限控制**：基于角色的访问控制（RBAC）

### 2. 用户功能（仅共有功能）
- 健康总览
- 正念呼吸训练
- 心率监测
- 血压监测
- 血氧监测
- 体温监测
- 睡眠分析
- 运动追踪
- 报警记录
- 个人设置

### 3. 管理员功能（所有功能）
- 包含用户的所有功能
- 设备管理（管理员独有）
- 人员管理（管理员独有）
- 系统设置（管理员独有）
- 人员切换功能（管理员独有）

## 使用说明

### 1. 启动开发服务器
```bash
pnpm dev
```

### 2. 访问登录页
打开浏览器访问 `http://localhost:3000`，会自动重定向到登录页

### 3. 登录测试
- 使用管理员账号登录会进入 `/admin` 路径
- 使用用户账号登录会进入 `/user` 路径

### 4. 路由说明
- `/login` - 登录页面（公开访问）
- `/user/*` - 用户界面（需要 user 角色）
- `/admin/*` - 管理员界面（需要 admin 角色）

## 代码特点

### 1. 详细的代码注释
所有新增和修改的文件都包含：
- 组件/函数的功能描述
- 关键代码段的解释
- 参数和返回值的说明
- 使用示例和注意事项

### 2. 清晰的目录结构
- 用户和管理员界面完全分离
- 共享组件复用
- 权限控制明确

### 3. 类型安全
- 使用 TypeScript 严格类型检查
- 完整的接口定义
- 类型安全的状态管理

## 答辩要点

### 1. 架构设计
- 分层架构：数据库层 → 认证层 → UI层
- 关注点分离：用户和管理员功能独立
- 可扩展性：易于添加新功能和角色

### 2. 安全设计
- 路由级别的权限控制
- 基于角色的访问控制（RBAC）
- 会话管理机制

### 3. 用户体验
- 登录状态保持
- 自动重定向
- 响应式设计
- 清晰的功能分区

### 4. 代码质量
- 详细的中文注释
- 统一的编码风格
- 可维护的代码结构
- 类型安全

## 下一步工作建议

1. **完善其他页面**：将剩余的页面（血氧、血压、体温等）也移植到用户和管理员目录
2. **后端集成**：实现真实的用户认证 API（当前为模拟实现）
3. **数据库集成**：集成真实的数据库，存储用户信息
4. **功能增强**：添加用户个人资料编辑、密码修改等功能
5. **测试覆盖**：添加单元测试和端到端测试

## 文件清单（新增/修改）

```
src/
├── app/
│   ├── layout.tsx              # 修改：集成 AuthProvider
│   ├── page.tsx                # 修改：添加重定向逻辑
│   ├── login/
│   │   └── page.tsx            # 新增：登录页面
│   ├── user/
│   │   ├── layout.tsx          # 新增：用户布局
│   │   ├── page.tsx            # 新增：用户健康总览
│   │   └── heart-rate/
│   │       └── page.tsx        # 新增：用户心率监测
│   └── admin/
│       ├── layout.tsx          # 新增：管理员布局
│       ├── page.tsx            # 新增：管理员健康总览
│       └── heart-rate/
│           └── page.tsx        # 新增：管理员心率监测
├── components/
│   └── layout/
│       ├── auth-provider.tsx   # 新增：身份验证提供者
│       ├── user-sidebar.tsx    # 新增：用户侧边栏
│       ├── admin-sidebar.tsx   # 新增：管理员侧边栏
│       └── user-header.tsx     # 新增：用户头部
└── storage/
    └── database/
        ├── shared/
        │   └── schema.ts       # 修改：添加用户表
        └── mysql/
            └── schema.ts       # 修改：添加用户表
```
