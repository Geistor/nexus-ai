# NEXUS AI v199_187_23 — rezsim memória és modellmentés

A december 11-i videó és a feltöltött ZIP alapján készített teljes kiadás. A feltöltött v22 ZIP SHA-256 értéke f6781fcbd599c9e93a449cefbd402d1db9c740dd2d9b1281d7f78c6aad3ad303, bájtra azonos a korábbi v22 kiadással. 100 fájl, Node 24.x. Nincs automatikus GitHub push vagy DigitalOcean deploy.

Javítások: helyi order ID nem külső receipt; public piaci adatok privát auth nélkül is public adatok; modellmentés CAS utáni checksum/revízió readbackkel, korlátos újrapróbálás és célzott hibakódok; futás közbeni ismételt helyi rehydrate és előrehaladó remote állapot felülírása kizárva. A journal rekonstruált kártyák megőrzik a receipt igazolás mezőit.

Fejlesztés: #42 bounded, pont-in-time rezsim memória, scoped retrieval, ritka rezsim rétegzett megőrzése, korrekció/deduplikáció és jövőadat-védelem; decision.features.regimeMemory és read-only API. Diagnosztika, nem új entry/risk authority. #42 és a többi érintett pont RÉSZLEGES marad az eredeti teljes elfogadásig.

Ellenőrzés: 221 helyi regresszió, Node 24.24.0 build/release/szintaxis; izolált indulás–restart, 35 mp böngésző nélkül. Nincs valódi külső PG/Supabase/Binance proof, cloud soak vagy vizuális böngészőteszt. Az alábbi útmutató környezeti lépéseit a felhasználó végzi el.

# NEXUS AI v199_187_23 — videóértékelés és telepítés

2026. december 11. • Build: regime-memory-durability-recovery • Node.js 24.x

## Mit állapítottam meg a videóból?

A 2 perc 11 másodperces felvétel elejétől végéig vizsgált idővonalán a v22 verzióazonosság már rendben van, a runtime frissül. A négy kassza belső paper egyenleg, nem valódi tőzsdei pénz. A 122 lezárt trade, 14,8% találati arány és körülbelül −0,03 USD paper eredmény gyenge teljesítmény; a védelmet és a live tiltást ezért megtartottam. Ez a javítás nem bizonyít nyereségességet.

| Idő a videóban | Megfigyelés | Teendő / javítás |
|---|---|---|
| 00:00–00:20 | Friss saját piac 12/12, 0 privát kapcsolat, mégis SIMULATED fejléc; négy külön paper kassza | Kódhiba: a private auth hiánya nem jelent szimulált piaci árat. Friss public snapshot mellett most PAPER — PUBLIC MARKET jelzés. |
| kb. 00:25–00:35 | Adatbázis: Supabase. A PostgreSQL átállás nem igazolt; alaptáblák proof zöld | A futó program ténylegesen Supabase-re van konfigurálva. Az alap proof nem teljes modellmentési igazolás; a címke ezt most egyértelműen különválasztja. |
| kb. 00:45 | Staging/live proof hiányzik, éles beküldés zárva | Megtartott védelem. A paper fejlődéshez nem kell bekapcsolni az éles kereskedést. |
| kb. 00:55–01:15 | Régi adatbázis-incidens a naplóban; jelenlegi alap proof sikeres; egyes DB-mérésekben hibák | Régi incidens nem bizonyít jelenlegi teljes leállást. A modellállapot saját visszaolvasási státuszt és célzott hibakódot kap. |
| kb. 01:25–01:35 | Modellmentés remote-unavailable, 23 candidate, 0 validated, saját forward minták hiányoznak | Távoli modellállapot mentése nincs igazolva. Séma/jogosultság/állapotkonfliktus/hálózat külön jelzés; bounded retry, checksum és revízió visszaolvasás. A 0 forward minta önmagában nem jogosít champion kinevezésre. |
| kb. 01:45–01:55 | Alrendszer-kártyák és paper order lifecycle; SIM azonosítóhoz külső exchange proof felirat | Reprodukált címkézési hiba: a helyi adapter is exchangeOrderId nevű mezőt használt. A SIM/PAPER/LEARN/STG-DRY azonosítók most helyi végrehajtásként jelennek meg. |
| kb. 02:05–02:10 | Portfólióaudit, majd üres tőzsdelista és hiányzó privát API | A videón nincs igazolt mentett privát kapcsolat. A profilokat és a változatlan titkosítási kulcsot külön ellenőrizd; public paper tanulás privát kulcs nélkül is futhat. |

A régi történeti tudásalapnál látható nulla nem bizonyítja önmagában az adatbázisból való törlést. A forrás és cél tényleges tábláit, darabszámát és legfrissebb rekordjait kell összehasonlítani. A régi novemberi másolat nem bizonyít december 11-i egyezést.

## 1. Először töltsd fel a v23 csomagot

1. Töltsd le a NEXUS_v199_187_23_DigitalOcean.zip csomagot, és csomagold ki.
2. GitHub → Geistor/nexus-ai → Code → main → Add file → Upload files.
3. A ZIP tartalmát töltsd fel a projekt gyökerébe. A server.js, package.json, frontend és backend közvetlenül itt legyen; ne hozz létre fölösleges NEXUS nevű külső mappát. A ZIP-et ne programfájlként töltsd fel.
4. Commit changes. A csomag pontosan 100 program- és dokumentációfájlt tartalmaz, függőségek, kulcsok és futás közbeni storage adatok nélkül. A .github/workflows/nexus-ci.yml fájlt is tartalmazza; ha a Windows elrejti a ponttal kezdődő mappát, a GitHub Add file → Create new file útján is felveheted ugyanazzal a tartalommal.
5. DigitalOcean → Apps → nexus-ai → Settings → Web Service. A Source: Geistor/nexus-ai, Branch: main, Source Directory: / legyen.
6. Build Command: npm run build. A Node engine a package.json szerint 24.x. Kezdetben a Run Command maradjon npm start, hogy az új kód a jelenlegi adatforrással ellenőrizhető legyen.
7. Egy példány fusson. HTTP Port: 8080; PORT változó: 8080; health check: /healthz; útvonal: /.
8. Várd meg a deploy végét. Ha nem indul automatikusan: Actions → Deploy. A v23 feltöltése önmagában nem módosítja az adatbázisszolgáltatót.

## 2. Ellenőrizd, melyik verzió és adatforrás fut

Nyisd meg a saját alkalmazásod címét az alábbi útvonalakkal. A példában a korábban használt domain szerepel; ha változott, a saját DigitalOcean-app linkjét használd.

- https://nexus-ai-vdo5u.ondigitalocean.app/api/deployment
- https://nexus-ai-vdo5u.ondigitalocean.app/api/database/setup
- https://nexus-ai-vdo5u.ondigitalocean.app/api/models/durability

A deployment version értéke v199_187_23, a build regime-memory-durability-recovery legyen. A database.provider vagy setup.selected adja meg a konfigurált szolgáltatót. A postgres felirat még nem kapcsolati vagy migrációs bizonyíték. Ha továbbra is supabase, a 4. pontban leírt beállítás még nem érvényesült; gyakori ok az alkalmazás- és komponensszintű ENV duplikáció.

## 3. Az adatbázisváltás előtt őrizd meg a friss adatokat

1. Mivel a felvételen még Supabase fut, ott a régi másolás óta új adatok is keletkezhettek. Ne töröld a Supabase-projektet és a DigitalOcean nexus adatbázist.
2. A végleges átmásolás idejére állítsd le az AI új paper ügyleteit a felületen. Várd meg a mentéseket; az új verzióban az alaptáblák proofját és a külön modellmentést is nézd meg.
3. Készíts friss forrásmentést a már beállított otthoni pgAdminból. Ha a modellállapot táblája eddig hiányzott, a lokális, még futó modellállapot egy mentési hiba után nem tekinthető távolról biztosan visszaállíthatónak. A forrást előbb javítsd a 7. pont szerint, vagy őrizd meg a futó gép storage mentését, ha hozzáférsz.
4. Hasonlítsd össze a Supabase és DigitalOcean trade_journal darabszámát, legfrissebb rekordjait, venue_configs profiljait és nexus_learning_state rekordját. A korábbi egyezés csak az akkori másolatra érvényes. Eltérés esetén friss, ellenőrzött adatátvitel kell; ne futtass vakon újra teljes restore-t a meglévő adatokra.
5. Munkahelyen a böngészős verzió- és ENV-ellenőrzést elvégezheted. Ha a friss mentéshez az otthoni pgAdmin szükséges, a szolgáltató végleges átállítását az adategyeztetés után végezd el.

## 4. DigitalOcean PostgreSQL: pontos környezeti változók

DigitalOcean → Apps → nexus-ai → Settings → a tényleges Web Service → Environment Variables → Edit. Ezek Runtime scope értékek. Azonos nevű app- és komponensváltozó esetén a komponens értéke nyer; javítsd vagy távolítsd el az ellentmondó duplikátumot.

Az alábbi külön mezős beállítást használd. A NEXUS_POSTGRES_URL-t ilyenkor távolítsd el mindkét szintről; a két módszer nem keverhető.

| Változó | Érték / honnan másold | Titkosítás |
|---|---|---|
| NEXUS_DB_PROVIDER | postgres | Nem szükséges |
| NEXUS_HOSTING_PROVIDER | digitalocean | Nem szükséges |
| NEXUS_POSTGRES_HOST | Databases → nexus-postgres → Overview → Connection details → host, csak DNS-név | Nem szükséges |
| NEXUS_POSTGRES_PORT | 25060, ha a Connection details ezt írja | Nem szükséges |
| NEXUS_POSTGRES_DATABASE | nexus, az ellenőrzött céladatbázis | Nem szükséges |
| NEXUS_POSTGRES_USER | nexus_app | Nem szükséges |
| NEXUS_POSTGRES_PASSWORD | A nexus_app saját jelszava. Nyersen másold be, idézőjel és URL-kódolás nélkül. Ne a doadmin jelszavát add meg. | Encrypt / Secret |
| NEXUS_POSTGRES_CA | A DigitalOcean CA-fájl teljes PEM-tartalma: BEGIN CERTIFICATE és END CERTIFICATE sorokkal | Encrypt / Secret |
| VENUE_CONFIG_ENCRYPTION_KEY | A korábbi, pontosan azonos titkosítási kulcs | Encrypt / Secret |
| NEXUS_BUILD_COMMIT | ${_self.COMMIT_HASH} | Nem szükséges |
| PORT | 8080, az alkalmazás HTTP-portja | Nem szükséges |
| NEXUS_ALLOW_LIVE | false | Nem szükséges |
| NEXUS_LIVE_REAL_SUBMIT | false | Nem szükséges |
| NEXUS_TESTNET_REAL_SUBMIT | false | Nem szükséges |

A 25060 az adatbázisé, a 8080 a webalkalmazásé. A CA mezőbe nem D:\Download\ca-certificate.crt útvonal kell: a felhős szerver nem látja a Windows-lemezedet. A letöltött tanúsítványt Jegyzettömbbel nyisd meg, és a teljes tartalmát másold be.

