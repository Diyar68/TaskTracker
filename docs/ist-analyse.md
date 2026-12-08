# Ist-Analyse des TaskTracker-Projekts

**Stand:** 7. Dezember 2026, Commit `d98b4f3`. Grundlage sind die versionierten Projektdateien und ein Backend-Testlauf in einer temporären Kopie. Aussagen zum Verhalten sind als Quellcodebefunde zu verstehen, sofern keine Prüfung genannt ist. Die vorhandene SQLite-Datei wurde weder geöffnet noch verändert. Dieses Dokument beschreibt den Ist-Zustand und enthält technische Verbesserungskandidaten, noch keine fachlichen Anforderungen oder Architekturentscheidungen.

**Pfadkonvention:** Backend-Quellpfade wie `service/TaskService.java:22` sind relativ zu `backend/src/main/java/dev/diyar68/tasktracker/`. Frontend- und Testpfade werden ab Repository-Wurzel angegeben.

## 1. Projektübersicht

Der TaskTracker verwaltet eine gemeinsame Liste von Aufgaben über eine Browseroberfläche und eine JSON-API. Eine Aufgabe hat eine Beschreibung, einen Bearbeitungsstatus und zwei Zeitstempel. Die Daten bleiben lokal in einer SQLite-Datei erhalten. Das Repository enthält zwei Teilprojekte mit getrennten Builds.

| Bereich | Bestand und Verantwortlichkeit |
|---|---|
| `backend/` | Java 21, Spring Boot 4.1.3, Spring MVC, Spring Data JPA, Jakarta Validation, JSON-Bindung über Spring/Jackson. Maven Wrapper 3.9.16, Spring-Boot-Maven-Plugin. Quelle: `backend/pom.xml`, `backend/.mvn/wrapper/maven-wrapper.properties`. |
| `backend/src/main/java/dev/diyar68/tasktracker/` | Spring-Boot-Einstiegspunkt, `controller`, `dto`, `service`, `entity`, `repository`, `mapper`, `exception` und `config`. |
| `backend/src/main/resources/` | `application.properties` mit SQLite-Dateipfad, Dialekt und Schemaoption. Hibernate Core und Community-Dialekt 7.4.15.Final sowie Xerial SQLite JDBC 3.53.4.0 laut lokal aufgelöster Boot-BOM. HikariCP verwaltet die Verbindung. |
| `backend/src/test/` | JUnit Jupiter, Mockito, Spring MockMvc und ein HTTP-Integrationstest mit temporärer SQLite-Datei. |
| `frontend/` | React und React DOM, TypeScript, Vite, ESLint, natives CSS und Fetch. Lockdatei: React 19.2.7, TypeScript 6.0.3, Vite 8.1.3. |
| `frontend/src/` | Einstieg `main.tsx`, Zustand und Seitenaufbau in `App.tsx`, Komponenten in `components/`, HTTP-Zugriff in `services/`, Datenvertrag in `types/`, globale und komponentenbezogene CSS-Dateien. `public/` enthält SVG-Assets. |
| Dokumentation | Backend-README mit Start, API und SQLite-Hinweisen, generierte Backend-Hilfe und Vite-Vorlage als Frontend-README. |

## 2. Funktionale Ist-Analyse

