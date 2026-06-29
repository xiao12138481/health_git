# MySQL 数据库切换完整指南

## 📋 前提条件

在开始之前，请确保以下条件已满足：

1. ✅ MySQL 服务器已安装并运行
2. ✅ 您有 MySQL 的访问权限（通常是 root 用户）
3. ✅ 您已清空 MySQL 中的数据（如之前操作）

---

## 🚀 第一步：初始化 MySQL 数据库表结构

### 方法 1：使用命令行（推荐）

在您的 MySQL 命令行中执行以下命令：

```bash
# 方法 A：直接在 MySQL 客户端中执行
mysql -u root -p

# 进入 MySQL 后，执行：
source d:/IoT_health_new_projects/database/init_mysql_complete.sql

# 或者方法 B：直接从命令行执行
mysql -u root -p < d:/IoT_health_new_projects/database/init_mysql_complete.sql
```

### 方法 2：使用图形化工具（如 phpMyAdmin、MySQL Workbench 等）

1. 打开您的 MySQL 图形化工具
2. 选择或创建 `iot_health` 数据库
3. 点击"导入"或"SQL"标签
4. 选择 `database/init_mysql_complete.sql` 文件
5. 点击执行

---

## 📊 验证数据库初始化

执行完初始化脚本后，在 MySQL 中运行以下查询检查：

```sql
USE iot_health;
SHOW TABLES;

-- 您应该看到 18 个数据表
```

您应该会看到以下表：
- health_check
- users
- sessions
- monitored_persons
- devices
- health_records
- sleep_records
- sleep_reports
- sleep_sessions
- sleep_stage_events
- exercise_records
- exercise_reports
- stress_mood_records
- stress_mood_reports
- vascular_assessments
- vascular_assessment_reports
- alarm_records
- threshold_configs
- system_configs

---

## 🔧 第二步：配置 .env 文件（已完成）

`.env` 文件已经配置好，内容如下：

```env
# MySQL 数据库配置
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=iot_health

# Ollama 配置
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_MODEL=deepseek-r1:1.5b
```

**⚠️ 重要提示**：
- 如果您的 MySQL 有密码，请在 `MYSQL_PASSWORD=` 后面填写密码
- 如果您的 MySQL 用户不是 root，请修改 `MYSQL_USER`
- 如果您的 MySQL 在其他主机或端口，请相应修改

---

## 🔄 第三步：切换到 MySQL 数据库

### 选项 A：通过管理后台切换（推荐）

1. 启动应用（如果尚未启动）
2. 访问管理后台
3. 找到系统设置 → 数据库配置
4. 选择"MySQL"作为数据库类型
5. 保存设置

### 选项 B：手动修改配置文件

修改 `data/db-config.json` 文件：

```json
{
  "database_type": "mysql",
  "migrated": false
}
```

---

## 📦 第四步：数据迁移（可选）

如果您想把 JSON 数据库中的数据迁移到 MySQL，可以：

1. 先切换到 MySQL 数据库
2. 访问管理后台
3. 找到数据迁移功能
4. 执行从 JSON 到 MySQL 的迁移

---

## 🔍 第五步：验证切换成功

重启应用后，检查以下内容：

1. **控制台日志**：
   - 应该看到 `✅ 使用 MYSQL 数据库`
   - 不应该有 MySQL 连接错误

2. **功能测试**：
   - 访问用户页面，查看是否正常
   - 尝试添加一条健康记录
   - 检查数据是否保存到 MySQL

3. **MySQL 验证**：
   ```sql
   USE iot_health;
   SELECT * FROM health_records;
   -- 您应该能看到刚才添加的记录
   ```

---

## 🚨 常见问题

### Q: 出现 "Access denied" 错误
A: 检查 `.env` 文件中的用户名和密码是否正确

### Q: 出现 "Unknown database" 错误
A: 确保您先创建了 `iot_health` 数据库（初始化脚本会自动创建）

### Q: 出现 "Table doesn't exist" 错误
A: 确保您已经执行了 `init_mysql_complete.sql` 初始化脚本

### Q: 想切回 JSON 数据库怎么办？
A: 修改 `data/db-config.json` 中的 `database_type` 为 `json` 即可

---

## 📝 回滚方案

如果 MySQL 出现问题，随时可以切回 JSON 数据库：

1. 修改 `data/db-config.json`：
   ```json
   {
     "database_type": "json",
     "migrated": false
   }
   ```
2. 重启应用

---

## ✅ 完成检查清单

- [ ] MySQL 服务器正常运行
- [ ] 已执行 `init_mysql_complete.sql` 初始化脚本
- [ ] `.env` 文件配置正确
- [ ] `db-config.json` 已设置为 `mysql`
- [ ] 应用正常启动，无数据库错误
- [ ] 功能测试正常
- [ ] 数据正确保存到 MySQL

---

祝您好运！🎊
