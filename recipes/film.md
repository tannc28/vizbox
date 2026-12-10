# Recipe: A Short Animated Film from Motion Scenes

`<vz-film>` cuts several `<vz-motion>` scenes into one film: title card, shots joined by transitions, subtitles,
sound, a chaptered scrubber and one-click WebM export. Every frame comes from one film clock, so scrubbing and
export show exactly the same picture.

## Markdown (page.js)

````markdown
```film
title: A day in Hanoi
aspect: 16:9
card "A day in Hanoi" "From morning pho to the ride home" dur=3.5 tone=ink
shot dur=7 transition=wipe-left title="07:15  Ride to work" sky=day push=1.05
  dur: 7
  width: 600
  actor minh at -270 label="Minh" tone=accent
  prop bike kind=everyday:motorbike at -200
  prop light kind=everyday:traffic-light at 40 z=1
  0.2..1.4 : minh mount bike
  1.3..7.0 : state light green
  1.6..6.4 : drive bike -> 230 ease=io
sub 1.5..3.9 Minh: "Green light. Let's go!"
sfx 1.6 src="horn.mp3" volume=0.7
shot dur=7 transition=iris title="12:00  Banh mi break"
  dur: 7
  width: 520
  actor minh at -220 label="Minh" tone=accent
  prop cart kind=everyday:street-food-cart at 140 label="Banh mi"
  0.3..2.0 : minh walk -> 60
  2.0..3.0 : minh grab -> cart "banh mi" (warn)
  4.3..6.6 : minh eat
card "The end" dur=3 transition=dip-black
```
````

## HTML (core.js)

```html
<vz-film title="A day in Hanoi" aspect="16:9" audio="music.mp3">
  <vz-card title="A day in Hanoi" dur="3.5" tone="ink">From morning pho to the ride home</vz-card>
  <vz-shot dur="7" transition="wipe-left" title="07:15  Ride to work" sky="day">
    <vz-motion play="none"><script type="text/plain">
      dur: 7
      actor minh at -270 label="Minh"
      prop bike kind=everyday:motorbike at -200
      0.2..1.4 : minh mount bike
      1.6..6.4 : drive bike -> 230 ease=io
    </script></vz-motion>
    <vz-sub at="1.5..3.9" who="Minh">Green light. Let's go!</vz-sub>
    <vz-sfx at="1.6" src="horn.mp3" volume="0.7"></vz-sfx>
  </vz-shot>
  <vz-card title="The end" dur="3" transition="dip-black"></vz-card>
</vz-film>
```

## Editing tips

- A transition overlaps the end of the previous shot by `transition-dur` (0.6 s by default), so leave the last
  0.6 s of a shot calm: no line of dialogue or key action there.
- Mix transitions by meaning: `fade` for passing time, `wipe-left` / `slide-left` for moving on to the next place,
  `iris` to focus on one moment, `dip-black` before the ending, `cut` inside one continuous action.
- Start a shot about 0.3 s before its first action and give each subtitle at least 1.5 s on screen.
- `push="1.05"` adds a slow camera push-in; `sky="day|dusk"` sets the time of day behind the stage.
- `audio=` makes the film clock follow the track while it plays, so narration stays in sync at any speed.
- Export video records 30 fps in real time (a 40 s film takes about 40 s) with subtitles burned in when ticked.