| Anwendungsfall | Implementierung | Grenze des Bestands |
|---|---|---|
| Aufgaben ansehen | `App.tsx:12` lädt beim Start. `TaskList.tsx:12` zeigt Karten oder den Leerzustand. `TaskCard.tsx:23,65–75` zeigt Status und lokal formatierte Zeitstempel. | Vollständige Liste, ohne zugesicherte Sortierung, Suche, Paging oder Einzelansicht. Ein Ladefehler und eine leere Liste können gleichzeitig angezeigt werden, da `loading` nach dem Fehler endet. |
| Aufgabe erstellen | Formular trimmt die Beschreibung, prüft leere Eingabe und ruft den API-Service auf. Neue Aufgaben starten in `TODO` und werden nach Erfolg an den UI-Zustand angehängt. `TaskForm.tsx:11–28`, `App.tsx:29–38`, `entity/Task.java:25–28`. | Beschreibung ist das einzige Eingabefeld. Backend prüft auf nicht blank, trimmt aber nicht. Bereinigung ist damit vom Client abhängig. |
| Beschreibung bearbeiten | Karte schaltet auf Edit-Input um. Save prüft und speichert, Cancel setzt den Entwurf zurück. `TaskCard.tsx:39–58,101–144`, `service/TaskService.java:39–55`. | Kein Schutz vor veralteten Änderungen. Bei API-Fehler endet der Edit-Modus trotzdem, siehe Abschnitt 6. |
| Aufgabe löschen | Löschbutton ruft DELETE auf. Nach erfolgreicher Antwort entfernt `App` die ID aus der Liste. `TaskCard.tsx:78–83`, `App.tsx:41–52`. | Direktes Löschen ohne Bestätigung, Papierkorb oder Wiederherstellung. Unbekannte ID ergibt HTTP 404. |
| Status wechseln | Dropdown mit To Do, In Progress und Done. Jeder gültige Enum-Wert kann unabhängig vom Ausgangsstatus gesetzt werden. `TaskCard.tsx:85–99`, `service/TaskService.java:58–79`. | Keine fachliche Übergangsmatrix oder Historie. Kein separater Abschlusszeitpunkt. |
| Nach Status filtern | `TaskService.getTasksByStatus` und `TaskRepository.findByStatus` existieren. | **Teilimplementierung:** Service-Methode ist unit-getestet, aber es gibt weder einen REST-Zugang noch einen UI-Filter. `service/TaskService.java:85–92`, `repository/TaskRepository.java:10–11`, `controller/TaskController.java:40–43`. |

Konten, Benutzerzuordnung, Prioritäten, Fälligkeit, Projekte und Benachrichtigungen sind im aktuellen Modell und in der API nicht enthalten. Daraus folgt noch keine Aussage darüber, welche Funktionen später benötigt werden.

## 3. Softwarearchitektur

Client-Server-Anwendung mit React-SPA und einem Spring-Boot-Backend als modular gegliedertem Monolithen. Die Backend-Pakete teilen die Verantwortlichkeiten nach technischen Schichten. Das Frontend hat eine Seite mit lokalem Komponenten- und App-Zustand, ohne separaten globalen Store oder Router.

```mermaid
flowchart LR
    U["Browser"] --> A["React App · Liste und Anfragen"]
    A --> C["TaskForm · TaskList · TaskCard"]
    C -->|"Props und Callbacks"| A
    A --> F["taskService.ts · Fetch"]
    F <-->|"HTTP /tasks · JSON"| W["TaskController · Spring MVC"]
    W --> V["Request-DTOs · Bean Validation"]
    W --> S["TaskService"]
    W --> M["TaskMapper · Response-DTOs"]
    S --> R["TaskRepository · Spring Data JPA"]
    R --> H["Hibernate · SQLite-Dialekt"]
    H --> J["HikariCP · SQLite JDBC"]
    J --> D["data/tasks.db"]
    W -.->|"MVC-Ausnahmebehandlung"| E["GlobalExceptionHandler"]
```

1. Die Komponenten melden Nutzeraktionen über Callbacks. `App` ruft den Fetch-Service auf und aktualisiert aus der Serverantwort die Liste. Formular- und Edit-Entwürfe bleiben im jeweiligen Kind.
2. Spring MVC bindet JSON und Pfadparameter. Schreiboperationen mit Body validieren das DTO per `@Valid`, bevor der Controller die Service-Methode aufruft.
3. Der Service koordiniert Erzeugung, Laden, Bearbeiten und Löschen. Spring Data stellt die Repository-Implementierung als Proxy bereit. Hibernate übersetzt JPA-Operationen in SQL, JDBC führt sie auf der lokalen Datei aus.
4. Der Controller lässt Entities in Response-DTOs umwandeln. Spring serialisiert sie. Bei behandelten Ausnahmen liefert das Advice einen Fehlerkörper mit explizitem HTTP-Status.

