# Bank locations and mentor assignments

The editable catalog is in `src/data/bankLocations.js`. It contains the 22 supplied locations and the existing Gorky branch. City markers are approximate city centers. Each location opens an address search in OpenStreetMap.

The catalog keeps stable branch IDs used by employee records. Existing employee records are preserved. A branch with no directory employees will show no employees or available mentors.

## Address checks

The following addresses follow DemirBank publications when the supplied list differs.

- Yuzhny / Ala-Archa, Chyngyz Aitmatov Avenue 299V
- Jalal-Abad, Erkindik 17B
- Naryn, Toktosunov 24
- Dordoy Plaza 2, Ibraimov 115
- Tommi Mall, Aaly Tokombaev 21/1B
- Manas, Akhunbaev 187

Sources: [DemirBank service points](https://www.demirbank.kg/ru/retail), [May 2026 branch schedule](https://www.demirbank.kg/ru/news/ait-holiday), [branch addresses](https://www.demirbank.kg/ru/corporate/useful-information-corporate/safe-deposit-boxes), and [Yuzhny announcement](https://www.demirbank.kg/ru/news/novyy-filial).

Chuy 304, Ankara 288 and Razzakov 19V are included from the supplied list and marked for confirmation. The supplied address for Beishenalieva is 33; an older bank ATM list uses 33/1. Confirm uncertain locations with the bank before production use.

## Assignment rules

The HR workspace includes Mentor assignments. A mentor and mentee must belong to the same location, and a mentor may have at most two mentees. The assignment is stored locally in this prototype. Production must enforce the same rules in an authenticated database transaction to prevent concurrent assignments exceeding capacity.
