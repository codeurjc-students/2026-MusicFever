# ⚙️ AI Usage in Phase 2

## Workflow Design
### 1. Help implementing the workflows
#### Entry details
| Entry details    | Value   |
| ---------------- | --------------------- |
| **Date**         | 18-09-2026  |
| **Phase**        | 2 (Prepare the repository) |
| **Objective**    | Define the organization of backend and frontend tests (unit, integration and E2E) and the corresponding GitHub Actions workflow commands to run frontend and backend unit tests independently |
| **AI Tool**      | ChatGPT     |
| **Tool version** | GPT-5.6 Sol  |

#### Tool Configuration
| Setting              | Value                    |
| -------------------- | ------------------------ |
| **Model**            | GPT-5.6 Sol              |
| **Reasoning level**  | Not explicitly specified |
| **Interaction mode** | Chat                     |
| **Agent mode**       | Disabled                 |
| **Plan mode**        | Disabled                 |
| **Web search**       | Not used                 |
| **Connected tools**  | None used                |

#### Usage
The AI was used to clarify where to locate the frontend test folders and which relative paths and commands should be used in GitHub Actions so that the corresponding test jobs run correctly.

### 2. Configurate coverage analysis
#### Entry Details
| Entry details    | Value  |
| ---------------- | -------------- |
| **Date**         | 21-09-2026   |
| **Phase**        | 2 (Prepare the repository) |
| **Objective**    | Configure unit-test coverage for backend and frontend, organize unit/integration/E2E tests, and adapt the Basic Quality Check workflow so that only unit tests are executed while Sonar analyzes both backend and frontend coverage |
| **AI Tool**      | ChatGPT  |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting              | Value                                                         |
| -------------------- | ------------------------------------------------------------- |
| **Model**            | GPT-5.6 Sol                                                   |
| **Reasoning level**  | Not explicitly specified                                      |
| **Interaction mode** | Chat                                                          |
| **Agent mode**       | Disabled                                                      |
| **Plan mode**        | Disabled                                                      |
| **Web search**       | Used                                                          |
| **Connected tools**  | None connected; GitHub plugin was suggested but not connected |

#### Usage
The AI was used to configure code coverage and test execution for the repository's backend and frontend. For the Maven/Spring Boot backend, JaCoCo was configured to generate coverage reports and Maven Surefire was restricted to tests located under the unit package so that the Basic Quality Check does not execute integration or E2E tests. Meanwhile, for the Angular frontend, the existing Vitest setup was extended with @vitest/coverage-v8.

It also suggested to create a root-level sonar-project.properties configuration was introduced so that a single Sonar analysis can process both parts of the application. The backend contributes the JaCoCo XML report and the frontend contributes the LCOV report, allowing backend and frontend coverage to be represented within the same Sonar project.

## Minimal Functionality (Implementation)
### 1. Connect H2-Database 
#### Entry Details
| Entry details    | Value  |
| ---------------- | -------------- |
| **Date**         | 25-09-2026   |
| **Phase**        | 2 (Prepare the repository) |
| **Objective**    | Configure access to the H2 database during development and adapt Spring Security so that the H2 console can be used correctly |
| **AI Tool**      | ChatGPT  |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting              | Value                                                          |
| -------------------- | -------------------------------------------------------------- |
| **Model**            | GPT-5.6 Sol                                                    |
| **Reasoning level**  | Not explicitly specified                                       |
| **Interaction mode** | Chat                                                           |
| **Agent mode**       | Disabled                                                       |
| **Plan mode**        | Disabled                                                       |
| **Web search**       | Used                                                           |
| **Connected tools**  | None connected                                                 |

#### Usage
The AI was used to help configure and access the H2 development database in Spring Boot, mainly resolving issues related to the H2 console and Spring Security permissions.

### 2. Configurate CORS
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 27-09-2026 |
| **Phase** | 2 (Prepare the repository) |
| **Objective** | Configure CORS and Spring Security so the Angular frontend can access the REST API while keeping selected endpoints protected by authentication |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Not explicitly specified |
| **Interaction mode** | Chat |
| **Agent mode** | Disabled |
| **Plan mode** | Disabled |
| **Web search** | Not used |
| **Connected tools** | None connected |

#### Usage
The AI was asked for help configuring the application's Spring Security setup so that requests from the frontend could be received correctly.