Controller und Service erhalten ihre Abhängigkeiten über Konstruktoren (`TaskController.java:32–38`, `TaskService.java:16–20`). Spring verwaltet Service, Mapper, Repository und die konfigurierte DataSource. Im Frontend sind Imports und Props die expliziten Abhängigkeitsbeziehungen. Der TypeScript-Vertrag ist separat definiert und wird zur Laufzeit nicht gegen das Backend-Schema geprüft.

## 4. Domänenmodell und Datenmodell

**Fachliche Sicht.** Eine Aufgabe ist ein identifizierbares Arbeitselement mit Beschreibung, einem aktuellen Status sowie Erstellungs- und Änderungszeitpunkt. Status ist eine Ausprägung der Aufgabe. Es gibt keine fachlichen Beziehungen zu anderen Aufgaben, Besitzern oder Projekten. Das UML-Diagramm abstrahiert von JPA, DTOs und UI.

```mermaid
classDiagram
    class Aufgabe {
        Identitaet id
        Text beschreibung
        Zeitpunkt erstelltAm
        Zeitpunkt geaendertAm
    }
    class Aufgabenstatus {
        <<enumeration>>
        TODO
        IN_PROGRESS
        DONE
    }
    Aufgabe --> "1" Aufgabenstatus : aktueller Status
```

Die fachlich erkennbaren Regeln sind ein initialer Status `TODO`, nicht leere Beschreibungen am HTTP-Eingang und eine geschlossene Statusmenge. Die Statuswechsel sind frei. Beim Löschen endet der im System sichtbare Lebenszyklus ohne Archivierung. Die Pflichtangaben sind technisch nicht auf allen Ebenen als Invarianten abgesichert.

**Technische Sicht.** `entity/Task.java:6–19,25–28,58–67` vereint fachliche Daten und JPA-Mapping. ID ist Java `Long` mit `IDENTITY`, Status ein mit `EnumType.STRING` gespeicherter Java-Enum. Beide Zeitfelder sind zonenlose `LocalDateTime`; `@PrePersist` initialisiert sie, `@PreUpdate` setzt `updatedAt`, wenn Hibernate ein Update ausführt. Das ist keine Garantie für einen neuen Zeitstempel bei einer wirkungslosen Wiederholung derselben Änderung. Die UI interpretiert die Werte im Browser und formatiert sie mit `de-DE`.

```mermaid
erDiagram
    TASK {
        integer id PK "Identity"
        string description
        string status "Enum als Name"
        datetime created_at "LocalDateTime"
        datetime updated_at "LocalDateTime"
    }
```

Das ER-Diagramm zeigt das **aus dem Mapping abgeleitete** Schema mit erwarteten physischen Namen und logischen Typen. SQLite-Spaltendeklarationen, dialektgenerierte Checks und mögliche Altbestände der vorhandenen Datei wurden nicht inspiziert. Es gibt keine expliziten JPA-`nullable=false`-, Unique- oder Indexdeklarationen für die Nutzfelder und keine Fremdschlüsselbeziehungen. Die Blob-/Text-/Zahlenrepräsentation einzelner gespeicherter Zeitwerte wurde nicht separat gemessen.

`backend/src/main/resources/application.properties:3–5` setzt `data/tasks.db`, den Community-Dialekt und `ddl-auto=update`. `config/SQLiteConfig.java:15–25` normalisiert den Pfad relativ zum Arbeitsverzeichnis, erzeugt den Elternordner und begrenzt den Pool auf eine Verbindung. Es gibt keine versionierten DDL-Dateien. Die Datenbankdatei ist bei Standardpfaden im Root oder in `backend/` samt Begleitdateien von Git ausgeschlossen.

## 5. Schnittstellenanalyse

