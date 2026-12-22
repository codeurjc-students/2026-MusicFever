# AI Usage in Phase 3

## Configure HTTPS
### 1. Help connecting keystore to test environments and GitHub Secrets
#### Entry Details

| Entry details | Value |
| --- | --- |
| **Date** | 2026-10-06 |
| **Phase** | 3 (Basic functionalities development) |
| **Objective** | Configure HTTPS for the Spring Boot backend, adapt local and CI test execution to the new SSL setup, and manage sensitive configuration through environment variables and GitHub Actions secrets. |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-5.6 Sol |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-5.6 Sol |
| **Reasoning level** | Default |
| **Interaction mode** | Chat |
| **Agent mode** | No |
| **Plan mode** | No |
| **Web search** | No |
| **Connected tools** | None |

#### Usage
I used ChatGPT to help configure HTTPS in the backend, diagnose certificate and keystore errors, manage SSL passwords with environment variables, adapt integration and system tests to the HTTPS backend, and update the GitHub Actions workflow so the required keystore and secrets are available during CI execution.

## Basic Implementation
### 1. Login Implementation
#### Entry Details

| Entry details | Value |
| --- | --- |
| **Date** | 10–11 October 2026 |
| **Phase** | 3 (Basic functionality development) |
| **Objective** | Implementation of Login and Register structure, user authentication and frontend-backend integration |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Conversational, step-by-step assistance |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used |
| **Connected tools** | None used |

#### Usage
The AI was used to guide the implementation of Music Fever's authentication functionality. Assistance focused on organizing Angular components, configuring navigation routes, adapting Angular Material inputs, implementing form validation, and connecting the frontend to the Spring Boot backend.

It also helped configure email-based authentication with Spring Security and JWT, implement the Login and `/me` endpoints, troubleshoot CORS and cookie-related issues, integrate MapStruct for DTO mapping, and display the authenticated user's username on the Home page.

The interaction followed a step-by-step, collaborative approach. In several stages, I chose to implement the code independently, using ChatGPT afterward to review my work, identify mistakes, and suggest corrections. This allowed me to maintain control over the implementation while using AI as a learning and debugging assistant rather than relying entirely on AI-generated code.

### 2. Error Solventation
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 12/10/2026 |
| **Phase** | 3 (Basic functionality development) |
| **Objective** | Handle backend authentication errors in the frontend |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used |
| **Connected tools** | Not used |

#### Usage
The AI was used to troubleshoot issues encountered when handling backend authentication errors in the Angular frontend. The assistance focused on identifying why HTTP error responses were not displaying the expected backend messages, checking the interaction between Spring Boot and Angular, and correctly retrieving and displaying error messages to users.

### 3. Frontend Testing Errors
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 2026-10-13 |
| **Phase** | 3 (Basic functionality development) |
| **Objective** | Frontend unit and integration testing |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Conversational |
| **Agent mode** | Disabled |
| **Plan mode** | Disabled |
| **Web search** | Not used |
| **Connected tools** | None |

#### Usage
The AI assisted in identifying and resolving errors during test execution, particularly those related to testing configuration, service mocking, and authentication with the real REST API.

### 4. Layout Style
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | 16/10/2026 |
| **Phase** | 3 (Basic functionality development) |
| **Objective** | Implement the main application layout based on the Figma prototype |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Conversational |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used |
| **Connected tools** | None |

#### Usage
The AI was used to guide the implementation of the app's main layout in Angular, ensuring that the interface followed the original Figma design. The assistance focused on organizing the fixed navigation headers, displaying different pages within the main content area, implementing reusable navigation items with active states, and keeping the login and registration pages separate from the main layout. It also helped adapt Figma's visual styles to CSS and resolve layout and styling issues.

### 5. Layout Fixes and Responsive Figma Design
#### Entry Details
| Entry details | Value |
|---|---|
| **Date** | 24/10/2026 |
| **Phase** | 3 (Basic functionality development) |
| **Objective** | Responsive UI development and layout refinement |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
|---|---|
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Conversational |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used |
| **Connected tools** | None |

#### Usage
The AI was used to support the adaptation of static CSS styles exported from Figma into responsive layouts, primarily by converting fixed dimensions and spacing into flexible values using `clamp()`. It also assisted in resolving layout issues such as overlapping elements, content overflow and duplicate scrollbars, adjusting background image positioning and scaling, and customizing Angular Material buttons to match the application's visual design.

### 6. Debug and API Endpoints
#### Entry Details
| Entry details | Value |
| --- | --- |
| **Date** | November 1–2, 2026 |
| **Phase** | 3 (Basic functionality development) |
| **Objective** | Implementation and debugging of music search functionality, integration with Spotify and iTunes APIs, DTO mapping, database persistence, and service architecture. |
| **AI Tool** | ChatGPT |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
The AI was used to assist in the development of the `iTunesService`, specifically with implementing the HTTP requests to retrieve album information from the iTunes API. It also provided the necessary Spring beans for the service to work properly. Additionally, it helped identify and resolve several minor errors that arose during implementation, most of which were simple coding mistakes.

