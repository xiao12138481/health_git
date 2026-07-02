# 🎯 VSCode代码展示指南
## （答辩专用 - 可以直接复制找到代码）

---

## 📋 使用方法
- 在VSCode中按 `Ctrl+P`，输入文件路径快速打开
- 按 `Ctrl+G` 输入行号快速跳转到指定位置
- 或者直接复制下面的文件路径在VSCode中打开

---

---

## 🔴 第一部分：管理员角色（用户A负责）

---

### 📁 1. 登录页面（两者共用）

#### 文件路径
```
src/app/login/page.tsx
```

#### 页面说明
- 用户登录界面
- 输入用户名和密码
- 验证后跳转到对应角色页面

---

---

### 📁 2. 管理员健康总览页面

#### 文件路径
```
src/app/admin/page.tsx
```

#### 页面内组件顺序
| 序号 | 组件名称 | 组件位置 | 功能说明 |
|------|---------|---------|---------|
| 1 | Header | src/components/layout/header.tsx | 管理员头部，含人员切换 |
| 2 | HealthScore | src/components/dashboard/health-score.tsx | 健康评分展示 |
| 3 | HealthAiInsight | src/components/dashboard/health-ai-insight.tsx | AI健康解读（重要） |
| 4 | MetricCard ×5 | src/components/dashboard/metric-card.tsx | 健康指标卡片 ×5 |
| 5 | HeartRateTrend | src/components/dashboard/heart-rate-trend.tsx | 心率趋势图 |
| 6 | SleepSummary | src/components/dashboard/sleep-summary.tsx | 睡眠数据摘要 |
| 7 | AlarmSummary | src/components/dashboard/alarm-summary.tsx | 报警记录摘要 |

#### HealthAiInsight组件（重点展示）
| 功能 | 行号 | 说明 |
|------|------|------|
| 显示大模型名 | 306-310 | Badge显示模型名 |
| 刷新解读按钮 | 311-314 | 点击刷新AI解读 |
| 发送问题按钮 | 499-507 | 发送健康问题 |
| loadInsight() | 148-183 | 加载AI解读函数 |
| askQuestion() | 236-290 | 发送问题函数 |

#### MetricCard指标卡片
| 指标 | 行号 | 配置 |
|------|------|------|
| 心率 | 230-248 | icon="heart" color="red" |
| 血氧 | 249-265 | icon="oxygen" color="blue" |
| 体温 | 266-284 | icon="temperature" color="orange" |
| 血压 | 285-309 | icon="bloodpressure" color="purple" |
| 步数 | 310-321 | icon="steps" color="green" |

---

---

### 📁 3. 管理员人员管理页面

#### 文件路径
```
src/app/admin/persons/page.tsx
```

#### 页面说明
- 管理员独有功能
- 人员增删改查
- 每个人员有独立的账号密码

#### 相关API
```
src/app/api/persons/route.js
```

| 方法 | 行号 | 功能 |
|------|------|------|
| GET | 66-77 | 获取人员列表 |
| POST | 79-121 | 新增人员 |
| PUT | 123-169 | 更新人员 |
| DELETE | 171-188 | 删除人员 |

---

---

### 📁 4. 管理员设备管理页面

#### 文件路径
```
src/app/admin/devices/page.tsx
```

#### 相关API
```
src/app/api/devices/route.js
```

---

---

### 📁 5. 管理员系统设置页面

#### 文件路径
```
src/app/admin/settings/page.tsx
```

#### 相关API
```
src/app/api/thresholds/route.js
```

---

---

### 📁 6. 管理员心率详情页面

#### 文件路径
```
src/app/admin/heart-rate/page.tsx
```

---

---

### 📁 7. 管理员血压详情页面

#### 文件路径
```
src/app/admin/blood-pressure/page.tsx
```

---

---

### 📁 8. 管理员血氧监测页面

#### 文件路径
```
src/app/admin/blood-oxygen/page.tsx
```

---

---

### 📁 9. 管理员体温监测页面

#### 文件路径
```
src/app/admin/body-temperature/page.tsx
```

---

---

### 📁 10. 管理员压力与情绪页面

#### 文件路径
```
src/app/admin/stress-mood/page.tsx
```

---

---

### 📁 11. 管理员血管评估页面

