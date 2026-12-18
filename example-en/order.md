# order

```mermaid
flowchart TD
  o1(["Receive order"]) --> o2["Check quote ID"]
  o2 --> o3["Enter order"]
  o3 --> o4["Notify shipping"]
  o4 --> o5(["Order logged"])
```
