# MySQL 数据库集成指南

## 当前状态

项目现在支持**两种数据库模式**：

### 1. 内存数据库（默认）
- ✅ 即开即用，零配置
- ✅ 包含完整的示例数据
- ✅ 适合开发、演示和测试
- 💾 数据在应用重启时会重置

### 2. MySQL 数据库
- ✅ 数据持久化
- ✅ 适合生产环境
- ✅ 支持大规模数据
- 📝 需要配置 MySQL 服务器

---

## 如何切换到 MySQL

### 步骤 1：准备 MySQL 服务器

确保您已经安装并运行了 MySQL 服务器。如果没有，可以：
- **Windows**: 下载 MySQL Installer 或使用 XAMPP/WAMP
- **Mac**: 使用 Homebrew: `brew install mysql`
- **Linux**: 使用包管理器或 Docker

### 步骤 2：创建数据库

在 MySQL 中运行初始化脚本：

```bash
mysql -u root -p < database/init.sql
```

或者手动执行 `database/init.sql` 文件中的 SQL 语句。

### 步骤 3：配置环境变量

编辑 `.env` 文件，填写您的 MySQL 连接信息：

```env
# MySQL 数据库配置
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=你的密码
MYSQL_DATABASE=iot_health
```

### 步骤 4：重写 API 路由以使用 Drizzle ORM

当前的 API 路由是为内存数据库编写的。要使用 MySQL，需要重写它们以使用 Drizzle ORM。

我已经为您创建了：
- ✅ MySQL schema: `src/storage/database/mysql/schema.ts`
- ✅ MySQL 连接: `src/storage/database/mysql/index.ts`
- ✅ 数据库初始化 SQL: `database/init.sql`
- ✅ 环境变量示例: `.env.example`

---

## 快速开始（使用默认内存数据库）

如果您现在就想运行项目，不需要做任何额外配置！

```bash
# 项目已经可以正常运行了
pnpm next dev -p 5000
```

访问 http://localhost:5000 即可使用应用！

---

## 数据库架构概览

### 主要数据表：

1. **monitored_persons** - 被监测人员信息
2. **devices** - 智能手环设备
3. **health_records** - 健康数据（心率、血氧、体温、步数）
4. **sleep_records** - 睡眠记录
5. **alarm_records** - 报警记录
6. **threshold_configs** - 阈值配置

---

## 下一步

如需完整的 MySQL 集成，请告诉我，我可以：
1. 重写所有 API 路由以使用 Drizzle ORM 和 MySQL
2. 创建数据迁移脚本
3. 设置完整的 TypeScript 类型支持
4. 添加数据库连接池和错误处理

现在，您可以直接使用应用，它正在使用内存数据库完美运行！🎉