He recuperado las fechas de las consultas que he podido identificar. Los datos históricos de configuración que no he podido verificar aparecen como `Not recorded`.

### 7. QR Code Implementation on the Frontend
#### Entry Details
| Entry details    | Value                                        |
| --- | ---- |
| **Date**         | 09/12/2026                                   |
| **Phase**        | 3 (Basic functionality development)          |
| **Objective**    | Implement QR code generation for room access |
| **AI Tool**      | ChatGPT                                      |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
AI assistance was requested to implement QR code generation and downloading on the frontend, allowing room hosts to easily share access to their rooms and simplifying the joining process for participants.

### 8. Spotify Playback Integration
#### Entry Details
| Entry details    | Value                                                 |
| --- | ---- |
| **Date**         | 09/12/2026                                            |
| **Phase**        | 3 (Basic functionality development)                   |
| **Objective**    | Integrate Spotify music playback into the application |
| **AI Tool**      | ChatGPT                                               |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
AI assistance was requested to understand and implement the Spotify Web Playback SDK within the application, including music playback, playback controls and synchronization with the application's individual and collaborative playback functionalities.

## 9. Strengthening Application Security
#### Entry Details
| Entry details    | Value                                                                 |
| --- | ---- |
| **Date**         | 08/12/2026                                                            |
| **Phase**        | 3 (Basic functionality development)                                   |
| **Objective**    | Improve application security through CSRF protection and route guards |
| **AI Tool**      | ChatGPT                                                               |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
AI assistance was requested to strengthen the application's existing security mechanisms through CSRF protection and Angular route guards, ensuring that protected resources and functionalities are only accessible under the appropriate conditions.

## 10. HTTP Interceptor Design
#### Entry Details
| Entry details    | Value                                 |
| --- | ---- |
| **Date**         | Not recorded                          |
| **Phase**        | 3 (Basic functionality development)   |
| **Objective**    | Design a centralized HTTP interceptor |
| **AI Tool**      | ChatGPT                               |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
AI assistance was requested to design an HTTP interceptor that centralizes common aspects of communication between the frontend and backend, simplifying request management and ensuring consistent application-wide behavior.

## 11. Frontend Component Refactoring and Reusability
#### Entry Details
| Entry details    | Value                                                                 |
| --- | ---- |
| **Date**         | Not recorded                                                          |
| **Phase**        | 3 (Basic functionality development)                                   |
| **Objective**    | Refactor frontend components into independent and reusable components |
| **AI Tool**      | ChatGPT                                                               |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
AI assistance was requested to identify opportunities for refactoring existing frontend components into independent and reusable components, reducing code duplication and improving the maintainability, modularity and consistency of the application.

## 12. Angular Material Style Customization
#### Entry Details
| Entry details    | Value                                                                            |
| --- | ---- |
| **Date**         | Not recorded                                                                     |
| **Phase**        | 3 (Basic functionality development)                                              |
| **Objective**    | Customize Angular Material components to match the application's visual identity |
| **AI Tool**      | ChatGPT                                                                          |
| **Tool version** | GPT-6 |

#### Tool Configuration
| Setting | Value |
| --- | --- |
| **Model** | GPT-6 |
| **Reasoning level** | Not specified |
| **Interaction mode** | Interactive chat |
| **Agent mode** | Not used |
| **Plan mode** | Not used |
| **Web search** | Not used for development assistance |
| **Connected tools** | None used |

#### Usage
AI assistance was requested to understand how to customize the default styles of Angular Material components and adapt their appearance to the application's visual identity, maintaining a consistent user interface throughout the different views.


## 13. Application Pop-Ups
#### **Entry Details**
| Entry details    | Value                                            |
| ---------------- | ------------------------------------------------ |
| **Date**         | 16/12/2026                                    |
| **Phase**        | 3 (Basic functionality development)              |
| **Objective**    | Design and implementation of application pop-ups |
| **AI Tool**      | ChatGPT                                          |
| **Tool version** | GPT-6.2                                   |

#### **Tool Configuration**

| Setting              | Value          |
| -------------------- | -------------- |
| **Model**            | GPT-6.2        |
| **Reasoning level**  | Not available  |
| **Interaction mode** | Conversational |
| **Agent mode**       | Not used       |
| **Plan mode**        | Not used       |
| **Web search**       | Disabled       |
| **Connected tools**  | None used      |

#### **Usage**
ChatGPT was used to assist in the design and implementation of the application's pop-ups, particularly those related to message management in the administration portal and the contact form. The assistance focused on maintaining visual consistency with Music Fever's design, improving the layout, validating user inputs, and providing feedback after user actions.

## 14. Refactoring CSS
#### Entry Details
| Entry details    | Value                                                                             |
| ---------------- | --------------------------------------------------------------------------------- |
| **Date**         | 19/12/2026                                                                        |
| **Phase**        | 3 (Basic functionality development)                                               |
| **Objective**    | Refactor and optimise frontend styles while preserving the existing visual design |
| **AI Tool**      | ChatGPT                                                                           |
| **Tool version** | Not available                                                                     |