#### 文件路径
```
src/app/admin/vascular-assessment/page.tsx
```

---

---

### 📁 12. 管理员健康历史页面

#### 文件路径
```
src/app/admin/health-history/page.tsx
```

---

---

### 📁 13. 管理员睡眠分析页面

#### 文件路径
```
src/app/admin/sleep/page.tsx
```

---

---

### 📁 14. 管理员步行追踪页面

#### 文件路径
```
src/app/admin/exercise/page.tsx
```

---

---

### 📁 15. 管理员专项运动页面

#### 文件路径
```
src/app/admin/sport-training/page.tsx
```

---

---

### 📁 16. 管理员报警记录页面

#### 文件路径
```
src/app/admin/alarms/page.tsx
```

#### 相关API
```
src/app/api/alarm-records/route.js
```

| 方法 | 行号 | 功能 |
|------|------|------|
| GET | 6-71 | 查询报警记录 |
| PUT | 73-103 | 确认报警 |

---

---

## 🔵 第二部分：用户角色（用户B负责）

---

### 📁 17. 用户健康总览页面

#### 文件路径
```
src/app/user/page.tsx
```

#### 页面内组件顺序
| 序号 | 组件名称 | 组件位置 | 功能说明 |
|------|---------|---------|---------|
| 1 | UserHeader | src/components/layout/user-header.tsx | 用户头部（无人员切换） |
| 2 | HealthScore | src/components/dashboard/health-score.tsx | 健康评分展示 |
| 3 | HealthAiInsight | src/components/dashboard/health-ai-insight.tsx | AI健康解读 |
| 4 | MetricCard ×5 | src/components/dashboard/metric-card.tsx | 健康指标卡片 ×5 |
| 5 | HeartRateTrend | src/components/dashboard/heart-rate-trend.tsx | 心率趋势图 |
| 6 | SleepSummary | src/components/dashboard/sleep-summary.tsx | 睡眠数据摘要 |
| 7 | AlarmSummary | src/components/dashboard/alarm-summary.tsx | 报警记录摘要 |

#### MetricCard指标卡片
| 指标 | 行号 | 配置 |
|------|------|------|
| 心率 | 257-275 | icon="heart" color="red" |
| 血氧 | 276-291 | icon="oxygen" color="blue" |
| 体温 | 292-310 | icon="temperature" color="orange" |
| 血压 | 312-336 | icon="bloodpressure" color="purple" |
| 步数 | 337-347 | icon="steps" color="green" |

---

---

### 📁 18. 用户正念呼吸训练页面

#### 文件路径
```
src/app/user/mindful-breathing/page.tsx
```

#### 说明
- 用户独有功能
- 呼吸训练指导

---

---

### 📁 19. 用户心率详情页面

#### 文件路径
```
src/app/user/heart-rate/page.tsx
```

---

---

### 📁 20. 用户血压详情页面

#### 文件路径
```
src/app/user/blood-pressure/page.tsx
```

---

---

### 📁 21. 用户血氧监测页面

#### 文件路径
```
src/app/user/blood-oxygen/page.tsx
```

---

---

### 📁 22. 用户体温监测页面

#### 文件路径
```
src/app/user/body-temperature/page.tsx
```

---

---

### 📁 23. 用户压力与情绪页面

#### 文件路径
```
src/app/user/stress-mood/page.tsx
```

---

---

### 📁 24. 用户血管评估页面

#### 文件路径
```
src/app/user/vascular-assessment/page.tsx
```

---

---

### 📁 25. 用户健康历史页面

#### 文件路径
```
src/app/user/health-history/page.tsx
```

---

---

### 📁 26. 用户睡眠分析页面

#### 文件路径
```
src/app/user/sleep/page.tsx
```

---

---

### 📁 27. 用户步行追踪页面

#### 文件路径
```
src/app/user/exercise/page.tsx
```

---

---

### 📁 28. 用户专项运动页面

#### 文件路径
```
src/app/user/sport-training/page.tsx
```

---

---

### 📁 29. 用户设备管理页面

#### 文件路径
```
src/app/user/devices/page.tsx
```

---

---

### 📁 30. 用户报警记录页面

#### 文件路径
```
src/app/user/alarms/page.tsx
```

---

---

### 📁 31. 用户个人设置页面

#### 文件路径
```
src/app/user/settings/page.tsx
```

