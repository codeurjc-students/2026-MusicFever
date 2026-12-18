# 🏗️ Architecture
The application follows a __client-server architecture__, where the client (frontend) communicates with the server (backend) through a _REST API_.

```mermaid
flowchart LR
    U[User]
    F[Client<br/>Frontend]
    B[Server<br/>Backend]
    DB[(Database<br/>PostgreSQL)]

    U -->|localhost:4200| F

    F -->|REST API Request| B
    B -->|REST API Response| F

    B -->|JDBC| DB
    DB -->|SQL Response| B
```

## ⚙️ Backend Architecture
The backend is built using a __layered monolithic architecture__, following the communication flow shown below:

```mermaid
flowchart LR
    C[REST Controller]
    S[Service Layer]
    R[Repository Layer]
    DB[(Database)]

    C -->|Request| S
    S -->|Response| C

    S -->|Data Access| R
    R -->|Data Result| S

    R -->|JPA / JDBC| DB
    DB -->|SQL Result| R
```

Focusing on Music Fever, the following diagram illustrates the actual classes of the application's backend (all controllers, services, and repositories) and the relationships between them that enable the application to function.

```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class AuthController
        class AlbumController
        class ArtistController
        class UserController
        class PlaylistController
        class QueueController
        class RoomController
        class SearchController
        class SpotifyController
        class FaqController
        class InboxController
        class AdminController
    }

    namespace Services {
        class ApiService
        class AppTokenService
        class iTunesService
        class SpotifyPlaybackService
        class SpotifyService
        class UserTokenService
        class MusicService
        class AlbumService
        class ArtistService
        class TrackService
        class UserService
        class PlaylistService
        class QueueService
        class RoomService
        class SearchService
        class UserLoginService
        class FaqService
        class InboxService
        class AdminService
    }

    namespace Repositories {
        class ArtistRepository
        class AlbumRepository
        class RoomRepository
        class SpotifyConnectionRepository
        class TrackQueueRepository
        class TrackRepository
        class UserRepository
        class PlaylistRepository
        class FaqRepository
        class InboxRepository
    }

    namespace Models {
        class Artist
        class Album
        class Track
        class User
        class Playlist
        class Room 
        class RoomUser
        class RoomTrack
        class SpotifyConnection
        class RoomQueue
        class TrackQueue
        class FAQ
        class InboxMessage
    }

    namespace External APIs {
        class Spotify
        class iTunes
    }

    AlbumController --> AlbumService
    ArtistController --> ArtistService
    AuthController --> UserLoginService
    AuthController --> UserService
    PlaylistController --> UserService
    PlaylistController --> PlaylistService
    QueueController --> QueueService
    QueueController --> UserService
    RoomController --> RoomService
    SearchController --> SearchService
    SpotifyController --> UserTokenService
    SpotifyController --> UserService
    SpotifyController --> SpotifyPlaybackService
    UserController --> RoomService
    UserController --> UserService
    AdminController --> AdminService
    FaqController --> FaqService
    InboxController --> InboxService

    ApiService --> SpotifyService
    ApiService --> iTunesService
    AppTokenService --> Spotify
    iTunesService --> iTunes
    SpotifyPlaybackService --> UserTokenService
    SpotifyPlaybackService --> Spotify
    SpotifyService --> Spotify
    UserTokenService --> UserRepository
    UserTokenService --> SpotifyConnectionRepository
    AlbumService --> AlbumRepository
    AlbumService --> MusicService
    AlbumService --> TrackService
    ArtistService --> ArtistRepository
    ArtistService --> MusicService
    ArtistService --> AlbumService
    ArtistService --> TrackService
    MusicService --> ApiService
    MusicService --> ArtistRepository
    MusicService --> AlbumRepository
    MusicService --> TrackRepository
    PlaylistService --> PlaylistRepository
    PlaylistService --> TrackService
    QueueService --> TrackService
    RoomService --> RoomRepository
    RoomService --> UserService
    RoomService --> PlaylistService
    RoomService --> TrackService
    SearchService --> ArtistService
    SearchService --> AlbumService
    SearchService --> TrackService
    SearchService --> ApiService
    TrackService --> TrackRepository
    TrackService --> MusicService
    UserService --> UserRepository
    UserService --> TrackQueueRepository
    FaqService --> FaqRepository
    FaqService --> UserService
    InboxService --> InboxRepository
    AdminService --> UserService
    AdminService --> RoomService
    AdminService --> TrackService
    AdminService --> InboxService

    AlbumRepository <-- Album
    ArtistRepository <-- Artist
    PlaylistRepository <-- Playlist
    RoomRepository <-- Room 
    SpotifyConnectionRepository <-- SpotifyConnection
    TrackQueueRepository <-- TrackQueue
    TrackRepository <-- Track
    UserRepository <-- User
    FaqRepository <-- FAQ
    InboxRepository <-- InboxMessage


    Artist *-- Album
    Album *-- Track
    Artist o-- Track : popularTracks

    User *-- SpotifyConnection
    User *-- Playlist
    User *-- TrackQueue

    Playlist o-- Track
    TrackQueue o-- Track

    Room --> User : host
    Room --> Playlist

    Room *-- RoomUser
    Room *-- RoomTrack
    Room *-- RoomQueue

    RoomUser --> User
    RoomTrack --> Track
    RoomTrack --> RoomUser

    RoomQueue o-- RoomTrack
```

