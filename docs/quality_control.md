## 🧪 Quality Control
This section outlines the quality assurance and control measures implemented throughout the development of the project.

### ⚙️ Backend Tests
- **__Unit Tests__**: test the business logic implemented in the service layer using mocked database dependencies.
- **__Integration Tests__**: test the integration between the service layer and the database through the repository layer.
- **__E2E Tests__**: test the REST API by verifying that the expected entity data is correctly retrieved.

#### Test Traceability
The following table establish traceability between the implemented tests and the functional areas defined in the [Feature Tracker](/docs/feature_tracker.md), identifying the features covered by each test file across the different testing levels.

| Test File | Type | Number of Tests | Feature |
| --- | --- | --- |
| `TrackServiceTest` | Unit | | F00 |
| `TrackIntegrationTest` | Integration | | F00 |
| `TrackE2ETest` | E2E | | F00 |

#### Test Metrics
| Type | Number of Files | Number of Tests |
| ---  | --- | --- |
| Unit |     |      |
| Integration |     |
| E2E |     |       |
|  | |  |
| __TOTAL__ |    |

> TODO: complete tests metrics

`JaCoCo` has been used to analyze the code coverage achieved by the implemented tests:

![JaCoCo report](./src/jacoco_phase2.png)

> [!WARNING]
> As can be seen, at the current stage of the project, test coverage does not yet reach the threshold required to be considered good code coverage. This is mainly due to methods such as `equals()` and `hashCode()` implemented in the application entities, which are not directly tested.

To be able to generate the JaCoCo report, its plugin should be on the `pom.xml` file:
```xml
<plugin>
    <groupId>org.jacoco</groupId>
    <artifactId>jacoco-maven-plugin</artifactId>
    <version>0.8.12</version>
    <executions>
        <execution>
            <goals>
                <goal>prepare-agent</goal>
            </goals>
        </execution>

        <execution>
            <id>report</id>
            <phase>verify</phase>
            <goals>
                <goal>report</goal>
            </goals>
        </execution>
    </executions>
</plugin>
```

> [!NOTE]
> The generation of the `JaCoCo` report is explained in the [local executions](/docs/local_execution.md/#-test-execution)section.

### 🖼️ Frontend Tests
- **__Unit Tests__**: test component functionality using mocked services or stores and a virtual DOM.
- **__Integration Tests__**: test the integration between frontend components and the real REST API.
- **__E2E Tests__**: test the user interface by verifying that the expected data is correctly displayed on the main page.

#### Test Traceability
| Test File | Type | Number of Tests |
| --- | --- | --- |
| `tracklist.spec.ts` | Unit | F00 - Minimal Functionality |
| `track.integration.spec.ts` | Integration | F00 - Minimal Functionality |
| `TrackSystemTest` | System | F00 - Minimal Functionality |

#### Test Metrics
| Type | Number of Files | Number of Tests |
| ---  | --- | --- |
| Unit |     |      |
| Integration |     |
| E2E |     |       |
|  | |  |
| __TOTAL__ |    |

> TODO: complete tests metrics

`Vitest` has been used to analyze the code coverage achieved by the implemented tests:

![Frontend Coverage](./src/frontend_coverage.png)

> [!NOTE]
> The generation of the `Vitest` report is explained in the [local executions](/docs/local_execution.md/#-test-execution) section.

### 🔍 Static Code Analysis
In addition to test coverage analysis, the project has been integrated with **SonarCloud** to continuously monitor its code quality.

#### Code Size Metrics
The following metrics summarize the size of the current implementation:

> TODO: update Sonar metrics

| Metric | Value |
| --- | ---: |
| Total Lines of Code | 259 |
| Java | 182 |
| TypeScript | 64 |
| HTML | 13 |
| Clases | 10 |

These metrics correspond to the current development stage, which only includes the synchronization module of Music Fever.

![Sonar ScreenShot](./src/sonar_phase2.png)

[<-- Back to Development Guide](/docs/development_guide.md)