Basis im lokalen Setup: `http://localhost:8080`. Quelle für die fünf Routen ist `controller/TaskController.java:28–68`. `TaskResponse` enthält `id` (Zahl), `description` (String), `status` (Enum-Name), `createdAt` und `updatedAt` (lokale Datums-/Zeitstrings ohne Offset).

| Methode und URL | Zweck und Request | Erfolg | Implementierte Fehlerfälle |
|---|---|---|---|
| `GET /tasks` | Alle Aufgaben, kein Body. | 200 mit `TaskResponse[]`, bei leerem Bestand `[]`. | Kein routenspezifischer fachlicher Fehler definiert. |
| `POST /tasks` | Erstellen, `{"description":"Beispiel"}`. | 200 mit neuer Aufgabe. | 400 bei fehlender, leerer oder nur aus Leerraum bestehender Beschreibung. |
| `PUT /tasks/{id}` | Beschreibung ersetzen, `{"description":"Neue Beschreibung"}`. | 200 mit aktualisierter Aufgabe. | 400 für ungültige Beschreibung oder nicht bindbare ID, 404 bei unbekannter ID. |
| `DELETE /tasks/{id}` | Löschen, kein Body. | 200 mit leerem Body. | 400 bei nicht bindbarer ID, 404 bei unbekannter ID. |
| `PATCH /tasks/{id}/status` | Status setzen, z. B. `{"status":"DONE"}`. | 200 mit aktualisierter Aufgabe. | 400 bei fehlendem/null Status, nicht deserialisierbarem Wert oder nicht bindbarer ID, 404 bei unbekannter ID. |

Die Schreib-DTOs setzen `@NotBlank` bzw. `@NotNull` (`dto/CreateTaskRequest.java:7`, `dto/UpdateTaskRequest.java:7`, `dto/UpdateTaskStatusRequest.java:8`). IDs werden als `Long` gebunden. Es gibt keinen zusätzlichen Positivitätscheck. Der Service weist die für seine Methoden relevanten Null-IDs ab, fehlende Datensätze führen zu `TaskNotFoundException`.

Das Advice liefert `{status,error,message,path,timestamp}` für diese Fälle: Validierungsfehler als 400 mit erster Feldmeldung, `IllegalArgumentException` als 400 und fehlende Aufgaben als 404. `@ResponseStatus` setzt jeweils den tatsächlichen HTTP-Code. Fehler beim JSON-Parsing und bei der Pfadbindung laufen über MVC-Standardbehandlung. Für diese Fälle sowie für unerwartete Datenbank- und Serverfehler ist dieselbe eigene JSON-Struktur nicht zugesichert. Die genauen Framework-Fehlerkörper wurden nicht per HTTP separat erhoben. Quellen: `exception/GlobalExceptionHandler.java:14–59`, `exception/ErrorResponse.java:7–22`.

## 6. Codequalität und Softwareentwurf