Given the size and complexity of the original class diagram, it has been divided into smaller subdiagrams organized by application functionality. This approach improves readability and makes it easier to understand the relationships and dependencies between components while preserving the original architecture.

### Music Catalog & Search
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class AlbumController
        class ArtistController
        class SearchController
    }

    namespace Services {
        class AlbumService
        class ArtistService
        class TrackService
        class MusicService
        class SearchService
        class ApiService
    }

    namespace Repositories {
        class ArtistRepository
        class AlbumRepository
        class TrackRepository
    }

    namespace Models {
        class Artist
        class Album
        class Track
    }

    AlbumController --> AlbumService
    ArtistController --> ArtistService
    SearchController --> SearchService

    AlbumService --> AlbumRepository
    AlbumService --> MusicService
    AlbumService --> TrackService

    ArtistService --> ArtistRepository
    ArtistService --> MusicService
    ArtistService --> AlbumService
    ArtistService --> TrackService

    MusicService --> ApiService
    MusicService --> ArtistRepository
    MusicService --> AlbumRepository
    MusicService --> TrackRepository

    SearchService --> ArtistService
    SearchService --> AlbumService
    SearchService --> TrackService
    SearchService --> ApiService

    TrackService --> TrackRepository
    TrackService --> MusicService

    AlbumRepository <-- Album
    ArtistRepository <-- Artist
    TrackRepository <-- Track

    Artist *-- Album
    Album *-- Track
    Artist o-- Track : popularTracks
```

### External APIs & Spotify Integration
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class SpotifyController
    }

    namespace Services {
        class ApiService
        class AppTokenService
        class iTunesService
        class SpotifyPlaybackService
        class SpotifyService
        class UserTokenService
        class UserService
    }

    namespace Repositories {
        class UserRepository
        class SpotifyConnectionRepository
    }

    namespace Models {
        class User
        class SpotifyConnection
    }

    namespace External APIs {
        class Spotify
        class iTunes
    }

    SpotifyController --> UserTokenService
    SpotifyController --> UserService
    SpotifyController --> SpotifyPlaybackService

    ApiService --> SpotifyService
    ApiService --> iTunesService
    AppTokenService --> Spotify
    iTunesService --> iTunes

    SpotifyPlaybackService --> UserTokenService
    SpotifyPlaybackService --> Spotify
    SpotifyService --> Spotify

    UserTokenService --> UserRepository
    UserTokenService --> SpotifyConnectionRepository

    SpotifyConnectionRepository <-- SpotifyConnection

    User *-- SpotifyConnection
```

