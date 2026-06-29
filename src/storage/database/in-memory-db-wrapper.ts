// 内存数据库包装器 - 提供与 drizzle 兼容的 API
import inMemoryDb from "./in-memory-db";

// 为了保持 API 兼容性，我们导出一个对象
export const db = {
  // 人员表操作
  monitoredPersons: {
    insert: (data: any) => ({
      values: (values: any) => ({
        execute: async () => inMemoryDb.insertPersons(Array.isArray(values) ? values : [values])
      })
    }),
    select: () => ({
      from: () => ({
        where: (condition: any) => ({
          limit: (count: number) => ({
            execute: async () => {
              const all = inMemoryDb.getAllPersons();
              // 简单的条件判断
              if (condition && condition.status) {
                return all.filter(p => p.status === condition.status);
              }
              return all.slice(0, count);
            }
          }),
          execute: async () => inMemoryDb.getAllPersons()
        }),
        orderBy: () => ({
          execute: async () => inMemoryDb.getAllPersons()
        }),
        execute: async () => inMemoryDb.getAllPersons()
      }),
      where: (condition: any) => ({
        execute: async () => {
          const all = inMemoryDb.getAllPersons();
          if (condition && condition.id) {
            const person = inMemoryDb.getPersonById(condition.id);
            return person ? [person] : [];
          }
          return all;
        }
      })
    }),
    update: (data: any) => ({
      where: (condition: any) => ({
        set: (values: any) => ({
          execute: async () => []
        })
      })
    })
  },
  
  // 设备表操作
  devices: {
    select: () => ({
      from: () => ({
        execute: async () => inMemoryDb.getAllDevices()
      }),
      leftJoin: () => ({
        execute: async () => {
          const devices = inMemoryDb.getAllDevices();
          const persons = inMemoryDb.getAllPersons();
          return devices.map(d => ({
            devices: d,
            monitored_persons: persons.find(p => p.id === d.person_id)
          }));
        }
      })
    })
  },
  
  // 健康记录表操作
  healthRecords: {
    insert: (data: any) => ({
      values: (values: any) => ({
        execute: async () => inMemoryDb.insertHealthRecords(Array.isArray(values) ? values : [values])
      })
    }),
    select: () => ({
      from: () => ({
        where: (condition: any) => ({
          orderBy: () => ({
            limit: (count: number) => ({
              execute: async () => {
                if (condition && condition.person_id) {
                  return inMemoryDb.getHealthRecordsByPersonId(condition.person_id, { limit: count, orderBy: 'recorded_at' });
                }
                return [];
              }
            }),
            execute: async () => {
              if (condition && condition.person_id) {
                return inMemoryDb.getHealthRecordsByPersonId(condition.person_id);
              }
              return [];
            }
          }),
          execute: async () => {
            if (condition && condition.person_id) {
              return inMemoryDb.getHealthRecordsByPersonId(condition.person_id);
            }
            return [];
          }
        }),
        execute: async () => []
      })
    })
  },
  
  // 睡眠记录表操作
  sleepRecords: {
    insert: (data: any) => ({
      values: (values: any) => ({
        execute: async () => inMemoryDb.insertSleepRecords(Array.isArray(values) ? values : [values])
      })
    }),
    select: () => ({
      from: () => ({
        where: (condition: any) => ({
          orderBy: () => ({
            limit: (count: number) => ({
              execute: async () => {
                if (condition && condition.person_id) {
                  return inMemoryDb.getSleepRecordsByPersonId(condition.person_id, { limit: count });
                }
                return [];
              }
            }),
            execute: async () => {
              if (condition && condition.person_id) {
                return inMemoryDb.getSleepRecordsByPersonId(condition.person_id);
              }
              return [];
            }
          }),
          execute: async () => {
            if (condition && condition.person_id) {
              return inMemoryDb.getSleepRecordsByPersonId(condition.person_id);
            }
            return [];
          }
        })
      })
    })
  },
  
  // 报警记录表操作
  alarmRecords: {
    insert: (data: any) => ({
      values: (values: any) => ({
        execute: async () => inMemoryDb.insertAlarmRecords(Array.isArray(values) ? values : [values])
      })
    }),
    select: () => ({
      from: () => ({
        where: (condition: any) => ({
          orderBy: () => ({
            limit: (count: number) => ({
              execute: async () => {
                let records: any[] = [];
                if (condition && condition.person_id) {
                  records = inMemoryDb.getAlarmRecordsByPersonId(condition.person_id, { 
                    acknowledged: condition.is_acknowledged,
                    limit: count
                  });
                }
                // 添加人员信息
                const persons = inMemoryDb.getAllPersons();
                return records.map(r => ({
                  ...r,
                  monitored_persons: persons.find(p => p.id === r.person_id)
                }));
              }
            }),
            execute: async () => {
              let records: any[] = [];
              if (condition && condition.person_id) {
                records = inMemoryDb.getAlarmRecordsByPersonId(condition.person_id, {
                  acknowledged: condition.is_acknowledged
                });
              }
              const persons = inMemoryDb.getAllPersons();
              return records.map(r => ({
                ...r,
                monitored_persons: persons.find(p => p.id === r.person_id)
              }));
            }
          }),
          execute: async () => []
        }),
        leftJoin: () => ({
          where: (condition: any) => ({
            orderBy: () => ({
              limit: (count: number) => ({
                execute: async () => {
                  let records: any[] = [];
                  if (condition && condition.person_id) {
                    records = inMemoryDb.getAlarmRecordsByPersonId(condition.person_id, {
                      acknowledged: condition.is_acknowledged,
                      limit: count
                    });
                  }
                  const persons = inMemoryDb.getAllPersons();
                  return records.map(r => ({
                    alarm_records: r,
                    monitored_persons: persons.find(p => p.id === r.person_id)
                  }));
                }
              }),
              execute: async () => {
                let records: any[] = [];
                if (condition && condition.person_id) {
                  records = inMemoryDb.getAlarmRecordsByPersonId(condition.person_id, {
                    acknowledged: condition.is_acknowledged
                  });
                }
                const persons = inMemoryDb.getAllPersons();
                return records.map(r => ({
                  alarm_records: r,
                  monitored_persons: persons.find(p => p.id === r.person_id)
                }));
              }
            })
          }),
          orderBy: () => ({
            limit: (count: number) => ({
              execute: async () => {
                // 获取所有报警记录
                const persons = inMemoryDb.getAllPersons();
                let allRecords: any[] = [];
                for (const person of persons) {
                  const records = inMemoryDb.getAlarmRecordsByPersonId(person.id);
                  allRecords = allRecords.concat(records.map(r => ({
                    alarm_records: r,
                    monitored_persons: person
                  })));
                }
                return allRecords.slice(0, count);
              }
            })
          })
        })
      })
    }),
    update: (data: any) => ({
      where: (condition: any) => ({
        set: (values: any) => ({
          execute: async () => {
            if (condition && condition.id) {
              inMemoryDb.updateAlarmRecord(condition.id, values);
            }
            return [];
          }
        })
      })
    })
  },
  
  // 阈值配置表操作
  thresholdConfigs: {
    insert: (data: any) => ({
      values: (values: any) => ({
        execute: async () => inMemoryDb.insertThresholdConfigs(Array.isArray(values) ? values : [values])
      })
    }),
    select: () => ({
      from: () => ({
        where: (condition: any) => ({
          limit: (count: number) => ({
            execute: async () => {
              if (condition && condition.person_id) {
                const threshold = inMemoryDb.getThresholdByPersonId(condition.person_id);
                return threshold ? [threshold] : [];
              }
              return [];
            }
          }),
          execute: async () => {
            if (condition && condition.person_id) {
              const threshold = inMemoryDb.getThresholdByPersonId(condition.person_id);
              return threshold ? [threshold] : [];
            }
            return [];
          }
        })
      })
    }),
    update: (data: any) => ({
      where: (condition: any) => ({
        set: (values: any) => ({
          execute: async () => {
            if (condition && condition.person_id) {
              inMemoryDb.updateThresholdConfig(condition.person_id, values);
            }
            return [];
          }
        })
      })
    })
  }
};