| Aspekt | Befund und Begründung |
|---|---|
| SOLID und Separation of Concerns | Controller delegiert Geschäftsoperationen, Mapper bündelt die Ausgabeabbildung, Repository kapselt den Datenzugriff. Konstruktorinjektion und Repository-Schnittstelle machen den Service isoliert testbar. Der Controller hängt von konkretem Service und Mapper ab, was bei je einer Implementierung vertretbar ist. Kein konkreter Verstoß gegen Liskov oder nachgewiesener Bedarf an zusätzlichen Interfaces. Die breite Spring-Data-Schnittstelle wird für wenige Operationen genutzt, bringt hier aber keinen belegten Nachteil. |
| GRASP und Kohäsion | Controller übernimmt HTTP-Steuerung, Service koordiniert Anwendungsfälle. Der Service erzeugt `Task`, weil er die Eingabe entgegennimmt und die Speicherung veranlasst. `Task` setzt seinen initialen Status und kennt seine Zeitstempel. Der Mapper schützt den HTTP-Vertrag vor direkter Entity-Serialisierung; der DTO-Status nutzt weiterhin dasselbe Java-Enum wie die Entity. |
| Fehlerhaftes Abschlussverhalten im UI | `App.handleCreateTask` und `handleEditTask` fangen Fehler ab und lösen ihr Promise regulär auf. `TaskForm.handleSubmit` leert daraufhin auch bei fehlgeschlagenem POST den Entwurf. Die Save-Aktion in `TaskCard` beendet bei fehlgeschlagenem PUT den Edit-Modus. Beides kann Nutzereingaben verdecken oder verwerfen. Quellen: `frontend/src/App.tsx:29–38,72–87`, `frontend/src/components/TaskForm.tsx:24–28`, `frontend/src/components/TaskCard.tsx:117–122`. |
| Fehlervertrag und Rückmeldung | Fetch prüft `response.ok`, verwirft aber Statusdetails und Backend-Meldung zugunsten generischer Fehler. `App` hat einen gemeinsamen Fehlermeldungszustand, den jede erfolgreiche Aktion zurücksetzt. Der Handler nimmt per `get(0)` nur den ersten Feldfehler an. Parsing- und Bindungsfehler haben keine eigene Abbildung. Quellen: `frontend/src/services/taskService.ts:5–73`, `frontend/src/App.tsx:8–10,29–87`, `GlobalExceptionHandler.java:42–58`. |
| Validierungsgrenzen | Die Eingabeprüfung am HTTP-Rand ist sinnvoll. `TaskService.createTask/updateTask` und `Task.setDescription` erlauben bei direktem Aufruf auch Beschreibungen, die der REST-Controller ablehnen würde. Eine fachliche Maximallänge und ein expliziter DB-Constraint sind nicht definiert. Relevant, wenn später weitere Eingangswege entstehen. Quellen: `service/TaskService.java:22–24,39–55`, `entity/Task.java:38–40`. |
| Konsistenz mehrerer Zugriffe | `deleteTask` prüft Existenz und löscht getrennt; `updateTask` und `changeStatus` laden und speichern getrennt. Es gibt keine explizite umspannende Service-Transaktion und kein `@Version`. Bei überlappenden Requests können Änderungen auf veraltetem Stand erfolgen. Eine Pool-Verbindung begrenzt gleichzeitige DB-Zugriffe, macht mehrstufige Service-Operationen aber nicht atomar. Ein konkreter Konflikt wurde nicht reproduziert. Quellen: `service/TaskService.java:26–79`, `entity/Task.java:6–19`. |
| Duplikation und Wiederverwendung | IDs, Laden und Nicht-gefunden-Behandlung wiederholen sich in Update und Statuswechsel. Create-/Update-DTOs haben dieselbe Feldvalidierung, halten aber die Anwendungsfälle getrennt. `TaskMapper.toEntity` hat im aktuellen Ablauf keinen Aufrufer. Im Fetch-Service wiederholen sich JSON-Header und Statusprüfung. Der Umfang rechtfertigt keine pauschale Abstraktion. Quellen: `TaskService.java:39–79`, `mapper/TaskMapper.java:15–17`, `frontend/src/services/taskService.ts:15–73`. |
| Erweiterbarkeit und Kopplung | Neues Statusvokabular berührt Enum, TypeScript-Union und Kartenanzeige/Dropdown. Es gibt keinen generierten oder maschinenlesbaren API-Vertrag im Repository. Die API-Adresse und CORS-Origins sind direkt im Code festgelegt. Quellen: `entity/TaskStatus.java:3–6`, `frontend/src/types/Task.ts`, `frontend/src/components/TaskCard.tsx:12–21,85–99`, `frontend/src/services/taskService.ts:3`, `config/WebConfig.java:11–18`. |

## 7. Nichtfunktionale Ist-Analyse