### Authentication & User Management
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class AuthController
        class UserController
    }

    namespace Services {
        class UserLoginService
        class UserService
        class RoomService
    }

    namespace Repositories {
        class UserRepository
    }

    namespace Models {
        class User
    }

    AuthController --> UserLoginService
    AuthController --> UserService
    UserController --> RoomService
    UserController --> UserService

    UserService --> UserRepository

    UserRepository <-- User
```

### Playlist & Playback Queue
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class PlaylistController
        class QueueController
    }

    namespace Services {
        class PlaylistService
        class QueueService
        class UserService
        class TrackService
    }

    namespace Repositories {
        class PlaylistRepository
        class TrackQueueRepository
    }

    namespace Models {
        class User
        class Playlist
        class TrackQueue
        class Track
    }

    PlaylistController --> UserService
    PlaylistController --> PlaylistService
    QueueController --> QueueService
    QueueController --> UserService

    PlaylistService --> PlaylistRepository
    PlaylistService --> TrackService
    QueueService --> TrackService
    UserService --> TrackQueueRepository

    PlaylistRepository <-- Playlist
    TrackQueueRepository <-- TrackQueue

    User *-- Playlist
    User *-- TrackQueue

    Playlist o-- Track
    TrackQueue o-- Track
```

### Rooms & Collaborative Playback
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class RoomController
    }

    namespace Services {
        class RoomService
        class UserService
        class PlaylistService
        class TrackService
    }

    namespace Repositories {
        class RoomRepository
    }

    namespace Models {
        class Room
        class User
        class Playlist
        class Track
        class RoomUser
        class RoomTrack
        class RoomQueue
    }

    RoomController --> RoomService

    RoomService --> RoomRepository
    RoomService --> UserService
    RoomService --> PlaylistService
    RoomService --> TrackService

    RoomRepository <-- Room

    Room --> User : host
    Room --> Playlist

    Room *-- RoomUser
    Room *-- RoomTrack
    Room *-- RoomQueue

    RoomUser --> User
    RoomTrack --> Track
    RoomTrack --> RoomUser

    RoomQueue o-- RoomTrack
```

### User Support & Communication
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class FaqController
        class InboxController
    }

    namespace Services {
        class UserService
        class FaqService
        class InboxService
    }

    namespace Repositories {
        class FaqRepository
        class InboxRepository
    }

    namespace Models {
        class FAQ
        class InboxMessage
    }

    FaqController --> FaqService
    InboxController --> InboxService

    FaqService --> FaqRepository
    FaqService --> UserService
    InboxService --> InboxRepository

    FaqRepository <-- FAQ
    InboxRepository <-- InboxMessage
```

### Administration & Moderation
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Controllers {
        class AdminController
    }

    namespace Services {
        class UserService
        class TrackService
        class RoomService
        class InboxService
        class AdminService
    }

    AdminController --> AdminService

    AdminService --> UserService
    AdminService --> RoomService
    AdminService --> TrackService
    AdminService --> InboxService
```

## 🖥️ Frontend Architecture
The frontend also follows a __monolithic architecture__, using services to communicate with the backend API.

```mermaid
flowchart LR
    C[Components / Pages]
    S[Angular Services]
    H[HttpClient]
    API[Backend REST API]

    C -->|User actions| S
    S -->|Data| C

    S -->|HTTP Request| H
    H -->|HTTP Response| S

    H -->|REST| API
    API -->|JSON Response| H
