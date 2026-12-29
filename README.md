# NEXUS v199_187_29 • 2026. december 29.

**A v28-at jelenleg ne indítsd kényszerítve.** A szerver staging módban, felügyelői szünetben maradt. A helyi mentési sor 200 védett írásnál megtelt. A v28 legalább egy újabb írást visszautasított. Nem tárolta el az elutasított tartalmat és a táblanevet. Azt sem tudjuk, hogy a rendszer később más úton pótolta-e. A sor ürülése és az adatbázispróbák sikere ezért önmagában kevés a feloldáshoz.

## December 29-i vizsgálat

Három JSON-ból kettő bájtra azonos. Két külön mérés készült ugyanarról a folyamatról. Az alábbi időpontok magyar idő szerint értendők.

| Mutató | 13:02:05 | 13:40:51 |
|---|---:|---:|
| Üzemidő | 2 óra 56 perc 30 mp | 3 óra 35 perc 16 mp |
| Automata futás | szünetel | szünetel |
| Függő / védett írások | 0 / 0 | 0 / 0 |
| Táblapróbák | 3/3 | 3/3 |
| Ellenőrzött modellrevízió | 228 | 228 |
| Ellenőrzött zárások összesen | 1805 | 1805 |
| Indulás utáni zárások a helyi mintában | 0 | 0 |
| Nyereséges / nettó eredmény | 173 / −3,05 USD | 173 / −3,05 USD |
| Maximális visszaesés | 0,26% | 0,26% |
| Utolsó öt perc mintái | 280 | 278 |
| p95 / maximum | 440 / 1603 ms | 407 / 1980 ms |
| Összes súlyos késés / utolsó öt perc | 279 / 0 | 279 / 0 |

- A folyamat 10:05:35-kor indult. A modellt 10:07:48-kor mentette. A későbbi ellenőrzés ideje változott, a mentés és a revízió változatlan. Az ellenőrzésből nem állapítható meg új tanulás.
- A felügyelő 11:10:56,262-kor szüneteltetett. A tárolt túlcsordulási idő 11:10:56,264. A v28 minden újabb elutasításnál felülírta az időpontot. A két milliszekundumos eltérésből az első meghibásodás sorrendje nem rekonstruálható.
- A videó és a kód együtt azonosítja a fennmaradó tiltást. A v28 általános biztonsági vizsgálata előbb visszatért, így a folytatási akadály mező üres maradt. A napló közben még futó rendszerről írt. Az új változat külön megjeleníti az okot.
- A két mérés között 38 perc 46 másodperc telt el. A második időpontban a folyamat már közel két és fél órája szünetelt. A teljes késési csúcs 20,689 másodperc volt. A szünet alatti ötperces adatokból a kereskedési terhelés melletti stabilitás nem következik.
- A 173/1805 arány 9,58%. A v27 utolsó összesítéséhez képest sem látható növekedés. A gyorsítótár 1000 sora nem a teljes napló. A három tízes ablak átlagai mindkét mérésben negatívak. A második jelentésben −0,00007, −0,00014 és −0,00010 USD szerepel. Az utolsó ablak kevésbé veszteséges, emelésre nincs bizonyíték. A v28 nem közölte az utoljára méretezett tőzsdét, így az ablakok eltérése nem bizonyít új kötést.

## Videóellenőrzés

| Pozíció | A felvételen látható állapot |
|---|---|
| 00:03 | SZÜNETEL, 1805 összesített zárás, hiányos részletes minta. |
| 00:32 | Ismétlődő persistence_unhealthy:critical_outbox_overflow üzenetek, közben karbantartás indul. |
| 01:18 | A frontend és a backend v28. A forrásazonosító egyezik a korábbi v28 kiadáséval. |
| 01:38 | A stratégiai értékelőben nulla részletes ügylet, 83 modelljelölt, nulla validált modell, nincs kiválasztott bajnok. |
| 01:58 | Az autonóm motor „fut” és 93 pontot mutat a szünet ellenére. Ez kijelzési hiba. |
| 02:28 | A négy szimulált számla eredménye sorrendben −2,57, −0,24, −0,08 és −0,15 USD. A kerekített értékek összege −3,04 USD. Az egycentes eltérés magyarázható kerekítéssel, a nyers könyvelés hiányzik. |
| 02:43 | 124 MB becsült adatbázisméret és 24,8% jelzett kihasználtság. A helyi írási sor és a távoli tárhely eltérő korlát. |

## A v29 viselkedése

- Tíz másodpercenként megpróbálja üríteni a sort, ha a visszaállítás és a kapcsolat engedi. A sikertelen tételeknél megmarad a növekvő várakozás. A felügyelet azonos figyelmeztetéseit legfeljebb ötpercenként ismétli.
- 160 védett tételtől tiltja az új beküldést. Normál keret 200, folyamatban lévő védett írásokkal legfeljebb 240. A véges tároló nem garantálja az adatvesztés kizárását. Az új visszautasítások száma, ideje és korlátozott táblaneve látszik az exportban.
- Az outbox-pressure állapot automatikusan rendezhető, ha a sor kiürül, a teljes adatbázis- és modellpróba, valamint a helyi és távoli mentés sikerül. A folytatáshoz a kézi stop és az összes többi biztonsági feltétel is számít. Az outbox-overflow külön, kezelői egyeztetést igényel.
- Gyors felhős induláskor is ellenőrzi a megmaradt helyi sort. Sérült, túl nagy vagy más céladatbázishoz kötött fájlnál outbox-unreadable állapotban megáll és megőrzi az eredetit. A v29 új tárolási formátumot ír. A v28 tömbjét azonosítható, azonos adatbáziscél esetén átveszi. A v29 fájlját ne add vissza közvetlenül a régi verziónak.
- Az állapotmentés most kezeli az írófüggvény hamis visszatérését is. Az ügyletek tömörített másolata megőrzi a modellazonosítót, módot, javítás idejét és kizárásokat. A hiányzó díj nem lesz automatikusan nulla. A régen hiányosan tárolt adatot a frissítés nem tudja utólag kitalálni.
- A részleges teljesülés és az unfilled állapot nem zárja le a megbízást. Az automatika szünetében a motor panelje nem mutat futást vagy pontszámot.

