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
| `ApiServiceTest` | Unit | API | 9 | F02 |
| `AppTokenServiceTest` | Unit | API | 7 | F02 |
| `iTunesServiceTest` | Unit | API | 8 | F02 |
| `SpotifyPlaybackServiceTest` | Unit | API | 12 | F02 |
| `SpotifyServiceTest` | Unit | API | 15 | F02 |
| `UserTokenServiceTest` | Unit | API | 22 | F02 |
| `FairPriorityQueueTest` | Unit | Model | 13 | F05 |
| `RoomQueueTest` | Unit | Model | 18 | F05 |
| `TrackQueueTest` | Unit | Model | 17 | F04 |
| `SpotifyOAuthStateServiceTest` | Unit | Security | 13 | F02 |
| `TokenEncryptionServiceTest` | Unit | Security | 6 | F02 |
| `UserServiceTest` | Unit | Service | 34 | F01 |
| `ArtistServiceTest` | Unit | Service | 7 | F03 |
| `AlbumServiceTest` | Unit | Service | 7 | F03 |
| `TrackServiceTest` | Unit | Service | 20 | F03 |
| `SearchServiceTest` | Unit | Service | 6 | F03 |
| `MusicServiceTest` | Unit | Service | 17 | F03 |
| `PlaylistServiceTest` | Unit | Service | 15 | F04 |
| `RoomServiceTest` | Unit | Service | 70 | F05 |
| `QueueServiceTest` | Unit | Service | 14 | F04 |
| `FaqServiceTest` | Unit | Service | 10 | F06 |
| `InboxServiceTest` | Unit | Service | 13 | F06 |
| `AdminServiceTest` | Unit | Service | 22 | F07 |

__Integration Testing__:
| Test File | Test Type | Test Category | Number of Tests | Feature |
| --- | --- | --- | --- | --- |
| `SpotifyIntegrationTest` | Integration | API | 8 | F02 |
| `TokenIntegrationTest` | Integration | API | 1 | F02 |
| `UserTokenServiceIntegration` | Integration | API | 10 | F02 |
| `iTunesIntegrationTest` | Integration | API | 4 | F02 |
| `UserIntegrationTest` | Integration | Repository | 5 | F01 |
| `ArtistIntegrationTest` | Integration | Repository | 6 | F03 |
| `AlbumIntegrationTest` | Integration | Repository | 7 | F03 |
| `TrackIntegrationTest` | Integration | Repository | 8 | F03 |
| `MusicIntegrationTest` | Integration | Repository | 6 | F03 |
| `PlaylistIntegrationTest` | Integration | Repository | 10 | F04 |
| `QueueIntegrationTest` | Integration | Repository | 14 | F04 |
| `RoomIntegrationTest` | Integration | Repository | 11 | F05 |
| `SpotifyConnectionIntegrationTest` | Integration | Repository | 8 | F02 |
| `FaqIntegrationTest` | Integration | Repository | 5 | F06 |
| `InboxIntegrationTest` | Integration | Repository | 4 | F06 |

__E2E Testing__:
| Test File | Test Type | Number of Tests | Feature |
| --- | --- | --- | --- |
| `AuthE2ETest` | E2E | 17 | F01 |
| `UserE2ETest` | E2E | 9 | F01 |
| `SpotifyE2ETest` | E2E | 19 | F02 |
| `SearchE2ETest` | E2E | 4 | F03 |
| `ArtistE2ETest` | E2E | 4 | F03 |
| `AlbumE2ETest` | E2E | 4 | F03 |
| `PlaylistE2ETest` | E2E | 12 | F04 |
| `QueueE2ETest` | E2E | 20 | F04 |
| `RoomE2ETest` | E2E | 29 | F05 |
| `FaqE2ETest` | E2E | 10 | F06 |
| `InboxE2ETest` | E2E | 11 | F06 |
| `AdminE2ETest` | E2E | 30 | F07 |

#### Test Metrics
| Type | Number of Files | Number of Tests |
| ---  | --- | --- |
| Unit |   23  |   375   |
| Integration |  15   | 107 |
| E2E |  12   |   169    |
|  | |  |
| __TOTAL__ |  50  | 651 |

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
The following tables document the frontend tests, organized by testing level and component category, providing an overview of the implemented tests and their distribution across the application.

