# exception

```mermaid
flowchart TD
  x1(["Over 10% off"]) --> x2["Add reason and margin"]
  x2 --> x3["Director reviews"]
  x3 --> x4{"Approve?"}
  x4 -->|Yes| x5(["Log exception"])
  x4 -->|No| x6["Revise quote"]
  x6 --> x2
```
