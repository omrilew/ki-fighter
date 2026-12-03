window.KiDodoriaMotion={
  "cell":[128, 192],
  "directions":["front", "rear", "left", "right"],
  "feet":[64, 180],
  "design":"Approved pink spiked warrior with layered ivory, gold and charcoal armor.",
  "baseHeights":[121, 121, 121, 121],
  "clips":{
    "idle":{"start": 0, "count": 2, "duration": 1.33, "loop": true, "next": "idle"},
    "walk":{"start": 2, "count": 6, "duration": 0.48, "loop": true, "next": "walk"},
    "telegraph":{"start": 8, "count": 2, "duration": 0.58, "loop": false, "next": "attack"},
    "attack":{"start": 10, "count": 3, "duration": 0.22, "loop": false, "next": "recovery"},
    "hurt":{"start": 13, "count": 2, "duration": 0.1, "loop": false, "next": "idle"},
    "ko":{"start": 15, "count": 3, "duration": 0.29, "loop": false, "next": null},
    "charge":{"start": 18, "count": 3, "duration": 0.85, "loop": false, "next": "beam"},
    "beam":{"start": 21, "count": 1, "duration": 0.42, "loop": false, "next": "beamRecovery"},
    "recovery":{"start": 22, "count": 2, "duration": 0.33, "loop": false, "next": "idle"},
    "beamRecovery":{"start": 24, "count": 2, "duration": 0.33, "loop": false, "next": "idle"},
    "talk":{"start": 26, "count": 3, "duration": 0.72, "loop": true, "next": "talk"}
  },
  "anchors":{
    "idle":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "walk":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "telegraph":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "attack":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "hurt":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "ko":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "charge":[
      [{"feet": [64, 180], "muzzle": [65, 93]}, {"feet": [64, 180], "muzzle": [69, 108]}, {"feet": [64, 180], "muzzle": [64, 81]}],
      [{"feet": [64, 180], "muzzle": [70, 92]}, {"feet": [64, 180], "muzzle": [66, 104]}, {"feet": [64, 180], "muzzle": [62, 93]}],
      [{"feet": [64, 180], "muzzle": [45, 94]}, {"feet": [64, 180], "muzzle": [32, 105]}, {"feet": [64, 180], "muzzle": [46, 72]}],
      [{"feet": [64, 180], "muzzle": [84, 96]}, {"feet": [64, 180], "muzzle": [97, 107]}, {"feet": [64, 180], "muzzle": [79, 74]}]
    ],
    "beam":[
      [{"feet": [64, 180], "muzzle": [70, 115]}],
      [{"feet": [64, 180], "muzzle": [71, 102]}],
      [{"feet": [64, 180], "muzzle": [25, 108]}],
      [{"feet": [64, 180], "muzzle": [102, 109]}]
    ],
    "recovery":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "beamRecovery":[
      [{"feet": [64, 180], "muzzle": [68, 95]}, {"feet": [64, 180], "muzzle": [65, 93]}],
      [{"feet": [64, 180], "muzzle": [65, 93]}, {"feet": [64, 180], "muzzle": [70, 92]}],
      [{"feet": [64, 180], "muzzle": [44, 95]}, {"feet": [64, 180], "muzzle": [45, 94]}],
      [{"feet": [64, 180], "muzzle": [87, 96]}, {"feet": [64, 180], "muzzle": [84, 96]}]
    ],
    "talk":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ]
  }
};
