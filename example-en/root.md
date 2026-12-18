# root

```mermaid
flowchart TD
  %% rowOrder: received,quote,review,standard,approval,contract,submit,order,done
  subgraph sales ["Sales"]
    received(["New inquiry"])
    quote["Draft quote"]
  end
  subgraph pricing ["Pricing"]
    review{"Rate type"}
    standard["Use list price"]
    approval["Quote approval"]
    contract["Check contract"]
    submit["Send quote"]
  end
  subgraph operations ["Operations"]
    order["Log order"]
    done(["Order ready"])
  end
  received --> quote --> review
  review -->|List| standard
  review -->|Discount| approval
  review -->|Contract| contract
  standard --> submit
  approval --> submit
  contract --> submit
  submit --> order --> done
  %% duration[received]: 5
  %% note[received]: Check the customer, due date and quantity.
  %% duration[standard]: 10
  %% cost[standard]: 500
  %% duration[contract]: 15
  %% note[contract]: Check the expiry date.\nAsk Sales about pending renewals.
  %% duration[submit]: 5
  %% cost[submit]: 250
```

## Subflows
- [quote](./quote.md)
- [approval](./approval.md)
- [order](./order.md)