| Dimension | Belegter Ist-Stand | Risiko oder offene Bewertung |
|---|---|---|
| Sicherheit | DTO-Validierung, ORM-Zugriff, lokale CORS-Allowlist für Ports 5173/3000. Kein Authentifizierungs- oder Autorisierungscode und keine TLS-Konfiguration im Repository. | CORS schränkt Browserzugriffe ein, schützt aber nicht vor direkten HTTP-Clients. Bei erreichbarem Backend sind Lese- und Schreiboperationen ohne Benutzerprüfung möglich. Betriebsexposition, Dateirechte und Schwachstellenstatus der Abhängigkeiten wurden nicht geprüft. |
| Performance | `findAll` und vollständiges Rendern der Liste. Ein Pool-Slot für Datenbankzugriffe. Kein Paging oder Cache. | Arbeit und Payload wachsen mit der Aufgabenmenge. Latenz, Speicherbedarf und Durchsatz wurden nicht gemessen. |
| Wartbarkeit und Erweiterbarkeit | Kleine Komponenten, separate DTOs/Mapper, lesbare Service-Methoden und getrennte Build-Werkzeuge. | Manuell synchronisierte Verträge, wiederholte Fehlerbehandlung und Template-Dokumentation erhöhen den Pflegeaufwand. |
| Zuverlässigkeit | Neustart-Persistenz im Test belegt. Eingabe- und fehlende-ID-Fehler haben explizite Statuscodes. | Crash-Recovery, Backup/Restore, Konfliktverhalten und Mehrfachklicks wurden nicht getestet. Während Mutationen gibt es keine Pending-Sperre im Formular oder auf der Karte. |
| Portabilität | Standardstart benötigt Java und einen beschreibbaren Ordner, keinen separaten DB-Server. Datenbankpfad ist konfigurierbar. | Arbeitsverzeichnisabhängigkeit kann zu verschiedenen DB-Dateien führen. Plattformverträglichkeit wurde nur im aktuellen lokalen Testlauf beobachtet. Andere Frontend-Hosts erfordern eine Anpassung von URL und CORS. |
| Benutzbarkeit | Lade-, Leer-, Validierungs- und API-Fehlerzustände, responsive CSS-Regeln und Fokusdarstellung sind im Code vorhanden. | Formulareingabe und Status-Select haben keine expliziten zugänglichen Labels. Sprache ist gemischt: englische UI, deutsche Datumsformatierung. Tastaturablauf, Kontrast, Screenreader und tatsächliche Mobilansicht wurden nicht empirisch geprüft. Quellen: `frontend/src/components/TaskForm.tsx:32–47`, `frontend/src/components/TaskCard.tsx:47–53,85–99`, `frontend/src/index.css` und Komponenten-CSS. |
| Skalierbarkeit | Eine lokale SQLite-Datei je Pfad, ein Pool-Slot, kein Mehrinstanzkonzept. | Getrennte Instanzen mit lokalen Dateien hätten getrennte Datenbestände. Die Eignung für parallele Schreiblast und gemeinsame Dateizugriffe ist unbelegt. |

## 8. Testanalyse

| Bestand | Umfang | Aussagegrenze |
|---|---|---|
| `backend/src/test/java/dev/diyar68/tasktracker/service/TaskServiceTest.java:29–195` | 13 Unit-Tests mit Mockito. CRUD-nahe Service-Aufrufe, Statusänderung, Statusabfragen und ausgewählte Null-/Nicht-gefunden-Fälle. | Gemocktes Repository prüft weder SQL noch das Verhalten unter mehreren Transaktionen. |
| `backend/src/test/java/dev/diyar68/tasktracker/controller/TaskControllerTest.java:24–225` | 12 Web-Slice-Tests mit MockMvc und gemocktem Service. Liste, leere Liste, Erfolgscodes, ausgewählte JSON-Felder und sechs 400-/404-Fälle. | Der Slice prüft den HTTP-Vertrag dieser Fälle, nicht die tatsächliche Service-/DB-Integration. |
| `backend/src/test/java/dev/diyar68/tasktracker/TasktrackerApplicationTests.java:20–77` | Ein HTTP-Integrationstest mit zwei Spring-Boot-Starts auf freien Ports und derselben temporären SQLite-Datei. Prüft Anlegen, Listenzugriff, Bearbeitung, Statuswechsel durch alle Werte, Abruf nach Neustart und Löschen. | Ein sequentielles Szenario mit einer Aufgabe. Antworten werden teilweise über String-Fragmente und ID-Regulärausdruck überprüft, kein vollständiger JSON-Schemavergleich. |

