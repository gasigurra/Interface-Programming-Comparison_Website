## 1. Grundidé och förändringar från `sketch.html` (vårt vibecodade sketch-program)

I `sketch.html` väljer två lokala spelare varsitt program och turas om att höja eller sänka olika ämnesområden under 3 rundor, så att programmen rör sig mot mitten (100 HP) eller ut mot farozonen (0 HP).

För att bygga om det till ett nätverksspel för 1 till 12 spelare behöver vi:
- Flytta speltillstånd, turordning och HP-beräkningar till Express/Socket.io-servern så att alla spelare är synkade.
- Köra 5 rundor i turordning där spelarna gör ett drag i taget.
- Ha unikt programägande (inga två spelare får välja samma program), vilket gör att vi går från de 10 hårdkodade programmen i `sketch.html` till riktiga programpaket från Uppsala universitet med minst 14 till 20 program.
- Bygga spelet helt för personliga enheter utan någon host-skärm eller spelledare. Alla är aktiva spelare.
- Ersätta hårdkodade `rawPrograms` med normaliserad kurs- och programdata från `server/data/`.

## 2. Spelregler för 1 till 12 spelare

### Turordning och tempo
- Spelarna agerar i turordning (en spelare i taget från P1 till sista spelaren) över 5 rundor, totalt `5 * N` drag.
- Varje tur har en timer på servern (cirka 15 till 20 sekunder, inställbart i lobbyn, eller avstängt för 1 spelare). Om tiden går ut eller någon tappar uppkopplingen hoppar servern över turen så att spelet inte fastnar.
- Startspelaren roterar för varje runda (eller följer snake-ordning) så att P1 inte alltid får fördelen av att börja.
- I enspelarläge spelar man själv alla 5 rundorna för att forma sin egen programrankning, med valfria AI-bottar om man vill ha motståndare.

### Lobby och redo-flöde (utan host)
- Vem som helst kan skapa ett rum och dela den 4 till 6 tecken långa rumskoden.
- Eftersom det inte finns någon host går rummet vidare från lobby till draft och vidare till match när alla anslutna spelare har klickat på Redo.
- Alla spelare som ännu inte markerat Redo kan ändra rumsinställningar (tur-timer, programpaket, antal bottar) innan matchen startar. Om en inställning ändras nollställs allas Redo-status.
- Varje klient sparar en `playerToken` i `sessionStorage` så att man återansluts till samma spelarfack och program om man laddar om sidan eller tappar nätet.

### Programägande
- Under draft-fasen låses ett valt program direkt till den spelaren så att ingen annan kan ta det.
- Spelare kan byta program fram tills de klickar på Redo.
- Varje programpaket måste innehålla minst 14 till 20 program så att även den tolfte spelaren har riktiga valmöjligheter.

### HP-skalning och oavgjorda matcher
I `sketch.html` ändras HP med `round(courseHp * 0.6 * strength)`. Med 12 spelare i 5 rundor (60 drag totalt) hade den formeln tryckt upp eller ner program till 0 eller 100 HP redan i runda 1.

Därför skalas varje drag efter programmets andel högskolepoäng i ämnet och delas med `sqrt(N)` (där `N` är antalet spelare):

`delta = round(tagShare * baseScale * (strength / sqrt(N)))`

- `tagShare` är programmets poäng i det ämnet delat med programmets totala spårade poäng (det gör att kandidatprogram på 180 hp blir balanserade mot civilingenjörsprogram på 300 hp).
- `baseScale` (runt 30 till 40) justeras så att programmen rör sig lagom mycket genom alla 5 rundor utan att slå i taket direkt.

Om spelare hamnar på samma HP efter runda 5 avgörs placeringen i denna ordning:
1. Begränsad HP (`0..100`): högst synlig HP i arenan vinner.
2. Obegränsad `rawHp`: servern räknar även obegränsad HP i bakgrunden, så ett program med `124 rawHp` slår ett med `106 rawHp` även om båda visar `100 HP` (och `-8` slår `-25` vid `0 HP`).
3. Delad seger: om både begränsad HP och `rawHp` är identiska delar spelarna på vinsten.

## 3. Dataflöde (`server/data/`)

Repot innehåller redan `all_courses.json` (1 366 kurser), `program_names_sv.json` och `en.json` (107 program), `course_names_sv.json` och `en.json`, `classifications-profiles_en.json` samt `labels-sv.json` och `en.json`.

Vid serverstart kommer modulen `ProgramCatalog` (tillsammans med `StaticData.js`) att:
1. Mappa de 48 kursklassificeringarna (utan nivåsuffix, till exempel `Kemi A1F` till `Kemi`) till 6 till 8 tydliga ämneskategorier (`code`, `math`, `physics`, `chem_bio`, `earth_env`, `biz_soc`).
2. Gruppera kurser per program via `in_programs`, med antal hp per kategori och årskurs (`ceil(semester / 2)`).
3. Filtrera bort tomma poster och basår (`BASAR_*`) samt bygga valbara paket som `civilingenjor`, `kandidat` och `mixed`, där varje paket har minst 14 till 20 program med jämnt fördelade vinklar i arenan (`360 / programCount`).

## 4. Backend-arkitektur (`server/`)