## AI és a 100 pontos terv

**35. Tőkegörbe.** A korábbi feltételek mellett a kockázatemeléshez a legjobb kötés eltávolítása után és külön, a megfigyelt díjak 25%-os emelésével is pozitív nettó eredmény szükséges. A tényleges könyvelt eredmény változatlan. A hiányos díjminta kizárja az emelést. A 25% választott stresszfeltételezés. Az equityAudit a legutóbbi méretezés tőzsdéjét, idejét, módját, mintaszámát és érzékenységét jelzi. Az /api/portfolio/risk-2 nézetben az összesített értékelés és a legutóbbi méretezés külön szerepel.

**64. Gyertyaminták.** A [mintavizsgálat](https://nexus-ai-vdo5u.ondigitalocean.app/api/market/patterns?venue=binance&symbol=BTC%2FUSDT) result.audit mezője az időrendi első 70% és utolsó 30% eredményét külön méri. A későbbi szakasz két bemeneti gyertyája és a következő perc teljesen ezen a szakaszon belül van. A referencia az azonos irányú, összehasonlítható összes későbbi perc átlaga. Mindkét időszakban 20 minta a leíró összevetés küszöbe. Ez gördülő ellenőrzés, nem független jövőbeli validáció. A funkció továbbra sem adhat megbízást, a pontszámra nincs hatása.

**43., 50., 51., 53., 99.** A változások a memória visszatöltését, az automatikus felügyeletet, a helyreállítást, a végrehajtási tiltást és a mentést érintik. A hét érintett pont részleges. A 100 pontos mátrixban 43 kész, 52 részleges, 3 hiányzik és 2 külső feltételre vár.

## Telepítés böngészőből

1. A v28-ban használd a normál Leállítás gombot. Ellenőrizd a nyitott és részben teljesült megbízásokat a tőzsdei tesztfiókokban is. Mentsd a PostgreSQL-adatokat, a helyi storage könyvtárat, a modellt, a régi kódot és a titkosítási kulcsot. A diagnosztika nem mentés. A példánycsere elveszítheti a helyi fájlokat. Ha a szükséges mentések nem elérhetők, várj a cserével.
2. A 11:10:56 körüli alkalmazásnaplóban keresd a táblanevet, hibaüzenetet, megbízás- vagy ügyletazonosítót. Egyeztesd a helyi naplót a távoli trade_journal, a tőzsdei tesztmegbízások, a tőke és a konfiguráció adataival. Ha bármi hiányzik, őrizd meg a tiltást. A 3/3 próba új tesztsorokra vonatkozik. A korábbi írás teljesülését nem bizonyítja.
3. Az első induláshoz válassz PAPER módot, a folyamatos automatikát ideiglenesen kapcsold ki. A DigitalOcean Web Service saját változói felülírhatják az alkalmazásszintű értékeket. Az alábbi korábbi eseményidőt a most kapott v28 export alapján adtam meg. Ha frissebb elutasítás történt, az új export szerinti időt használd. A változók mentése példánycserét okozhat, ezért előbb biztosítsd a mentéseket.

| Változó | Első ellenőrzés |
|---|---|
| NEXUS_PRIOR_OVERFLOW_AT | 2026-12-29T10:10:56.264Z |
| NEXUS_RECONCILED_OVERFLOW_AT | Egyelőre ne add meg |
| NEXUS_CONTINUOUS_AUTONOMY | false |
| NEXUS_ALLOW_LIVE | false |
| NEXUS_LIVE_REAL_SUBMIT | false |
| NEXUS_SAFE_STAGING_AUTO_RESUME | false |

4. A ZIP kicsomagolt gyökértartalmát töltsd fel a nexus-ai GitHub-tároló új ágára, a .github könyvtárral együtt. Ellenőrzés után egyesítsd a telepített ággal. Egyetlen példány, Node 24, npm run build és npm start. Nem kell új SQL-migráció. A /api/deployment oldalon v199_187_29 és queue-pressure-equity-audit jelenjen meg.
5. A Runtime panelen futtass írási és visszaolvasási próbát, majd nyisd meg a [diagnosztikát](https://nexus-ai-vdo5u.ondigitalocean.app/api/diagnostics/download). A prior változó akkor is megőrzi a v28-as tiltást, ha a korábbi helyi állapot eltűnt. A loadError mező legyen üres. Más céladatbázis vagy olvasási hiba esetén az eredeti fájlt kell ellenőrizni, ne töröld.
6. **Kizárólag igazolt egyeztetés után** adható meg a NEXUS_RECONCILED_OVERFLOW_AT. Értéke az outbox.lastRejectedAt, régi esetnél ennek hiányában az outbox.overflowAt pontos UTC-időpontja. A változó kezelői nyilatkozat az egyeztetésről. Ne használd a hiba eltüntetésére. A program ezek után ismét ellenőrzi a sort, az adatbázist, a modellrevíziót és az állapotmentést. Az outbox.recovery értéke siker esetén verified. A kézi leállítás érvényben marad.
7. Ha a feloldás igazolt, távolítsd el a két egyszeri időbélyeg-változót. A felügyelt paper próbához NEXUS_CONTINUOUS_AUTONOMY, NEXUS_AUTONOMOUS_ALWAYS_ON és NEXUS_RECOVERY_AUTOSTART_AFTER_RESTART értéke true lehet. A két éles kapcsoló és a staging önindítás maradjon false. Ellenőrizd a PAPER üzemmódot, majd normál Indítás. Kényszerített indítást ne használj.
8. Az 5. és 30. percben, majd 24 óra múlva ellenőrizd az autopilot, runtime.cycle, runtime.lastRuntimeAt, runtime.activeOrders, outbox, learning.checkedAt és verifiedClosedSinceStartInCache mezőket. Az aktív ciklus kereskedési lehetőség nélkül is futhat. Ha nincs zárás, vizsgáld a döntési naplót. Visszaállás előtt mentsd külön a v29 sorát és ellenőrizd, hogy minden védett tétel rendezett. A korábbi kódhoz a vele kompatibilis mentést használd, az adatbázist ne írd felül automatikusan.

## Tesztjegyzőkönyv

Node 24.24.0, 297/297 helyi teszt teljesült. A 278 korábbi eset egyikében a felső határ tesztje 200-ról 240-re változott. 19 új eset fedi le többek között a december 29-i állapotot, a kézi leállítást, a 240 azonosítós szimulált terhelést, a hibás fájlokat, a díjérzékenységet és az időrendi felosztást. Külön offline próba 35 másodperces kérés nélküli indulással, 34 HTTP-útvonallal és újraindítással. Az elkülönített helyi PostgreSQL-próba nem használta a DigitalOcean adatbázisát.

Linux alatt a kicsomagolt könyvtárból megismételhető parancsok

```bash
npm ci --ignore-scripts --no-audit
npm run build
npm test
NEXUS_SMOKE_HEADLESS_MS=35000 npm run test:smoke
```

A felhőben nem történt telepítés, korábbi adatok pótlása, tőzsdei próba vagy megbízás. A tartós üzemi terhelés és az AI jövedelmezősége további mérést igényel.

---

## Korábbi kiadások archívuma

# NEXUS v199_187_28 • DigitalOcean • 2026. december 23.

**Döntés** — Az első próbát paper módban végezd. A v27 már érzékelte a bekapcsolt folytonos felügyeletet. A függő írások miatt a felügyelő nem engedte az automatikus folytatást. A v27-es exportban nincs tétellista, így a konkrét írás típusa és hibája ismeretlen. Ne töröld a sort, ne futtass vészhelyzeti adatbázis-takarítást, és ne használd a kényszerített indítást a tiltás megkerülésére.

## Mit igazol a két export?

Magyar helyi idő, december 23. A JSON UTC-t használ.

| Mutató | v26 • 09:01:12 | v27 • 14:17:48 |
|---|---:|---:|
| Fázis | SAFE_PAUSED_BY_SUPERVISOR | SAFE_READY |
| Automata futás | kikapcsolva | kikapcsolva |
| Folyamatos felügyelet | ki | be |
| Utolsó 5 perc mintái | 254 | 292 |
| Késés p95 / maximum | 1205 / 2625 ms | 52 / 1091 ms |
| Súlyos késések az utolsó 5 percben | 0 | 0 |
| Súlyos késések a futás alatt | 12 151 / 560 379 s | 779 / 6324 s |
| Ellenőrzött zárások / nyereséges | 1804 / 173 | 1805 / 173 |
| Nettó eredmény / maximális visszaesés | −3,05 USD / 0,26% | −3,05 USD / 0,26% |

- A v26 december 18-án 06:26:45-kor mentési hiba miatt állt meg. A v27 folyamata 12:32:24 körül indult. A méréskor 1 óra 45 perc 24 másodperce élt. A felügyelet engedélyezett, a működési szándék aktív, nincs kézi stop. A currentBlockers üres lehet úgy is, hogy az újraindításnak még van akadálya.
- A v27-ben 14:17:46-kor mindhárom táblapróba sikerült. A helyi mentés utolsó sikere 14:16:04, a helyreállítás forrása távoli. A modell ellenőrzése 14:17:48-kor a 224-es revíziót igazolta. A korábbi képernyőképen 218 szerepelt. A revíziókülönbségből nem következik az újratanítások száma vagy a modell javulása. A konfigurációs végpont önmagában nem igazol teljes adatmigrációt.
- A p95 rövid távon javult. A teljes futásra vetített súlyos késések óránkénti átlaga viszont kb. 78-ról 443-ra nőtt. Az eltérő üzemidő, indulási terhelés és az inaktív automatika miatt hosszú távú következtetéshez új mérés kell. A v27 csúcsértéke 7662 ms.
- Az összesített nyerési arány 9,58%. Egy további rekord látszik, a nyertesek száma és a kerekített nettó érték változatlan. Az export nem tartalmazza a zárás azonosítóját vagy idejét. A gyorsítótár 1000 sora és az összesített 1805 külön számláló. Az equityTrend tízes ablakai üresek, az emelés tiltott. A v26 rezsimmemóriájában látott 658 minta sem tekinthető 658 új paper zárásnak.

## Videóellenőrzés

| Pozíció | Megfigyelés |
|---|---|
| 00:06 | TESTNET/STAGING, Ready Controlled, 1805 ellenőrzött ügylet, 3374 kizárt hibás vagy próbarekord. |
| 00:46 | A felület karbantartást jelez, a letöltések között látszik a v27 export. A karbantartás sikere nem igazolja az összes függő írás sikerét. |
| 01:26 | A frontend és a backend v27, a felügyelet fut. Az egészségpontszám még nincs kiszámítva. |
| 01:46 | Nincs elég erős stratégiaminta és kalibrációs minta. |
| 02:11 | A tanulási panel szünetet és nulla zárást mutat. A 82% célérték, az összesített eredmény ettől független. |
| 02:31 | 10 000 USD virtuális tőke, −3,05 USD realizált eredmény. A videó nem igazol éles egyenleget. |

## Javítások és a 100 pontos terv

- **43. és 99.** A háttérben mentett folytonossági állapot a sorosított mentési útvonalat használja. A korábbi 80 000 karakteres sorhatár miatt hiányozhatott a tartalom. A régi állapotot az általános újraküldés kihagyja. A függő jelzést csak sikeres, legalább olyan friss mentés rendezheti. A helyi írás hibája külön látszik.
- **50. és 51.** A felügyelő függő sor esetén legfeljebb 30 másodpercenként kezdeményez javítást. A védett írások elsőbbséget kapnak, hibánál nő az újrapróbálkozási idő. A próbabejegyzések nem kerülnek vissza ügyletként. A kézi leállítást és a biztonsági feltételeket ismét ellenőrzi. Csak paper módban, friss igazolással megengedett a folytatás, ha kizárólag opcionális piaci pillanatkép, AI-döntési napló, stratégiaértékelés vagy adatbázis-audit vár. Stagingben a teljes sor kiürülése szükséges. A 200 helyes sorban az opcionális naplók kiszorulhatnak. Ha a védett írás sem fér el, a rendszer tiltást jelez. A vissza nem állítható tartalmat nem pótolja találgatással.
- **64.** A /api/market/patterns?venue=binance&symbol=BTC%2FUSDT címen a result.audit mutatja a gyertyák, szomszédos percek és mintánkénti találatok számát, valamint az átlagos nettó hozamot bázispontban. A kalapács és az elnyelő minták után a közvetlenül következő lezárt perc első és utolsó jegyzése számít. Legalább három jegyzés és 40 másodperc lefedettség kell. A szimuláció irányhelyes vételi és eladási árakat, oldalanként 0,10% díjat és 0,02% csúszást feltételez. A doji semleges. A minták átfedhetnek, a csoportok nem összeadhatók. Nincs önálló belépési jog, pontszámváltozás vagy igazolt piaci előny. Következő feladat az elkülönített időszakon végzett összehasonlítás és a mintaszám vizsgálata.
- A mátrix végső státuszai változatlanok. 43 kész, 52 részleges, 3 hiányzik, 2 külső feltételre vár. A fenti öt pont részleges.

## Telepítés és ellenőrzés konzol nélkül

1. A v27-en készíts visszaállítható mentést a PostgreSQL-adatokról, a modellről és a helyi tárolóról, beleértve a supabase_outbox.json fájlt. A diagnosztikai JSON összesítés. A helyi sor elveszhet példánycserénél. Ha a függő adatok nem menthetők vagy nem egyeztethetők, várj a cserével. Őrizd meg a titkosítási kulcsot.
2. Válassz paper üzemet. A korábbi kapcsolókkal sikeres ellenőrzések után automatikusan folytatódhat a működés. Ha előbb kézzel ellenőriznéd, használd a normál Leállítás gombot, majd ellenőrizd a mentést. Az indítás ezután külön kezelői művelet.
3. A kicsomagolt csomag gyökértartalmát a GitHub tároló új ágára töltsd fel. Őrizd meg a .github könyvtárat. Ellenőrzés után egyesítsd a telepített ággal. Egyetlen példány, Node 24, npm run build és npm start. Ehhez a v27-ről induló frissítéshez nincs új SQL-lépés.
4. DigitalOcean → Apps → nexus-ai → Settings → Web Service → Environment Variables. A v27 már látta az első három kapcsolót. Ha az értékek egyeznek, nem szükséges újra menteni. A két éles engedély maradjon kikapcsolva.

| Változó | Felügyelt paper próba |
|---|---|
| NEXUS_CONTINUOUS_AUTONOMY | true |
| NEXUS_AUTONOMOUS_ALWAYS_ON | true |
| NEXUS_RECOVERY_AUTOSTART_AFTER_RESTART | true |
| NEXUS_ALLOW_LIVE | false |
| NEXUS_LIVE_REAL_SUBMIT | false |
| NEXUS_SAFE_STAGING_AUTO_RESUME | false |

5. Az Activity alatt ellenőrizd a commitot. A /api/deployment válaszában v199_187_28 és outbox-recovery-pattern-audit szerepeljen. A Runtime panelen indíts írási és visszaolvasási próbát. A [diagnosztika letöltése](https://nexus-ai-vdo5u.ondigitalocean.app/api/diagnostics/download) közvetlenül böngészőből használható.
6. Az 5. és 30. percben, majd 24 óra múlva hasonlítsd össze az exportokat. Ellenőrizd a mode, autopilot, supervisor.barrier, tables, learning.verified, checkpointWriteOk és lastFiveMinutes mezőket. Az outbox.protected célértéke nulla. Az outbox.byTable, missingPayload, retries és oldestAt segít az elakadás azonosításában. A verifiedClosedSinceStartInCache csak a helyben megőrzött, indulás óta zárt ellenőrzött sorokat számolja. Nulla esetén előbb a jeleket, nyitott pozíciókat és kockázati korlátokat ellenőrizd.
7. Ha az overflowAt kitöltött, hiányzik védett tartalom vagy a sor tartósan nem csökken, állítsd le az automatikát, őrizd meg a tárolót és egyeztesd az adatokat a távoli naplóval. Törlés helyett mentsd el az exportot és az azonos időponthoz tartozó kitakart hibanaplót. Hibás kiadásnál mentés után állj vissza a korábbi commitra, az adatbázist ne írd felül automatikusan.

## Tesztelés

Node 24.24.0 alatt a build és 278/278 helyi teszt sikeres, ebből 13 új. A külön offline vizsgálat 35 másodperces első kérés nélküli indulást, API-válaszokat és újraindítást ellenőrzött. Az elkülönített PostgreSQL-teszt helyi. A felhőben lévő sor tartalma, a távoli helyreállítás, a tőzsdei kapcsolat, a tartós terhelés és az AI jövedelmezősége nincs igazolva.

---

## Korábbi kiadások archívuma

# NEXUS v199_187_27 • DigitalOcean • 2026. december 23.

## Mi történt a v26-tal?

A diagnosztikai JSON és az öt képernyőkép alapján a forrásazonosító egyezik az előző, v26-os kiadáséval. Az időpontok magyar idő szerint értendők.

- December 18. 06:26:45-kor a felügyelő a mentési alrendszer hibája miatt szüneteltette az automatikát. Az akkori PostgreSQL-hibakódot a csatolt adatok nem tartalmazzák.
- December 18. 07:26:30-kor a 218-as modellrevízióhoz sikeres mentés tartozott. A mentés és egy változatlan modell későbbi ellenőrzése külön esemény. Az időpontból nem következik, hogy öt napig hibás volt a mentés.
- December 23. 09:00:10-kor a runtime_snapshots, trade_journal és venue_configs próba sikeres. A konfiguráció connectionVerified és migrationVerified mezői a statikus jelentésben maradtak hamisak. A próba ténylegesen működő táblákat igazol, a teljes adatmigrációt külön kell egyeztetni. Új import nem indokolt.
- 09:01:12-kor 6 nap 11 óra 39 perc 39 másodperc üzemidő, ebből az utolsó szünet óta 5 nap 2 óra 34 perc telt el. A felügyelet engedélyezett, nincs kézi stop és nincs aktuális akadály. Az alwaysOn és restart igaz, a continuous hamis. A korábbi kód a folytatáshoz a continuous és alwaysOn együttesét kérte. A JSON-ból nem lehet megkülönböztetni a hiányzó és a kifejezetten tiltott beállítást.

## A kétperces felvétel

| Idő | Megfigyelés | Következtetés |
|---|---|---|
| 00:01 | Ready Controlled és felügyelői szünet egyszerre. 1804 zárás, 3358 kizárt sor | Az indíthatóság és a tényleges futás eltért. A kizártak között próbaadat is lehet. |
| 00:06–00:16 | Tőzsdei tőkekártyák és ellenőrzési panelek | Ezekből a privát kapcsolat és az éles egyenleg nem igazolható. |
| 00:26–00:31 | Diagnosztika letöltve, változatlan modelljelölt, memóriaürítés után futást jelző napló | Az újratanítás lefuthat változatlan eredménnyel. A v27 a valós szünetet jelzi. |
| 00:36–00:56 | Élő működés zárolva, hands-off vizsgálat eredménye hiányzik a panelről | A kézi ellenőrzés és a háttérben futó felügyelet külön állapot. |
| 01:06–01:16 | Összesen 1804 zárás, 658 részletes rekord 6,1% nyeréssel, stratégiaértékelés 615 mintával, PF 0,09, nettó átlag kb. −0,0001 USD | A számlálóvédelem 1615/1631 értékei korábbi részleges olvasáshoz tartoznak. Az eltérő minták nem összeadhatók. A 43 sor pontos kizárási oka a nyers napló nélkül nem állapítható meg. |
| 01:21–01:36 | Szünetelő aktivitás, stratégiák és keretek | Nincs igazolt friss kereskedési teljesítmény. |
| 01:41–01:56 | Tőzsdei ajánlások és visszatérés az áttekintéshez | A szünet továbbra is látható. |

A 173 nyerő az 1804 zárásból 9,59%. A −3,05 USD nettó eredmény átlaga −0,00169 USD/zárás, a kijelzett maximális visszaesés 0,26%. A v25-höz képest 173-mal több összesített lezárás és 136-tal több visszajátszható rekord látszik, az összesített eredmény 0,02 USD-vel rosszabb. Ez nem külön v26-os tesztminta. A rezsimadatok Binance, Bybit, Kraken és OKX csoportjai önmagukban nem igazolnak privát csatlakozást.

A 12 151 súlyos minta óránként kb. 78 a v25 kb. 586 értékével szemben. Az eltérő futásidő és a hosszú szünet miatt ebből gyorsulás nem bizonyítható. A csúcs 8538 ms, az utolsó öt percben 254 mintából a 95. percentilis 1205 ms, maximum 2625 ms, 3000 ms felett nulla. A korábbi képen 785,4 MB RSS volt, ami önmagában nem bizonyít memóriaszivárgást.

## Mit változtat a v27?

- #50 és #51. Egyszerre egy felügyelői ellenőrzés fut. Az automatikus folytatás nem használ kényszerített feloldást. A táblák és a modell újraellenőrzése után ismét ellenőrzi a tiltásokat. PostgreSQL mellett a régi gyorsindítás helyett ez a felügyelő indít. A kézi tiltás elsőbbséget élvez. A vészleállítás bekerül az ellenőrzőösszeggel védett mentésbe. A visszaállítása sikeres mentést igényel. Feloldása után külön indítás szükséges.
- #43 és #99. Sorba rendezett közvetlen állapotmentések, külön mentési és visszaolvasási idő, hibás állapotolvasásnál automatikus folytatási és közvetlen checkpoint-írási tiltás. A már sorban álló adatbázis-műveletek ürítése külön folyamat. A változatlan, már igazolt modell fájlját nem írja újra minden ellenőrzéskor.
- Terhelés. Kikapcsolt kereskedésnél kimarad a ciklus előkészítése és az azonos okból blokkolt ismétlődő paper feldolgozás. Kliens nélkül a rendszer kihagyja az eseményküldéshez szükséges formázást. A piaci adatgyűjtés megmarad.
- #35. A kockázatméretezés tőzsdénként és módozatonként az utolsó három különálló tízes blokk nettó átlagából számolja a változást és a változás ütemét. Romló, veszteséges utolsó ablaknál a korábban nyereséges minta kockázati szorzója legfeljebb 0,85. Az eleve szigorúbb 0,70-es védelem megmarad. Emelés csak a korábbi feltételek és két pozitív utolsó ablak mellett, gyorsuló romlás nélkül lehetséges. A küszöbök mérnöki alapértékek, üzemi kalibráció szükséges.
- A romlásfigyelő friss 10 és előző legfeljebb 24 zárása nem fedi egymást. Rövid referencia esetén a felület kevés adatot jelez. Új nyereséges modell előléptetésére nem került sor.

## Telepítés böngészőből

1. A v26-on ellenőrizd a PostgreSQL mentés visszaállíthatóságát, őrizd meg a helyi storage és modellfájlokat. A diagnosztikai JSON nem biztonsági mentés. A korábbi titkosítási kulcsnak változatlanul meg kell maradnia. Ha a modell vagy a helyreállítási mentés nem hozzáférhető, várj a példánycserével.
2. A GitHub Geistor/nexus-ai tárolóban az aktuális main ágból hozz létre ágat. A kicsomagolt ZIP gyökértartalmát töltsd fel. A rejtett .github mappát őrizd meg. Ellenőrizd a módosításokat, majd egyesítsd a main ágba. Egyetlen példány, Node 24, npm run build, npm start. Nincs új SQL vagy kötelező adatimport.
3. A DigitalOcean Apps → nexus-ai → Settings → Web Service → Environment Variables részen ellenőrizd a kapcsolókat. A beállítások mentése új telepítést indíthat. A v26-on ne engedélyezd előre a folyamatos működést. A v27-ben az első ellenőrzéshez válassz paper módot, a live engedélyek maradjanak kikapcsolva.

| Változó | Felügyelt paper futás |
|---|---|
| NEXUS_CONTINUOUS_AUTONOMY | true |
| NEXUS_AUTONOMOUS_ALWAYS_ON | true |
| NEXUS_RECOVERY_AUTOSTART_AFTER_RESTART | true |
| NEXUS_ALLOW_LIVE | false |
| NEXUS_LIVE_REAL_SUBMIT | false |
| NEXUS_SAFE_STAGING_AUTO_RESUME | false |

Ha az első változó HIÁNYZIK és a következő kettő kifejezetten true, a v27 PostgreSQL-en örökölt paper folytatást engedélyez, ha a mentésben korábbi futási szándék van és a próbák sikerülnek. Így telepítés után automatikusan indulhat. A kifejezett false tiltás marad. Ha előbb kézzel szeretnéd ellenőrizni, állítsd le kézzel a v26-ot, és ellenőrizd a mentést. Az örökölt indítás stagingről paperre vált. Kifejezett true esetén a már engedélyezett staging megmaradhat, ezért az első próbához válassz papert.

4. Activity alatt egyezzen a futó commit az új main verzióval. Az /api/deployment kiadása v199_187_27, build guarded-resume-equity-trend. Runtime → Írás/olvasás proof → Diagnosztika letöltése. Ellenőrizd, hogy mindhárom táblán verified szerepel, a learning.verified igaz, a checkedAt friss. A korábbi savedAt és a változatlan revízió önmagában nem hiba.
5. A supervisor.barrier magyarázza az utolsó folytatási próbát. continuous-disabled esetén ellenőrizd a kapcsolókat. operator-stop esetén csak tudatos kézi indítás oldja fel a tiltást. proof-required esetén ellenőrizd a mentést. outbox-pending esetén várd meg a függő írások befejezését. checkpoint-read-unavailable vagy model-conflict esetén ne erőltesd az indítást, a hozzáférés helyreállítása után ellenőrizd a mentett példányokat és a helyreállítást. Ne törölj adatot. A régi pausedBy az utolsó megállás oka, a currentBlockers a legutóbbi biztonsági vizsgálat eredménye.
6. Az 5., 30. percben és egy nap múlva tölts le új jelentést a /api/diagnostics/download címen. Figyeld az autopilot, phase, supervisor, learning, verifiedJournal és lastFiveMinutes mezőket. Az első cél a tartósan nulla severe, csökkenő p95 és az új, ellenőrzött paper zárások. Ha megáll, mentsd el a JSON-t és az időponthoz tartozó kitakart naplót. Hibás kiadásnál kézi leállítás és mentés után állj vissza az előző commitra, automatikus adatbázis-visszaállítás nélkül.

## Ellenőrzés

Node 24.24.0, npm ci, npm run build, npm test, Linux alatt NEXUS_SMOKE_HEADLESS_MS=35000 npm run test:smoke. 265/265 teszt sikeres, 14 új. Böngésző nélküli 35 másodperces indítás, API-k, JSON-letöltés és újraindítás rendben. A felügyelő tesztje szimulált adatbázisválaszokat használ. Valódi DigitalOcean-hibatűrés, tőzsdei kapcsolat, hosszú terhelés és nyereségesség továbbra is üzemi ellenőrzést kíván.


---

## Archív kiadások, a telepítéshez a fenti v27 útmutató érvényes

# NEXUS v199_187_26 • DigitalOcean • 2026. december 16.

## Döntés

A kiadás elkülönített paper ellenőrzésre alkalmas. A felhős állapot megőrzését és a tartós válaszidőt még igazolni kell. Az élő megbízási zár maradjon bekapcsolva.

## A 20.53.07 felvétel értékelése

| Idő | Megfigyelés | Értékelés |
|---|---|---|
| 00:05 | 522 felhasználható rezsimrekord, korábban 505 | +17 rekord a visszajátszási mintában. Ebből nem következik 17 új ügylet vagy a modell fejlődése. |
| 00:07 | v25, 7395 s üzemidő, SAFE_PAUSED_BY_SUPERVISOR, autopilot false, 595,9 MB RSS | A helyi mentés friss és hibamentes. A szerver válaszol, a kereskedés szünetel. |
| 00:07 | 0 ms pillanatnyi késés, 5368 ms csillapított csúcs, 1203 súlyos minta | Óránként 586 súlyos minta a v24 kb. 344 értékével szemben (7752 / 81169 s). A két futás terhelése eltérhet. Ezek minták, nem külön leállások. A v24/v25 csúcsértéke idővel lecsengett. |
| 00:13 | LEARNING_REMOTE_UNAVAILABLE, read, blocked false | A v24 restore ütközésétől eltérő hiba. A kapcsolat, jogosultság, időtúllépés és a korábbi példányok állapota külön vizsgálandó. |
| 00:15–00:17 | fresh igaz, coreOk és fullOk hamis, 3 táblán write | Friss sikertelen próba. A konfiguráció megfelelőnek látszik, a pontos SQL hibakód nem látszik. |
| 00:20 | 1631 ellenőrzött zárás, 10,1% nyerés, −3,03 USD, 0,26% visszaesés, 3351 kizárt sor, ebben a folyamatban 0 zárás | A kijelzett összesített nettó átlag kb. −0,00186 USD/zárás. A kizárt halmaz próbasorokat is tartalmazhat. A v25 önálló nyereségessége nem számítható. |
| 01:00 | A kézi panel teljes sikerüzenetet mutat, kb. 41 MB | Későbbi sikerjelzés. Az azonos revíziójú modell tartós visszatöltését újraindítás után is ellenőrizni kell. |
| 01:45 | Staging, live tiltva | A zár maradjon. |
| 02:10 | 76%, beavatkozás kell, piros felügyelő engedélyezett felirattal | A v25 csak a helyi enabled jelzőből írta a szöveget. A pontozás a continuous kapcsolót is nézte. A szünet kiváltó oka a képből nem azonosítható biztosan. |
| 02:30 | 1/3 teljes időablak, 0,18-as PF a profit-velocity kártyán | Kevés az összevethető időszak. A kártya mutatóját nem lehet a teljes naplóra vetíteni. |
| 03:05 | Tanulási guard 0 lezárásból, aktivitás TARTVA | A felirat szabályt jelölt. A v26 a szünetet külön jelzi. |
| 03:20 | Tőzsdei tőkekeret-ajánlások | Nincs bizonyíték tényleges pénzmozgásra vagy minden tőzsde hitelesített kapcsolatára. |

## Telepítés és ellenőrzés

1. Még a régi példányon ellenőrizd a PostgreSQL mentés visszaállíthatóságát. A helyi storage könyvtárat, különösen a modellregisztert, a learning_bundle_v3.json és learning_recovery_v3.json fájlokat, ha léteznek, külön biztonságos helyen őrizd meg. Ha a modell távoli ellenőrzése hibás és nincs meg a helyi mentés, a példány cseréjével várj. A diagnosztikai JSON nem mentés. A titkok ne kerüljenek GitHubra vagy a jelentésbe.
2. GitHub → Geistor/nexus-ai → új ág az aktuális main ágból. A ZIP kibontott tartalmát a gyökérbe töltsd fel. A rejtett .github maradjon meg. Mentés és diff ellenőrzése után egyesítsd. A csomag 100 fájl. Nincs új SQL, adatimport vagy kötelező környezeti változó.
3. DigitalOcean App Platform → Activity. Ellenőrizd az aktív commitot. Egy példány, Node 24, npm run build, npm start. A PostgreSQL, CA, Trusted Source és VENUE_CONFIG_ENCRYPTION_KEY beállításokat őrizd meg. Az első ellenőrzés alatt a kézi leállítást tartsd érvényben. Az /api/deployment válaszban v199_187_26 és recovery-replay-stress szerepeljen.
4. Runtime → adatbázis panel → Írás/olvasás proof. Ezután Diagnosztika letöltése, vagy a saját alapcím után /api/diagnostics/download. A letöltés önmagában nem indít írást. Az 5. és 30. percben ismételd meg a próbát és a letöltést. Ellenőrizd a proofAt frissességét (3 percen belül), három verified táblát, learning.verified=true értéket és a localSavedAt változását. A lastFiveMinutes alatt a severe célértéke 0, figyeld a p95Ms és maxMs értékeket is. A csúcs mostantól indulás óta mért valódi maximum.
5. Ha a modellolvasás hibás, a readFailure tartalmazhat HTTP és adatbázis-hibakódot. 42501 esetén a szerepkör jogosultságát, 42P01 esetén a modellállapot tábláját, 57014 vagy 504 esetén a késést és az adatbázis terhelését vizsgáld. Ütközéskor ne töröld és ne írd felül egyik példányt sem. A távoli nexus_learning_state sor revízióját és a payload ellenőrzőösszegét a mentett példányokkal kell összevetni. A v26 a bizonytalan ágat elkülönítve menti, az eltérő előéleteket nem egyesíti automatikusan.
6. A supervisor mezőben külön látszik a manualStop, continuous, alwaysOn és restart. PostgreSQL mellett a NEXUS_CONTINUOUS_AUTONOMY, NEXUS_AUTONOMOUS_ALWAYS_ON és NEXUS_RECOVERY_AUTOSTART_AFTER_RESTART alaphelyzetben false. Csak sikeres mentés, ellenőrzött újraindítás és paper teszt után állítsd true-ra a kívánt funkciókat. Az app beállításainak mentése újratelepítést indíthat. A kézi stopot csak szándékos indítással oldd fel. Az aktuális akadályokat a currentBlockers, az utolsó v26 szünet okait a pausedBy mutatja. Hiba esetén mentés után állj vissza az előző commitra, automatikus DB-visszaállítás nélkül.

## AI és mérés

A /api/learning/regime-memory listából válassz létező csoportot. Példa a részletes nézetre

/api/learning/regime-memory?venue=binance&symbol=BTC%2FUSDT&mode=staging&regime=RANGE&limit=100

A replay.stress nettó profitfaktort és dollárban mért maximális visszaesést számol. Veszteség nélkül a PF null. Legalább 20 azonos körbe tartozó minta esetén 256 ismétléses mozgóblokkos újramintázás készül. A blokkhossz a mintaszám kerekített köbgyöke. Az átlag 5. és 95. percentilise és a visszaesés 95. percentilise diagnosztikai becslés. Az eredmény a korábbi ügyletekre vonatkozik. A döntéshez az utolsó 20 mintát használja, a kockázati limiteken nem változtat. A ritka csoportoknál az insufficient-data helyes eredmény. A szűréshez side és strategy adható meg.

## Tesztelés

Node 24.24.0 alatt npm ci, npm run build, npm test, Linuxon NEXUS_SMOKE_HEADLESS_MS=35000 npm run test:smoke. A 251 teszt sikeres, ebből 11 új. Az elkülönített szerver 35 másodperces fej nélküli indulása, a diagnosztika letöltése és az újraindítás sikerült. Az 5000 soros teszt igazolja, hogy a kijelzett gyorsítótárméret számításához nem kell naplósorokat olvasni. Ez a mező az összes gyorsítótárazott sort jelzi, a verified statisztika külön marad. A felhős késésre, modellmentésre, nyereségre és a tőzsdei kapcsolatra nincs új üzemi bizonyíték.


---

## Korábbi kiadások

# NEXUS v199_187_25 • 2026. december 16.

A v24 legutóbbi képe szerint a szolgáltató PostgreSQL, a cél nexus/nexus_app, a build commit rendelkezésre áll. Nincs ok újabb Supabase-importálásra. A konfiguráció nem igazolja a teljes migrációt. A 4828 naplósor és 2 profil korábbi ellenőrzési pont, nem ma elvárt fix darabszám.

## Mit látni?
- December 15. 19:06 UTC: sikeres modellmentés, 6-os távoli revízió. 19:27:17: restore konfliktus; a másnapi képen is ez maradt. A v24 tiltás közben is kiírt újrapróbálási dátumot.
- December 16. 16:50:16 UTC: az alap- és teljes próba sikertelen, ebből még nem derül ki a művelet. 16:52:38: 5071 ms késés, 7322 súlyos késés 78369 másodperc alatt, 591,9 MB RSS. A helyi mentő foglalt és újabb írásra vár, utolsó siker 16:50:51; ez nem bizonyít adatvesztést.
- A 2:44-es képernyőfelvétel időmintái: 00:00 −3,03 USD, 10,2% találat, 0,26% drawdown; 00:25 részleges ellenőrzések; 00:37–00:50 aktív élő korlátozások; 01:02 korábbi sikertelen adatbázis-ellenőrzés és sikeres próba üzenete is megjelenik. 01:40–01:52 nincs champion, 32 jelölt, 0 validált; 02:24 helyi szimuláció és nem igazolt régi sorok; 02:34 négy kassza összesen 9996,97 USD; 02:39 tőzsdei próba, ami nem PostgreSQL-próba. A gyenge paper eredményből nem következik modellhiba vagy éles alkalmasság.

## 1. Még a v24 alatt
1. Hagyd kikapcsolva a valódi végrehajtást. Ne indítsd újra, ne módosítsd még az ENV-t. Ellenőrizd a PostgreSQL mentési/visszaállítási lehetőségét. A helyi storage nem helyettesíthető a PostgreSQL mentésével.
2. DigitalOcean → App Platform → nexus-ai → Console → a Node webszolgáltatás. A projekt gyökerében futtasd ezt a teljes blokkot. Ez csak olvas; a helyi csomagot és a külön modellregisztert is összehasonlítja. A memóriában lévő, még ki nem írt módosításokat nem látja.

```sh
node <<'NODE'
const fs=require('node:fs'),m=require('./backend/services/modelRegistry');
(async()=>{
 const cfg=require('./backend/services/supabasePersistence').postgresSettings();
 if(!cfg)throw Error();
 const c=new (require('pg').Client)({connectionString:cfg.connectionString,ssl:cfg.ssl,connectionTimeoutMillis:8000,statement_timeout:10000});
 try{
  await c.connect();
  const r=(await c.query("SELECT revision,updated_at,payload FROM public.nexus_learning_state WHERE id='nexus-learning-v3'")).rows[0];
  const file='storage/learning_bundle_v3.json';
  const l=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  const reg=process.env.NEXUS_MODEL_REGISTRY_FILE || 'storage/model_registry_v2.json';
  const remoteValid=!!r && m.verifyBundle(r.payload);
  const localValid=!!l && m.verifyBundle(l.bundle);
  console.log({remoteValid,localValid,revision:r?.revision,time:r?.updated_at,
   sameBundle:remoteValid && localValid && r.payload.checksum===l.bundle.checksum,
   sameRegistry:remoteValid && fs.existsSync(reg) && m.fingerprint(m.readRegistry(process.cwd()))===m.fingerprint(r.payload.registry)});
 }finally{await c.end();}
})().catch(()=>{console.log('Nem sikerült az ellenőrzés. Ne telepíts még.');process.exitCode=1;});
NODE
```

3. Ha bármelyik logikai mező false, nincs eredmény vagy más helyi napló is kell, ne telepíts még. Őrizd meg a teljes storage mappát privát, konténeren kívüli mentésben, különösen learning_bundle_v3.json, model_registry_v2.json és ha van, learning_recovery_v3.json. Ha erre nincs módod, itt állj meg és csak a fenti rövid eredményt küldd el. Ne törölj adatot, ne másolj egyik modellre sem rá. Azonos revízió mellett is eltérhet a konfiguráció. Minden true esetén is a mentés után lépj tovább.
4. A korábbi képeken látható doadmin és nexus_app jelszavakat, ha azóta nem cserélted, cseréld a Databases → nexus-postgres → Users & Databases → … → Reset password alatt. A nexus_app új jelszavát az app NEXUS_POSTGRES_PASSWORD mezőjében titkosítva, csak futásidőre add meg, a doadmin változását pgAdminban kövesd. Az app mentése deployt indíthat. A VENUE_CONFIG_ENCRYPTION_KEY maradjon meg.

## 2. Telepítés böngészőből
1. GitHub → Geistor/nexus-ai → main → hozz létre új ágat a jelenlegi commitból. Bontsd ki a ZIP-et. Az új ágon Add file → Upload files: a gyökér tartalma kerüljön fel, ne a ZIP vagy egy plusz mappa. A rejtett .github eredeti tartalmát tartsd meg. Ne tölts fel storage, .env, jelszó vagy node_modules fájlokat.
2. Ellenőrizd a változásokat, majd a mentés után egyesítsd a main ágba. DigitalOcean → Activity: az aktív telepítés commitja egyezzen a main legutóbbi commitjával. Egy példány, Node 24, npm run build, npm start. A meglévő PostgreSQL mezők, CA és Trusted Source maradjanak. Nincs új SQL vagy kötelező ENV.
3. Ellenőrizd: /api/deployment → v199_187_25, verified-reconnect-regime-drift. Futtasd a NEXUS panelen az adatbázispróbát. /api/database/setup → proof.fresh, coreOk, fullOk true, mindhárom táblán verified. A setup.connectionVerified és migrationVerified statikus mező, ne ebből ítélj. write: írás/jogosultság/kapcsolat; readback: visszaolvasás és időkorlát; cleanup: próbasor törlése. Egyik sem indokol automatikus újraimportot.
4. /api/models/durability → remoteVerified true. Ütközésnél blocked true, retryAt null; ne erőltesd a felülírást. /healthz: ellenőrizd 5 és 30 perc múlva a késés és a severe számláló változását, valamint hogy frissül-e a localPersist.lastOkAt. Ismételt többmásodperces késésnél mentsd el az időpontot és a kitakart futási naplót. Hibás kiadásnál a mentések biztosítása után térj vissza az előző működő commitra, adatbázis-visszaállítás nélkül.

## 3. Fejlesztés
#42: /api/learning/regime-memory → válassz a buckets közül, majd például /api/learning/regime-memory?venue=binance&symbol=BTC%2FUSDT&mode=paper&regime=RANGE&limit=20 . A replay.drift két egymást követő, azonos méretű 5–10 ügyletes ablak nettó átlagát hasonlítja össze. Opcionális side és strategy szűrés. Rövid mintán insufficient-data. Nem szignifikanciateszt, nem emel kockázatot. Mátrix: 43 kész, 52 részleges, 3 hiányzik, 2 külső feltételre vár.

Teszt: Node 24.24.0, 240/240 regresszió, build és izolált 35 másodperces indítás majd újraindítás sikeres. A teszt nem kapcsolódott a felhős adatbázishoz vagy tőzsdéhez.