**Ausgeführt:** `./mvnw -o -B test` mit Java 21 in einer temporären Kopie des Commits. **26 bestanden, 0 Fehler, 0 fehlgeschlagen, 0 übersprungen.** Der SQLite-Test verwendet `@TempDir` und überschreibt den DB-Pfad explizit. Keine Produktionsdatenbank war beteiligt. Maven meldete die JVM-Warnung zum dynamischen Laden des Mockito-Agenten. Eine Coverage-Messung fand nicht statt.

Im Frontend sind weder Testdateien noch ein Testskript versioniert. Build und Lint sind statische Prüfungen, keine UI-Tests. Besonders relevante Testlücken sind fehlgeschlagene Create-/Edit-Aktionen im Browser, vollständige Fehlerverträge bei defektem JSON und unbekanntem Status, exakte Zeitstempel-Semantik und konkurrierende Updates. Für `findByStatus` fehlt ein SQLite-Integrationstest. Es gibt keine dokumentierten Last-, Accessibility- oder Wiederherstellungstests.

## 9. Entwicklungs- und Deployment-Prozess

| Thema | Ist-Stand |
|---|---|
| Backend-Build | Maven Wrapper für Unix/Windows, Boot-Parent/BOM und Boot-Maven-Plugin. Lokaler Start mit `./mvnw spring-boot:run` aus `backend/`. `./mvnw test` führt die Tests aus. Ein ausführbares JAR ist über den Maven-Paketbuild vorgesehen. |
| Frontend-Build | npm-Manifeste mit Lockdatei. `npm run dev` startet Vite, `npm run build` führt TypeScript und Vite aus, `npm run lint` prüft den Quellcode, `npm run preview` zeigt den Build lokal. Eine projektspezifische Node-Version ist nicht im Manifest festgelegt. |
| Konfiguration | Backend-Pfad via `tasktracker.database.path` bzw. `TASKTRACKER_DATABASE_PATH`, Standard relativ zum Startverzeichnis. Frontend adressiert fest `localhost:8080`, CORS ist auf zwei lokale Origins begrenzt. Keine produktionsspezifischen Profile eingecheckt. |
| DB-Schema und Daten | Hibernate-`update` beim Start, keine Flyway-/Liquibase-Migrationen und kein Importskript für PostgreSQL. Die Historie zeigt die SQLite-Umstellung in `5ff8d99`. Inhalt und Zustand älterer Datenbestände wurden nicht untersucht. |
| Git und CI/CD | Git-Historie enthält u. a. Frontend-Styling (`25ca35c`), SQLite-Umstellung und neuere Updates. Keine versionierten CI-Workflows oder Deployment-Manifeste im untersuchten Stand. Externe Pipelines sind aus dem Repository nicht ableitbar. |
| Deployment | Praktisch vorgesehen sind ein laufendes Java-Backend mit dauerhaft beschreibbarem Datenverzeichnis und separate statische Frontend-Dateien. Keine Dockerfiles, Compose-Dateien oder belegte Bereitstellung im Repository. `backend/HELP.md` verlinkt OCI-Build-Hilfe, liefert aber kein Deployment-Setup. |
| Dokumentation | `backend/README.md:55–85,125–179` dokumentiert Endpunkte, lokalen Start, SQLite und Tests. Das Erfolgsbeispiel lässt die beiden Zeitstempel aus und der Ausblick nennt das bereits vorhandene React-Frontend (`backend/README.md:185–187`). `frontend/README.md` ist weiterhin eine Vite-Vorlage. Eine durchgehende Full-Stack-Startanleitung fehlt. |

## 10. Zusammenfassung

