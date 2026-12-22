# 🛠️ Development Guide

## 📑 Table of Contents
- [Introduction](#-introduction)
- [Technologies](#-technologies)
- [Tools](#-tools)
- [Architecture](/docs/architecture.md)
- [Quality Control](/docs/quality_control.md)
- [Development Process](#-development-process)
- [Local Execution](/docs/app_execution.md)

## 📘 Introduction
Music Fever is a web application based on a __Single-Page Application (SPA) architecture__. This means that the application loads a single HTML document and, as the user navigates or interacts with it, different parts of the content are dynamically updated in the browser using JavaScript — or TypeScript in this case. Instead of requesting a complete new page from the server for every interaction, the frontend retrieves the required data through API calls and updates the user interface dynamically.

At a high level, the application follows a __client-server architecture__. The frontend is developed as a Single-Page Application (SPA) using Angular, while the backend is implemented as a monolithic Spring Boot application exposing a REST API. The backend manages the business logic and communicates with the __PostgreSQL__ database for data persistence.
- Client (_frontend_): Angular
- Server (_backend_): Spring Boot with a REST API
- Database: PostgreSQL

### 📌 Summary
| Component | Description |
| --- | --- |
| Application Type | Web SPA with REST API |
| Application Architecture | Monolithic |
| Frontend | Angular 22.0.x |
| Backend | Spring Boot 4.1.1 |
| Database | PostgreSQL |
| Programming Languages | Java 21, SQL, TypeScript |
| IDE | Visual Studio Code |
| Auxiliary Tools | REST Client (Visual Studio Code extension), JaCoCo, Git and GitHub |
| Tests | Unit, integration and system (E2E) tests |
| Testing Libraries | JUnit, AssertJ, Mockito, REST Assured, Selenium, Testcontainers, Vitest |
| API Documentation | OpenAPI / Swagger UI |
| Packaging Technology | Docker |
| Deployment | Railway (TBD)|
| Development Process | Iterative and incremental process using `git` as the version control system |
| CI/CD | GitHub Actions |

## 💻 Technologies
The application uses the following technologies for its execution:

### ⚙️ Backend
- __Maven__: build automation and dependency management tool. For more information, see the [Official Maven Page](https://maven.apache.org/).
- __Spring Boot__: open-source Java framework designed to create stand-alone, production-grade applications with minimal configuration. For more information, see the [Official Spring Boot Page](https://spring.io/projects/spring-boot).
  - __Spring Web MVC__: used to implement the REST API
  - __Spring Data JPA__: provides access to and management of persistent data
  - __Spring Security__: manages authentication and authorization
- __PostgreSQL__: main relational database management system. For more information, see the [Official PostgreSQL Page](https://www.postgresql.org/).

### 🖼️ Frontend
- __Angular__: open-source web development framework. For more information, see the [Official Angular Page](https://angular.dev/).
- __npm__: package manager used to manage frontend dependencies. For more information, see the [Official npm Page](https://www.npmjs.com/).

### 🚀 Deployment
- __Docker__: containerization technology used to package and run applications in isolated environments. For more information, see the [Official Docker Page](https://www.docker.com/).
- __Railway__: full-stack cloud platform for deploying web applications, servers, databases, and other services, with integrated scaling, monitoring, and security features. For more information, see the [Official Railway Page](https://railway.com/).

## 🔧 Tools
### 🧑‍💻 IDEs
- **Visual Studio Code**: lightweight and extensible source-code editor used for application development, debugging, and integration with development tools and extensions. For more information, see the [Official Visual Studio Code Page](https://code.visualstudio.com/).

### 🧰 Auxiliary Tools
- __Git__: distributed version control system used to track changes in source code and support collaborative development. For more information, see the [Official Git Page](https://git-scm.com/).

- __GitHub__: platform for repository hosting, version control, and software development collaboration. For more information, see the [Official GitHub Page](https://github.com/).
  - __GitHub Actions__: CI/CD automation service used to automatically build, test, and deploy the application. For more information, see the [Official GitHub Actions Page](https://github.com/features/actions).
  - __GitHub Projects__: project management tool used to organize and track tasks, issues, and development progress. For more information, see the [Official GitHub Projects Page](https://github.com/features/issues).

- __JaCoCo__: Java code coverage library used to measure backend test coverage. For more information, see the [Official JaCoCo Page](https://www.jacoco.org/jacoco/).

- __REST Client__: Visual Studio Code extension used to manually send HTTP requests and test REST API endpoints directly from the editor. For more information, see the [REST Client Marketplace Page](https://marketplace.visualstudio.com/items?itemName=humao.rest-client).

- __OpenAPI / Swagger UI__: tools used to define, document, visualize, and interactively explore REST APIs. For more information, see the [Official OpenAPI Page](https://www.openapis.org/) and the [Official Swagger UI Page](https://swagger.io/tools/swagger-ui/).

- __Docker Desktop__: desktop application used to build, run, and manage Docker containers and images in a local development environment. For more information, see the [Official Docker Desktop Page](https://www.docker.com/products/docker-desktop/).
 

## 🔄 Development Process
This section describes the main technical aspects of the project’s development process.

### 🪜 Iterative and Incremental Process
The project follows an __iterative and incremental development process__, organized into different phases according to the main objectives of the application. Each phase introduces a new set of functionalities that are progressively implemented, tested, and integrated into the existing system. The process is guided by Agile principles and incorporates selected practices from _Extreme Programming (XP)_ and _Kanban_, particularly continuous testing, incremental delivery, and visual task management.

### 📋 Issue Managment
The tasks management and planning will be performed through __GitHub Projects__. A board, similar to the ones used in _Kanban_ projects, has been created with the following columns:
- __Backlog__: items in backlog are ideas for the project that are not ready to be picked up in the moment

- __Ready__: items are ready to be picked up and moved to _In Progress_

- __In Progress__: items that are being worked on at the moment

- __Pending Merge__: completed items in their specific pull request and awaiting tests or merge into main

- __Done__: complete items

The issues (tasks in GitHub) will be sorted onto these columns depending on the state of each one during the project development.

![Backlog Board](./src/backlog_board.png)

> [!NOTE]
> The issues on _Pending Merge_ actually are the completed sub-issues of the issue (parent) associated with the open pull request.

#### Views
In addition, this board includes two other views: __Phase Board__ and __Roadmap__.

A property called _phase_ has been added to all project issues to indicate which phase each task belongs to. Therefore, the __Phase Board__ view displays only the issues associated with the selected phase, usually the phase the project is currently in, so that issues from other phases do not clutter the board.

![Phase Board](./src/phase_board.png)

On the other hand, the __Roadmap__ view provides a timeline showing when issues were started and completed, as well as which issues are currently in progress.

![Roadmap](./src/roadmap.png)

#### Issue Automatic Status Updates
Issues in GitHub have a number associated with which they can be referenced in commits or pull requests to indicate when should they be closed. This allows issues to be closed automatically without having to use the GitHub interface; however, the changes will not be reflected on the GitHub Projects board.

Using the GitHub API GraphQL (GitHub API v4) the movement of the issues through the board can be automated when an issue is closed. By combining this with GitHub Actions, updates can be triggered when pushing a commit, opening a PR, etc. In this project, three workflows have been created to automate the main issue status transitions.

| Workflow          | Move                  | Description   |
| ----------------- | -----------------     | ------------- |
| issue-to-done     | Close issue to _Done_ | When an issue is closed, it is moved to the Done column. |
| issue-to-pending  | Close sub-issue to _Pending Merge_ | When a commit on a non-default branch references a sub-issue as completed, the sub-issue is moved to Pending Merge.|
| open-issues-status| Open issues to _Ready_/ _In Progress_| When an issue is reopened, it is moved to Ready. When a pull request associated with an issue is opened, the parent issue is moved to In Progress and its open sub-issues are moved to Ready.|

> [!NOTE]
> Some of the movements, as the Ready to In Progress move on sub-issues, have to be done manually because these are movements decided by the developer that do not depend on code or a file from the repository.

### 🌿 Git
The project has been managed using a __Git__ repository hosted on __GitHub__, which has been used to track changes in the source code and coordinate the development process.

The branching strategy followed throughout the project is __GitHub Flow__. This approach keeps the main branch as the stable version of the application, while new features, fixes, and other changes are developed in separate branches. Once the work on a branch is completed and reviewed (using _pull request_), it is merged back into main. 

In this case, three types of branches are used:
- `feature/`: used to implement new features in the application.
- `fix/`: used to fix bugs or make minor improvements to the code.
- `docs/`: used to add or significantly update the project documentation.
- `ci/`: used to add or modify the workflows of the project.
- `config/`: used to add configuration of the repository or the web.

This strategy provides a simple and structured workflow, while keeping the development history clear and making it easier to isolate changes and review them before integration.

The following metrics correspond to the state of the repository at the time of submission.
| Metric | Value |
| --- | ---: |
| Total commits | 318 |
| Active Branches | 3 |
| Merged pull requests | 38 |

### ⚙️ Continuous Integration
Continuous Integration is implemented using __GitHub Actions__, which automatically executes quality checks whenever relevant changes are pushed or proposed for integration into `main`.

The workflows that govern the development and quality control processes of this project are described below:

| Workflow | Tasks |
| --- | --- |
| `basic-quality` | Runs on every push to feature branches. It builds both the backend and frontend, executes their unit tests, and performs static code analysis using SonarCloud. |
| `full-quality` | Runs on pull requests targeting `main`. It executes unit, integration, and system (E2E) tests for both the backend and frontend, generates code coverage reports, and sends the analysis results to SonarCloud. This workflow can be configured as a required quality check so that the pull request cannot be merged if any validation fails. |
| `sonar-main-analysis` | Runs whenever a commit is pushed to `main` and synchronizes the latest code quality analysis with SonarCloud. Under the adopted GitHub Flow strategy, commits to `main` should normally result from merged pull requests. |

## ▶️ Local Execution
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

### ⚙️ Execution Environments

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

The default application.properties file contains only configuration shared between environments. The active profile must therefore be selected explicitly when the application is started.

For local development, PostgreSQL must be running and the development database must exist before starting the backend: musicfever_dev

### 📥 Clone the Repository
Clone the repository to your local machine:
```bash
git clone https://github.com/codeurjc-students/2026-MusicFever.git
```

Then, move into the project directory:
```bash
cd 2026-MusicFever
```

### ⚡ Run the Application
First, make sure the local PostgreSQL server is running and the `musicfever_dev` database is available.

Navigate to the backend directory:
```bash
cd ./backend/music-fever
```
The backend is served through HTTPS and requires a local Java keystore.

Generate the development keystore:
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
SSL_KEYSTORE_PASSWORD=password
SSL_KEY_PASSWORD=password
```

Both .env and keystore.jks must remain excluded from Git.
Start the Spring Boot application using:

```bash
./run-dev.sh
```

The startup script loads the variables from `.env` and runs the application using the __dev__ profile:
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

The `dev` profile connects the application to the local PostgreSQL development database.

Once started, the backend will be available locally at: [https://localhost:443](https://localhost:443)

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

### 🌐 Interacting with the REST API
The REST API can be tested using the **REST Client** extension for Visual Studio Code.

To use this tool, the extension must first be installed in the IDE. Once installed, API requests can be defined in a `.http` file inside the project. This file contains the HTTP requests that will be sent to the server, including the required method (`GET`, `POST`, `PUT`, `DELETE`, etc.), endpoint, headers, and request body when necessary. Each request can be executed directly from Visual Studio Code by clicking the __Send Request__ option provided by the extension. The response returned by the backend is displayed inside the IDE, allowing the API endpoints to be tested without using an external application.

An example file containing sample requests for some of the available REST API operations can be found in the following link: [REST API examples](../backend/music-fever/src/request/trackRequests.http)

> [!Note]
> Other tools such as __Postman__ can also be used to interact with the REST API. In that case, the required configurations (base URL, headers, authentication, request body, etc.) must be adapted according to the selected tool.

The application is packaged into a single Docker image containing both the Angular frontend and the Spring Boot backend. A multi-stage Dockerfile builds the frontend and integrates the resulting files into the backend as static resources. The application is served over HTTPS on port 443.

Docker Compose orchestrates two containers:
- **Application:** runs the Music Fever Docker image.
- **Database:** runs the official PostgreSQL 16 image.

A health check ensures that the database is ready before the application starts. Persistent volumes preserve database data between executions, and environment variables are used to configure the application without including sensitive credentials in the published artifacts.

The continuous delivery process is automated through GitHub Actions:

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

##### System Tests
System tests use Selenium to interact with the complete application through the browser.

Unlike integration and backend E2E tests, system tests do not start the application themselves. They require:
1. a __PostgreSQL__ database configured for the system profile;
2. the backend running on port `443`;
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

#### Backend Test Coverage
Code coverage reports are generated using **JaCoCo**. 

Before running the complete backend verification process, make sure Docker Desktop is running because integration and E2E tests use PostgreSQL containers through Testcontainers.

All publication scenarios share the same build and publication logic, avoiding duplication across workflows.

The application artifacts are publicly distributed through DockerHub:
| Artifact | Repository |
| --- | --- |
| Docker image | [armiiin13/musicfever](https://hub.docker.com/r/armiiin13/musicfever) |
| Docker Compose OCI artifact | [armiiin13/musicfever-compose](https://hub.docker.com/r/armiiin13/musicfever-compose) |

### 🏷️ Versioning
Music Fever follows a versioning strategy based on the `MAJOR.MINOR.PATCH` format. Stable versions are distributed through GitHub Releases and DockerHub.

#### Release Procedure
1. Prepare the release by updating the version identifiers in the following files:
   - Backend: `backend/music-fever/pom.xml`.
   - Frontend: `frontend/package.json` and `frontend/package-lock.json`.
   - Docker Compose: `docker/docker-compose.yml`.

2. Merge the changes into the `main` branch after successfully passing the quality checks.

3. Create and publish a GitHub Release with the corresponding Git tag, including a description of the new features, improvements and bug fixes.

4. The continuous delivery workflow automatically builds and publishes the Docker image and Docker Compose OCI artifact with the corresponding version tags and updates the `latest` tag.

5. Verify that the published artifacts can be downloaded and executed correctly.

6. Update the version identifiers in the `main` branch to prepare the next development version, using the `SNAPSHOT` suffix for the backend.

#### Release History
| Release | Publication Date | Description |
| --- | --- | --- |
| `0.1` | Pending | First application release. Includes user authentication, music search, Spotify integration, playlist management, collaborative listening rooms, playback simulation, statistics and administration features. |

Further information about the changes introduced in each version is available in the [CHANGELOG](CHANGELOG.md).

Development versions are distributed using the `dev` tag, while manually generated builds are identified by their branch name, date, time and short commit hash.

[<-- Back to README](../README.md)