```

As can be seen, this monolithic architecture is internally organized using a layered architecture. The following diagram illustrates the actual components of the application's frontend and their interconnections.

```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class Login
        class Register
        class ErrorPage
        class FaqPage
        class HomePage
        class InfoPage
        class PrivacyPage
        class TermsPage
        class PlayerPage
        class PlaylistPage
        class ProfilePage
        class SearchPage
        class ArtistPage
        class AlbumPage
        class RoomLobbyPage
        class RoomPage
        class AdminPortalPage
    }

    namespace Components {
        class EmailInput
        class PasswordInput
        class UsernameInput
        class AlbumCard
        class ArtistCard
        class ParticipantCard
        class RoomCard
        class PlaylistCard
        class RoomCard
        class TrackCard
        class MenuItem
        class MiniPlayer
        class PlayerComponent
        class PlaylistSelector
        class RestrictedAccess
        class RoomOverview
        class SearchBar
        class SearchComponent
        class SpotifyWarningDialog
        class ProfileInformation
        class UserCard
        class InboxCard
        class TrackModeration
        class InboxDialog
        class ContactDialog
        class FaqCard
    }

    namespace Layout {
        class MainLayout
        class Footer
        class SideHeader
        class TopHeader
    }

    namespace Services {
        class AlbumService
        class ArtistService
        class PlayerStateService
        class PlaylistService
        class QueueService
        class RoomPlayerStateService
        class RoomService
        class SearchService
        class SpotifyPlaybackService
        class SpotifyService
        class TrackService
        class UserService
        class AuthService
        class ContactService
        class AdminService
        class FaqService
    }

    EmailInput --> Login
    PasswordInput --> Login
    UsernameInput --> Login
    Login --> AuthService

    EmailInput --> Register
    PasswordInput --> Register
    UsernameInput --> Register
    Register --> AuthService

    PlaylistCard --> PlayerStateService

    TrackCard --> QueueService
    TrackCard --> PlayerStateService
    TrackCard --> PlaylistService
    TrackCard --> AuthService
    TrackCard --> SearchService

    InboxDialog --> InboxCard

    ContactDialog --> ContactService

    InboxDialog --> AdminService

    MiniPlayer --> PlayerStateService

    PlayerComponent --> PlayerStateService
    PlayerComponent --> RoomPlayerStateService
    PlayerComponent --> SpotifyPlaybackService

    PlaylistSelector --> PlaylistService
    PlaylistCard --> PlaylistSelector

    ProfileInformation --> UserService
    ProfileInformation --> AuthService
    ProfileInformation --> SpotifyPlaybackService

    TrackCard --> TrackModeration
    SearchBar --> TrackModeration
    TrackModeration --> AdminService

    RoomOverview --> RoomService
    TrackCard --> RoomOverview
    ParticipantCard --> RoomOverview

    SearchBar --> SearchService

    SearchComponent --> ArtistService
    SearchComponent --> AlbumService
    SearchComponent --> SearchService
    SearchBar --> SearchComponent
    ArtistCard --> SearchComponent
    AlbumCard --> SearchComponent
    TrackCard --> SearchComponent

    Footer --> MainLayout
    SideHeader --> MainLayout
    TopHeader --> MainLayout

    MenuItem --> SideHeader
    SideHeader --> AuthService
    SideHeader --> SearchService
    ContactDialog --> SideHeader

    MiniPlayer --> TopHeader
    SearchBar --> TopHeader
    TopHeader --> AuthService

    HomePage --> AuthService

    ContactDialog --> InfoPage

    ProfileInformation --> AdminPortalPage
    InboxCard --> AdminPortalPage
    UserCard --> AdminPortalPage
    TrackModeration --> AdminPortalPage
    AdminPortalPage --> UserService
    AdminPortalPage --> AdminService

    ContactDialog --> FaqPage
    FaqCard --> FaqPage
    FaqPage --> AuthService
    FaqPage --> FaqService

    PlayerPage --> PlayerStateService
    TrackCard --> PlayerPage
    PlayerPage --> AuthService
    PlayerComponent --> PlayerPage
    PlaylistSelector --> PlayerPage
    RestrictedAccess --> PlayerPage

    PlaylistPage --> PlaylistService
    TrackCard --> PlaylistPage
    SearchComponent --> PlaylistPage
    PlaylistPage --> AuthService
    RestrictedAccess --> PlaylistPage

    ProfilePage --> UserService
    ProfilePage --> AuthService
    ProfilePage --> SpotifyService
    ProfilePage --> SpotifyPlaybackService
    RoomCard --> ProfilePage
    RoomOverview --> ProfilePage
    ProfileInformation --> ProfilePage

    RoomLobbyPage --> AuthService
    RoomLobbyPage --> RoomService
    RoomLobbyPage --> SpotifyService
    RestrictedAccess --> RoomLobbyPage
    PlaylistSelector --> RoomLobbyPage
    SpotifyWarningDialog --> RoomLobbyPage

    RoomPage --> RoomService
    PlayerComponent --> RoomPage
    SearchComponent --> RoomPage
    TrackCard --> RoomPage
    RoomPage --> SpotifyPlaybackService
    RoomPage --> RoomPlayerStateService

    SearchPage --> SearchService
    ArtistCard --> SearchPage
    AlbumCard --> SearchPage
    TrackCard --> SearchPage

    TrackCard --> AlbumPage
    AlbumPage --> AlbumService

    ArtistPage --> ArtistService
    AlbumCard --> ArtistPage
    TrackCard --> ArtistPage
