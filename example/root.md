# root

```mermaid
flowchart TD
  %% rowOrder: received,quote,review,standard,approval,contract,submit,order,done
  subgraph sales ["営業部"]
    received(["引き合い受付"])
    quote["見積を作成"]
  end
  subgraph pricing ["価格管理"]
    review{"価格区分"}
    standard["標準単価を適用"]
    approval["見積承認"]
    contract["契約単価を照合"]
    submit["見積書を送付"]
  end
  subgraph operations ["業務部"]
    order["受注登録"]
    done(["手配完了"])
  end
  received --> quote --> review
  review -->|標準| standard
  review -->|値引き| approval
  review -->|個別契約| contract
  standard --> submit
  approval --> submit
  contract --> submit
  submit --> order --> done
  %% duration[received]: 5
  %% note[received]: 顧客名、希望納期、数量を確認する。
  %% duration[standard]: 10
  %% cost[standard]: 500
  %% duration[contract]: 15
  %% note[contract]: 有効期限を確認する。\n契約更新中の場合は営業部へ照会する。
  %% duration[submit]: 5
  %% cost[submit]: 250
```

## 関連フロー (Drill Down)
- [quote](./quote.md)
- [approval](./approval.md)
- [order](./order.md)
