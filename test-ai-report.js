// 测试AI报告生成功能
const testAiReport = async () => {
  try {
    console.log('开始测试AI报告生成...');
    
    // 首先获取一个用户ID
    const usersResponse = await fetch('http://localhost:3000/api/persons');
    const usersData = await usersResponse.json();
    
    if (!usersData.persons || usersData.persons.length === 0) {
      console.error('没有找到用户数据');
      return;
    }
    
    const personId = usersData.persons[0].id;
    console.log('使用用户ID:', personId);
    
    // 获取睡眠记录
    const sleepResponse = await fetch(`http://localhost:3000/api/sleep-records?person_id=${personId}`);
    const sleepData = await sleepResponse.json();
    
    if (!sleepData.sleep_records || sleepData.sleep_records.length === 0) {
      console.error('没有找到睡眠记录');
      return;
    }
    
    const sleepRecordId = sleepData.sleep_records[0].id;
    console.log('使用睡眠记录ID:', sleepRecordId);
    
    // 测试AI生成报告
    console.log('调用AI生成报告API...');
    const startTime = Date.now();
    
    const response = await fetch('http://localhost:3000/api/sleep-reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        person_id: personId,
        sleep_record_id: sleepRecordId,
        use_ai: true
      }),
    });
    
    const endTime = Date.now();
    console.log(`API调用耗时: ${endTime - startTime}ms`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API调用失败:', response.status, errorText);
      return;
    }
    
    const result = await response.json();
    console.log('API响应:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('✅ AI报告生成成功!');
      console.log('报告标题:', result.report.report_title);
      console.log('报告摘要:', result.report.report_summary);
      console.log('生成方式:', result.report.generated_by);
      console.log('消息:', result.message);
    } else {
      console.error('❌ AI报告生成失败:', result.error);
    }
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
};

// 运行测试
testAiReport();