De befintliga filerna `Data.js` och `sockets.js` innehåller en generell enkätmall (`coursy26`). Vi behåller `StaticData.js` för att läsa in JSON-filer och texter, och ersätter enkätdelen med några få spelmoduler:

- `server/index.js`: Express och Socket.io-uppstart (finns redan).
- `server/sockets.js`: Lyssnare för socket-händelser, validering och utskick till rum.
- `server/game/ProgramCatalog.js`: Bygger normaliserade program, kurser och paket från `StaticData`.
- `server/game/ScoringEngine.js`: Rena funktioner för HP-förändringar, `rawHp` och topplista/tie-breaks.
- `server/game/GameRoom.js`: Håller ett rums tillstånd (`lobby`, `draft`, `playing`, `finished`), spelare, turindex, rundräknare (1 till 5) och tur-timer.
- `server/game/GameManager.js`: Lagrar aktiva rum i minnet och städar bort inaktiva rum efter cirka 30 minuter.
- `server/game/BotController.js`: Enkel AI för enspelarläge eller testning.

### Socket-händelser
Klient till server:
- `createRoom` (`{ playerName, lang, settings }`)
- `joinRoom` (`{ roomId, playerName, playerToken? }`)
- `updateSettings` (`{ roomId, settings }`)
- `toggleReady` (`{ roomId, ready }`)
- `selectProgram` (`{ roomId, programId }`)
- `submitAction` (`{ roomId, strength, tagId }`)
- `voteRematch` (`{ roomId, mode }`): rösta på samma program eller ny draft

Server till klient:
- `roomState`: hela rummets tillstånd vid anslutning, återanslutning, programval eller fasbyte
- `actionApplied`: skickas direkt efter varje drag med uppdaterad `hpMap`, `tagTotals`, siffror för flytande effekter och nästa spelare
- `timerTick`: kvarvarande sekunder för pågående tur
- `actionError`: felmeddelanden (fullt rum, upptaget program, inte din tur)

## 5. Frontend-arkitektur (`src/`)

Gränssnittet från `sketch.html` delas upp i fyra vyer i Vue Router (`/` StartView, `/lobby/:id` LobbyView, `/game/:id` GameView, `/result/:id` ResultView) och delade composables:

- `composables/useSocket.js`: gemensam Socket.io-koppling och hantering av `playerToken` i `sessionStorage`.
- `composables/useGameStore.js`: reaktivt rumstillstånd, hjälpfunktioner för aktuell spelare och socket-anrop.
- `composables/useFxEffects.js`: triggar tryckvågor, skärmskakning vid `-2`, kortanimationer och flytande `+`/`-`-siffror när `actionApplied` kommer in.

Komponenter:
- `StartView`: skriv in smeknamn, välj `SV` eller `EN`, skapa nytt rum eller gå med via rumskod.
- `LobbyView`: dela rumskod, se spelarlistan för 1 till 12 spelare med Redo-brickor, ändra inställningar (`LobbySettings`), klicka Redo.
- `GameView` (Draft-fas): `ProgramDraftGrid` med tillgängliga program och låsta `P1` till `P12`-markeringar, plus `CourseDrawer` för att granska kurser innan man låser sitt val.
- `GameView` (Spelfas):
  - `PlayerRosterHud`: kompakt horisontell rad med spelarbrickor (`P1` till `P12`) som visar färg, programikon, HP och vems tur det är (ersätter tvåspelar-headerkorten i `sketch.html`).
  - `ArenaCanvas` och `ProgramNode`: den koncentriska arenan, anpassad för 14 till 20 program med lätt kollisionsjustering i mitten så att noder nära 100 HP går att klicka på.
  - `ActionDeck`: tvåstegskontrollerna för styrka och ämne från `sketch.html`, aktiva på din tur och låsta med meddelande om vem som funderar medan man väntar.
  - `CourseDrawer`: sidopanelen med kurser från `sketch.html`, färgkodad efter `tagTotals`.
- `ResultView`: `LeaderboardPanel` som visar slutplaceringar, begränsad HP, `rawHp` vid oavgjorda resultat samt röstning för returmatch.

För tydlighet och tillgänglighet på mobilskärmar med upp till 12 spelare används 12 tydligt skilda färger tillsammans med textetiketter (`P1` till `P12`) överallt (aldrig bara färg), semantiska knappar med `aria-label` och stöd för `prefers-reduced-motion`.

## 6. Arbetsordning

1. Data och poängräkning: Bygg `ProgramCatalog.js` och `ScoringEngine.js`, och skriv enkla enhetstester för ämnesmappning, HP-skalning för 1 till 12 spelare och tie-breaks.
2. Rumsserver: Implementera `GameManager.js`, `GameRoom.js`, `BotController.js` och uppdatera `sockets.js` för lobby, draft och 5 rundor i turordning.
3. Lobby och draft-vy: Koppla ihop `useSocket.js`, `useGameStore.js`, `StartView.vue`, `LobbyView.vue` samt draft-vyn och `CourseDrawer` i `GameView.vue`.
4. Arena och resultatvy: Flytta över arena, noder, animationer och action-panel från `sketch.html` till Vue-komponenter och bygg `ResultView.vue`.
5. Balansering och testning: Speltesta med 1, 2, 6 och 12 klienter (via bottar eller testskript) för att finjustera `baseScale`, nodavstånd på mobil samt svenska och engelska texter.