A VENUE_CONFIG_ENCRYPTION_KEY-t ne generáld újra: a régi profilok másik kulccsal nem fejthetők vissza. Ha korábban nem volt külön ilyen változó, az alkalmazás a régi Supabase service-role kulcsot is használhatta titkosítási kulcsként. Ezt ellenőrizd a korábbi beállításoknál, mielőtt bármit törölsz. Kulcsot és jelszót ne küldj el nekem és ne tölts GitHubra.

A régi SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY változókat az átállás igazolásáig őrizd meg. Az explicit postgres provider nem kapcsol vissza csendben Supabase-re, ha a PostgreSQL hibás. A szolgáltatóváltás nem másol adatot.

## 5. Hálózati engedély és séma

1. DigitalOcean → Databases → nexus-postgres → Network Access / Trusted Sources.
2. Add hozzá a nexus-ai App Platform alkalmazást a megbízható forrásokhoz. Csak az otthoni IP engedélyezése nem biztosít hozzáférést a felhős alkalmazásnak. Nem kell az egész internetet engedélyezni.
3. Users & Databases alatt ellenőrizd a nexus_app felhasználót és a nexus adatbázist. A Connection Pools üres listája önmagában nem hiba; a program saját pg.Pool-t használ.
4. Az otthoni pgAdminban a DigitalOcean nexus adatbázist válaszd ki. A csomag infra/supabase_tools.sql fájljában csak a BEGIN NEXUS DIGITALOCEAN POSTGRES MIGRATION és END NEXUS DIGITALOCEAN POSTGRES MIGRATION közötti elkülönített szakaszt használd, doadmin szereppel. A teljes összevont történeti SQL-fájlt ne futtasd le vakon.
5. Ez a szakasz létrehozza vagy ellenőrzi a modellállapot és execution-state táblákat, függvényeket és nexus_app jogokat. Nem törli a korábbi trading rekordokat. Az eredeti táblaszerkezet adategyeztetése továbbra is szükséges.
6. Ha az adatok és a séma már egyeznek, a Run Command legyen: npm run postgres:check && npm start. Ezt Run Commandként add meg, ne Build Commandként: a korlátozott hálózatú managed DB nem feltétlenül érhető el build közben.
7. Mentsd a beállításokat, és várd meg az új deploy végét. A postgres:check hibája esetén a Runtime Logs mutatja az indulást blokkoló konkrét okot.

## 6. Mikor tekinthető sikeresnek az átállás?

1. /api/deployment: v199_187_23, megfelelő build; provider postgres.
2. /api/database/setup: setup.selected postgres, configurationValid true. Ez még csak a beállítás ellenőrzése.
3. A NEXUS adatbázis-panelén futtasd az adatbázis proofot. A kritikus alaptáblák írás–olvasás próbája legyen sikeres.
4. /api/models/durability: saved-local-and-remote és remoteVerified true legyen friss mentési idővel, vagy igazolt remote-restored állapot. A remote-empty-verified, local-only és remote-not-proven nem sikeres távoli modellmentés.
5. Nyisd meg a Modellek, validáció és kockázati keret részt: a modellazonosítókat, a státuszt és a checksumot jegyezd fel. Indíts újra egyszer, majd ellenőrizd a visszatöltést. A trade/PnL/konfiguráció/modellek megőrzése külön vizsgálandó, nem csak a zöld HTTP státusz.
6. A rekordok legfrissebb időpontját és a profilok jelenlétét is vesd össze a friss forrásmentéssel. Csak ezután tekintsd lezártnak a migrációt.

## 7. Modellmentési hibák és célzott javításuk

| Hibakód | Jelentés | Teendő |
|---|---|---|
| LEARNING_SCHEMA_MISSING | A modellállapot táblája vagy mentési RPC nem található | Ellenőrizd, melyik szolgáltató fut. PostgreSQL esetén az 5. pont elkülönített migrációja; ideiglenes Supabase esetén az alábbi út. |
| LEARNING_PERMISSION_DENIED | A szerep nem olvashatja/mentheti a modellállapotot | PostgreSQL: nexus_app jogok és policyk az elkülönített migrációban; Supabase: megfelelő service-role runtime kulcs és jogosultság. |
| LEARNING_STATE_CONFLICT | Eltérő revízió/checksum vagy párhuzamosan előrehaladt remote állapot | Ne töröld a modelleket és ne állítsd nullára a revíziót. Mentsd mindkét példányt; állapotelemzés szükséges. A program nem írja felül automatikusan a konfliktust. |
| LEARNING_REMOTE_UNAVAILABLE | Kapcsolat, időtúllépés vagy más távoli hiba | Runtime Logs, hálózat, provider, CA, felhasználó és jelszó ellenőrzése. Automatikus 5–60 másodperces visszafogott újrapróbálás; nincs kattintásáradat. |
| local-only | Nincs távoli adatbázis beállítva | A helyi lemez mentése felhős redeploynál nem elegendő; állítsd be és igazold a távoli mentést. |

Ha most ideiglenesen Supabase-en maradsz: a megfelelő Supabase-projekt SQL Editorában csak az infra/supabase_tools.sql fájl BEGIN v199_187_13 isolated learning-state + execution-authority migration és a hozzá tartozó END marker közötti szakaszt használd. A PostgreSQL-változatot ne futtasd Supabase-en. Ezután várj az automatikus újrapróbálásra, és nézd meg a modellmentési státuszt. A cél továbbra is az ellenőrzött DigitalOcean-átállás.

## 8. Tőzsdei API-profilok

A felvétel végén nincs mentett tőzsde és nincs privát API-kapcsolat. Ez nem akadálya a public-market paper tanulásnak; valódi tőzsdei orderhez viszont nem elegendő.

1. Előbb a megfelelő adatbázis és az eredeti titkosítási kulcs visszatöltését ellenőrizd. Ne írd felül rögtön a régi profilokat.
2. Ha nincs visszatölthető profil: Tőzsdék → Binance → helyes környezet → kulcs és secret → Kulcsok mentése.
3. Normál Binance-kulcshoz a Testnet jelölő ne legyen bejelölve. A paper mód külön fogalom: normál public piaci adatokkal is helyi, pénz nélküli végrehajtást jelent. Testnethez külön testnet kulcs kell.
4. A mentési visszajelzés futásbeli átvétel; a távoli profilmentést az adatbázis proof és az újraindítás utáni visszatöltés igazolja.
5. Kapcsolat teszt: háttérfeladat. A public adatkapcsolat és a signed private-read két külön jelzés. Sikertelen teszt esetén a konkrét hibát nézd meg.
6. A v23 nem engedélyez éles beküldést, nem végez Binance-kiutalást és nem nyit valódi ügyletet a kapcsolatteszt miatt.

## 9. A 100 pontos lista mostani fejlesztése

A 42. pont új, tőzsde–szimbólum–mód–rezsim szerinti tapasztalati indexet és időponthelyes visszakeresést kapott. Ritka rezsimek korlátos, rétegzett mintában is megmaradnak. Jövőben lezárt vagy csak később javított rekordok nem szivárognak egy korábbi döntés kontextusába. A duplikált és ellentmondó tapasztalatok kiszűrődnek. A döntéshez mintaazonosítók kapcsolódnak; a teljes index a tartós journalból újraépíthető.

A /api/learning/regime-memory útvonal összesítést ad. Példa lekérdezés: /api/learning/regime-memory?venue=binance&symbol=BTC%2FUSDT&mode=paper&regime=RANGE. A visszakeresés diagnosztikai tapasztalat, nem önálló belépési vagy kockázatemelési jogosultság. Ha nincs azonos kontextusú verified minta, nem kölcsönöz eredményt másik tőzsdétől.

A 43., 73., 74., 75., 80., 85. és 99. pontok bizonyítékai is bővültek. Az eredeti 100 azonosító, név és elfogadási feltétel megmaradt. A státuszok szigorúan változatlanok: 43 KÉSZ / 52 RÉSZLEGES / 3 HIÁNYZIK / 2 KÜLSŐ FELTÉTEL MIATT BLOKKOLT. A memória mostani visszakeresése nem a teljes eredeti 42. pont automatikus készre minősítése.

## 10. Ellenőrzések és korlátok

221 regressziós teszt, build/szintaxis/release ellenőrzés és izolált startup–restart próba készült, benne 35 másodperc böngésző nélküli indulással. A helyi próba blokkolja a külső hálózati kéréseket. A valós DigitalOcean / Supabase / Binance hozzáférést és a többnapos eredményt nem helyettesíti. Felhős ENV, migráció vagy deploy nem történt ebből a munkakörnyezetből.

Otthoni fejlesztői ellenőrzéshez, a csomag gyökerében: npm ci; npm run build; npm test; npm run test:smoke. A 35 másodperces változathoz PowerShellben előbb: $env:NEXUS_SMOKE_HEADLESS_MS='35000'. Ezeket a munkahelyen nem kell telepítened.

Hivatalos források a szolgáltatói beállításokhoz:

- https://docs.digitalocean.com/products/app-platform/how-to/use-environment-variables/
- https://docs.digitalocean.com/support/why-are-my-app-platform-environment-variables-not-updating/
- https://docs.digitalocean.com/products/databases/postgresql/how-to/secure/
- https://docs.digitalocean.com/support/why-does-my-app-fail-to-build-while-trying-to-connect-to-a-digitalocean-managed-database/


---

## Korábbi v22 kiadás dokumentációja

# NEXUS AI v199_187_22 — teljes állapotbetöltés és kapcsolati ellenőrzések

Kiindulás: a GitHub main 2026-12-08-án lekért **ff193c6** commitja. Programfájljai a v21 ZIP-pel azonosak; a mainből hiányzó CI-workflow-t a csomag továbbra is tartalmazza. Ez teljes, 100 fájlos telepíthető csomag, titkok és storage/node_modules állományok nélkül. A kód nem került automatikusan GitHubra vagy DigitalOceanra ebből a munkakörnyezetből.

## A két új videó értékelése

