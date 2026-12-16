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

    AlbumRepository <-- Album
    ArtistRepository <-- Artist
    PlaylistRepository <-- Playlist
    RoomRepository <-- Room 
    SpotifyConnectionRepository <-- SpotifyConnection
    TrackQueueRepository <-- TrackQueue
    TrackRepository <-- Track
    UserRepository <-- User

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

> TODO: DIAGRAMA ARQUITECTURA DEL CLIENTE

Finally, the internal structure of the database is presented, showing the application's persistent entities along with their attributes and relationships.

> TODO: MODELO DE DOMINIO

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