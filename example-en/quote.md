# quote

```mermaid
flowchart TD
  q1(["Quote request"]) --> q2["Check quantity and due date"]
  q2 --> q3["Look up prices"]
  q3 --> q4["Calculate total"]
  q4 --> q5(["Draft ready"])
```