---

---

## 🟢 第三部分：后端角色（用户C负责）

---

### 📁 32. 登录API

#### 文件路径
```
src/app/api/login/route.js
```

#### 函数说明
| 函数 | 行号 | 功能 |
|------|------|------|
| parseRequiredText() | 8-14 | 验证必填文本 |
| POST() | 16-34 | 处理登录请求 |

---

---

### 📁 33. 仪表板API

#### 文件路径
```
src/app/api/dashboard/route.js
```

#### 方法
| 方法 | 功能 |
|------|------|
| GET | 获取仪表板数据 |

---

---

### 📁 34. 人员管理API

#### 文件路径
```
src/app/api/persons/route.js
```

#### 函数说明
| 函数 | 行号 | 功能 |
|------|------|------|
| GET | 66-77 | 获取所有人员 |
| POST | 79-121 | 新增人员 |
| PUT | 123-169 | 更新人员 |
| DELETE | 171-188 | 删除人员 |

---

---

### 📁 35. 设备管理API

#### 文件路径
```
src/app/api/devices/route.js
```

---

---

### 📁 36. 健康记录API

#### 文件路径
```
src/app/api/health-records/route.js
```

#### 函数说明
| 函数 | 行号 | 功能 |
|------|------|------|
| GET | 9-38 | 查询健康记录 |
| POST | 87-185 | 新增健康记录 |

---

---

### 📁 37. 报警记录API

#### 文件路径
```
src/app/api/alarm-records/route.js
```

#### 函数说明
| 函数 | 行号 | 功能 |
|------|------|------|
| GET | 6-71 | 查询报警记录 |
| PUT | 73-103 | 确认报警 |

---

---

### 📁 38. AI健康对话API（重点展示）

#### 文件路径
```
src/app/api/ai-health-chat/route.js
```

#### 函数说明
| 函数 | 行号 | 功能 |
|------|------|------|
| fetchOllamaModels() | 8-25 | 获取Ollama模型列表 |
| stripModelArtifacts() | 27-38 | 清理模型输出格式 |
| normalizeAnswer() | 75-95 | 标准化AI回答 |
| buildPrompt() | 113-155 | 构建完整提示词 |
| POST() | 157-226 | 处理AI对话请求 |

---

---

### 📁 39. AI健康概览API

#### 文件路径
```
src/app/api/ai-health-overview/route.js
```

---

---

### 📁 40. 阈值配置API

#### 文件路径
```
src/app/api/thresholds/route.js
```

---

---

### 📁 41. 数据库核心文件（重点展示）

#### 文件路径
```
src/lib/db-json.js
```

#### 核心函数
| 函数 | 大概行号 | 功能 |
|------|---------|------|
| initDB() | 47-65 | 初始化数据库 |
| saveDB() | 283-286 | 保存数据到文件 |

#### 数据表
| 表名 | 说明 |
|------|------|
| monitoredPersons | 人员管理 |
| users | 用户账号 |
| devices | 设备管理 |
| healthRecords | 健康记录 |
| alarms | 报警记录 |
| sleepRecords | 睡眠记录 |
| thresholds | 阈值配置 |

---

---

### 📁 42. 健康报警生成

#### 文件路径
```
src/lib/health-alerts.js
```

---

---

## 📦 第四部分：共享组件（所有角色共用）

---

### 📁 43. Header管理员头部组件

#### 文件路径
```
src/components/layout/header.tsx
```

#### 功能位置
| 功能 | 行号 | 说明 |
|------|------|------|
| 人员选择按钮 | 78-84 | 点击展开人员列表 |
| 报警数Badge | 135-138 | 显示未读报警数 |

---

---

### 📁 44. UserHeader用户头部组件

#### 文件路径
```
src/components/layout/user-header.tsx
```

---

---

### 📁 45. AdminSidebar管理员侧边栏

#### 文件路径
```
src/components/layout/admin-sidebar.tsx
```