__Unit Testing__:
| Test File | Test Type | Test Category | Number of Tests |
| --- | --- | --- | --- |
| `artist-card` | Unit | Components |  2 |
| `album-card` | Unit | Components |  3 |
| `track-card` | Unit | Components | 38 |
| `contact-dialog` | Unit | Components | 50 | 
| `email-input` | Unit | Components | 5 | 
| `faq-card` | Unit | Components | 33 | 
| `inbox-card` | Unit | Components | 21 | 
| `inbox-dialog` | Unit | Components | 34 | 
| `menu-item` | Unit | Components | 5 |
| `mini-player` | Unit | Components | 8 |
| `participant-card` | Unit | Components | 5 |
| `password-input` | Unit | Components | 6 | 
| `player-component` | Unit | Components | 74 | 
| `playlist-card` | Unit | Components | 12 | 
| `playlist-selector` | Unit | Components | 23 | 
| `profile-info` | Unit | Components | 58 | 
| `restricted-access` | Unit | Components | 5 | 
| `room-card` | Unit | Components | 5 | 
| `room-overview` | Unit | Components | 28 | 
| `search-bar` | Unit | Components | 11 | 
| `search-component` | Unit | Components | 32 | 
| `spotify-warning-dialog` | Unit | Components | 7 | 
| `track-moderation` | Unit | Components | 44 | 
| `user-card` | Unit | Components | 23 | 
| `username-input` | Unit | Components | 8 | 
| `footer` | Unit | Layout | 8 | 
| `main-layout` | Unit | Layout | 1  | 
| `side-header` | Unit | Layout | 27 | 
| `top-layout` | Unit | Layout | 5 | 
| `admin-portal` | Unit | Pages | 53 | 
| `album-search` | Unit | Pages | 9 | 
| `artist-search` | Unit | Pages | 12 | 
| `error-page` | Unit | Pages | 11 | 
| `faq` | Unit | Pages | 31 | 
| `home` | Unit | Pages | 13 | 
| `info` | Unit | Pages | 17 | 
| `legal` | Unit | Pages | 8 | 
| `player` | Unit | Pages | 19 | 
| `playlist` | Unit | Pages | 33 | 
| `profile` | Unit | Pages | 25 | 
| `room-lobby` | Unit | Pages | 48 | 
| `room-overview` | Unit | Pages | 52 |
| `search` | Unit | Pages | 9 |
| `auth-guard` | Unit | Auth | 4  | 
| `login` | Unit | Auth | 9 | 
| `register` | Unit | Auth | 11 |

__Integration Testing__:
| Test File | Test Type | Number of Tests |
| --- | --- | --- |
| `admin` | Integration | 20 |
| `album` | Integration | 6 |
| `artist` | Integration | 7 |
| `auth` | Integration | 19 |
| `contact` | Integration | 26 |
| `csrf-interceptor` | Integration | 27 |
| `csrf` | Integration | 10 |
| `faq` | Integration | 3 |
| `login` | Integration | 5 |
| `playback` | Integration | 103 |
| `player-state` | Integration | 81 |
| `playlist` | Integration | 39 |
| `queue` | Integration | 43 |
| `register` | Integration | 4 |
| `room-state` | Integration | 98 |
| `room` | Integration | 61 |
| `search` | Integration | 25 |
| `spotify` | Integration | 30 |
| `user` | Integration | 23 |

__System Testing__:
| Test File | Test Type | Number of Tests |
| --- | --- | --- |
| `AdminSystemTest` | System | 6 |
| `AuthSystemTest` | System | 7 |
| `FaqSystemTest` | System | 4 |
| `LayoutSystemTest` | System | 5 |
| `PlayerSystemTest` | System | 6 |
| `PlaylistSystemTest` | System | 7 |
| `RedirectionSystemTest` | System | 9 |
| `RoomSystemTest` | System | 10 |
| `SearchSystemTest` | System | 1 |
| `UserSystemTest` | System | 9 |

#### Test Metrics
| Type | Number of Files | Number of Tests |
| ---  | --- | --- |
| Unit |  46   |   945   |
| Integration |   19  | 630 |
| System |   10  |   64    |
|  | |  |
| __TOTAL__ |  75  | 1639 |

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