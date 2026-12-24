# Rate card & service specification inputs (owner template)

> Fill in only what you have confirmed. **Leave a cell blank if unknown** - the quotation engine reports missing rates instead of estimating. Do not guess.
>
> Rates go to `data/rate-card.json` (see the format below the tables). The dashboard calculator at `/admin/rates` shows which rates are still missing.

## A. Global defaults

| Setting | Value (₹ / %) | Notes |
| --- | --- | --- |
| Wastage % | | Applied to the job subtotal |
| Margin % | | Applied to cost to get the selling price |

## B. Per-service rates (all amounts in INR)

| Service | Setup charge | Base price / piece | Price / sq in | Reference GSM | Price / GSM step | Price / extra colour | Double-side multiplier |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Packaging / Cardboard Bulk Printing | | | | | | | |
| Flute Board Printing | | | | | | | |
| Cloth Printing (T-Shirts & Cloth Flags) | | | | | | | |
| Brochures / Catalogues | | | | | | | |
| Flyers / Pamphlets | | | | | | | |
| ID Cards | | | | | | | |
| Bill Books / Voucher Books | | | | | | | |
| Letterheads Printing | | | | | | | |
| Visiting Cards | | | | | | | |
| Packing Pouches Printing | | | | | | | |
| Labels / Stickers | | | | | | | |
| Screen Printing | | | | | | | |
| Gift Items Printing | | | | | | | |
| Flex & Vinyl Printing | | | | | | | |
| Jute Bags / Carry Bags Printing | | | | | | | |
| Hoarding / Stalls / Standees Making | | | | | | | |
| Key Chains Printing | | | | | | | |
| OP Files, X-Ray Covers, Report Covers | | | | | | | |

## C. Finishing add-ons (per piece, INR)

| Service | Finishing option | Rate |
| --- | --- | --- |
| | e.g. lamination / matte | |
| | e.g. spot UV | |
| | e.g. foiling | |
| | e.g. die-cut | |

## D. Service specifications

| Service | What is included | Standard sizes | Materials / GSM | Minimum quantity | Notes |
| --- | --- | --- | --- | --- | --- |
| Packaging / Cardboard Bulk Printing | | | | | |
| Flute Board Printing | | | | | |
| Cloth Printing (T-Shirts & Cloth Flags) | | | | | |
| Brochures / Catalogues | | | | | |
| Flyers / Pamphlets | | | | | |
| ID Cards | | | | | |
| Bill Books / Voucher Books | | | | | |
| Letterheads Printing | | | | | |
| Visiting Cards | | | | | |
| Packing Pouches Printing | | | | | |
| Labels / Stickers | | | | | |
| Screen Printing | | | | | |
| Gift Items Printing | | | | | |
| Flex & Vinyl Printing | | | | | |
| Jute Bags / Carry Bags Printing | | | | | |
| Hoarding / Stalls / Standees Making | | | | | |
| Key Chains Printing | | | | | |
| OP Files, X-Ray Covers, Report Covers | | | | | |

## E. JSON format for `data/rate-card.json`

```json
{
  "currency": "INR",
  "confirmed": true,
  "updated": "YYYY-MM-DD",
  "defaults": { "wastagePct": 0, "marginPct": 0 },
  "services": {
    "visiting-card-printing": {
      "setup": 0,
      "perUnit": 0,
      "perSqIn": 0,
      "perGsm": 0,
      "baseGsm": 0,
      "perColour": 0,
      "doubleSideMultiplier": 1,
      "finishing": { "lamination": 0 }
    }
  }
}
```

Set `"confirmed": true` only after every rate has been checked by the owner.