```

As with the server-side class diagram, the client-side class diagram is extensive and complex. Therefore, it has been divided into smaller subdiagrams organized by application views and functionalities to improve readability and facilitate understanding.

### 1. Authentication & Registration
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class Login
        class Register
    }

    namespace Components {
        class EmailInput
        class PasswordInput
        class UsernameInput
    }

    namespace Services {
        class AuthService
    }

    EmailInput --> Login
    PasswordInput --> Login
    UsernameInput --> Login
    Login --> AuthService

    EmailInput --> Register
    PasswordInput --> Register
    UsernameInput --> Register
    Register --> AuthService
```

### 2. Public Pages
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class ErrorPage
        class FaqPage
        class HomePage
        class InfoPage
        class PrivacyPage
        class TermsPage
    }

    namespace Components {
        class ContactDialog
        class FaqCard
    }

    namespace Services {
        class AuthService
        class ContactService
        class FaqService
    }

    HomePage --> AuthService

    ContactDialog --> ContactService
    ContactDialog --> InfoPage

    ContactDialog --> FaqPage
    FaqCard --> FaqPage
    FaqPage --> AuthService
    FaqPage --> FaqService
```

### 3. Application Layout
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Components {
        class MenuItem
        class MiniPlayer
        class SearchBar
        class ContactDialog
    }

    namespace Layout {
        class MainLayout
        class Footer
        class SideHeader
        class TopHeader
    }

    namespace Services {
        class AuthService
        class SearchService
    }

    Footer --> MainLayout
    SideHeader --> MainLayout
    TopHeader --> MainLayout

    MenuItem --> SideHeader
    SideHeader --> AuthService
    SideHeader --> SearchService
    ContactDialog --> SideHeader

    MiniPlayer --> TopHeader
    SearchBar --> TopHeader
    TopHeader --> AuthService
```

### 4. Playback Components
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Components {
        class PlaylistCard
        class TrackCard
        class MiniPlayer
        class PlayerComponent
        class PlaylistSelector
    }

    namespace Services {
        class PlayerStateService
        class PlaylistService
        class QueueService
        class RoomPlayerStateService
        class SearchService
        class SpotifyPlaybackService
        class TrackService
        class AuthService
    }

    PlaylistCard --> PlayerStateService

    TrackCard --> QueueService
    TrackCard --> PlayerStateService
    TrackCard --> PlaylistService
    TrackCard --> AuthService
    TrackCard --> SearchService

    MiniPlayer --> PlayerStateService

    PlayerComponent --> PlayerStateService
    PlayerComponent --> RoomPlayerStateService
    PlayerComponent --> SpotifyPlaybackService

    PlaylistSelector --> PlaylistService
    PlaylistCard --> PlaylistSelector