#### 导航配置（第44-72行）
| 序号 | 导航项 | 页面位置 | 是否独有 |
|------|--------|---------|---------|
| 1 | 健康总览 | /admin | 复用 |
| 2 | 心率监测（分组） | - | 复用 |
| 3 | 血压监测（分组） | - | 复用 |
| 4 | 血氧监测 | /admin/blood-oxygen | 复用 |
| 5 | 体温监测 | /admin/body-temperature | 复用 |
| 6 | 历史健康数据 | /admin/health-history | 复用 |
| 7 | 睡眠分析 | /admin/sleep | 复用 |
| 8 | 步行追踪 | /admin/exercise | 复用 |
| 9 | 专项运动 | /admin/sport-training | 复用 |
| 10 | 报警记录 | /admin/alarms | 复用 |
| 11 | 设备管理 | /admin/devices | 管理员独有 ⭐ |
| 12 | 人员管理 | /admin/persons | 管理员独有 ⭐ |
| 13 | 系统设置 | /admin/settings | 复用 |

---

---

### 📁 46. UserSidebar用户侧边栏

#### 文件路径
```
src/components/layout/user-sidebar.tsx
```

#### 导航配置（第43-71行）
| 序号 | 导航项 | 页面位置 | 是否独有 |
|------|--------|---------|---------|
| 1 | 健康总览 | /user | 复用 |
| 2 | 正念呼吸训练 | /user/mindful-breathing | 用户独有 ⭐ |
| 3 | 心率监测（分组） | - | 复用 |
| 4 | 血压监测（分组） | - | 复用 |
| 5 | 血氧监测 | /user/blood-oxygen | 复用 |
| 6 | 体温监测 | /user/body-temperature | 复用 |
| 7 | 历史健康数据 | /user/health-history | 复用 |
| 8 | 睡眠分析 | /user/sleep | 复用 |
| 9 | 步行追踪 | /user/exercise | 复用 |
| 10 | 专项运动 | /user/sport-training | 复用 |
| 11 | 设备管理 | /user/devices | 复用 |
| 12 | 报警记录 | /user/alarms | 复用 |
| 13 | 个人设置 | /user/settings | 用户独有 ⭐ |

---

---

### 📁 47. HealthAiInsight AI健康解读组件

#### 文件路径
```
src/components/dashboard/health-ai-insight.tsx
```

#### 详细功能位置
| 功能 | 行号 | 说明 |
|------|------|------|
| 显示大模型名 | 306-310 | Badge显示当前模型名 |
| 刷新解读按钮 | 311-314 | 调用loadInsight()函数 |
| 总体判断显示 | 330-336 | 显示insight.summary |
| 重点关注显示 | 338-355 | 显示insight.risks |
| 今日建议显示 | 357-374 | 显示insight.suggestions |
| 打开健康问答按钮 | 394-397 | 打开对话弹窗 |
| 常用问题快捷按钮 | 460-473 | 4个常用问题按钮 |
| 清空对话按钮 | 495-498 | 清空历史对话 |
| 发送问题按钮 | 499-507 | 发送问题给AI |
| 是否结合健康数据开关 | 452-457 | Switch组件 |
| 对话消息显示 | 417-430 | 显示用户和AI对话 |

#### 函数位置
| 函数 | 行号 | 功能 |
|------|------|------|
| loadInsight() | 148-183 | 加载AI健康解读 |
| askQuestion() | 236-290 | 发送AI问题 |
| clearChat() | 226-234 | 清空对话 |

#### 状态变量位置
| 变量 | 行号 | 说明 |
|------|------|------|
| modelName | 96 | 大模型名称 |
| insight | 97 | AI解读结果 |
| chatMessages | 105 | 对话历史 |
| chatUseHealthData | 107 | 是否结合健康数据 |

---

---

### 📁 48. MetricCard健康指标卡片组件

#### 文件路径
```
src/components/dashboard/metric-card.tsx
```

#### 功能位置
| 功能 | 行号 | 说明 |
|------|------|------|
| 指标标题 | 136 | 显示"心率"、"血氧"等 |
| 指标数值 | 138-140 | 显示主要数值 |
| 血压第2数值 | 142-150 | 血压特有，显示舒张压 |
| 单位显示 | 141 | 显示bpm、%、°C等 |
| 状态显示 | 164-182 | 显示"正常"、"偏高"、"偏低" |
| 阈值范围显示 | 192-198 | 显示正常范围 |
| 步数进度条 | 201-210 | 显示步数目标进度 |
| 更新时间显示 | 214-219 | 显示最后更新时间 |