**Stärken.** Der Kernablauf ist durchgängig implementiert und über HTTP testbar. Die Schichten sind im kleinen Projekt nachvollziehbar getrennt. Der vorhandene API-Vertrag unterscheidet Validierungs- und Nicht-gefunden-Fehler über HTTP-Statuscodes. Die SQLite-Datei vereinfacht den lokalen Start und der Integrationstest belegt die Speicherung über einen Neustart.

**Schwachstellen.** Beim fehlgeschlagenen Speichern reagiert die UI teilweise wie bei Erfolg. Eingabeprüfung und Fehlerform sind über die Schichten hinweg unterschiedlich stark abgesichert. Deployment jenseits der lokalen Umgebung und konkurrierende Änderungen sind wenig untersucht. Der Statusfilter ist im Service vorhanden, aber nach außen nicht nutzbar.

**Technische Schulden und mögliche Priorisierung.** Prioritäten beziehen sich auf beobachtbare Auswirkungen und den beschriebenen lokalen Einsatz. Sie legen keine zukünftige Architektur fest.

| Priorität | Technische Schuld und Verbesserungskandidat | Begründung |
|---|---|---|
| Hoch | Create-/Edit-Fehler bis zum Formular weitergeben und Entwürfe bei Fehlschlag erhalten. Diese Abläufe gezielt testen. | Konkreter Verlust bzw. Verlust der Sichtbarkeit ungespeicherter Eingaben im aktuellen Ablauf. |
| Hoch vor externer Freigabe | Erreichbarkeit und Zugriffsschutz klären und prüfen. | Aktuell kann jeder Client mit Netzwerkkonnektivität auf die gemeinsame Aufgabenliste zugreifen. |
| Mittel | API-Vertrag samt Fehlerkörpern und Zeitfeldern vollständig dokumentieren und durch gezielte HTTP-Tests absichern. | Nachgelagerte Clients benötigen berechenbare Antworten, insbesondere bei Parsing und Validierung. |
| Mittel | Verhalten bei parallelen Änderungen, Doppelübermittlung und Backup/Restore prüfen. Schemaänderungen nachvollziehbar dokumentieren. | Der Neustarttest deckt nur den geordneten Betrieb ab. Entscheidungen zu Konflikten hängen von der gewünschten Nutzung ab. |
| Mittel | Lokale und bereitgestellte Konfiguration reproduzierbar dokumentieren; automatisierte Build-/Testprüfung erwägen. UI-Labels und Tastaturabläufe prüfen. | Reduziert Einrichtungsfehler und schließt erkennbare Lücken bei Bedienung und Verifikation. |
| Niedrig | Unbenutzten Mapper-Pfad und wiederkehrenden HTTP-Code bei konkretem Pflegebedarf bereinigen. Frontend-README und Backend-Beispiele synchronisieren. | Der aktuelle Umfang rechtfertigt keine größere Umstrukturierung. |

**Offene Fragen für die Anforderungsanalyse**

- Wer nutzt die Anwendung, auf welchen Geräten, und bleibt sie lokal oder wird sie gemeinsam genutzt?
- Welche Informationen machen eine Aufgabe fachlich vollständig? Welche Beschreibungsgrenzen und Statusübergänge sind sinnvoll?
- Soll Löschen endgültig sein? Welche Wiederherstellbarkeit und Aufbewahrung werden erwartet?
- Was sollen Erstellungs- und Änderungszeit fachlich bedeuten, gerade bei unterschiedlichen Zeitzonen und unveränderten Speichervorgängen?
- Wie soll das System reagieren, wenn zwei Clients dieselbe Aufgabe bearbeiten? Welche Aufgabenmenge und Zugriffslast sind realistisch?
- Welche Fehlerdetails und Stabilitätszusagen benötigen spätere HTTP-Clients? Welche Regeln gelten für API-Änderungen?
- Welche Anforderungen bestehen an Offline-Verhalten, Barrierefreiheit, Sprache, Backups und maximale Ausfallzeit?