```

### 5. Music Catalogue & Search
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class SearchPage
        class ArtistPage
        class AlbumPage
    }

    namespace Components {
        class AlbumCard
        class ArtistCard
        class TrackCard
        class SearchBar
        class SearchComponent
    }

    namespace Services {
        class AlbumService
        class ArtistService
        class SearchService
    }

    SearchBar --> SearchService

    SearchComponent --> ArtistService
    SearchComponent --> AlbumService
    SearchComponent --> SearchService
    SearchBar --> SearchComponent
    ArtistCard --> SearchComponent
    AlbumCard --> SearchComponent
    TrackCard --> SearchComponent

    SearchPage --> SearchService
    ArtistCard --> SearchPage
    AlbumCard --> SearchPage
    TrackCard --> SearchPage

    TrackCard --> AlbumPage
    AlbumPage --> AlbumService

    ArtistPage --> ArtistService
    AlbumCard --> ArtistPage
    TrackCard --> ArtistPage
```

### 6. Player & Playlist Management
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class PlayerPage
        class PlaylistPage
    }

    namespace Components {
        class TrackCard
        class PlayerComponent
        class PlaylistSelector
        class RestrictedAccess
        class SearchComponent
    }

    namespace Services {
        class PlayerStateService
        class PlaylistService
        class AuthService
    }

    PlayerPage --> PlayerStateService
    TrackCard --> PlayerPage
    PlayerPage --> AuthService
    PlayerComponent --> PlayerPage
    PlaylistSelector --> PlayerPage
    RestrictedAccess --> PlayerPage

    PlaylistPage --> PlaylistService
    TrackCard --> PlaylistPage
    SearchComponent --> PlaylistPage
    PlaylistPage --> AuthService
    RestrictedAccess --> PlaylistPage
```

### 7. User Profile
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class ProfilePage
    }

    namespace Components {
        class RoomCard
        class RoomOverview
        class ProfileInformation
    }

    namespace Services {
        class UserService
        class AuthService
        class SpotifyService
        class SpotifyPlaybackService
    }

    ProfileInformation --> UserService
    ProfileInformation --> AuthService
    ProfileInformation --> SpotifyPlaybackService

    ProfilePage --> UserService
    ProfilePage --> AuthService
    ProfilePage --> SpotifyService
    ProfilePage --> SpotifyPlaybackService
    RoomCard --> ProfilePage
    RoomOverview --> ProfilePage
    ProfileInformation --> ProfilePage
```

### 8. Rooms & Collaborative Playback
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class RoomLobbyPage
        class RoomPage
    }

    namespace Components {
        class ParticipantCard
        class TrackCard
        class PlayerComponent
        class PlaylistSelector
        class RestrictedAccess
        class RoomOverview
        class SearchComponent
        class SpotifyWarningDialog
    }

    namespace Services {
        class RoomPlayerStateService
        class RoomService
        class SpotifyPlaybackService
        class SpotifyService
        class AuthService
    }

    RoomOverview --> RoomService
    TrackCard --> RoomOverview
    ParticipantCard --> RoomOverview

    RoomLobbyPage --> AuthService
    RoomLobbyPage --> RoomService
    RoomLobbyPage --> SpotifyService
    RestrictedAccess --> RoomLobbyPage
    PlaylistSelector --> RoomLobbyPage
    SpotifyWarningDialog --> RoomLobbyPage

    RoomPage --> RoomService
    PlayerComponent --> RoomPage
    SearchComponent --> RoomPage
    TrackCard --> RoomPage
    RoomPage --> SpotifyPlaybackService
    RoomPage --> RoomPlayerStateService
```

### 9. Administration & Moderation
```mermaid
---
config:
  class:
    hideEmptyMembersBox: true
---
classDiagram
    namespace Pages {
        class AdminPortalPage
    }

    namespace Components {
        class ProfileInformation
        class UserCard
        class InboxCard
        class InboxDialog
        class TrackModeration
        class TrackCard
        class SearchBar
    }

    namespace Services {
        class AdminService
        class UserService
    }

    InboxDialog --> InboxCard
    InboxDialog --> AdminService

    TrackCard --> TrackModeration
    SearchBar --> TrackModeration
    TrackModeration --> AdminService

    ProfileInformation --> AdminPortalPage
    InboxCard --> AdminPortalPage
    UserCard --> AdminPortalPage
    TrackModeration --> AdminPortalPage
    AdminPortalPage --> UserService
    AdminPortalPage --> AdminService
