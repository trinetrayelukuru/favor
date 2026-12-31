# Favor at VIT Vellore · archived prototype

> These notes describe the original campus fixtures. The current [Favor app](README.md) supports worldwide maps and search. The service boundary and provider setup below only apply to the retired prototype.

The starting point is the VIT Central Library. Search locally for Library, PRP, TT Annexe, SJT Ground, Katpadi Junction or Vellore Fort. The SJT Ground and TT Annexe pins are for those specific places, not an entrance to a neighboring building. The offline diagram is schematic. Check meeting points before use.

## Area and data

The service area uses an approximate rectangle from 12.840 to 13.035 north and 79.055 to 79.205 east. This covers the VIT, Katpadi and Vellore urban area and can include nearby outskirts. It is not an official municipal boundary. The app filters online results by coordinates and rejects outside pins. The 1.5 km acceptance rule is separate.

The campus demo has its own storage record. Existing non-campus demo records are left untouched. Demo profiles share one local browser, with no cross-device synchronization or security boundary. Existing Google code is inactive. No nationwide search is available.

## Small shops

When online, search for a name or terms such as shops, café, stationery, supermarket, pharmacy or ATM. Listings depend on map coverage. No live shop inventory has been verified. If the place is missing, open New favor, use a known landmark or coordinates, adjust the map pin when online and provide a public shop name. Posting saves an unverified, searchable pin locally. Avoid private addresses and personal details.

## Approximate landmark directory

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The 13 starting locations in model.js use public feature coordinates as listed by Mapcarta, in the following order. These are representative feature points, not field-verified entrances.

- [EV Periyar Library](https://mapcarta.com/W93175156)
- [TT Annexe](https://mapcarta.com/W1432256650)
- [VIT bus stop](https://mapcarta.com/N10219868365)
- [SJT Ground](https://mapcarta.com/W1261330130)
- [Katpadi Junction](https://mapcarta.com/W1167601678)
- [VIT Lake](https://mapcarta.com/W149737160)
- [Greenos](https://mapcarta.com/W198033931)
- [CS Hall](https://mapcarta.com/W93175045)
- [VIT Estates Office and CTS](https://mapcarta.com/W93127404)
- [Anna Audi Tennis Court](https://mapcarta.com/W93126631)
- [VIT Women's Indoor Sports Room](https://mapcarta.com/W265902945)
- [PRP](https://mapcarta.com/W1542862452)
- [Vellore Fort](https://mapcarta.com/W557512110)

Campus verification references include [VIT campus facilities](https://blogs.vit.ac.in/vit-vellore-campus-facilities-a-students-complete-guide/) and [VIT Nav](https://play.google.com/store/apps/details?id=edu.vit.nav). No VIT app data was extracted.

## Nearby map and restaurants
Tap empty space, press Enter on the focused map, or pick a label. Select task markers or captions to open the details sheet. Accept eligible tasks there to start handover. All, Food and Shops automatically request up to 100 Geoapify places inside the visible map clipped to the service area when configured. Requests follow a 350 ms pause after movement and use provider credits. Campus stays directory-only for listings. Overlapping results are available in the horizontal list. The offline grid uses the same geographic projection without street tiles. Saved shop names are local and unverified.

Approximate off-campus restaurant pins from public IndiaRestros listings. Confirm entrances and current availability locally. These do not change the original place indices.

- [Zan Cafe](https://indiarestros.com/r/zan-cafe-katpadi-7q5t652d5s)
- [Black Star Restaurant](https://indiarestros.com/r/black-star-restaurant-katpadi-dnv3cp7z6s)
- [Sattyz Kitchen](https://indiarestros.com/r/sattyz-kitchen-katpadi-aw8d8mq4jh)
- [Holiday Hangouts](https://indiarestros.com/r/holiday-hangouts-katpadi-avw5ac1bv1)
- [TN23 Food Square](https://indiarestros.com/r/tn23-food-square-restaurant-katpadi-kr6314y947)
- [Way 2 Eat](https://indiarestros.com/r/way-2-eat-gandhi-nagar-5eg3et7svh)
- [ma’Cheese](https://indiarestros.com/r/ma-cheese-katpadi-zqev6919mz)
- [Olio Pizzeria](https://indiarestros.com/r/olio-the-wood-fired-pizzeria-katpadi-48f21s8z79)
- [Andhra Spice Restaurant](https://indiarestros.com/r/andhra-spice-restaurant-katpadi-dxr12j1wwe)
- [Swagath Dine In](https://indiarestros.com/r/swagath-dine-in-katpadi-m4q7kn9bjd)
- [Grillz & Chillz](https://indiarestros.com/r/grillz-and-chillz-katpadi-ychceden8z)
- [Limra Students Restaurant](https://indiarestros.com/r/limra-students-restaurant-katpadi-geyyg2r2s7)
- [Yaseen Dhaba](https://indiarestros.com/r/yaseen-dhaba-katpadi-31942yt080)
