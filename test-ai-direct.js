// 直接测试AI生成功能
const testAiDirect = async () => {
  try {
    console.log('直接测试AI生成功能...');
    
    // 创建一个简单的睡眠记录数据
    const sleepRecord = {
      id: 1,
      person_id: 1,
      start_time: '2026-06-22T22:00:00.000Z',
      end_time: '2026-06-23T06:00:00.000Z',
      deep_sleep_min: 120,
      light_sleep_min: 240,
      rem_sleep_min: 90,
      awake_min: 30,
      score: 85,
      created_at: new Date().toISOString()
    };
    
    const person = {
      id: 1,
      name: '测试用户',
      age: 30,
      gender: '男'
    };
    
    console.log('测试数据:');
    console.log('睡眠记录:', JSON.stringify(sleepRecord, null, 2));
    console.log('用户信息:', JSON.stringify(person, null, 2));
    
    // 直接调用AI生成函数（需要导入）
    console.log('\n注意：这个测试需要导入实际的AI生成函数');
    console.log('建议通过前端页面进行测试');
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
};

// 运行测试
testAiDirect();