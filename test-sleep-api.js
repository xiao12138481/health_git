// 测试睡眠报告API
const testSleepApi = async () => {
  try {
    console.log('测试睡眠报告API...');
    
    // 首先检查是否有用户数据
    const usersResponse = await fetch('http://localhost:3001/api/persons');
    const usersData = await usersResponse.json();
    
    console.log('用户数据:', JSON.stringify(usersData, null, 2));
    
    if (!usersData.persons || usersData.persons.length === 0) {
      console.log('没有用户数据，尝试创建测试数据...');
      
      // 创建测试用户
      const createUserResponse = await fetch('http://localhost:3001/api/persons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: '测试用户',
          age: 30,
          gender: '男',
          height: 175,
          weight: 70
        }),
      });
      
      const newUser = await createUserResponse.json();
      console.log('创建的用户:', JSON.stringify(newUser, null, 2));
    }
    
    // 再次获取用户
    const usersResponse2 = await fetch('http://localhost:3001/api/persons');
    const usersData2 = await usersResponse2.json();
    
    const personId = usersData2.persons[0].id;
    console.log('使用用户ID:', personId);
    
    // 创建测试睡眠记录
    console.log('创建测试睡眠记录...');
    const sleepRecord = {
      person_id: personId,
      start_time: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8小时前
      end_time: new Date().toISOString(),
      deep_sleep_min: 120,
      light_sleep_min: 240,
      rem_sleep_min: 90,
      awake_min: 30,
      score: 85,
      created_at: new Date().toISOString()
    };
    
    // 注意：这里需要根据实际的API端点来创建睡眠记录
    // 由于不知道具体的端点，我们直接测试报告生成
    
    console.log('\n测试规则引擎报告生成...');
    const rulesResponse = await fetch('http://localhost:3001/api/sleep-reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        person_id: personId,
        use_ai: false
      }),
    });
    
    const rulesResult = await rulesResponse.json();
    console.log('规则引擎结果:', JSON.stringify(rulesResult, null, 2));
    
    if (rulesResult.success) {
      console.log('✅ 规则引擎报告生成成功!');
    }
    
    // 等待一下，然后测试AI报告
    console.log('\n等待2秒后测试AI报告生成...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('测试AI报告生成...');
    const aiResponse = await fetch('http://localhost:3001/api/sleep-reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        person_id: personId,
        use_ai: true
      }),
    });
    
    const aiResult = await aiResponse.json();
    console.log('AI生成结果:', JSON.stringify(aiResult, null, 2));
    
    if (aiResult.success) {
      console.log('✅ AI报告生成成功!');
      console.log('报告摘要:', aiResult.report?.report_summary || '无摘要');
      console.log('生成方式:', aiResult.report?.generated_by || '未知');
    } else {
      console.error('❌ AI报告生成失败:', aiResult.error);
    }
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
    console.error('错误堆栈:', error.stack);
  }
};

// 运行测试
testSleepApi();