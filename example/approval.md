# approval

```mermaid
flowchart TD
  a1(["申請を受領"]) --> a2{"値引き率が10%超？"}
  a2 -->|はい| exception["例外承認"]
  a2 -->|いいえ| a3["営業課長が承認"]
  exception --> a4["承認番号を記録"]
  a3 --> a4
  a4 --> a5(["担当者に通知"])
```

## 関連フロー (Drill Down)
- [exception](./exception.md)
