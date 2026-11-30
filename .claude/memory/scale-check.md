---
name: scale-check
description: "True Support site - measure every new character/prop against the visitor's size before placing it"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 2572279e-d279-4afc-95f7-fb69dec45d61
  modified: 2026-11-29T18:00:49.621Z
---

Every time a new person, group or prop is added to the journey scenes, measure it against the visitor (head ≈ 13.7 units, standing figure ≈ 81.7 units ≈ 170 cm) and scale it from that measurement, then check it next to the visitor in the browser.

**Why:** On 2026-11-29 the user had to point out size mismatches several times (seated pose, groups, balloon seller, stand) and finally asked "her yeni eklemede bu kontrolü yap". Scaling by image height fails when the picture includes raised arms, strings or balloons above the heads.

**How to apply:** Scale people by their own body height (erode thin strings away, measure each person, make the average match the visitor); props by real-world size in cm converted with 81.7/170. Also keep props parallel to the isometric floor edges (skew flat front-view art along the edge, like the bookcase). Related: [[content-before-design]]
