# approval

```mermaid
flowchart TD
  a1(["Get request"]) --> a2{"Over 10% off?"}
  a2 -->|Yes| exception["Exception"]
  a2 -->|No| a3["Manager signs"]
  exception --> a4["Log approval ID"]
  a3 --> a4
  a4 --> a5(["Notify owner"])
```

## Subflows
- [exception](./exception.md)