| Felvétel / idő | Megfigyelés | Kódhiba vagy fennmaradó beállítás |
|---|---|---|
| 1401 / 00:00–00:25 | Testnet bepipálva, teszt és mentés `signal timed out`; BINANCE API OK alul, közben nincs mentett tőzsde a panelen | Az aktuális tőzsdelista nem érkezett meg, miközben részleges státuszok és korábbi böngészőcache látszanak. A mentés endpoint signed tesztet várt a válasz előtt; ez most külön gyors ack és titokmentes scoped diagnosztikai job. |
| 1401 / 00:25–01:20 | Felső verzió v20, alsó v21; hiányzó pénzügyi összesítés, aktuális DB-azonosság nem érkezik meg; DB nincs beállítva felirat | A stale versionInfo cache elsőbbsége és a teljes állapot globális revízió szerinti eldobása reprodukálható. Gyors read-only baseline és mezőnkénti sorrendvédelem készült. Nem érkezett állapot nem jelent ENV-hiányt. |
| 1401 / 01:20–02:10 | Tanulás/modell/risk mezők üres vagy nulla alapértékekkel; útvonal-betöltés időtúllép; többi panel tovább él | Hiányzó részletes panel nem nulla modell/minta. A részletes lekérés nem késlelteti többé az első UI-betöltést. A stream render/cache írások összevonva. |
| 1401 / 02:10–02:27 | Privát kapcsolat nem igazolt, readiness blocked, staging execution hiba | A sikertelen, aktuális tesztet nem írjuk át sikernek. A Testnet jelölő és mentett profil eltérése külön jelzést kap. A paper/staging mód nem azonos a tőzsdei testnet kapcsolattal. |
| 1404 / 00:00–00:20 | App Degraded, console/lista betöltés | Felhős üzemzavar jele; a konkrét szerverindulási/health hibát ez a videó nem tartalmazza. Nincs bizonyíték arra, hogy RAM-bővítés vagy pool-létrehozás oldaná meg. |
| 1404 / 00:20–01:11 | DB online, helyi _doadmin_monitor / system-stats logok; Connection Pools üres | Szolgáltatói monitorozás, nem nexus_app signed kapcsolat-proof. A NEXUS pg.Pool korlátja már létezik, külön PgBouncer-pool nem előfeltétel. |

## Javítások

- **Mezőnkénti revízióvédelem:** a közben érkező újabb SSE-metrika nem dobja el a régebbi, de addig hiányzó teljes tőzsde/DB/modul/pénzügyi állapotot. Az újabb pénz/proof érték nem gördül vissza. Új processz bootstrapja eldobja a régi processz kapcsolati/proof cache-ét; régi és hibás boot-csomag elutasítva.
- **Gyors induló read model:** `/api/dashboard/bootstrap` és az SSE hello nem futtatja a teljes, mellékhatásos snapshot-analitikát. Aktuális release, provider, maszkolt profilok, pénzügyi összesítés, modulok és DB-státusz azonnal lekérhető. A részletes dashboard ettől függetlenül, opcionálisan töltődik. A böngésző megnyitása nem indít automatikus startup-proof POST-ot; a szerver saját boot/recovery folyamata megmarad.
- **Verzióazonosság:** a futó release metaadata az irányadó, nem a böngésző régi v20 versionInfo mezője. A lightweight delta sem veheti át a release nevét egy régi DB-checkpointból.
- **Hiányzó állapot nem hiányzó konfiguráció:** üres aktuális válasz esetén a DB/tőzsdelista/tanulás panel betöltési figyelmeztetést mutat, nem állít törlést, 0 modellt vagy kötelező SQL-javítást. 70 másodpercnél régebbi elfogadott állapotnál RÉGI ADAT jelzés jelenik meg, a korábbi számok törlése nélkül.
- **Mentés és teszt külön:** a profil rögzítése gyors, futásbeli ack; a remote írás queued, külön igazolandó. A hosszú signed read teszt és safe testnet-proof/balance/sync ellenőrzés per-venue/config scoped háttérjob. A queue nem tárol raw kulcsot. Régi teszt nem hitelesítheti az időközben kicserélt profilt; ellenőrzés közben a profil módosítása blokkolt. Új profil mentése törli a korábbi session auth jelzést.
- **Környezetkülönbség:** a tesztgomb nem használja csendben a checkboxszal ellentétes mentett környezetet. A raw kulcsmezők mentési ack után törlődnek. Bizonytalan mentési válasznál megmaradnak, a felület nem állít biztos mentési kudarcot.
- **HTTP/client terhelés:** saját friss public quote újrahasználható a külön signed teszthez; a háttérteszt eredményét poll követi. SSE-render legfeljebb 250 ms-onként, stable local cache írás legfeljebb 5 másodpercenként. A UI-frissítés nem jelent új kereskedési jogosultságot.
- **Egyszerű PostgreSQL-beállítás:** URL helyett öt külön runtime mező is támogatott: HOST/PORT/DATABASE/USER/PASSWORD. A raw jelszó fenntartott karakterei és százalékjelei helyesen kódolódnak. URL és külön mezők együttes használata kifejezett konfigurációs hiba, nincs csendes keverés vagy Supabase-fallback.

## Ellenőrzések

**Node 24.22.3: 210/210 regressziós teszt PASS; build/release/szintaxis PASS.** A korábbi tesztforgatókönyvek megmaradtak; a két korábbi szöveges teszt a közvetlen signed HTTP-kérés helyett a scoped háttérjob szerződését ellenőrzi. Új tesztek: teljes/partial sorrendverseny, új boot, titokmentes read model, nyers jelszó speciális karakterei, scoped queue, késői auth érvénytelenítés, mentési ack utáni teszt-timeout, checkbox/profil eltérés és adatfrissesség.

Az offline smoke külön processzben, 35 másodperces böngésző nélküli indulással, HTTP-végpontokkal, párhuzamos analitikával, bootstrap SSE-vel, scoped diagnosztikai jobbal és újraindítással PASS. Minden külső hálózat tiltott a tesztgyerekben; nem történt valódi tőzsdei order vagy élő PostgreSQL-írás. A felhős Degraded okának végső bizonyítéka a Runtime Logs, az élő adatbázis-váltásé a helyes runtime-konfiguráció és valós proof. Teljes vizuális böngészős teszt, többórás cloud soak és teljes adatbázis-egyezés nem állított.

Az eredeti 100 sor, név és elfogadási feltétel megmaradt: **43 KÉSZ / 52 RÉSZLEGES / 3 HIÁNYZIK / 2 KÜLSŐ FELTÉTEL MIATT BLOKKOLT.** Ez a kiadás főleg a #71–79 felületi állapotszinkront és #80/#97/#99 üzemeltetési/persistence bizonyítást javítja, további pontokat nem minősít késznek pusztán hibajavítás alapján. A roadmap folytatódik, a 100/100 nincs állítva.

## Részletes beállítás — böngészőből követhető

## 1. Mit mutatott a két videó?

A 20261208-1401 videón a v21 backend friss státuszai mellett régi v20 verzióinformáció, hiányzó tőzsdelista, üres pénzügyi/tanulási panelek és időtúllépő ellenőrzések látszanak. Ez részben állapotszinkronizálási hiba: a hiányzó panelválasz önmagában nem törölt adat és nem bizonyít hiányzó adatbázis-változót. A v22 ezt a kódoldali hibát javítja.

A 20261208-1404 videón a NEXUS alkalmazás Degraded. A PostgreSQL-naplóban _doadmin_monitor / system-stats és helyi kapcsolatok szerepelnek; ezek szolgáltatói monitorozási sorok, nem a nexus_app sikeres belépésének bizonyítékai. A Connection Pools üres lapja önmagában nem hiba: a NEXUS saját korlátozott PostgreSQL-poolt használ. A videó nem igazolja a jelenlegi alkalmazás providerét vagy a teljes adatmigrációt.

## 2. Töltsd fel és telepítsd a v22 csomagot

1. Töltsd le a NEXUS_v199_187_22_DigitalOcean.zip csomagot, és bontsd ki. Ezt az útmutató HTML-fájlt nem kell a GitHubra feltöltened.
2. A GitHubon nyisd meg a Geistor/nexus-ai repositoryt, a main ágat. Add file → Upload files. A csomag tartalma közvetlenül a projekt gyökerébe kerüljön: server.js, package.json, backend, frontend, infra. Ne hozz létre fölé még egy NEXUS nevű mappát.
3. A meglévő fájlokat cseréld a csomag megfelelő fájljaival. A .github/workflows/nexus-ci.yml is a csomag része; ha a fájlválasztó a mappát kihagyja, ezt külön töltsd fel az eredeti útvonalára. A ZIP összesen 100 fájl.
4. Commit changes. DigitalOcean → Apps → nexus-ai → Activity: várd meg az új telepítést. Az új kódhoz Deploy kell; a Restart csak a korábban elkészült képet indítja újra.

## 3. Az alkalmazás alapbeállításai

1. DigitalOcean → Apps → nexus-ai → Settings → válaszd ki a nexus-ai Web Service komponenst.
2. Ellenőrizd a Source részt: Geistor/nexus-ai, main ág, Source Directory /. A Build Command legyen npm run build; Node 24.x runtime. Ha régi explicit NODE_VERSION van, ne tartsa Node20-on a buildet.
3. A Web Service HTTP Port mezőjét állítsd 8080-ra, és a komponens runtime környezeti változói között a PORT értékét is 8080-ra. A Health Checks HTTP útvonala /healthz, a publikus route /. Egy példány fusson.
4. A Run Command kezdetben maradhat npm start, hogy az eddigi provider-konfigurációval ellenőrizd a v22 állapotlekérését. A PostgreSQL előellenőrzéses Run Commandra a 7. lépésben térj át.

| Mire szolgál? | Mező / változó | Érték |
|---|---|---|
| Webkiszolgáló, UI és health | HTTP Port és PORT | 8080 |
| Adatbázis-kapcsolat | NEXUS_POSTGRES_PORT | 25060 |

A két port különbözik. A 25060-at nem a Web Service HTTP Port mezőjébe kell írni.

## 4. Állapítsd meg a ténylegesen futó verziót és providert

1. Nyisd meg új böngészőlapon: https://nexus-ai-vdo5u.ondigitalocean.app/api/deployment . Siker esetén JSON-választ kapsz; a v22 új buildneve hydration-ordering-connection-jobs.
2. A version mező legyen v199_187_22. A database.provider postgres vagy supabase. A configured azt jelenti, hogy a konfiguráció megvan; nem jelenti azt, hogy a kapcsolat vagy az adatok teljessége igazolt.
3. Nyisd meg: https://nexus-ai-vdo5u.ondigitalocean.app/api/dashboard/bootstrap . Itt a deployment, exchanges, financialSummary és modules mezőknek is meg kell jelenniük; nyers API-jelszó vagy secret nem kerül a válaszba.
4. Ha a provider már postgres: ne végezz újabb vak adatimportot. Folytasd a kapcsolat/proof ellenőrzésével a 8. lépésben. Ha supabase: a tényleges átállítás előtt az 5–7. lépés szükséges. Ha egyik lap sem válaszol: előbb a Web Service Runtime Logs és HTTP/health beállításait kell tisztázni; ez nem bizonyít adatbázishibát.

Ha több mint 70 másodperce nincs friss elfogadott állapot, a v22 RÉGI ADAT jelzést mutat. A korábbi számok megmaradhatnak, de ezeket nem minősíti friss kapcsolatnak.

## 5. Az átállítás előtt egyeztesd a friss adatokat

Korábban a novemberi mentésből történt másolás, miközben a későbbi videókon az alkalmazás még Supabase-adatokat használt. A két adatbázis azóta eltérhet. A csomag nem másol új sorokat és nem igazolja önmagában az adatok egyezését.

