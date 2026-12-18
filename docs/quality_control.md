## 🧪 Quality Control
This section outlines the quality assurance and control measures implemented throughout the development of the project.

### ⚙️ Backend Tests
- **__Unit Tests__**: test the business logic implemented in the service layer using mocked database dependencies.
- **__Integration Tests__**: test the integration between the service layer and the database through the repository layer.
- **__E2E Tests__**: test the REST API by verifying that the expected entity data is correctly retrieved.

#### Test Traceability
The following table establish traceability between the implemented tests and the functional areas defined in the [Feature Tracker](/docs/feature_tracker.md), identifying the features covered by each test file across the different testing levels.

__Unit Testing__:
| Test File | Test Type | Test Category | Number of Tests | Feature |
| --- | --- | --- | --- | --- |
| `ApiServiceTest` | Unit | API | | F02 |
| `AppTokenServiceTest` | Unit | API | | F02 |
| `iTunesServiceTest` | Unit | API | | F02 |
| `SpotifyPlaybackServiceTest` | Unit | API | | F02 |
| `SpotifyServiceTest` | Unit | API | | F02 |
| `UserTokenServiceTest` | Unit | API | | F02 |
| `FairPriorityQueueTest` | Unit | Model | | F05 |
| `RoomQueueTest` | Unit | Model | | F05 |
| `TrackQueueTest` | Unit | Model | | F04 |
| `SpotifyOAuthStateServiceTest` | Unit | Security | | F02 |
| `TokenEncryptionServiceTest` | Unit | Security | | F02 |
| `UserServiceTest` | Unit | Service | | F01 |
| `ArtistServiceTest` | Unit | Service | | F03 |
| `AlbumServiceTest` | Unit | Service | | F03 |
| `TrackServiceTest` | Unit | Service | | F03 |
| `SearchServiceTest` | Unit | Service | | F03 |
| `MusicServiceTest` | Unit | Service | | F03 |
| `PlaylistServiceTest` | Unit | Service | | F04 |
| `RoomServiceTest` | Unit | Service | | F05 |
| `QueueServiceTest` | Unit | Service | | F04 |
| `FaqServiceTest` | Unit | Service | | F06 |
| `InboxServiceTest` | Unit | Service | | F06 |
| `AdminServiceTest` | Unit | Service | | F07 |

__Integration Testing__:
| Test File | Test Type | Test Category | Number of Tests | Feature |
| --- | --- | --- | --- | --- |
| `SpotifyIntegrationTest` | Integration | API |  | F02 |
| `TokenIntegrationTest` | Integration | API |  | F02 |
| `UserTokenServiceIntegration` | Integration | API |  | F02 |
| `iTunesIntegrationTest` | Integration | API |  | F02 |
| `UserIntegrationTest` | Integration | Repository |  | F01 |
| `ArtistIntegrationTest` | Integration | Repository |  | F03 |
| `AlbumIntegrationTest` | Integration | Repository |  | F03 |
| `TrackIntegrationTest` | Integration | Repository |  | F03 |
| `MusicIntegrationTest` | Integration | Repository |  | F03 |
| `PlaylistIntegrationTest` | Integration | Repository |  | F04 |
| `QueueIntegrationTest` | Integration | Repository |  | F04 |
| `RoomIntegrationTest` | Integration | Repository |  | F05 |
| `SpotifyConnectionIntegrationTest` | Integration | Repository |  | F02 |
| `FaqIntegrationTest` | Integration | Repository |  | F06 |
| `InboxIntegrationTest` | Integration | Repository |  | F06 |