#### 图标映射（第26-32行）
| 图标名 | 图标组件 |
|--------|---------|
| heart | Heart |
| oxygen | Droplets |
| temperature | Thermometer |
| steps | Footprints |
| bloodpressure | Activity |

#### 颜色配置（第34-75行）
| 颜色 | 用途 |
|------|------|
| red | 心率 |
| blue | 血氧 |
| orange | 体温 |
| green | 步数 |
| purple | 血压 |

---

---

### 📁 49. HealthScore健康评分组件

#### 文件路径
```
src/components/dashboard/health-score.tsx
```

---

---

### 📁 50. HeartRateTrend心率趋势图组件

#### 文件路径
```
src/components/dashboard/heart-rate-trend.tsx
```

---

---

### 📁 51. SleepSummary睡眠摘要组件

#### 文件路径
```
src/components/dashboard/sleep-summary.tsx
```

---

---

### 📁 52. AlarmSummary报警摘要组件

#### 文件路径
```
src/components/dashboard/alarm-summary.tsx
```

---

---

## ❓ 老师可能问的问题快速查找表

---

### 显示相关
| 问题 | 位置 | 行号 |
|------|------|------|
| 大模型名显示在哪？ | src/components/dashboard/health-ai-insight.tsx | 306-310 |
| 健康评分在哪？ | src/components/dashboard/health-score.tsx | - |
| 心率数值在哪？ | src/components/dashboard/metric-card.tsx | 138-140 |
| 报警数Badge在哪？ | src/components/layout/header.tsx | 135-138 |
| 人员选择在哪？ | src/components/layout/header.tsx | 78-84 |

---

### 按钮相关
| 问题 | 位置 | 行号 |
|------|------|------|
| 刷新解读按钮在哪？ | src/components/dashboard/health-ai-insight.tsx | 311-314 |
| 发送问题按钮在哪？ | src/components/dashboard/health-ai-insight.tsx | 499-507 |
| 清空对话按钮在哪？ | src/components/dashboard/health-ai-insight.tsx | 495-498 |
| 打开健康问答在哪？ | src/components/dashboard/health-ai-insight.tsx | 394-397 |

---

### 函数相关
| 问题 | 位置 | 行号 |
|------|------|------|
| loadInsight()在哪？ | src/components/dashboard/health-ai-insight.tsx | 148-183 |
| askQuestion()在哪？ | src/components/dashboard/health-ai-insight.tsx | 236-290 |
| clearChat()在哪？ | src/components/dashboard/health-ai-insight.tsx | 226-234 |
| loadDashboard()在哪？ | src/app/admin/page.tsx 或 user/page.tsx | admin:98-131, user:111-143 |

---

### API相关
| 问题 | 位置 |
|------|------|
| 登录API在哪？ | src/app/api/login/route.js |
| AI对话API在哪？ | src/app/api/ai-health-chat/route.js |
| 人员管理API在哪？ | src/app/api/persons/route.js |
| 健康记录API在哪？ | src/app/api/health-records/route.js |
| 报警记录API在哪？ | src/app/api/alarm-records/route.js |

---

### 数据库相关
| 问题 | 位置 |
|------|------|
| 数据库文件在哪？ | src/lib/db-json.js |
| 人员表在哪？ | src/lib/db-json.js 搜索monitoredPersons |
| 用户表在哪？ | src/lib/db-json.js 搜索users |
| 报警表在哪？ | src/lib/db-json.js 搜索alarms |

---

---

## 📊 分工说明

| 角色 | 负责内容 |
|------|---------|
| 👤 用户B（用户前端） | src/app/user/ 所有页面 |
| 👨‍💼 用户A（管理员前端） | src/app/admin/ 所有页面 |
| 🔧 用户C（后端） | src/app/api/ 所有API + src/lib/ 核心库 |

---

---

## 💡 VSCode快捷键提醒

| 快捷键 | 功能 |
|------|------|
| Ctrl + P | 快速打开文件 |
| Ctrl + G | 跳转指定行号 |
| Ctrl + F | 搜索当前文件 |
| Ctrl + Shift + F | 搜索整个项目 |
| Ctrl + P, 输入文件名 | 快速定位文件 |

---

---

**文档版本**：1.0
**创建日期**：2026-06-24
**用途**：答辩时在VSCode中快速向老师展示代码