1. Az alkalmazásban állítsd le az AI runtime-ot a konfigurációváltás előtt. A stop nem tekinthető minden háttéríró tranzakcionális befagyasztásának; konzisztens végső másolásnál a háttérírásokat is figyelembe kell venni.
2. Őrizd meg a jelenlegi forrást és a DigitalOcean céladatbázis mentését. Ellenőrizni kell a friss trade_journal, runtime_snapshots, venue_configs és nexus_learning_state tartalmát, a model/config állapotot, valamint a régi import óta keletkezett változásokat. A puszta darabszám-egyezés nem teljes tartalmi bizonyíték.
3. Ha újabb forrásadatok hiányoznak a célról, előbb friss, ellenőrzött szinkronizálás kell. Régi dumpot ne állíts vissza vakon az azóta módosult célra. Ehhez a kódkiadáshoz nem áll rendelkezésre hitelesített hozzáférés a két élő adatbázishoz.

## 6. Add hozzá a NEXUS alkalmazást az adatbázis engedélyezett forrásaihoz

1. DigitalOcean → Managed Databases → nexus-postgres → Network Access.
2. A Trusted Sources résznél válaszd az Add / Edit lehetőséget, majd az App Platform alkalmazások közül a nexus-ai appot. Mentsd el. A pontos gombfelirat a felület változatától függhet.
3. Az otthoni IP engedélyezése önmagában nem engedélyezi a felhőben futó appot. Ehhez a felhős alkalmazást kell kiválasztani. Connection Poolt most nem szükséges létrehozni.

## 7. Állítsd be a PostgreSQL-változókat a Web Service-nél

1. Managed Databases → nexus-postgres → Overview → Connection Details. Válaszd a Public network kapcsolatot, a nexus_app felhasználót és a nexus adatbázist. Ne a doadmin / defaultdb párost másold az alkalmazáshoz.
2. A klaszter CA-tanúsítványát a Connection Details részen töltsd le. Windowsban jobb kattintás → Megnyitás → Jegyzettömb; másold ki a teljes szöveget a BEGIN CERTIFICATE és END CERTIFICATE sorokkal. Ez beépített program, új telepítés nem kell.
3. Apps → nexus-ai → Settings → nexus-ai Web Service → Environment Variables → Edit. A táblázat változóit itt add meg, Runtime scope-pal. A jelszót és a titkos értékeket Encrypt/Secret típussal tárold.
4. A v22 külön mezős beállítását használd az alábbiak szerint. Ha korábban NEXUS_POSTGRES_URL-t használtál, töröld azt mind az app-szintű, mind a komponens-szintű változók közül, mielőtt a külön mezőkre váltasz. A két stílust a kód szándékosan nem keveri.
5. Azonos nevű app- és komponens-szintű változó ne legyen ellentmondó értékkel. Különösen ellenőrizd a régi NEXUS_DB_PROVIDER=supabase beállítást. A komponens saját változói felülírhatják az app-szintűeket.

| Név | Érték | Kezelés |
|---|---|---|
| NEXUS_DB_PROVIDER | postgres | Runtime |
| NEXUS_HOSTING_PROVIDER | digitalocean | Runtime |
| NEXUS_POSTGRES_HOST | A nexus-postgres DNS hostja, pontosan a Connection Details alapján | Ne URL-t adj meg, csak hostot |
| NEXUS_POSTGRES_PORT | 25060 | Adatbázis-port |
| NEXUS_POSTGRES_DATABASE | nexus | Ne defaultdb |
| NEXUS_POSTGRES_USER | nexus_app | Ne doadmin |
| NEXUS_POSTGRES_PASSWORD | A nexus_app saját jelszava | Secret; nyersen másold, nem kell URL-kódolni |
| NEXUS_POSTGRES_CA | A teljes CA PEM-szöveg | Nem D: meghajtós útvonal; idézőjelek nélkül |
| VENUE_CONFIG_ENCRYPTION_KEY | A korábban használt pontos titkosítási kulcs | A meglévőt őrizd meg; ne generálj véletlenszerű újat |
| NEXUS_BUILD_COMMIT | ${_self.COMMIT_HASH} | Runtime, telepítési azonosság |
| NEXUS_ALLOW_LIVE | false | Éles kereskedés tiltva |
| NEXUS_LIVE_REAL_SUBMIT | false | Éles orderküldés tiltva |
| NEXUS_TESTNET_REAL_SUBMIT | false | A háttérdiagnosztika nem küld valódi testnet ordert |
| PORT | 8080 | Web-port |

Ha eddig nem volt külön titkosítási kulcs, a program a korábbi Supabase service-role kulcsból is származtathatta azt. Ezt a régi kulcsot ne töröld a credential-visszatöltés igazolása előtt. A rossz vagy új titkosítási kulcs miatt az adatbázisban megmaradt API-kulcsokat sem lehet visszafejteni. Titkos értéket ne küldj el chatben vagy képernyőképen.

A korábbi URL-alapú módszer továbbra is támogatott: NEXUS_POSTGRES_URL + NEXUS_POSTGRES_CA, külön host/user/password mezők nélkül. Az URL jelszavát kódolni kell és query-paraméter nem lehet rajta. Az egyszerűbb külön mezős módszerhez erre nincs szükség.

1. Miután a friss forrás/cél egyeztetése megtörtént és a PostgreSQL-mezők helyesek, a Web Service Run Command legyen: npm run postgres:check && npm start .
2. Mentsd a beállításokat, és várd meg az új deployt. A Runtime Logs alatt a postgres:check eredménye előzi meg a szerver indulását. Sikertelen ellenőrzésnél nem szabad a hibát az ellenőrzés kikapcsolásával elfedni.

## 8. Ellenőrizd külön a kapcsolatot és a tartós adatokat

1. Az /api/deployment válaszban v199_187_22 és database.provider=postgres legyen. Az /api/database/setup megmutatja a változók jelenlétét; jelszót vagy CA-t nem ad vissza.
2. A NEXUS felületén Állapot áttekintés → adatbázis kapcsolat. Várd meg a háttérfeladat eredményét; ne nyomd meg egymás után sokszor.
3. Futtasd az Írás/olvasás proofot. A runtime_snapshots, trade_journal és venue_configs write/read/delete próba külön igazolódik. A modell/tanulási bundle visszaolvasása és checksum/revízió egyezése külön feltétel.
4. Ha az alaptáblák zöldek, de a modellmentés sárga, a tartós modellállapot még nem igazolt. Ha a kasszák részletes cache jelzést mutatnak, a teljes journalhoz való egyeztetés még hiányzik. Ezeket a v22 nem nevezi teljes sikernek.
5. Sikeres proof után kontrollált újraindításnál ellenőrizd: megmaradt trade-szám, PnL, mentett tőzsdék, modell/config és tanulási állapot. A green /healthz csak HTTP-életjelet igazol; nem helyettesíti ezt.

## 9. Binance-kapcsolat: mit jelölj be?

1. A Tőzsdék panelen válaszd a Binance-t. Ha a rendes Binance-fiókod olvasási API-kulcsát használod, a Testnet jelölő NE legyen bepipálva. Testnethez külön testnet-kulcs kell. A jelölő nem azonos a NEXUS paper/staging kereskedési módjával.
2. A meglévő kulcsot ne írd felül csak azért, mert korábban egy kérés időtúllépett. A v22 teljes profilállapotából ellenőrizd a mentett környezetet. Ha a jelölő és a mentett profil eltér, a kapcsolatteszt megáll és elmagyarázza az eltérést.
3. Szükség esetén mentsd a megfelelő kulcs + secret párost, spot móddal. A mentés gyors visszaigazolása a futásbeli rögzítést jelenti; a tartós DB-mentés külön igazolandó. A read-only kapcsolatteszt a háttérben fut, és nem küld ordert.
4. A speciális számla/egyenleg read-only proofhoz opcionálisan NEXUS_LIVE_PRIVATE_READ=true szükséges. Ez nem írja felül a fenti false live/order kapcsolókat. A valós orderküldés marad tiltva.
5. Ha API-jogosultságot vagy IP-korlátozást kell javítani, a konkrét signed-auth hiba alapján tedd meg. Az időtúllépés önmagában nem bizonyítja, hogy rossz a jelszó vagy az API-kulcs.

## 10. Mit tegyél az egyes hibaüzeneteknél?

| Jelenség | Teendő |
|---|---|
| Degraded / health check failed | Runtime Logs, HTTP Port=8080, PORT=8080, /healthz; a konkrét indulási hiba az irányadó. |
| Telepítés azonosítása nem érkezik meg | Előbb /api/deployment és /api/dashboard/bootstrap. Ne ebből következtesd, hogy hiányzik a DB. |
| database.provider=supabase | A futó app még azt a providert használja. Friss adategyeztetés után a 7. lépés szerint válts. |
| Use either URL or five fields / not both | A régi NEXUS_POSTGRES_URL és az új külön mezők egyszerre vannak beállítva. Válassz egy módszert mindkét változószinten. |
| password authentication failed / 28P01 | A nexus_app felhasználó saját jelszavát ellenőrizd; ne a doadminét. |
| getaddrinfo / ENOTFOUND | A host mező DNS nevét ellenőrizd, ne legyen benne protokoll vagy elütés. |
| connection timeout | Trusted Sources között az app szerepeljen; host/25060/klaszter állapot ellenőrzendő. |
| certificate / TLS hiba | A megfelelő klaszter teljes CA-szövege és DNS hostja kell. Ne kapcsold ki a TLS-ellenőrzést. |
| permission denied / missing routine / relation | A konkrét nexus séma és nexus_app jogosultság ellenőrzendő. A teljes régi Supabase SQL-t ne futtasd találomra. |
| RÉGI ADAT / signal timed out | Ez friss válasz hiánya. A korábbi adatok megmaradnak, sikeres új kapcsolat nem igazolt. |
| _doadmin_monitor / system-stats / local | Szolgáltatói monitorozás; nem nexus_app kapcsolat-proof. |
| Connection Pools még üres | Önmagában nem hiba; nem szükséges pool létrehozásával kezdeni. |

Ha egy konkrét lépés elakad, a Runtime Logs első valódi hibaüzenete és az /api/deployment titkok nélküli válasza ad érdemi diagnózist. Jelszót, API-secretet és CA-t ne mellékelj.

## Helyi ellenőrzés és bizonyíték határa

A kiadás 210 helyi regressziós teszttel, build/release ellenőrzéssel és izolált, külső hálózat nélküli indulás–újraindítás próbával készült. Ez nem az élő DigitalOcean-beállítások módosításának vagy a két adatbázis teljes egyezésének igazolása. A 100 pontos mátrix eredeti sorszámai és elfogadási feltételei megmaradtak: 43 kész, 52 részleges, 3 hiányzó, 2 külső feltétel miatt blokkolt.


### Hivatkozások

