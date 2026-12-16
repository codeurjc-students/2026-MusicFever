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

> TODO: DIAGRAMA ARQUITECTURA DEL SERVIDOR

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

### 🚀 Deployment
| Component | Port |
| --- | --- |
| Backend | 8443 |
| Frontend | 4200 |
| Database | 5432 |

### 🔗 Communication Protocols
The frontend and backend communicate through a __REST API__ over _HTTP_, exchanging data in _JSON_ format.

The backend communicates with the __PostgreSQL__ database through _JDBC_, using the configured persistence layer.

### 🌐 API REST
The backend exposes a `REST API` as communication method with the frontend. This API have been decoumented using `OPEN API (Swagger)` and the documenation can be accessible through this [link](https://raw.githack.com/codeurjc-students/2026-MusicFever/refs/heads/main/docs/api/index.html).

> TODO: update URL

[<-- Back to Development Guide](/docs/development_guide.md)