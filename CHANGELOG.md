Para ajustarlo lo máximo posible a **Keep a Changelog**, eliminaría las subdivisiones por fases y organizaría los cambios según su naturaleza: `Added` y `Changed`. También incluiría la sección `Unreleased` y los enlaces de versión al final.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased](https://github.com/codeurjc-students/2026-MusicFever/compare/v0.1.0...HEAD)

## [0.1.0](https://github.com/codeurjc-students/2026-MusicFever/releases/tag/v0.1.0) - 2026-12-22

### Added
- Spring Boot backend and Angular frontend project structure.
- User authentication and profile access.
- Search functionality for artists, albums, and tracks, including access to their detailed information.
- Spotify account integration with Music Fever.
- Music playback through Spotify.
- Simulated music playback for users without a connected Spotify account.
- Personal playlist creation.
- Basic playback queue management.
- Collaborative music room creation and participation.
- Access to room history.
- Administration portal with basic statistics, track blocking, user message management, and user management.
- Functionality for users to send messages and questions to administrators.
- Global playlist creation by administrators, making these playlists available to all users.
- FAQ section accessible to users.
- FAQ management for administrators.
- Home, information, error, and legal pages.
- REST API documentation using OpenAPI.
- Automated backend unit, integration, and end-to-end tests.
- Automated frontend unit and integration tests.
- Automated system tests using Selenium.
- Backend and frontend code coverage reporting.
- Basic and full CI quality checks, including SonarCloud analysis.
- Separate execution environments for development, unit testing, integration/E2E testing, and system testing.
- PostgreSQL for local development and system testing, H2 for unit tests, and PostgreSQL Testcontainers for integration and E2E tests.
- Initial application mockups and interface design.
- Project documentation covering objectives, functionalities, entities and relationships, user roles and permissions, image and graphics processing, complementary technologies, and advanced algorithms.
- GitHub Projects workflows to automate issue status transitions.

### Changed
- Extended backend and frontend automated tests to cover newly implemented functionalities.
- Improved overall code quality, reliability, accessibility, and test coverage through SonarCloud analysis.
- Updated the README with local execution, testing, environment, and tooling instructions.