```

## 🗃️ Domain Model
The following diagram illustrates the application's domain model, representing its persistent entities, their attributes, and the relationships between them.

```mermaid
erDiagram
    USER {
        long id PK
        string username UK
        string password
        enum status
        string email UK
        text profile_picture
        string[] roles
        date account_created_at
        enum music_provider
    }

    ARTIST {
        long id PK
        string spotify_id UK
        string spotify_href
        string name
        long listeners
        string small_image
        string big_image
        boolean loaded
        string[] genres
    }

    ALBUM {
        long id PK
        string iTunes_id UK
        string spotify_id UK
        string spotify_href
        string name
        string genre
        date release_date
        boolean explicit
        string type
        integer total_tracks
        boolean loaded
    }

    TRACK {
        long id PK
        string iTunes_id UK
        string spotify_id UK
        string spotify_href
        string name
        string genre
        integer number
        integer duration
        boolean explicit
        integer disc_number
        integer total_disc_count
        enum status
    }

    PLAYLIST {
        long id PK
        string name
        string description
        date created_at 
        integer size
        string image 
    }

    TRACK_QUEUE {
        long id PK
        long[] queue 
        integer current_index
    }

    SPOTIFY_CONNECTION {
        long id PK
        string spotify_account_id
        string encrypted_refresh_token
        date connected_at
    }

    ROOM {
        long id PK
        string code 
        enum state
        date created_at
        date closed_at
    }

    ROOM_QUEUE {
        long id PK
        Map fairQueueOwnerCount "String, Integer"
    }

    ROOM_USER {
        long id PK
        string username
        enum type
        enum role
        datetime joined_at
        datetime left_at
        boolean connected
    }

    ROOM_TRACK {
        long id PK
        enum state
        datetime added_at
        datetime played_at
    }

    FAQ {
        long id PK
        string question
        string answer
        boolean visible
    }

    INBOX_MESSAGE {
        long id PK
        string email
        string username
        enum category
        string message 
        date created_at
        boolean read
    }

    USER ||--|| TRACK_QUEUE: has
    USER ||--o| ROOM: in
    USER ||--o{ PLAYLIST : owns
    USER ||--o| SPOTIFY_CONNECTION: has

    ARTIST }o--o{ ALBUM: releases
    ARTIST }o--o{ TRACK: features

    ALBUM ||--o{ TRACK: contains

    PLAYLIST }o--o{ TRACK: contains

    ROOM ||--|| ROOM_QUEUE: has
    ROOM }o--|| USER: hosted_by
    ROOM ||--o{ ROOM_USER: has_participants
    ROOM }o--|| PLAYLIST: uses_as_default

    ROOM_QUEUE |o--o{ ROOM_TRACK: stores_playback_history
    ROOM_QUEUE }o--o{ TRACK: contains_default_tracks

    ROOM_USER }o--o| USER: represents
    ROOM_USER }o--|| ROOM: belongs_to

    ROOM_TRACK }o--o| ROOM_USER: requested_by
    ROOM_TRACK }o--|| TRACK: references
    ROOM_TRACK }o--o| ROOM: belongs_to

    TRACK_QUEUE }o..o{ TRACK : references
```

## 🚀 Deployment
| Component | Port |
| --- | --- |
| Backend | 8443 |
| Frontend | 4200 |
| Database | 5432 |

## 🔗 Communication Protocols
The frontend and backend communicate through a __REST API__ over _HTTP_, exchanging data in _JSON_ format.

The backend communicates with the __PostgreSQL__ database through _JDBC_, using the configured persistence layer.

## 🌐 API REST
The backend exposes a `REST API` as communication method with the frontend. This API have been decoumented using `OPEN API (Swagger)` and the documenation can be accessible through this [link](https://raw.githack.com/codeurjc-students/2026-MusicFever/refs/heads/main/docs/api/index.html).

> TODO: update URL

[<-- Back to Development Guide](/docs/development_guide.md)