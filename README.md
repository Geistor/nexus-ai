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