// 导出一个 isInitialized 检查器
export const dbHelper = {
  isInitialized: () => inMemoryDb.isInitialized(),
  setInitialized: (val: boolean) => inMemoryDb.setInitialized(val),
  getAllPersons: () => inMemoryDb.getAllPersons(),
  getPersonById: (id: number) => inMemoryDb.getPersonById(id),
  getHealthRecordsByPersonId: (id: number, opts?: any) => inMemoryDb.getHealthRecordsByPersonId(id, opts),
  getSleepRecordsByPersonId: (id: number, opts?: any) => inMemoryDb.getSleepRecordsByPersonId(id, opts),
  getAlarmRecordsByPersonId: (id: number, opts?: any) => inMemoryDb.getAlarmRecordsByPersonId(id, opts),
  getThresholdByPersonId: (id: number) => inMemoryDb.getThresholdByPersonId(id),
  insertPersons: (data: any) => inMemoryDb.insertPersons(data),
  insertDevices: (data: any) => inMemoryDb.insertDevices(data),
  insertThresholdConfigs: (data: any) => inMemoryDb.insertThresholdConfigs(data),
  insertHealthRecords: (data: any) => inMemoryDb.insertHealthRecords(data),
  insertAlarmRecords: (data: any) => inMemoryDb.insertAlarmRecords(data),
  insertSleepRecords: (data: any) => inMemoryDb.insertSleepRecords(data),
  updateAlarmRecord: (id: number, data: any) => inMemoryDb.updateAlarmRecord(id, data),
  updateThresholdConfig: (personId: number, data: any) => inMemoryDb.updateThresholdConfig(personId, data)
};