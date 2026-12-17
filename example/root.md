# root

```mermaid
flowchart TD
  received(["引き合い受付"])
  quote["見積を作成"]
  review{"価格区分"}
  standard["標準単価を適用"]
  approval["見積承認"]
  contract["契約単価を照合"]
  submit["見積書を送付"]
  order["受注登録"]
  done(["手配完了"])
  subgraph sales["営業部"]
    received
    quote
  end
  subgraph pricing["価格管理"]
    review
    standard
    approval
    contract
    submit
  end
  subgraph operations["業務部"]
    order
    done
  end
  received --> quote --> review
  review -->|標準| standard
  review -->|値引き| approval
  review -->|個別契約| contract
  standard --> submit
  approval --> submit
  contract --> submit
  submit --> order --> done
```

## 関連フロー (Drill Down)
- [quote](./quote.md)
- [approval](./approval.md)
- [order](./order.md)
