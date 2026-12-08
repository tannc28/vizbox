# Recipe: Spatial Scene (Camera FOV + ROI Zones + Crowd)

````markdown
```scene clean stage caption="Spatial entry gate with ROI coverage zones"
zone z1 "Secure zone (Alert)" @0,8..100,28 tone=bad
zone z2 "Gate lane (Count)"   @0,36..100,60 tone=ok
prop fence kind=fence         @0,52..100,52
prop cam kind=camera fov=right @12,24 label="Cam 01"
prop gate kind=gate           @50,52 label="Lane 02"
actor grp body=flat pose=crowd prop=qr @76,72 tone=accent label="Group (12)"
cam -> gate : "Track" (info, dashed)
grp -> gate : "10 QR scans" (up, warn)
```
````
