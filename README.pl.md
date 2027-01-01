# JYN Todo

[English](README.md) | **Polski**

Lista zadań, pomysłów i projektów, wygodna na komputerze i telefonie.

- Jedno zadanie może być w wielu kategoriach, a każda kategoria ma własną kolejność.
- Postęp jest w procentach, więc zadanie może być wykonane częściowo.
- Priorytety, długie notatki, przeciąganie oraz cofanie wykonania i usunięcia.
- Na telefonie przesunięcie zadania w prawo oznacza je jako wykonane, a w lewo usuwa. Przeciągnięcie listy w dół odświeża ją.
- Zmiany zapisują się najpierw na urządzeniu, a po zalogowaniu synchronizują się między urządzeniami.
- Interfejs po polsku i angielsku, motyw jasny i ciemny.

Wpisz `Nowa apka !1 30%`, aby dodać zadanie z wysokim priorytetem i postępem 30%.

## Instalacja

Wymaga Node.js 22.12 lub nowszego.

```bash
git clone https://github.com/jynq/jyn-todo.git
cd jyn-todo
npm install
npm run dev
```

Bez żadnych ustawień aplikacja działa bez kont i trzyma dane w przeglądarce.

## Konta i synchronizacja

Skopiuj `.env.example` do `.env.local` i wpisz adres oraz publiczny klucz projektu Supabase. Konta powstają tylko z zaproszenia. Aplikacja obsługuje linki zakończone `#invite=KOD` i `#recovery=KOD`.

Aby mieć lokalną bazę, zainstaluj Dockera i uruchom `npx supabase start`. Polecenie wykona pliki z `supabase/migrations` i wypisze adres oraz klucz. Dostęp nadaje się przez dodanie użytkownika do `private.app_members` z `app` równym `jyn_todo`.

`00000000000000_local_base.sql` służy tylko do pracy lokalnej i nie może być uruchomiony na serwerze.

## Sprawdzanie i budowanie

```bash
npm run lint
npm test
npm run test:database
npm run build
```

`test:database` wymaga `psql` i lokalnej bazy. Wynikiem budowania jest statyczna strona w `dist`, serwowana z głównego adresu domeny.

## Dodawanie języka

Dodaj plik do `src/i18n/locales` i wpis do `languages` w `src/i18n/translate.ts`.

## Licencja

© 2027 Łukasz Filip Jyn. Wszelkie prawa zastrzeżone.
