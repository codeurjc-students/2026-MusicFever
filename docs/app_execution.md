# 📖 Installation, Execution and Development Guide

## 🐳 Docker Execution
> TODO: docker execution guide

### 📦 Requirements
### ⚙️ Configuration
### ▶️ Run the Application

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
> TODO: environment variables section

#### Database Configuration
> TODO: database config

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