window.KiGuldoMotion={
  "cell":[128, 192],
  "directions":["front", "rear", "left", "right"],
  "feet":[64, 180],
  "design":"Approved four-eyed Guldo in ivory and gold armor.",
  "baseHeights":[120, 120, 120, 120],
  "clips":{
    "idle":{"start": 0, "count": 2, "duration": 1.33, "loop": true, "next": "idle"},
    "walk":{"start": 2, "count": 4, "duration": 0.48, "loop": true, "next": "walk"},
    "telegraph":{"start": 6, "count": 2, "duration": 0.58, "loop": false, "next": "attack"},
    "attack":{"start": 8, "count": 3, "duration": 0.22, "loop": false, "next": "recovery"},
    "hurt":{"start": 11, "count": 2, "duration": 0.1, "loop": false, "next": "idle"},
    "ko":{"start": 13, "count": 3, "duration": 0.29, "loop": false, "next": null},
    "charge":{"start": 16, "count": 3, "duration": 0.85, "loop": false, "next": "special"},
    "special":{"start": 19, "count": 3, "duration": 0.22, "loop": false, "next": "recovery"},
    "recovery":{"start": 22, "count": 2, "duration": 0.33, "loop": false, "next": "idle"},
    "talk":{"start": 24, "count": 3, "duration": 0.72, "loop": true, "next": "talk"}
  },
  "anchors":{
    "idle":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "walk":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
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
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "special":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "recovery":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}]
    ],
    "talk":[
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}],
      [{"feet": [64, 180]}, {"feet": [64, 180]}, {"feet": [64, 180]}]
    ]
  }
};