__E2E Testing__:
| Test File | Test Type | Number of Tests | Feature |
| --- | --- | --- | --- |
| `AuthE2ETest` | E2E | | F01 |
| `UserE2ETest` | E2E | | F01 |
| `SpotifyE2ETest` | E2E | | F02 |
| `SearchE2ETest` | E2E | | F03 |
| `ArtistE2ETest` | E2E | | F03 |
| `AlbumE2ETest` | E2E | | F03 |
| `PlaylistE2ETest` | E2E | | F04 |
| `QueueE2ETest` | E2E | | F04 |
| `RoomE2ETest` | E2E | | F05 |
| `FaqE2ETest` | E2E | | F06 |
| `InboxE2ETest` | E2E | | F06 |
| `AdminE2ETest` | E2E | | F07 |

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

__Unit Testing__:
| Test File | Test Type | Test Category | Number of Tests |
| --- | --- | --- | --- |
| `artist-card` | Unit | Components |   |
| `album-card` | Unit | Components |   |
| `track-card` | Unit | Components |   |
| `contact-dialog` | Unit | Components |   | 
| `email-input` | Unit | Components |   | 
| `faq-card` | Unit | Components |   | 
| `inbox-card` | Unit | Components |   | 
| `inbox-dialog` | Unit | Components |   | 
| `menu-item` | Unit | Components |   |
| `mini-player` | Unit | Components |   |
| `participant-card` | Unit | Components |   |
| `password-input` | Unit | Components |   | 
| `player-component` | Unit | Components |   | 
| `playlist-card` | Unit | Components |   | 
| `playlist-selector` | Unit | Components |   | 
| `profile-info` | Unit | Components |   | 
| `restricted-access` | Unit | Components |   | 
| `room-card` | Unit | Components |   | 
| `room-overview` | Unit | Components |   | 
| `search-bar` | Unit | Components |   | 
| `search-component` | Unit | Components |   | 
| `spotify-warning-dialog` | Unit | Components |   | 
| `track-moderation` | Unit | Components |   | 
| `user-card` | Unit | Components |   | 
| `username-input` | Unit | Components |   | 
| `footer` | Unit | Layout |   | 
| `main-layout` | Unit | Layout |   | 
| `side-header` | Unit | Layout |   | 
| `top-layout` | Unit | Layout |   | 
| `admin-portal` | Unit | Pages |   | 
| `album-search` | Unit | Pages |   | 
| `artist-search` | Unit | Pages |   | 
| `error-page` | Unit | Pages |   | 
| `faq` | Unit | Pages |   | 
| `home` | Unit | Pages |   | 
| `info` | Unit | Pages |   | 
| `legal` | Unit | Pages |   | 
| `player` | Unit | Pages |   | 
| `playlist` | Unit | Pages |   | 
| `profile` | Unit | Pages |   | 
| `room-lobby` | Unit | Pages |   | 
| `room-overview` | Unit | Pages |   |
| `search` | Unit | Pages |   |
| `auth-guard` | Unit | Auth |   | 
| `login` | Unit | Auth |   | 
| `register` | Unit | Auth |   |

__Integration Testing__:
| Test File | Test Type | Number of Tests |
| --- | --- | --- |
| `admin` | Integration | |
| `album` | Integration | |
| `artist` | Integration | |
| `auth` | Integration | |
| `contact` | Integration | |
| `csrf-interceptor` | Integration | |
| `faq` | Integration | |
| `login` | Integration | |
| `playback` | Integration | |
| `player-state` | Integration | |
| `playlist` | Integration | |
| `queue` | Integration | |
| `register` | Integration | |
| `room-state` | Integration | |
| `room` | Integration | |
| `search` | Integration | |
| `spotify` | Integration | |
| `user` | Integration | |

__System Testing__:
| Test File | Test Type | Number of Tests |
| --- | --- | --- |
| `AdminSystemTest` | System | |
| `AuthSystemTest` | System | |
| `FaqSystemTest` | System | |
| `LayoutSystemTest` | System | |
| `PlayerSystemTest` | System | |
| `PlaylistSystemTest` | System | |
| `RedirectionSystemTest` | System | |
| `RoomSystemTest` | System | |
| `SearchSystemTest` | System | |
| `UserSystemTest` | System | |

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