### 3. Help with Angular
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 27-09-2026 |
| **Phase** | 2 (Prepare the repository) |
| **Objective** | Implement the Angular frontend logic required to retrieve a list of tracks from the backend REST API and display them using reusable components |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Not explicitly specified |
| **Interaction mode** | Chat |
| **Agent mode** | Disabled |
| **Plan mode** | Disabled |
| **Web search** | Not used |
| **Connected tools** | None connected |

#### Usage
The AI was asked for help understanding how to organize and structure the Angular frontend, as well as for assistance implementing some basic frontend tasks due to limited prior experience with Angular.

## Minimal Functionality (Testing)
### 1. Testing with Rest-Assure
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 28-09-2026 |
| **Phase** | 2 (Prepare the repository) |
| **Objective** | Implement an E2E test for the REST API to verify that the example Track data can be retrieved correctly. |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Default |
| **Interaction mode** | Chat |
| **Agent mode** | Disabled |
| **Plan mode** | Disabled |
| **Web search** | Not used |
| **Connected tools** | None |

#### Usage
I asked for help understanding the basic REST Assured syntax and how to use it with Spring Boot for an E2E test. The conversation covered `when()`, `get()`, `then()`, `Response`, `Hamcrest` matchers such as `hasItem` and how to verify that predefined Track data stored in H2 is returned by the REST API. Then it was asked how to connect the database with the test and it explained how to use `@SpringBootTest` with a random port.

### 2. Testing with TestContainers
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 2026-09-28 |
| **Phase** | 2 (Prepare the repository) |
| **Objective** | Configure and understand the server-side integration testing setup using Testcontainers and PostgreSQL, while keeping H2 where appropriate. |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Default |
| **Interaction mode** | Chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Used occasionally to verify current Spring Boot and Testcontainers configuration details |
| **Connected tools** | None |

#### Usage
The AI was used to clarify the integration testing strategy for the backend and to configure Testcontainers with PostgreSQL. It also assisted in reviewing Maven dependencies, configuring the integration test class to provide a PostgreSQL database through Testcontainers, handling dependency injection, preparing test data with `@BeforeEach`, and diagnosing errors found during test execution.

The test itself was initially implemented without AI assistance. Afterwards, the AI was asked to review the implementation and suggest possible improvements, which resulted in a cleaner and more robust version of the test.

### 3. Help implementing testing with Vitest
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 29/09/2026 |
| **Phase** | 2 (Prepare the repository) |
| **Objective** | Configure and understand client-side testing for the Angular frontend, including unit and client-server integration tests. |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Default |
| **Interaction mode** | Conversational guidance |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used |
| **Connected tools** | None |

#### Usage
The AI was used to understand and configure the Angular client testing workflow. The assistance focused on clarifying the role of components, services, inputs, TestBed and fixtures, how to replace services with mocks using Vitest, how to inspect the rendered DOM, and how to implement both a unit test for the track list and an integration test against the real REST API.

### 4. Describing an error
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 29/09/2026 |
| **Phase** | 2 (Prepare the repository) |
| **Objective** | Solve an error when executing backend tests|
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Default |
| **Interaction mode** | Conversational guidance |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used |
| **Connected tools** | None |

#### Usage
The following error encountered during test execution was provided to ChatGPT for troubleshooting:
```terminal
[ERROR] Surefire is going to kill self fork JVM. The exit has elapsed 30 seconds after System.exit(0).
```
The AI helped identify the integration test as the source of the issue and suggested closing the Spring test context after the test class using @DirtiesContext.

### 5. Configurate Environments
#### Entry Details
| Entry details | Value |
| --- | --- |
| __Date__ | 2026-10-01 |
| __Phase__ | 2 (Prepare the repository) |
| __Objective__ | Configure separate execution environments for development, unit testing, integration/E2E testing, and system testing, with the appropriate database setup for each environment. |
| __AI Tool__ | ChatGPT |
| __Tool version__ | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| __Model__ | GPT-5.6 Sol |
| __Reasoning level__ | Default / adaptive |
| __Interaction mode__ | Conversational assistance |
| __Agent mode__ | Not used |
| __Plan mode__ | Step-by-step guidance |
| __Web search__ | Used occasionally to verify current Spring Boot/Testcontainers configuration details |
| __Connected tools__ | None |

#### Usage
The AI was used to guide the configuration of the project execution environments and testing setup. The assistance focused on separating development, unit, integration/E2E, and system-test environments; configuring PostgreSQL, H2, and Testcontainers appropriately; adapting Spring profiles; and updating the CI workflow so each type of test runs against the correct database without interfering with the others.

[<-- Back to AI Usage](/docs/ai_docs/AI_usage.md)