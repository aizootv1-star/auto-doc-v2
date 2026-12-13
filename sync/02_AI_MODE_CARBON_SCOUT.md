# 02 · Google AI Mode (`4 Carbon`) Research & Claim Ledger Prompt

Open **`google.com` -> `AI Mode` -> select Model `4 Carbon • Most complex work`** (you can attach PDFs via `Files`/`Drive`). Replace `<TOPIC>` and run:

```text
Act as an investigative documentary researcher using the File Method ("कागज़ बोलते हैं").
Research topic: "<TOPIC>"

Use Google Search aggressively across primary filings (SEBI, RBI, MCA/ROC, NCLT, SEC, annual reports, court orders, government budgets, credible investigative journalism).
Find:
1. THE ONE NUMBER (most shocking concrete number around which the story turns).
2. Popular Narrative vs Document Contradiction (what people think vs what the filing actually shows).
3. Exact timeline milestones, unit-economics breakdown per ₹100 / $100, and geographic/entity flows if any.
4. Verification & source URLs for EVERY number, date, quote, and allegation. NEVER invent numbers.

Return ONLY one fenced ```json block matching this exact schema (ready for scripts/bridge_import.py):
{
  "episode": "<kebab-case-slug>",
  "oneNumber": "<exact hook stat>",
  "contradiction": {"popular": "...", "document": "..."},
  "claims": [
    {
      "id": "C01",
      "beat": "b00",
      "text": "<exact verifiable factual claim>",
      "type": "number|date|event|allegation|quote|legal",
      "value": "<exact number/date/pct>",
      "framing": "fact|reported|alleged",
      "sensitive": false,
      "confidence": "high|medium",
      "attribution": "<only if reported/alleged>",
      "sources": [
        {
          "kind": "primary|court_order|regulator|data|news",
          "title": "<Exact Report/Filing Name & Year>",
          "url": "<https://...>",
          "locator": "<p.47 / Section 4.2>",
          "retrieved": "YYYY-MM-DD"
        }
      ]
    }
  ]
}
```