#### Tool Configuration
| Setting              | Value                            |
| -------------------- | -------------------------------- |
| **Model**            | GPT-6.2                          |
| **Reasoning level**  | Not specified                    |
| **Interaction mode** | Conversational                   |
| **Agent mode**       | Disabled                         |
| **Plan mode**        | Disabled                         |
| **Web search**       | Disabled                         |
| **Connected tools**  | File analysis and image analysis |

#### Usage
AI assistance was used to review the application's styles, identify duplicated CSS, centralise reusable styles and define colour variables to facilitate future theme implementation. The proposed changes were implemented and visually reviewed to preserve the original appearance of the application.

## 15. Responsive Feature
#### Entry Details

| Entry details    | Value                                                          |
| ---------------- | -------------------------------------------------------------- |
| **Date**         | 19/12/2026                                                     |
| **Phase**        | 3 (Basic functionality development)                            |
| **Objective**    | Adapt the application's interface to mobile and tablet devices |
| **AI Tool**      | ChatGPT                                                        |
| **Tool version** | Not available                                                  |

#### Tool Configuration

| Setting              | Value                            |
| -------------------- | -------------------------------- |
| **Model**            | GPT-6.2                          |
| **Reasoning level**  | Not specified                    |
| **Interaction mode** | Conversational                   |
| **Agent mode**       | Disabled                         |
| **Plan mode**        | Disabled                         |
| **Web search**       | Disabled                         |
| **Connected tools**  | File analysis and image analysis |

#### Usage
AI assistance was used to adapt the application's interface to different screen sizes, with particular emphasis on mobile usability. This included reorganising navigation, adapting components and adjusting layouts while preserving the original desktop design and existing functionality. Visual feedback was provided throughout the process to refine the resulting interface.

## 16. Docker & Documentation
### 16.1 Docker Packaging
#### Entry Details
| Entry details    | Value                                                |
| ---------------- | ---------------------------------------------------- |
| **Date**         | 21/12/2026                                           |
| **Phase**        | 3 (Basic functionality development)   |
| **Objective**    | Application packaging with Docker and Docker Compose |
| **AI Tool**      | ChatGPT                                              |
| **Tool version** | Not available                                        |

#### Tool Configuration
| Setting              | Value          |
| -------------------- | -------------- |
| **Model**            | GPT-6.2        |
| **Reasoning level**  | Not available  |
| **Interaction mode** | Conversational |
| **Agent mode**       | Not used       |
| **Plan mode**        | Not used       |
| **Web search**       | Yes            |
| **Connected tools**  | Web search     |

#### Usage
AI assistance was used to understand and implement the application packaging process using Docker and Docker Compose. It also helped resolve issues related to application startup, database initialization, authentication, Spotify account connections and environment variable configuration, ensuring that sensitive credentials were not included in the published artifacts.

### 16.2 Continuous Delivery
#### **Entry Details**
| Entry details    | Value                                                  |
| ---------------- | ------------------------------------------------------ |
| **Date**         | 21/12/2026                                             |
| **Phase**        | 3 (Basic functionality development)   |
| **Objective**    | Continuous delivery and automated artifact publication |
| **AI Tool**      | ChatGPT                                                |
| **Tool version** | Not available                                          |

#### **Tool Configuration**
| Setting              | Value           |
| -------------------- | --------------- |
| **Model**            | GPT-6.2         |
| **Reasoning level**  | Not available   |
| **Interaction mode** | Conversational  |
| **Agent mode**       | Not used        |
| **Plan mode**        | Not used        |
| **Web search**       | Not verified    |
| **Connected tools**  | None identified |

#### **Usage**
AI assistance was used to design and configure a continuous delivery workflow that automates the generation and publication of Docker images and Docker Compose OCI artifacts. It also provided guidance on version management, DockerHub publication and the validation of development and manually triggered builds, as well as preparing the future release procedure.

### 16.3 Execution Environments and Documentation
#### **Entry Details**
| Entry details    | Value                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------- |
| **Date**         | 21/12/2026                                                                                |
| **Phase**        | 3 (Basic functionality development)   |
| **Objective**    | Execution environment configuration, sample data initialization and project documentation |
| **AI Tool**      | ChatGPT                                                                                   |
| **Tool version** | Not available                                                                             |

#### **Tool Configuration**
| Setting              | Value                                |
| -------------------- | ------------------------------------ |
| **Model**            | GPT-6.2                              |
| **Reasoning level**  | Not available                        |
| **Interaction mode** | Conversational                       |
| **Agent mode**       | Not used                             |
| **Plan mode**        | Not used                             |
| **Web search**       | Yes                                  |
| **Connected tools**  | Web search and uploaded file reading |

#### Usage
AI assistance was used to adapt the application to different execution scenarios, allowing developers to enable or disable sample data initialization while preserving existing database contents. It also helped prepare and review the README documentation covering Docker execution, environment variables, database configuration, continuous delivery and versioning, ensuring alignment with the project requirements.