- [DigitalOcean: környezeti változók](https://docs.digitalocean.com/products/app-platform/how-to/use-environment-variables/)
- [DigitalOcean: PostgreSQL-kapcsolat és CA](https://docs.digitalocean.com/products/databases/postgresql/how-to/connect/)
- [DigitalOcean: Trusted Sources](https://docs.digitalocean.com/products/databases/postgresql/how-to/secure/)
- [GitHub projekt](https://github.com/Geistor/nexus-ai)

---

## Korábbi v21 és régebbi kiadások története

A következők történeti tesztek és útmutatók; aktuális beállításnál a fenti v22 leírás az irányadó.

# NEXUS AI v199_187_21 — adatbázis-proof és pénzügyi egyezés

Alap: a 2026-12-08-án lekért GitHub `Geistor/nexus-ai` main **22fbd89**, amelynek programfájljai a v20 kiadással azonosak. A mainből hiányzó CI-workflow megmarad a csomagban. Ez teljes telepíthető csomag, legfeljebb 100 fájllal, adatállományok és titkok nélkül. Nem történt GitHub-feltöltés vagy DigitalOcean-deploy ebből a munkakörnyezetből.

## A 20261208-0937-20.5836962.mp4 részletes értékelése

A felvétel 159,27 másodperc. Az alábbi idők a videóhoz tartoznak, közelítő szakaszok.

| Idő | Látható jelenség | Következtetés és változtatás |
|---|---|---|
| 00:00–00:08 | v20 aktív; 1694 verified trade, 10,6% WR, −3,03 USD összesített paper PnL; 12/12 piac, csak 1/4 privát kapcsolat | Nem sikeres stratégia bizonyítéka. A veszteséges/protective állapotot nem írjuk át pozitívnak és nem oldjuk fel a live tiltást. A négy publikus tanuló venue nem jelent négy privát kapcsolatot. |
| 00:08–00:35 | Írás/olvasás proof fut, majd `signal timed out`; inventoryban event_journal, maintenance_runs és nexus_legacy_archive átmeneti hibák | Rövid poll-timeout eddig megszakította az eredmény követését. Most GET-poll retry és ugyanazon job folytatása; a háttérben írás nem indul újra bizonytalan válasz miatt. A proof előtt nem fut le a teljes inventory. A próbasor saját tokenjét is vissza kell olvasni. |
| 00:40–00:55 | Valódi testnet order-proof piros, de a címben OK; kapcsolat-proof korábbi siker alapján zöld; live olvasási policy hiányzik | Semleges testnet-cím, régi proof nem fed el új hibát. Az új kézi kapcsolatellenőrzés sikertelensége külön sárga marad. A privát olvasási engedély hiánya nem indok a live feloldására. |
| 01:00–01:18 | Korábbi DB-hibaincidensek, majd runtime: Supabase és PostgreSQL-átállás nem igazolt; Proof mentés ellenőrzés hiba | A program még a régi adatbázis-konfigurációt használja. Titok nélküli ENV-ellenőrzőlista és `/api/database/setup` készült. Kapcsolati/alaptábla-proof mellett külön modell/tanulás mentés–checksum–revízió-visszaolvasás is szükséges. |
| 01:20–01:55 | Egy friss trade; a 438 részletes minta PF 0,12; 19 kísérleti modell, 0 validated; route-betöltés nem készül el | HTTP route-scorecard külön worker threadbe került, egyidejű kérések közös futással. Betöltés/hiba látható, korábbi adatok megmaradnak, újraindult szerver válasza nem kerül régi UI-scope-ba. |
| 01:35–02:05 | A rövid időablakhoz nincs összehasonlítható adat, mégis STABIL felirat; modellmentés remote-unavailable; útvonal-időtúllépés zöld toast | Nem igazolt trend helyén NINCS MÉG TREND. Hibajelzések sárgák. A modellmentés hibája nem lehet teljes alkalmazás-persistence siker. |
| 02:05–02:39 | Négy külön kassza összege kb. 9999,94 USD, verified teljes journal equity kb. 9996,97 USD; rövid minta és globális mutató keveredik | A teljes visszatöltés és az új lezárások per-venue ledger-t is építenek. Csak darabszám- és nettó PnL-egyezéskor authoritative; addig cache-only figyelmeztetés. Az 1000 darab −0,0001 USD lezárást eddig elnyelhette a trade-enkénti centkerekítés; most külön 8 tizedes belső összegző marad. |

## Mit javít ez a kiadás?

- A diagnosztikai feladatokat egy sor kezeli; rövid poll-kiesés után ugyanaz az azonosító követhető tovább. A hiányzó vagy újraindításkor elveszett feladat nem lesz sikeresnek nevezve. A webes állapotfrissítés hibája külön marad a már befejezett művelet eredményétől.
- Kritikus táblánként külön egyedi próbasor és aktuális proof-token; régi vagy másik futás sorát nem fogadjuk el saját sikernek. Kifejezett permission/missing hiba nem írható felül régi írási bizonyítékkal.
- Az alaptáblák elérhetősége, a három tábla write/read/delete proofja és a teljes modell-bundle visszaolvasása külön állítás. A modellmentés sikeréhez checksum és remote revision egyezés kell. CAS-konfliktust nem ír felül automatikusan.
- A modulok sablon-pontszámai nem jelentenek nyereségességi vagy készültségi százalékot. Távoli modellmentés és aktuális DB-karbantartás hiányában nem látszik sablonból zöld siker; részleges kasszaadat külön jelölve.
- Az auditnapló hibás levágása javítva: a legutóbbi legfeljebb N rekord marad, nem az N utáni sorok.
- A route-scorecard worker nem végez hálózati vagy orderműveletet, 10 másodperces futási kerettel és 128 MB heap-korláttal fut. Hiba esetén nincs csendes, elavult sikeres eredmény.
- A tőzsdei kasszák teljes history-ledgert kaphatnak; a régi, rövid cache nem válik automatikusan teljes egyenleggé. A régi checkpoint addig nem minősített per-venue ledger, amíg az összes trade és nettó összeg egyezése nincs igazolva. A 8 tizedes nettó/fee/gross összegző az új mikrotrade-ek eredményét megőrzi. A korábbi kerekítési veszteség pontos javításához teljes, sikeres history-visszatöltés szükséges.
- A meglévő magyar felületen egyszerű négykasszás pénzügyi tábla; a részletes vault lenyitható. A Portfólió panelen a supervisor tényleges USD-keretváltozása és ajánlott százaléka külön, dátummal és indokkal olvasható. Nincs automatikus pénzmozgatás.
- A runtime cél Node **24.x**; a korábbi Node20 elavulási figyelmeztetést nem hagyjuk új buildben. A CI is Node24-et használ. A csomag nem tartalmaz új natív függőséget.

## A 100 pontos lista állapota

Az eredeti nevek, sorszámok és elfogadási feltételek megmaradtak. **43 KÉSZ / 52 RÉSZLEGES / 3 HIÁNYZIK / 2 külső feltétel miatt blokkolt.** Ez nem 100/100 kész termék vagy éles kereskedési minősítés.

- #74 Meta-Supervisor Dashboard és #94 Explainable Capital Allocation: a belső megfigyelt/ajánlott keret és ok-lánc nézet elkészült, helyileg tesztelve.
- #88 Profit Vault: hiányzóból részlegesre lépett. A valódi per-venue nyitott PnL, kivételi tartalék és visszaforgatható egyenleg teljes egyeztetése még hiányzik; a felület ezeket nem találja ki.
- #72 route UI, #73 külön kasszák, #78 incidens/persistence-diagnosztika, #79 válaszkész analitika, #99 visszatöltés: további javítások, helyi bizonyítékkal. A teljes felhős restore és többórás működés nincs helyettesítve unit tesztekkel.

A következő sorrend: tényleges PG-konfiguráció és friss forrás/cél egyeztetés; teljes model/config/journal restart-proof; saját candidate paper forward és költség utáni értékelés; a mátrix többi részleges/hiányzó eleme. Gyenge stratégiát a guardok lazításával nem minősítünk jóvá.

## Telepítés — otthoni program telepítése nélkül

1. A ZIP tartalmát bontsd ki, majd a repository gyökerébe töltsd fel a fájlokat a GitHubon. `server.js`, `package.json`, `backend`, `frontend`, `infra` közvetlenül a gyökérben legyen. A `.github/workflows/nexus-ci.yml` fájlt is töltsd fel, ha a fájlválasztó a rejtett mappát kihagyja. A 100-as korlát a ZIP-ben minden fájlra együtt értendő.
2. Első körben a v21 ugyanazzal a meglévő provider-konfigurációval telepíthető; ez önmagában még nem adatbázis-migráció. A régi Supabase-t és annak kulcsait addig ne töröld, amíg a friss egyezés és az új adatbázis proofja nincs igazolva.
3. DigitalOcean Apps → nexus-ai → Settings → Web Service: Build `npm run build`; egy példány; health útvonal `/healthz`; a HTTP-port egyezzen a futásidejű `PORT` értékkel. Új build után 24.x Node runtime legyen a naplóban; egy régi explicit `NODE_VERSION` beállítás ne tartsa Node20-on.
4. Runtime → Telepítés / Adatbázis ellenőrzőlista megmutatja, melyik változó van ténylegesen megadva. Böngészőből `/api/database/setup` is megnyitható. Ez csak konfiguráció-diagnosztika, nem kapcsolati vagy migrációs bizonyíték.
5. A videón még Supabase volt az aktív forrás, ezért a novemberi másolás óta ott új sorok keletkezhettek. Átállítás előtt állítsd meg a NEXUS runtime írásait, és egyeztesd a friss forrás/cél adatokat; ne állíts vissza vakon egy régi mentést a jelenlegi célra. Ez a csomag nem másol át új adatokat, és nem törli a forrásadatbázist.
6. Ha az egyeztetés kész, az alábbi runtime értékekkel válts. Az URL és a CA értékét kizárólag a DigitalOcean titkos mezőjébe add meg; ne küldd el chatben.

| Változó | Érték / követelmény |
|---|---|
| NEXUS_DB_PROVIDER | postgres — a régi explicit supabase beállítás felülírja az automatikus URL-felismerést |
| NEXUS_HOSTING_PROVIDER | digitalocean |
| NEXUS_POSTGRES_URL | postgresql://nexus_app:<URL-kódolt-jelszó>@<DigitalOcean-DNS-host>:25060/nexus ; query nélkül, nem defaultdb |
| NEXUS_POSTGRES_CA | Teljes PEM CA, BEGIN/END CERTIFICATE sorokkal; nem D: meghajtós fájlútvonal |
| VENUE_CONFIG_ENCRYPTION_KEY | A korábbi kulcs pontos értéke; ne generálj újat, mert a mentett venue-kulcsokat ez fejti vissza |
| NEXUS_BUILD_COMMIT | ${_self.COMMIT_HASH} ; runtime scope |
| NEXUS_LIVE_REAL_SUBMIT | false |
| NEXUS_ALLOW_LIVE | false |

7. A DB Network Access/Trusted Sources listán az alkalmazást engedélyezd, nem csak az otthoni IP-t. Az app- és komponens-szintű azonos változók ne ütközzenek.
8. PG-konfiguráció után Run Command `npm run postgres:check && npm start`. Az első parancs hibáját ne kerüld meg; a Runtime Logs jelzi a konfiguráció/TLS/jogosultság/séma hibáját.
9. Új deploy után `/api/deployment`: `version=v199_187_21`, `database.provider=postgres`. Utána a felületen kapcsolat, írás/olvasás proof és modellmentés-visszaolvasás. Teljes journal-betöltés után a kasszák egyezése is látszódjon. Az üres vagy régebbi cél nem minősül teljes migrációnak attól, hogy a kapcsolat zöld.
10. Csak paper/staging próba induljon. Valódi tőzsdei orderküldéshez ezek a tesztek nem adnak engedélyt.

## Ellenőrzések és korlátok

```sh
npm ci
npm test
npm run build
NEXUS_SMOKE_HEADLESS_MS=35000 npm run test:smoke
```

Windowsban az utolsó sor helyett `$env:NEXUS_SMOKE_HEADLESS_MS='35000'; npm.cmd run test:smoke` használható. Ezeket a parancsokat nem kell a munkahelyi gépen futtatnod; a helyi ellenőrzés itt megtörtént, a mellékelt workflow GitHubon futtathatja.

- Node 24.22.3: **200/200 teszt PASS**, a korábbi 185 regresszió is megmaradt. PostgreSQL SQL/role/CAS tesztek PGlite környezetben, provider-konfiguráció és titokszivárgás, transient polling/restart, hibás checksum/revízió, unique proof-token, auditkorlát, 1000 mikrotrade, teljes ledger vs hiányos cache, worker és UI-függvény tesztek.
- `npm run build`: szintaxis- és release-azonosság ellenőrzés PASS.
- Izolált smoke: 35 másodpercig böngésző nélküli indulás, HTTP-végpontok, párhuzamos worker-scorecard mellett /healthz, diagnosztikai sor, SSE, majd külön processzes újraindítás. PASS; a végső próba teljes időtartama 36,044 másodperc.
- A tesztgyerekben minden külső hálózat tiltott: nincs valódi tőzsdei megbízás vagy külső DB-írás. Ez nem igazolja az élő DigitalOcean URL/jelszó/CA vagy Trusted Sources beállítását.
- A publikus cloud `/api/deployment` és `/healthz` lekérése ebből a munkakörnyezetből időtúllépett; ebből nem állítható biztosan, hogy az alkalmazás nálad is elérhetetlen. Futó verzióra és providerre a csatolt videó az ellenőrizhető üzemi bizonyíték.
- Teljes böngészős vizuális teszt nem futott; a JS/HTML release és célzott UI-függvények ellenőrizve. Többórás cloud soak, valódi exchange fill, production PG restore, nyereségesség és a teljes 100 pontos készültség nem állított.

---

## Korábbi kiadások megőrzött története

Az alábbi v20/v19/v17 leírások korábbi ellenőrzések; aktuális beállításnál és teszteredménynél a fenti v21 szakasz az irányadó.

# NEXUS AI v199_187_20 — DigitalOcean PostgreSQL

Kiindulás: **v199_187_16**. A `server.js` adatbázis-műveletei választhatóan közvetlen PostgreSQL-kapcsolaton mennek. A Paper szabályok, a kereskedési felület, a stratégiai verzió, valamint a valós megbízások meglévő tiltása változatlan. A korábbi Supabase útvonal továbbra is választható (`NEXUS_DB_PROVIDER=supabase` vagy változó nélkül). Az eredeti **100 pont** változatlan azonosítókkal a `REQUIREMENTS_MATRIX_1_100.md` fájlban van. Ez a kiadás az adatkapcsolat átállítása, nem a 100 pontos program lezárása.

## V20 — videó alapján javított működés, 2026-12-01

Alap: a GitHub `main` dac5980 commitja v199_187_19. A helyi v19 és a main programkódja azonos volt; a mainből hiányzó `.github/workflows/nexus-ci.yml` továbbra is szerepel a ZIP-ben. A ZIP 100 fájl, a titkok és a helyi adatállományok nincsenek benne.

### Mit mutat a 20261201-0835-45.2737887.mp4?

| Videóidő | Megfigyelés | Megvalósított javítás vagy fennmaradó feltétel |
|---|---|---|
| 00:00–00:10 | v19; 66 friss processz-trade, 6,1% WR; saját aktuális motorminta 2,5%, negatív nettó PnL | A gyenge eredmény valós figyelmeztetés. Nincs WR-célra átírt eredmény, lazított költségkapu vagy live-feloldás. Részletes útvonaltábla segít vizsgálni a veszteséges venue/stratégia/költség kapcsolatot. |
| kb. 00:15–00:35 | Adatbázis-elérés mellett piros continuity/preflight állapot | Elérhető adatbázis nem jelent teljes írás/olvasás/törlés bizonyítékot. Ezek továbbra is külön feltételek; a sikertelen proof nem válhat zölddé egy régi státuszszövegtől. |
| kb. 00:50–01:45 | Olvasási proof nincs engedélyezve; ismételt gombok és safe-lock időtúllépés | Háttérben futó, azonos típusonként összevont diagnosztikai munkasor; 202 + job azonosító + eredmény lekérdezése. Tiltott olvasási proof nincs sikeres account readként kezelve. |
| kb. 01:50 | Order egyeztetési időkorlát és sok ismétlődő esemény | Orderenkénti single-flight kizárja az időtúllépés után indított párhuzamos újraegyeztetést; friss, azonos forrású cache előnyben; lezárt/megállított order késői válasza nem nyithatja újra a pozíciót. Csoportosított incidens és mért egyeztetési idők. |
| kb. 02:10–02:25 | Runtime: az adatbázis szolgáltatója **Supabase**, nincs build commit | A videó nem igazolja az alkalmazás PostgreSQL-re állítását. A kijelzés v20-ban külön migrációs figyelmeztetést ad, nem nevezi át a Supabase-kapcsolatot PostgreSQL-nek. A felhős környezeti változókat ténylegesen be kell állítani. |
| kb. 03:05–03:40 | Nézetváltás után eltűnik a journal/kapcsolat és 0 tőke jelenik meg | Konkrét kódhibák: a SSE hello részleges payload volt, de teljes állapotként cserélte le az UI-t; az API érvénytelen JSON-ból üres sikeres objektumot csinált; részletes journal metrikája felülírhatta a globálisat. Mindhárom javítva, késői csomagokra boot/revízió alapú sorrendvédelemmel. A videóból nem állapítható meg, melyik válasz váltotta ki az adott pillanatot; a reprodukálható kódutak tesztelve. |

### Új funkciók és korlátok

- Order-egyeztetés: egy orderhez egy folyamatban lévő munka; várakozó timeout nem indít párhuzamos új submitot. Késői válasz előtt újra ellenőrzött order/kill-switch/emergency állapot; késői submit-receipt megmarad auditnak, nem indít automatikus újraküldést.
- Teljes és részleges dashboard-válasz külön szerződést kapott. Régi revízió vagy régi processz üzenete elutasítva; valódi teljes nulla állapot továbbra is megjelenhet. Nincs általános nullaérték-elrejtés.
- Napló/megfigyelő részletes betöltése nem írja felül a fő statisztikát; a lazy adatok megmaradnak a rövid háttérfrissítés mellett. A részletes nézet azonos processzhez kötött.
- Adatbázis health/inventory párhuzamossága legfeljebb 4; három külön proof-tábla legfeljebb 3 művelet. A diagnosztikai jobsor egy nehéz feladatot futtat egyszerre, legfeljebb 24 eredményt tart 5 percig. Újraindításkor a folyamatban lévő diagnosztikát újra kell indítani; nincs végtelen háttér-újrapróbálás.
- Incidens: nyitott → nyugtázva/javítás alatt → friss ellenőrzéssel helyreállt; visszatérő hiba újranyit. A nyugtázás nem jelent javítást és nem ad trading authority-t. A v20 adatbázis-health hibákhoz automatikus, ellenőrzött helyreállás kötött; más hibatípusok általános automatikus javítása továbbra is részleges (#78).
- Runtime mérések: 10 másodperces CPU/RAM/event-loop minta; 60 másodperces API, adatbázis és belső order-egyeztetés p95. Legfeljebb 360 minta, aktuális processzre. A hiányzó adat nem nulla késleltetés. Az order-mérés nem exchange fill latency. `/api/operations/metrics` és Prometheus `/metrics` lekérhető, titkok és URL-paraméteres címkék nélkül.
- Tanulási megfigyelő → **Stratégiaútvonalak — részletes eredmények**: betöltés, tőzsdeszűrő, szimbólum/rezsim/irány/stratégia kereső, rendezés, 20 soros lapozás; nettó PnL/expectancy, PF, DD, díj/slippage/funding, WR 95%-os intervallum, bizonytalanság és frissesség. Ez megfigyelő felület, nem önálló belépési engedély.

### Most szükséges felhős beállítás

A kód nem tudja kitalálni a DigitalOcean-adatbázis titkos jelszavát, és a régi Supabase-változók jelenléte nem állítja át az alkalmazást. **A videó alapján a futó v19 még a Supabase útvonalát használta.** Amíg ez nem rendezett, a működő forrást ne töröld; a két adatbázis közötti utólagos eltérést csak ellenőrzött egyeztetéssel szabad rendezni. Ez a kiadás nem végez újabb adatmásolást vagy törlést.

0. Mivel az alkalmazás még Supabase-t használt, a korábbi adatmásolás óta ott új rekordok keletkezhettek. Átállítás előtt a legfrissebb forrás- és célállapotot egyeztetni kell; régi mentést nem szabad vakon a jelenlegi célra visszaállítani. Ennek a kiadásnak nincs hozzáférése az élő adatbázisok jelszavaihoz, nem végez automatikus szinkronizálást.
1. DigitalOcean → Apps → nexus-ai → Settings → **Web Service** → Environment Variables. `NEXUS_DB_PROVIDER=postgres`, `NEXUS_HOSTING_PROVIDER=digitalocean`.
2. `NEXUS_POSTGRES_URL` titkos változó: `postgresql://nexus_app:<URL-kódolt-jelszó>@<DigitalOcean-DNS-host>:25060/nexus`. A jelszót csak a DigitalOcean mezőjébe írd. Nincs query-paraméter; ne defaultdb legyen.
3. `NEXUS_POSTGRES_CA`: a klaszter tanúsítványának teljes PEM-tartalma, nem helyi fájlútvonal. `NEXUS_BUILD_COMMIT=${_self.COMMIT_HASH}` Runtime scope.
4. A meglévő `VENUE_CONFIG_ENCRYPTION_KEY` pontos értékét őrizd meg. Az azonos nevű app/component változók ne ütközzenek.
5. A klaszter Network Access/Trusted Sources listája engedje a NEXUS alkalmazást. Saját otthoni IP engedélyezése nem ad hozzáférést az alkalmazásnak.
6. Build: `npm run build`; Run: `npm run postgres:check && npm start`; egy példány; health `/healthz`. Ez a futtatás megáll egy sikertelen PostgreSQL-ellenőrzésnél, nem folytatja csendben a régi Supabase-szel.
7. Éles order marad tiltva. Új deploy után `/api/deployment`: v199_187_20 + `database.provider=postgres`; ez konfigurációs bizonyíték. Ezután az alkalmazásban adatbázis kapcsolat és írás/olvasás proof szükséges a valódi hozzáféréshez. A korábbi migrációt nem kell újrafuttatni.

### Ellenőrzés és a 100 pont

`npm ci`, `npm run build`, `npm test`, `NEXUS_SMOKE_HEADLESS_MS=35000 npm run test:smoke`. A smoke nem fér hozzá külső hálózathoz, kulcsokhoz vagy éles adatbázishoz. **185 regressziós teszt sikeres** a v20-ban, továbbá szintaxis/release-check és 35 mp böngésző nélküli indulás + újraindítás próba; SSE hello/partial szerződés, diagnosztikai feladat és hibás API-kérés ellenőrzése. A futtató Node 24; a csomag célja továbbra is Node 20.x. Teljes Chromium-vizuális próba itt nem futott: a böngésző binárisa nem volt elérhető. A frontend állapotkezelését és táblarenderelését futtatott JavaScript-tesztek ellenőrzik. A helyi PostgreSQL-útvonal PGlite-integrációs tesztet kap; a valódi DigitalOcean TLS/hálózat/tárolás külön üzemi ellenőrzés.

A 100-as állapot: **41 KÉSZ / 53 RÉSZLEGES / 4 HIÁNYZIK / 2 KÜLSŐ FELTÉTEL MIATT BLOKKOLT**. Ez a megjelölt modulcélok helyi implementációs állapota, nem 41 teljesen üzemi vagy nyereséges funkció minősítése.

A #72 útvonalnézet és #77 belső, nyugtázható/deduplikált riasztás helyileg megvalósult. A #78/#79 továbblépett; általános automatikus javítás, tőzsdei fill latency és hosszú üzemi megfigyelés nincs teljesként állítva. A 100 pontos lista még nincs kész. A UI layout és a paper→staging→live védelmek megmaradtak.

## Történeti V19 — a jelenlegi telepítéshez a fenti V20 útmutató az irányadó

### Korábbi V19: verzió- és adatbázis-eltérés javítása

A 2026-11-27-i vizsgálatkor a GitHub main `789e1df` commitja v18, a futó `https://nexus-ai-vdo5u.ondigitalocean.app/api/version` válasza viszont **v199_187_16 / shared-policy-paper-lifecycle** volt. Ez backend-telepítési eltérés, nem pusztán frontend-cache. A DigitalOcean fiók Source/Deployments beállításaihoz nem volt hozzáférés, ezért az elmaradt deploy pontos oka nincs bizonyítva. Az élő adatbázis szolgáltatóját a v16 feliratából nem lehet igazolni.

Javítások: a felület a tényleges backend-konfigurációból nevezi meg a szolgáltatót; PostgreSQL URL esetén hiányzó provider-flag mellett is PostgreSQL-t választ, hibás TLS-konfigurációnál nem vált csendben Supabase-re. A kifejezett `NEXUS_DB_PROVIDER` beállítás elsőbbséget élvez. Korábbi szolgáltató mentett proofja nem jelenhet meg friss PostgreSQL-proofként. A DigitalOcean futtatási környezet külön azonosítható. A hiányzó verziófájl nem ad vissza kitalált régi verziót.

### Telepítés rendezése böngészőből

1. Töltsd fel ennek a ZIP-nek a **nexus mappáján belüli** tartalmát a `Geistor/nexus-ai` repó gyökerébe. A `version.json`, `package.json`, `server.js` a gyökérben legyen; ne keletkezzen plusz `nexus/` könyvtárszint. Pontosan 100 fájl; `node_modules`, `.git`, helyi storage és jelszó nincs benne.
2. DigitalOcean → Apps → nexus-ai → Settings → alkalmazáskomponens: a forrás `Geistor/nexus-ai`, branch `main`, source directory a repó gyökere. Ellenőrizd az Autodeploy állapotát. A GitHubon lévő fájl még nem bizonyít sikeres telepítést; nézd meg az Activity/Deployments utolsó **sikeres** commitját és a build/runtime logot.
3. A komponens futásidejű változói: `NEXUS_DB_PROVIDER=postgres`, `NEXUS_HOSTING_PROVIDER=digitalocean`, a korábban sikeresen kipróbált `NEXUS_POSTGRES_URL` és `NEXUS_POSTGRES_CA`. Az URL titkos, a nexus adatbázist és nexus_app felhasználót célozza. Ne küldd el a jelszót. Az esetleg azonos nevű app-szintű és komponens-szintű változók közötti eltérést is szüntesd meg.
4. Add hozzá: `NEXUS_BUILD_COMMIT=${_self.COMMIT_HASH}`, Runtime scope. Ez a DigitalOcean build tényleges commitját köti be; ne másolj kézzel egy régi SHA-t. Meglévő titkosítási/tőzsdei kulcsok maradjanak meg. Első ellenőrzéshez a lenti Paper-beállításokat használd.
5. Build: `npm run build`. Run: `npm run postgres:check && npm start`. Egy példány, health-check `/healthz`. A Trusted Sources listában az alkalmazás hozzáférése is kell; a saját gép IP-je önmagában nem elég. A futási parancs hibás adatbázis-beállítással nem indít kereskedést.
6. Indíts új buildet/deployt a legfrissebb commitból. A régi konténer puszta Restartja nem bizonyít új kódtelepítést. Ha a build hibás, a régi sikeres verzió maradhat a felhasználók előtt; olvasd el a hibaüzenetet.
7. Siker után: `/api/version` → `v199_187_19`, `/api/deployment` → ugyanaz a verzió/build, valódi commit vagy kifejezett `not-provided`, `database.provider=postgres`. Az itt látható `configured` **nem** kapcsolati proof; `databaseConnectionVerified:null` szándékosan nem állít sikeres adatbázis-I/O-t. Az írás/olvasás proofot külön ellenőrizd az alkalmazásban, majd a Paper állapot visszatöltődését újraindítás után. A korábbi adatmásolást és migrációt ne ismételd meg automatikusan.

### Ellenőrzés telepíthető eszköz nélkül

A `/api/deployment` oldal böngészőből, telepítés nélkül megnyitható; nem futtat adatbázisműveletet vagy GitHub-hívást, és nem ad vissza jelszót, URL-t vagy tanulási rekordokat. A UI adatbázispanelje is mutatja a backendverziót, commitot és a forrás SHA-256 ujjlenyomatát. Az ujjlenyomat minden backend/frontend/infra runtime fájlra, a server.js-re és a verzió/csomag metaadatokra kiterjed.

Otthon, opcionálisan: `npm run deploy:verify -- https://nexus-ai-vdo5u.ondigitalocean.app`. A helyi kiadás verzióját, buildjét, forrás-ujjlenyomatát és a PostgreSQL szolgáltatót hasonlítja a futó apphoz. Régi backend vagy hiányzó diagnosztika esetén hibával tér vissza; nem módosítja az appot/adatbázist. `npm run release:check` helyben a csomag/frontend/verzió egyezést ellenőrzi; a könnyű build-checkbe is be van kötve.

Ellenőrzések: 169 regressziós teszt; szintaxis + release metadata; hálózat nélküli API-, verzió/ujjlenyomat- és indítás/újraindítás próba. A PostgreSQL regresszió helyi PGlite integrációt használ; az élő DigitalOcean adatbázist nem módosítottuk vagy minősítettük újra. Az eredeti 100 pont nem lett automatikusan KÉSZ-re állítva.

Források a kezelőfelülethez: https://docs.digitalocean.com/products/app-platform/how-to/manage-services/ ; https://docs.digitalocean.com/products/app-platform/how-to/use-environment-variables/ ; https://docs.digitalocean.com/support/how-to-troubleshoot-apps-in-app-platform/

## V18: saját forward eredmények romlásfigyelése

- Azonos kísérlethez és konfigurációhoz tartozó, ellenőrzött lezárt ügyletekből 10/30/60/120 elemű ablakok.
- Tőzsde és route szerinti elkülönítés; 10 veszteséges eredmény figyelmeztetés, legalább 30 eredmény és negatív nettó expectancy + PF < 0,9 kockázatemelési tiltás.
- A korábbi globális automatikus retirement küszöbe megmarad. A route-szintű tiltás akkor is hat, ha az összesített múlt pozitív.
- A decay állapot, ablakmetrikák és a szomszédos 30-as ablakok összehasonlítása a registry-ben és a checksumos tanulási mentésben tárolódik. A standardizedDrop diagnosztika, nem kalibrált szignifikanciateszt.
- A `/api/models/registry` a meglévő megfigyelési API; `entries[].prospectiveEvidence.decay`, `venueDecay`, `routeDecay`.
- Nem szükséges új adatbázis-migráció. A PostgreSQL-beállítások és a felület elrendezése megmaradnak.
- GitHub Actions: Node 20 és 24 ellenőrzés, regresszió és izolált indítás/újraindítás. Munkahelyről az Actions fülön, telepítés nélkül követhető. Ez nem élő adatbázis- vagy tőzsdei próba.

## Átállás DigitalOceanra

1. Az eredeti migráció idejére vonatkozó lépés: az alkalmazás archiválva volt. A már sikeres migrációt ne ismételd meg. Tartsd meg a Supabase-forrást, a mentést és a korábbi alkalmazásbeállításokat. Az átállás előtt a pgAdminban a DigitalOcean `nexus` adatbázisban a meglévő 21 tábla és az ismert 4 828 naplóbejegyzés legyen elérhető.
2. A DigitalOcean `nexus-postgres` klaszterén hozz létre egy külön PostgreSQL-bejelentkezést `nexus_app` néven. A pgAdminban a **DigitalOcean – cél / nexus** adatbázishoz tulajdonosként (`doadmin`) csatlakozz. Az `infra/supabase_tools.sql` fájlból **csak** a `BEGIN NEXUS DIGITALOCEAN POSTGRES MIGRATION` és `END NEXUS DIGITALOCEAN POSTGRES MIGRATION` jelölők közötti részt futtasd. **Ne futtasd a teljes régi Supabase SQL-fájlt.** Ugyanezt a külön blokkot a csomag könyvtárából az `npm run --silent postgres:sql` kiírja. Az átállási SQL tranzakcióban hozza létre a tanulási és végrehajtási állapot hiányzó tábláit és függvényeit, és hozzáférést ad a futtató felhasználónak. Nem futtat karbantartást és nem törli a másolt rekordokat.
3. Első körben próbáld ki a meglévő adatbázist az alkalmazás indítása nélkül. Node 20 alatt futtasd az `npm ci` parancsot, állítsd be az alábbi változókat a tesztkörnyezetben, majd futtasd az `npm run postgres:check` parancsot. Ez csak olvas: ellenőrzi a TLS-t, a táblákat és a függvényjogokat, majd kiírja a kereskedési napló rekordszámát.
4. Ha a próba sikeres, az App Platformon állítsd be ugyanezeket a változókat. A kapcsolati URL legyen titkos változó. A **Trusted Sources** engedélyezze a NEXUS alkalmazást vagy az alkalmazás tényleges kimenő címét; a saját géped engedélye önmagában nem elég. Egy alkalmazáspéldány, első futtatási parancs: `npm run postgres:check && npm start`. Csak ezzel a verzióval és a PostgreSQL-beállításokkal állítsd vissza az archivált alkalmazást.
5. A felületen maradj **Paper** módban. Ellenőrizd a történeti naplót és az adatbázis státuszát (`/api/database/health`). Indíts kézzel egy Paper próbát, állítsd le, majd indítsd újra az alkalmazást. Ellenőrizd, hogy az új napló és a tanulási állapot is visszatöltődött, és a program nem váltott külső megbízásokra. Karbantartást és automatikus újraindulást csak ezután kapcsolj vissza, ha szükséges.

| Változó | Első telepítés |
|---|---|
| `NEXUS_DB_PROVIDER` | `postgres` |
| `NEXUS_POSTGRES_URL` | `postgresql://nexus_app:<URL-kódolt-jelszó>@<DigitalOcean-DNS-host>:25060/nexus` — a végéről hagyd el a `?sslmode=…` és egyéb paramétereket. |
| `NEXUS_POSTGRES_CA` | A klaszter CA-fájljának teljes PEM-tartalma (`BEGIN CERTIFICATE` és `END CERTIFICATE` sorokkal); több sor vagy literális `\n` is megadható. |
| `NEXUS_DEFAULT_MODE` | `paper` |
| `NEXUS_ALLOW_LIVE`, `NEXUS_LIVE_REAL_SUBMIT`, `NEXUS_TESTNET_REAL_SUBMIT` | Mindhárom `false` |
| `NEXUS_AUTONOMOUS_ALWAYS_ON`, `NEXUS_CONTINUOUS_AUTONOMY` | Mindkettő `false` az első próbához |
| `NEXUS_DB_MAINTENANCE` | `false` |
| `NEXUS_RECOVERY_AUTOSTART_AFTER_RESTART` | `false` |
| `NEXUS_SAFE_STAGING_AUTO_RESUME` | `false` |
| `NEXUS_STARTUP_AUTO_RESUME_AFTER_AUTOPROOF` | `false` |

A CA és a DNS-host ellenőrzése kötelező. Ne írd be a valódi jelszót a repóba vagy a ZIP-be. Ha a meglévő tőzsdei beállítások titkosításához korábban külön kulcsot állítottál be, ugyanazt a titkos értéket tartsd meg az alkalmazásban. A régi `SUPABASE_` változók nem irányítják a PostgreSQL-adatkapcsolatot; az opcionális Supabase Storage modellarchívum külön szolgáltatás, amelyhez a korábbi beállításai még szükségesek, ha használtad.

Visszaállás: a Paper futást állítsd le, készíts mentést a DigitalOceanon keletkezett új adatokról, majd csak ezután válts vissza az előző kódra és a korábbi Supabase-konfigurációra. Az átállás után keletkezett sorok nem szinkronizálódnak automatikusan visszafelé.

---

# NEXUS AI v199_187_16

Köztes működő paper-stratégia kiadás; a teljes100 pontos projekt még nincs befejezve.39 KÉSZ/55 RÉSZLEGES/4 HIÁNYZIK/2 BLOKKOLT. Node20, `npm ci`, `npm start` → server.js. PAPER default; LIVE/real testnet submit tiltva; egy replica.

Telepítés, időbélyeges videóaudit, tényleges ellenőrzések, rollback és külső acceptance: PROJECT_DOCUMENTATION.md. Az eredeti100 sor: REQUIREMENTS_MATRIX_1_100.md. A rejtett `.github/workflows/nexus-ci.yml` is része a100 fájlos ZIP-nek.

# NEXUS AI v199_187_15 – köztes kiadás

Kiinduló GitHub main: `fa3746daf745f51d8787bb4b9ed4678b436303e0` (v14). A teljes NEXUS még nem tekinthető befejezettnek. Az eredeti 100 pont továbbra is hatókörben: **43 kész, 47 részben kész, 8 hiányzik, 2 külső feltétel**. A kész státusz implementációs körre vonatkozik, nem nyereségességi vagy üzemi minősítés.

V15 változások:
- Az új candidate és revalidation trial saját `experimentId` + `configFingerprint` + artefaktum alapján gyűjt forward eredményt. A megbízás immutable contractja és a trade journal megőrzi ezeket. Másik, azonos artefaktumú kísérlet, szintetikus vagy jövőbeli eredmény nem számíthat saját forward mintának. A v13/v14 legacy sizing modellek olvasási kompatibilitása megmaradt; új trial nem örökli ezek eredményét.
- Checkpoint v2: teljes payload checksum, aktív order/partial lifecycle és venue capital. Lezárt pozíció nem nyílhat újra; visszatöltött külső bizonytalan order új submit helyett reconciliationt igényel. V1 checkpoint továbbra is betölthető, checksum nélküli legacy bizonyítéki szinttel.
- Szigorú remote registry olvasás: hálózati hiba nem üres tábla. Ugyanazon registry-revízió eltérő configja explicit konfliktus. Hibás bundle és hiányzó worker-válasz nem némítható el.
- Valódi új entry/exit döntéseket számoló, workerben futó quote replay: momentum, breakout, mean-reversion; 9 rögzített változat; train-only választás, időben elkülönített validation/test, 60 s embargo, kétoldali díj/slippage, lot/minNotional, nyitott pozíció külön kimutatva. Ez shadow kutatási eredmény, nem végrehajtási vagy profitbizonyíték; a runtime továbbra is a meglévő belépés/kilépés szabályokat használja.
- A GitHub mainből hiányzó `.github/workflows/nexus-ci.yml` ismét része a csomagnak. A tényleges GitHub Actions futás még nem igazolt.

Ellenőrzés: Node 20; **145/145 teszt PASS**, szintaxisellenőrzés és 18 endpointos offline smoke, beleértve az új replay POST-ot. A végleges kiadás tiszta kibontásának eredménye a PROJECT_DOCUMENTATION.md-ben. Élő Railway/testnet/nyereségességi igazolás nincs.

Új diagnosztika: `GET /api/strategy/counterfactual`; `POST /api/strategy/counterfactual` opcionális `{"venue":"binance","symbol":"BTC/USDT"}` body. Csak a futás saját, nyilvános, megfelelő forrású tick-historyját olvassa. Legalább90 quote és mindkét holdoutban legalább20 embargo utáni quote kell. Üres adatra explicit skipped válasz; nincs szintetikus pótlás. Egyszerre egy replay, legfeljebb4000 quote, 10 s/128 MiB worker-korlát.

Telepítés: lásd RAILWAY_SETUP.md. Új SQL-migráció v15-ben nincs; a v13 izolált migráció továbbra is előfeltétel a remote model/authority mentéshez. A teljes történeti SQL-toolboxot ne futtasd.

Az alábbi korábbi v14 dokumentáció történeti referencia; az aktuális állapotot a fenti v15 rész határozza meg.

# NEXUS AI v199_187_14

A v13 javításaira épülő forward policy/search/risk kiadás. A csatolt nexus.zip egy régebbi 0.9.3 alap volt, ezért a frissebb implementációt őriztük meg. Kiinduló GitHub main: `1189f26c5d1aad256cc244e1e5d608569f988a2a` (v199_187_12). Stratégiaepoch: `v199_187-adaptive-exit-ai-core`, változatlan.

- Hat train-only paraméterváltozat; ténylegesen alkalmazott family-wise Hoeffding korrekció a korlátozott objective-on; train alapján kiválasztott befagyasztott nyertes, külön validation/test és új forward kísérlet.
- Közös Registry/venue/route/mode promotion policy: más venue vagy shadow pozitív eredménye nem ad risk boostot.
- Retired modell auditált, idempotens új paper próbája: POST /api/models/revalidation. Régi performance nem öröklődik.
- Saját public return-bucket korreláció és globális kockázat, legalább 50 mintára képes 200 soros compounding ablak; külön megnyitható modell/validáció/risk UI.
- Public REST depth snapshot adapter Binance/Bybit/OKX/Kraken spothoz; perp funding Binance/Bybit/OKX. Snapshot és WS-delta folytonosság külön; spot funding N/A, null perp funding nem nulla költség. Üzemi feed proof még kell.
- Train-only candidate, purge/embargo, külön validation/test és befagyasztott méretezési replay; historical/synthetic eredmény nem új candidate kereskedési bizonyítéka.
- Saját forward minta nélkül nincs champion risk boost. A gyenge kísérlet tovább gyűjthet apró paper mintát; a kijelölt experiment stabil marad.
- Teljes registry, artefaktum, előzmény és konfiguráció checksum/CAS mentése; stale helyi cache kezelése.
- Immutable execution contract, tartós idempotencia, atomikus lease/fencing, clientOrderId és reconciliation; bizonytalan order nem vak újraküldés.
- Supabase `sleep is not defined` retry hiba javítva; tényleges SVG Strategy Graph; portfólió- és equity guard.
- Valódi `.github/workflows/nexus-ci.yml` és reprodukálható `package-lock.json`.

Node 20.x szükséges. Helyi ellenőrzés:

```bash
npm ci --ignore-scripts
npm run check
npm run release:test
npm run test:smoke
```

Indítás: `npm start`. Biztonságos alap: PAPER, LIVE tiltva, egy aktív Railway trading replica. A böngésző megnyitása nem indítási feltétel. A smoke teszt letilt minden külső hálózatot, nem használ valódi credentialt vagy adatbázist.

Telepítés előtt az `infra/supabase_tools.sql` **kizárólag v199_187_13 BEGIN/END közötti új szakaszát** olvasd és futtasd a megfelelő Supabase projectben; a teljes történeti SQL-toolbox nem automatikus migráció. Lásd RAILWAY_SETUP.md.

Részletes változásjegyzék, videó időbélyegei, tesztek, jelenlegi/célarchitektúra és korlátok: PROJECT_DOCUMENTATION.md. Minden eredeti követelmény állapota: REQUIREMENTS_MATRIX_1_100.md. Telepítés/migráció/rollback: RAILWAY_SETUP.md.

A Helyi eredmény: Node20 alatt 137/137 teszt, check és offline smoke PASS. GitHub Actions szolgáltatói futása, Railway Wait for CI és v14 production restore/testnet/stability még nem igazolt. A ZIP nem módosította a GitHub main vagy a futó Railway alkalmazás állapotát. A teljes 100 pontos cél további munkát igényel; a search korlátozott sizing policy, nem új belépési stratégia vagy automatikusan profitáló modell.

## v199_187_17 ellenőrzés

- Helyi PostgreSQL 17, TLS és elkülönített futtató felhasználó: 4 828 tesztrekord beolvasása; a három kritikus táblán írás, visszaolvasás és tesztsor törlése; tanulási állapot mentése és visszaolvasása új kapcsolaton; alkalmazás indítása és újraindítása; LIVE megbízási tiltás.
- A valós DigitalOcean példányhoz és a tőzsdékhez ez a próba nem csatlakozott. Az éles környezethez szükséges kapcsolatot a `postgres:check` és a fenti Paper-próba igazolja.
