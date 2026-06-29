# [OPEN] blood-pressure-page-down

## Symptom
- 血压详情页提示“无法访问此页面”

## Scope
- 目标页面：`/blood-pressure`
- 最近改动：移植心率详情页的缩放拖动交互到血压趋势图

## Hypotheses
1. `blood-pressure/page.tsx` 新增缩放/拖动逻辑引用了未定义值，导致客户端运行时报错。
2. 新增透明交互层或原生 `wheel` 监听访问了空 `ref` 或无效 DOM，导致页面挂掉。
3. `Recharts` 数值时间轴配置与当前数据结构不兼容，触发运行时异常。
4. 路由本身返回 500，属于编译失败或服务端渲染异常，而非纯前端交互问题。

## Evidence Plan
- 获取 `/blood-pressure` 的 HTTP 状态
- 获取开发服务最新输出
- 获取 `blood-pressure/page.tsx` 的诊断信息
- 只在必要时加入最小化插桩
