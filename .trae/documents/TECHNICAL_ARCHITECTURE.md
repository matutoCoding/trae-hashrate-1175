## 1. 架构设计

```mermaid
graph TB
    A["浏览器层"] --> B["React 18 UI 层"]
    B --> C["Zustand 状态管理层"]
    C --> D["业务逻辑层(Services)"]
    D --> E["LocalStorage 持久化层"]
    D --> F["工具函数层(Utils)"]
    
    subgraph "UI 组件"
        B1["页面组件(Pages)"]
        B2["通用组件(Components)"]
        B3["路由(Router)"]
    end
    
    subgraph "状态管理"
        C1["维护师 Store"]
        C2["客户 Store"]
        C3["派单 Store"]
        C4["额度 Store"]
        C5["消费记录 Store"]
    end
    
    B --> B1
    B --> B2
    B --> B3
    C --> C1
    C --> C2
    C --> C3
    C --> C4
    C --> C5
```

## 2. 技术描述

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite 5
- **样式方案**: Tailwind CSS 3
- **状态管理**: Zustand
- **路由管理**: React Router DOM 6
- **图标库**: Lucide React
- **数据持久化**: LocalStorage (纯前端 Mock 数据)
- **初始化工具**: vite-init

## 3. 路由定义

| 路由 | 页面组件 | 用途 |
|-------|---------|-------|
| `/` | Dashboard | 仪表盘 - 数据概览 |
| `/schedule` | Schedule | 维护排期 - 日历视图与派单管理 |
| `/conflicts` | Conflicts | 冲突校验 - 冲突列表与处理 |
| `/quota` | Quota | 额度管控 - 客户额度管理 |
| `/consumption` | Consumption | 消费明细 - 服务记录与账单 |
| `/maintainers` | Maintainers | 维护师管理 - 基础数据 |
| `/customers` | Customers | 客户管理 - 基础数据 |

## 4. 数据模型

### 4.1 ER 图

```mermaid
erDiagram
    CUSTOMER ||--o{ AQUARIUM : owns
    CUSTOMER ||--o{ QUOTA : has
    CUSTOMER ||--o{ ORDER : places
    MAINTAINER ||--o{ ORDER : serves
    ORDER ||--o{ WATER_TEST : contains
    ORDER ||--o{ CONSUMPTION : generates
    QUOTA ||--o{ QUOTA_RESET_LOG : produces

    CUSTOMER {
        string id PK
        string name
        string phone
        string address
        string tier
        datetime createdAt
    }

    AQUARIUM {
        string id PK
        string customerId FK
        string name
        number capacity
        string type
        string note
    }

    MAINTAINER {
        string id PK
        string name
        string phone
        string[] skills
        string workStartTime
        string workEndTime
        boolean active
    }

    ORDER {
        string id PK
        string customerId FK
        string maintainerId FK
        string aquariumId FK
        string serviceType
        datetime startTime
        datetime endTime
        string status
        boolean isFree
        number fee
        string note
    }

    WATER_TEST {
        string id PK
        string orderId FK
        number ph
        number temperature
        number ammonia
        number nitrite
        number nitrate
        string note
        datetime testedAt
    }

    QUOTA {
        string id PK
        string customerId FK
        number monthlyFreeQuota
        number usedQuota
        string period
        datetime lastResetAt
    }

    QUOTA_RESET_LOG {
        string id PK
        string quotaId FK
        number previousUsed
        number resetTo
        datetime resetAt
    }

    CONSUMPTION {
        string id PK
        string orderId FK
        string customerId FK
        string type
        number amount
        string description
        datetime createdAt
    }
```

### 4.2 核心数据类型定义

```typescript
// 客户
interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  tier: 'standard' | 'premium' | 'vip';
  aquariums: Aquarium[];
  createdAt: string;
}

// 鱼缸
interface Aquarium {
  id: string;
  name: string;
  capacity: number;
  type: 'freshwater' | 'saltwater' | 'planted';
  note?: string;
}

// 维护师
interface Maintainer {
  id: string;
  name: string;
  phone: string;
  skills: string[];
  workStartTime: string;
  workEndTime: string;
  active: boolean;
}

// 派单状态
type OrderStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

// 派单
interface Order {
  id: string;
  customerId: string;
  maintainerId: string;
  aquariumId: string;
  serviceType: 'routine' | 'deep_clean' | 'water_change' | 'repair' | 'emergency';
  startTime: string;
  endTime: string;
  status: OrderStatus;
  isFree: boolean;
  fee: number;
  note?: string;
}

// 水质检测
interface WaterTest {
  id: string;
  orderId: string;
  ph: number;
  temperature: number;
  ammonia: number;
  nitrite: number;
  nitrate: number;
  note?: string;
  testedAt: string;
}

// 额度
interface Quota {
  id: string;
  customerId: string;
  monthlyFreeQuota: number;
  usedQuota: number;
  period: string;
  lastResetAt: string;
}

// 消费记录
interface Consumption {
  id: string;
  orderId: string;
  customerId: string;
  type: 'free_service' | 'paid_service' | 'material';
  amount: number;
  description: string;
  createdAt: string;
}
```

## 5. 核心业务逻辑

### 5.1 冲突检测算法
```
函数: checkTimeConflict(maintainerId, startTime, endTime, excludeOrderId?)
1. 获取该维护师所有非取消状态的派单
2. 遍历每个派单，判断时段重叠:
   - 重叠条件: newStart < existingEnd AND newEnd > existingStart
3. 返回所有冲突的派单列表
```

### 5.2 额度管理规则
- 每月 1 日自动重置所有客户额度
- 免费派单优先扣减当月免费额度
- 额度用完后，新建派单自动标记为自费
- 取消派单时，若为当月免费派单则返还额度
- 额度不累加，跨月清零

### 5.3 状态管理划分
- `useMaintainerStore`: 维护师 CRUD、工作时段配置
- `useCustomerStore`: 客户 CRUD、鱼缸档案
- `useOrderStore`: 派单 CRUD、冲突检测、时段释放
- `useQuotaStore`: 额度查询、扣减、返还、重置
- `useConsumptionStore`: 消费记录、水质检测、账单生成
