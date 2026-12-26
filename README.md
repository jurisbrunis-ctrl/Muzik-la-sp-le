# Atpazīsti dziesmu

## Gatavais saraksts

Failā `songs.json` ir 200 dziesmas no 1942. līdz 2026. gadam ar YouTube saitēm. Šim sarakstam API atslēga nav vajadzīga. Katrā spēlē secība tiek sajaukta, un dziesmas neatkārtojas.

GitHub augšupielādē `index.html`, `game.js`, `display.html` un `songs.json`. Ja esošajā `songs.json` ir tavs saraksts, pirms aizstāšanas saglabā kopiju.

Vadītāja logā fragmenta laikā redzams neliels YouTube video. Spēlētāju ekrānā video parādās kopā ar atbildi. Dažiem YouTube video iegultā atskaņošana var nebūt pieejama.

## Spēles gaita

1. Spēles vadītājs sagatavo dziesmu sarakstu un spiež “Sākt spēli”.
2. Programma nejauši izvēlas dziesmu un vienu krāsaino minēšanas kategoriju.
3. Atskaņo 15 sekundes no dziesmas 1:00. Spēlētāji pieraksta savu minējumu.
4. Pēc fragmenta vadītājs spiež “Skatīt atbildi”. Ekrānā redzams izpildītājs, nosaukums un izdošanas gads.
5. Katrs pats salīdzina atbildi un atzīmē rezultātu savā lapā.

Ar pogu “Spēlētāju ekrāns” atver atsevišķu logu demonstrēšanai. Tajā video nosaukums ir paslēpts līdz atbildes atklāšanai. Vadītāja logā YouTube atskaņotājs var rādīt nosaukumu. Ja pārlūks bloķē automātisku atskaņošanu, spied “Atskaņot fragmentu”.

## Automātiska YouTube saraksta veidošana

1. Atver https://console.cloud.google.com/ un izveido projektu.
2. Sadaļā APIs & Services → Library ieslēdz YouTube Data API v3.
3. Sadaļā Credentials izveido API key. Ierobežo atslēgu ar YouTube Data API v3 un savas GitHub Pages lapas adresi (HTTP referrers).
4. Spēles lapā ievadi atslēgu, izvēlies gadus un spied “Izveidot YouTube sarakstu”.
5. Pārskati atrastos ierakstus. Ar “Saglabāt YouTube sarakstu” lejupielādē songs.json un aizstāj šo failu GitHub, lai saraksts būtu pieejams visiem.

Programma izmanto MusicBrainz pirmā izdevuma gadu un YouTube meklēšanu, lai katrā desmitgadē atlasītu līdz vienam iegulstamam video. Ja atbilstošu video neatrod, desmitgadi izlaiž. Rezultāti un izdevuma gadi var prasīt pārbaudi. API atslēga netiek saglabāta failā vai pārlūka krātuvē.

## Kataloga meklēšana

Sākuma lapā izvēlies gadu intervālu un spied “Meklēt katalogā”. Spēle atlasa dziesmu informāciju no MusicBrainz dažādās desmitgadēs. Noklusējuma sākuma gads ir 1940, un to var mainīt.

Katalogs sniedz tikai informāciju. Atskaņošanai izvēlētajai dziesmai jāpievieno YouTube saite vai savs audio fails. Pēc atbildes atklāšanas redzams izpildītājs, nosaukums un gads. Izvēloties gada pielaidi vai desmitgadi, redzama arī attiecīgā atbilde.

Mūzikas minēšanas spēle, ko var publicēt ar GitHub Pages. Katras dziesmas fragments sākas pie 1:00 un ilgst 15 sekundes.

## Krāsas

| Krāsa | Minēšanas kategorija |
| --- | --- |
| Violeta | Izpildītājs |
| Zila | Dziesmas nosaukums |
| Dzeltena | Izdošanas gads |
| Rozā | Izdošanas gads ±3 gadi |
| Zaļa | Izdošanas desmitgade |

Programma izlozē kategoriju, un katrs pats atzīmē savu minējumu. Spēle punktus nevērtē.

## Publicēšana

1. Augšupielādē `index.html`, `game.js`, `display.html` un `songs.json` GitHub repozitorijā. Saglabā savu esošo `songs.json`, ja tajā jau ir dziesmas.
2. Repozitorija sadaļā Settings → Pages izvēlies Deploy from a branch, tad galveno zaru un mapi / (root).
3. Atver GitHub norādīto Pages adresi.

## Dziesmu pievienošana

Spēles sākuma lapā pievieno izpildītāju, nosaukumu, gadu un YouTube saiti. Poga “Saglabāt YouTube sarakstu” lejupielādē `songs.json`. Aizstāj repozitorija failu ar lejupielādēto failu un saglabā izmaiņas GitHub, lai saraksts būtu pieejams visiem.

Var izmantot arī lokālus audio failus. Tie paliek pārlūka atmiņā tikai līdz lapas aizvēršanai vai pārlādei un netiek iekļauti YouTube sarakstā.

YouTube iegultajam atskaņotājam nepieciešams interneta savienojums. Daži video neatļauj iegulto atskaņošanu. Atskaņotājs var parādīt video nosaukumu, tāpēc minētājiem ieteicams neskatīties ekrānā klausīšanās laikā.
