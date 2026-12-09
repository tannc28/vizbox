# Recipe: Spatial Scene (Vision Sensor + Floor Zones + Team)

````markdown
```scene clean stage caption="Smart warehouse fulfillment bay with safety & sorting zones"
zone z1 "Restricted bay (Safety zone)" @0,8..100,28 tone=bad
zone z2 "Sorting lane (Scan zone)"     @0,36..100,60 tone=ok
prop fence kind=fence                  @0,52..100,52
prop cam kind=camera fov=right         @12,24 label="Vision Cam"
prop belt kind=gate                    @50,52 label="Scanner Bay"
actor crew body=editorial pose=crowd prop=box @76,72 tone=accent label="Fulfillment (8)"
cam -> belt : "Track parcels" (info, dashed)
crew -> belt : "Batch dispatch" (up, warn)
```
````
