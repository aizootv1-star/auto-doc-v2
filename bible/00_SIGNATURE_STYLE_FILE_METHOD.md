# THE FILE METHOD (फ़ाइल मेथड): aapki signature style

> Goal: bheed jaisa nahi dikhna. Hindi business YouTube me sabse common recipe hai: stock footage + AI voice + "kahani" + gossip tone. Hum **kagaz (documents) ke saath, sabut dikhate hue, kuch useful sikhate hue** kahani sunayenge. Isko koi ek script-template se copy nahi kar sakta, kyunki iska fuel hai *asli research*.

**Tagline ideas:** "कागज़ बोलते हैं." / "फाइल खुली, कहानी बदली." (Absolute claim jaise "कागज़ झूठ नहीं बोलते" mat use karo: documents bhi galat ho sakte hain.)

## 7 Signature Moves (har episode me, fixed grammar)

| # | Move | Kya hai | Viewer ko kya milta hai | Engine style |
|---|------|---------|--------------------------|--------------|
| 1 | **एक नंबर (The One Number)** | Poora episode ek number ke around ghoomta hai ("11 दिन", "71 रुपये"). Pehle 3 second me dikhta hai, 3-4 baar lautta hai, end me uska matlab badal jaata hai. | Curiosity + closure (loop band hota hai) | `2.5d` counter or countdown (`data25d.variant:"counter"` or `"countdown"`) |
| 2 | **एग्ज़िबिट (Exhibit)** | Har bada claim ek asli document ke excerpt par: highlighter se line mark, label "EXHIBIT C · पेज 47". Narration me bhi bolo: "एग्ज़िबिट C, पेज 47". | Trust. Viewer khud verify kar sakta hai. Sabse bada "bheed se fark" | `evidence` (SceneShell), `dossier`, `archival` + `sourceCitation` |
| 3 | **उल्टा पढ़ना (Counter-Reading)** | "सब कहते हैं X. फाइलिंग कहती है Y." Popular story ko documents se challenge. | Insight, sirf summary nahi | `quote` (popular claim) -> `evidence` (document) |
| 4 | **पैसा कहाँ गया (Money Trail)** | Har episode me ek fixed visual: har 100 rupaye kahan gaye. Same design har baar. | Samajh + brand recall | `unitecon`, `network`, `candlestick`(area-trend) |
| 5 | **पहले से दिख रहा था (Red-Flag Replay)** | Last act: 3 warning signs jo collapse se pehle public documents me the, aur aam aadmi unhe 5 minute me kaise check kare. | **Utility**: save, share, rewatch, comments. Gossip channels ye nahi karte | `chapter` ("RED FLAG #1") + `spreadsheet`/`evidence` |
| 6 | **आपके लिए (Aapke Liye)** | 30-40 sec: ye cheez aapki EMI / SIP / job offer / UPI wallet / startup career se kaise judti hai. Education, advice nahi. | Personal relevance (India) | `2.5d` / `quote` / `unitecon` |
| 7 | **फेल्योर DNA स्कोर (Failure DNA)** | End me 5 axis ka fixed scorecard: Cash discipline, Unit economics, Governance, Product-market fit, Story-vs-Numbers (har axis 1-10). | Binge value: episodes ko compare kar sakte hain. Series ban jaati hai | `2d` bar-chart (`data2d.items`) |

## Sensory signature (`PRAMAN REKHA™ v2.0` — 13-Video + 119-Style Synthesis)
- **Tactile Foley > Riser Spam:** Mechanic-matched Foley (`stamp_slam`, `paper_tear`, `page_curl`, `page_flip_fast`, `typewriter_tick`, `splitflap_clack`, `marker_brush`, `brush_circle`, `curtain_wipe`, `clock_tick`, `geiger_tick`, `radar_ping`, `glitch_burst`, `shutter_snap`, `coin_clink`, `0.42s` `whip_air_04s`) with ZERO consecutive repeats and ZERO 3s `riser + down-bass` loops.
- **0.24s–0.38s Silence Pockets:** Pre-cut BGM duck before major cuts & `carbon` polarity flips, with tight `sub_pulse_tight` strictly capped at `<= 3` spaced climax moments per episode (`earshot_qa.py` verified) + 4 CC0 documentary BGMs (`bgm_calm`, `bgm_groove`, `bgm_tension`, `bgm_ticking`).
- **Ek voice locked:** `gemini-3.8-flash-tts` (`Enceladus` verbatim documentary style). Mixed voices nahi.
- **Visual (`PRAMAN REKHA™` #119):** `80%` Daylight Mineral Paper (`#F2EDE2`–`#F5F0E5`) + 6-hole binder chrome + moving sunlight sweep + Vermilion Causal Path (`#C8321A`) <-> `<= 20%` Matte Jet-Carbon X-Ray (`#111215`) polarity guillotine flips; amber highlighter (`#F2B31B`), `AnimatedBrushCircle`, `NewsClippingCard`, **8 reveals** (`rip`, `origami`, `iris`, `mask-swipe`, `flash`, `polaroid`, `curtain-wing`, `caliper`), **6 widgets** (`SplitFlapOdometer`, `TerminalProgressStrip`, `ThermalReceiptPrinter`, `LiquidBreakdownRig`, `LithoStamp`, `SpeedometerGauge`), and `<= 5.5s` (`<= 13` words) beat discipline.
- **Bhasha:** investigator ka "hum": "हमने फाइलिंग खोली", "हमने गिना". Chhote vaakya. Dry, precise humour. Hype nahi, gaali nahi, "scam!" tab tak nahi jab tak court/regulator ne na kaha ho.

## Episode ka naam: "FILE No. 001"
Har episode ek file number. Thumbnail par chhota "FILE 014" tag + ek nambar/ek document ka crop. Ye channel ki visual identity hai, bina face ke.

## Bheed se alag rehne ke 6 rules
1. **Pehle document, phir kahani.** Jis episode ka primary document nahi mila, wo episode nahi banta (topic_scorer: evidence<3 = NO-GO).
2. **Popular story ko challenge karo**, jab tak documents sahi na kahein.
3. **Har episode me ek cheez jo kahin aur nahi mili:** apni ginti (calculation), apna chart, ya do documents ka contradiction. Ye "original value" hai (YouTube ki "repetitive/generic" policy se bhi safety).
4. **Structure rotate karo** (5 narrative shapes, `story-architect` skill) taaki 20 episode template jaise na lagen. Signature moves wahi rehte hain, kahani ka shape badalta hai.
5. **Koi bhi gossip/personal attack nahi.** Decisions aur numbers par bolo, logon ke character par nahi.
6. **Roz upload nahi, har episode "ek event" ho.** Hafte me 1 long + 2-3 Shorts. Quality > quantity.

## Channel name directions (check handle + trademark khud karo)
कागज़ बोलते हैं · The Ledger Files · File Khuli Hai · Balance Sheet Bol Padi · Exhibit A India · Paisa Kahan Gaya
