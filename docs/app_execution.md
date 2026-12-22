# 📖 Installation, Execution and Development Guide

## 🐳 Docker Execution
Music Fever can be executed directly from DockerHub using the published Docker Compose OCI artifact, without cloning the source code repository.

### 📦 Requirements
- **Windows:** [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/)
- **macOS:** [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/)
- **Linux:** [Docker Engine](https://docs.docker.com/engine/install/) and [Docker Compose](https://docs.docker.com/compose/install/linux/)

The installed Docker Compose version must support OCI artifacts.

### ⚙️ Configuration

Create a `.env` file containing the following environment variables:

```dotenv
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_TOKEN_ENCRYPTION_KEY=
LASTFM_API_KEY=
```

Spotify and Last.fm API credentials must be obtained from their respective developer platforms.

Generate the Spotify token encryption key using:

```bash
openssl rand -base64 32
```

This key must remain unchanged between deployments to ensure that previously stored Spotify tokens can still be decrypted.

The remaining environment variables have default values and can optionally be overridden in the `.env` file.

| Variable | Default value |
| --- | --- |
| `POSTGRES_DB` | `musicfever` |
| `POSTGRES_USER` | `musicfever` |
| `POSTGRES_PASSWORD` | `musicfever-db` |
| `SSL_KEYSTORE_PASSWORD` | `musicfever-keystore` |
| `SSL_KEY_PASSWORD` | `musicfever-key` |
| `SPOTIFY_REDIRECT_URI` | `https://127.0.0.1:443/api/v1/spotify/callback` |
| `MUSICFEVER_SEED_DEMO` | `false` |
| `MUSICFEVER_SEED_FAQS` | `true` |
| `DEMO_USER_PASSWORD` | `demo-user-password` |
| `DEMO_ADMIN_PASSWORD` | `demo-admin-password` |
| `DB_DDL_AUTO` | `update` |
| `DB_SESSION_SCHEMA` | `always` |

Default passwords are intended for local execution only. Do not use them in public deployments.

### ▶️ Run the Application

#### Latest Version

To run the latest released version using the OCI artifact published on DockerHub:

```bash
docker compose --env-file .env -f oci://docker.io/armiiin13/musicfever-compose:latest up -d --pull always
```

#### Specific Version

To run a specific version, replace the `latest` tag with the desired version:

```bash
docker compose --env-file .env -f oci://docker.io/armiiin13/musicfever-compose:0.1 up -d
```

#### Execution with Sample Data

Add the following variables to the `.env` file before running the application:

```dotenv
MUSICFEVER_SEED_DEMO=true
MUSICFEVER_SEED_FAQS=true
DB_DDL_AUTO=update
DB_SESSION_SCHEMA=always
```

The application initializes the database with the following sample data when applicable:

- Two registered users, including an administrator.
- Seven frequently asked questions.
- Three inbox messages with different statuses: NEW, IN_PROGRESS and RESOLVED.

The default demo credentials are:

| Username | Password | Role |
| --- | --- | --- |
| armiiin | demo-user-password | User |
| fonssi | demo-admin-password | Administrator |

#### Execution without Database Initialization

To run the application without initializing sample data or modifying the existing database schema at startup, configure the following variables:

```dotenv
MUSICFEVER_SEED_DEMO=false
MUSICFEVER_SEED_FAQS=false
DB_DDL_AUTO=validate
DB_SESSION_SCHEMA=never
```

This configuration requires an existing database with a compatible schema.

#### Access the Application

The web application is available at:

- https://localhost/
- https://127.0.0.1/

Use the second URL when connecting a Spotify account, as it matches the configured OAuth redirect address.

The application uses a self-signed HTTPS certificate for local execution, so the browser may display a certificate warning.

#### Stop the Application

```bash
docker compose --env-file .env -f oci://docker.io/armiiin13/musicfever-compose:latest down
```

Database data is preserved through a persistent Docker volume.

## 💻 Local Execution
The following steps describe how to run the application locally from the source code available in the repository.

### 📦 Requirements
Before running the application locally, make sure the following tools are installed:

| Tool | Version | Purpose |
|---|---:|---|
| Java | 21 | Required to run the Spring Boot backend. |
| Maven | 3.9+ | Used to manage backend dependencies, run the application, and execute backend tests. |
| Node.js | 22+ | Required to run the Angular frontend. |
| npm | 12.0.1 | Used to install and manage frontend dependencies. |
| Angular CLI | 22.0.8 | Used to run and manage the Angular application. |
| PostgreSQL | 16+ | Relational database used by the application during local development. |
| Docker Desktop | Latest stable | Required to execute backend integration and E2E tests, since PostgreSQL test databases are created dynamically using Testcontainers. |

### 📥 Clone the Repository
Clone the repository to your local machine:
```bash
git clone https://github.com/codeurjc-students/2026-MusicFever.git
```

Then, move into the project directory:
```bash
cd 2026-MusicFever
```

### ⚙️ Execution Environments
#### Spring Profiles
The backend uses different Spring profiles depending on the execution context. Each profile isolates the corresponding database configuration and prevents development and test data from interfering with each other.

| Profile | Database | Purpose |
|---|---|---|
| `dev` | PostgreSQL | Local development and manual execution of the backend. |
| `unit` | H2 in-memory database | Unit testing. |
| `test` | PostgreSQL through Testcontainers | Backend integration and E2E tests. |
| `system` | PostgreSQL | System tests executed with Selenium against a running backend and frontend. |

The corresponding configuration files are located in:

```text
src/main/resources/
├── application.properties
├── application-dev.properties
├── application-unit.properties
├── application-test.properties
└── application-system.properties
```

The default _application.properties_ file contains only configuration shared between environments. The active profile must therefore be selected explicitly when the application is started.

For local development, PostgreSQL must be running and the development database must exist before starting the backend: _musicfever_dev_

#### Environment Variables
Create a `.env` file inside the `backend/music-fever` directory with the following environment variables:

```dotenv
# HTTPS configuration
SSL_KEYSTORE_PASSWORD=my_password
SSL_KEY_PASSWORD=my_password

# Spotify API configuration
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REDIRECT_URI=https://127.0.0.1:443/api/v1/spotify/callback
SPOTIFY_TOKEN_ENCRYPTION_KEY=

# Demo user credentials
DEMO_USER_PASSWORD=demo-user-password
DEMO_ADMIN_PASSWORD=demo-admin-password
```

Spotify API credentials must be obtained from the Spotify Developer Dashboard. The redirect URI must also be registered in the Spotify application configuration.

The Spotify token encryption key can be generated using the following command:

```bash
openssl rand -base64 32
```

This key must contain 32 random bytes encoded in Base64 and must remain unchanged to allow the decryption of previously stored Spotify tokens.

The `.env` file contains sensitive information and must never be committed to the repository.

#### Database Configuration

Local development requires a running PostgreSQL instance and a database named `musicfever_dev`.

Create the database using the following SQL statement:

```sql
CREATE DATABASE musicfever_dev;
```

The database connection is configured in `application-dev.properties`. Ensure that the datasource username and password match your local PostgreSQL configuration.

The `DatabaseInitializer` component manages sample data initialization. The sample dataset includes:

- Two registered users, including an administrator.
- Seven frequently asked questions.
- Three inbox messages with different statuses: NEW, IN_PROGRESS and RESOLVED.

| Username | Password | Role |
| --- | --- | --- |
| `armiiin` | `DEMO_USER_PASSWORD` | User |
| `fonssi` | `DEMO_ADMIN_PASSWORD` | Administrator |

Demo user passwords must be configured in the local `.env` file.

The `run-dev.sh` script provides three database initialization modes:

| Argument | Schema initialization or update | Sample data initialization |
| --- | --- | --- |
| `--seed` | Yes | Yes |
| `--init-schema` | Yes | No |
| `--no-seed` | No | No |

All commands must be executed from the `backend/music-fever` directory.

**Execution with sample data (default):**

```bash
./run-dev.sh --seed
```

**Execution with schema initialization but without sample data:**

```bash
./run-dev.sh --init-schema
```

This mode allows the application to start with an empty database without inserting sample records.

**Execution without database initialization:**

```bash
./run-dev.sh --no-seed
```

This mode validates the existing database schema without modifying it or inserting sample data. It requires a previously initialized database with a compatible schema.

Existing data is preserved between executions in all three modes.

#### HTTPS Configuration
The backend is served through HTTPS and requires a local Java keystore.

Navigate to the backend directory:
```bash
cd ./backend/music-fever
```

Then, generate the development keystore:
```bash
keytool -genkeypair \
  -alias selfsigned \
  -keyalg RSA \
  -keysize 2048 \
  -storetype JKS \
  -keystore keystore.jks \
  -storepass my_password \
  -keypass my_password \
  -validity 360 \
  -dname "CN=localhost, OU=MusicFever, O=MusicFever, L=Madrid, ST=Madrid, C=ES" \
  -ext "SAN=dns:localhost,ip:127.0.0.1"
```
The `keystore.jks` file contains private key material and must not be committed to the repository.

Create a local `.env` file inside the backend directory containing the SSL passwords:
```env
SSL_KEYSTORE_PASSWORD=my_password
SSL_KEY_PASSWORD=my_password
```

Both _.env_ and _keystore.jks_ must remain excluded from Git.

### ⚡ Run the Application
First, make sure the local PostgreSQL server is running and the `musicfever_dev` database is available.

Navigate to the backend directory:
```bash
cd ./backend/music-fever
```

Start the Spring Boot application using:
```bash
./run-dev.sh
```

The startup script loads the variables from `.env` and runs the application using the __dev__ profile:
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

The `dev` profile connects the application to the local PostgreSQL development database.

Once started, the backend will be available locally at: [https://localhost:8443](https://localhost:8443)

The development certificate is self-signed, so the browser may display a security warning the first time the backend is accessed. The certificate must be accepted locally before accessing the application through the browser.

To run the frontend, open a new terminal and navigate to the frontend directory:
```bash
cd ./frontend
```

Install the dependencies:
```bash
npm install
```

Then, start the Angular development server:
```bash
ng serve
```

The web application will then be available locally at: [http://localhost:4200](http://localhost:4200)

## 🌐 Interacting with the REST API
The REST API can be tested using the **REST Client** extension for Visual Studio Code.

To use this tool, the extension must first be installed in the IDE. Once installed, API requests can be defined in a `.http` file inside the project. This file contains the HTTP requests that will be sent to the server, including the required method (`GET`, `POST`, `PUT`, `DELETE`, etc.), endpoint, headers, and request body when necessary. Each request can be executed directly from Visual Studio Code by clicking the __Send Request__ option provided by the extension. The response returned by the backend is displayed inside the IDE, allowing the API endpoints to be tested without using an external application.

An example file containing sample requests for some of the available REST API operations can be found in the following link: [REST API examples](../backend/music-fever/src/request/trackRequests.http)

> [!Note]
> Other tools such as __Postman__ can also be used to interact with the REST API. In that case, the required configurations (base URL, headers, authentication, request body, etc.) must be adapted according to the selected tool.

## 🧪 Test Execution
The project includes automated tests for both the backend and frontend applications.

### Backend Tests
Backend tests are implemented using Spring Boot Test, JUnit, Mockito, REST Assured, H2, PostgreSQL, and Testcontainers.

The backend test suite contains different types of tests:

| Test type | Spring profile | Database |
|---|---|---|
| Unit | `unit` | H2 in-memory database |
| Integration | `test` | PostgreSQL Testcontainer |
| E2E | `test` | PostgreSQL Testcontainer |
| System | `system` | PostgreSQL with externally running backend and frontend |

To execute the standard backend test suite, navigate to the backend directory:

```bash
cd ./backend/music-fever
```

Before running the tests, make sure __Docker Desktop__ is running.

Integration and E2E tests use __Testcontainers__, which automatically creates temporary PostgreSQL containers for the duration of the tests. These databases are isolated from the local development database and are automatically removed after the tests finish.

Then, run:
```bash
mvn test
```
This command executes:
- unit tests using H2;
- integration tests using PostgreSQL through Testcontainers;
- backend E2E tests using PostgreSQL through Testcontainers.

System tests are excluded from the standard mvn test execution because they require both the backend and frontend applications to be running.

>[!IMPORTANT]
> Docker must be available before executing `mvn test`. Otherwise, integration and E2E tests cannot create their PostgreSQL containers and will fail.

If only unit tests need to be executed, Docker is not required. They can be run independently with:

```bash
mvn test -Dsurefire.includes="**/unit/**/*.java"
```

#### System Tests
System tests use Selenium to interact with the complete application through the browser.

Unlike integration and backend E2E tests, system tests do not start the application themselves. They require:
1. a __PostgreSQL__ database configured for the system profile;
2. the backend running on port `8443`;
3. the frontend running on port `4200`.

Make sure the local `keystore.jks` and the required _SSL_ environment variables are available.

Start the backend using the system profile:
```bash
./run-system.sh
```

The startup script loads the variables from `.env` and runs the application using the __system__ profile:
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=system
```

Start the frontend in another terminal:
```bash
ng serve
```

Then execute the system tests with:
```bash
mvn test -Dgroups=system -Dtest.excludedGroups=
```

The `system` tests are tagged separately so that they are not executed as part of the normal backend test suite.

### Backend Test Coverage
Code coverage reports are generated using **JaCoCo**. 

Before running the complete backend verification process, make sure Docker Desktop is running because integration and E2E tests use PostgreSQL containers through Testcontainers.

Run:
```bash
mvn clean verify
```

After execution, the generated HTML coverage report can be found at:
```text
target/site/jacoco/index.html
```

Opening this file in a browser provides detailed information about the covered classes, methods, and lines of code.

### Frontend Tests
Frontend tests are implemented using Angular testing utilities and Vitest.

To execute the frontend tests, navigate to the frontend directory:
```bash
cd ./frontend
```

Then, install the required dependencies (if not install on previous steps)
```bash
npm install
```

Run the frontend tests using:
```bash
NODE_TLS_REJECT_UNAUTHORIZED=0 npm test
```

or alternatively:
```bash
NODE_TLS_REJECT_UNAUTHORIZED=0 ng test
```

#### Frontend Test Coverage
To generate the frontend test coverage report, run:
```bash
npm run test:coverage
```

The `NODE_TLS_REJECT_UNAUTHORIZED=0` configuration is used only in the local testing environment to allow the integration tests to communicate with the self-signed HTTPS backend.

The coverage report will be generated in the following directory:
```text
coverage/
```

The HTML coverage report can be opened at:
```text
coverage/index.html
```
Coverage reports are generated locally and are not committed to the repository.

## 🏷️ Versioning
### Make a Release
Project releases are managed through the GitHub Releases system. To create a new release:
1. Navigate to the __Releases__ section of the GitHub repository.
2. Select __Create a new release__.
3. Create a new version tag following semantic versioning principles (for example, `v1.0.0`).
4. Add a title and a description summarizing the changes included in the release.
5. Publish the release.

Each release is associated with a specific Git commit, allowing the source code version corresponding to a delivered version of the application to be identified.

[<-- Back to README](../README.md)