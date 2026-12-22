# 🎼 Music Fever: A Web Application for Music Streaming with a new way of Sharing Music in Collaborative Sessions
![Logo](/docs/src/better_logo.png)

## 👋 Presentation
Music Fever is a music-streaming web application that includes the main features offered by platforms such as Spotify or Apple Music: searching for and listening to your favourite artists, albums, and songs, as well as creating playlists to enjoy them all together. The app’s main new feature is the ability to create rooms where users can listen to music with their friends through a shared and equitable listening queue. The app will also have administrator accounts whose main responsibilities will include answering users’ questions and adding new music to the app’s database. 

## 🚀 Version 0.1.0
Music Fever is currently on version 0.1.0 (released on 22/12/2026). This version includes all the features implemented during Phase 3 of the project, establishing the core foundations required for the application to be fully functional.

### 📦 Features
#### Core Music Streaming Features
- All users can search for artists, albums and songs.
- Registered users can listen to music and create their own private playlists.
- Registered users can access and edit their profiles.
- Access to the information page, which explains in detail how rooms work and the other features of the application.
- Access to the application's blog, Instagram account and repository.
- Access to the application's Privacy Policy and Terms of Service.

#### Room Creation and Management
- Registered users can create rooms and share their access codes so that anyone can join.
- All users can join a room.
- Registered users can view their room history (both hosted and joined rooms) from their user profiles.
- Within a room, all participants can add music to the queue, which follows the Fair Priority policy.
- Hosts can add music either as a host (placing the song at the front of the queue) or as a participant (following the Fair Priority policy).

#### Music Playback
- Registered users can link their Spotify Premium accounts to their Music Fever accounts to listen to music.
- Once connected, users can freely play music.
- When a song ends, the next song is played automatically.
- An interactive progress slider displays the song's duration and playback progress, allowing users to seek to any point in the song.

#### Application Error Pages
- Error pages follow Music Fever's visual identity.

#### Responsive Design
- The application is designed to adapt to different devices and screen sizes.

#### Admin Portal
- Administrators can access the admin portal.
- Administrators can read requests and questions submitted by users.
- Administrators can ban or unban songs, preventing banned songs from being played anywhere within Music Fever.
- Administrators can create playlists that can be played and used by any registered user.

> [!NOTE]
> Registered users without a linked Spotify account can simulate music playback. They can play songs, add them to the queue and skip between tracks using the music player, but no actual audio will be played. This functionality is provided due to the terms of use and restrictions imposed by the Spotify API, which limit access to five Spotify accounts registered in the Developer Dashboard.

To view the features in greater detail, you can consult the following [document](/docs/features_v0.1.0.md)

To view the changes and the current implementation status of the application's features, please refer to the following [document](/docs/feature_tracker.md).

### 📸 Screenshots
The following screenshots showcase the application's design following the release of version 0.1.0.

![Home Greetings](/docs/src/phase3_screenshots/home_registered.png)

![Search Feature](/docs/src/phase3_screenshots/search_results.png)

![Player](/docs/src/phase3_screenshots/player.png)

![Room Lobby](/docs/src/phase3_screenshots/rooms_lobby.png)

![Host Overview](/docs/src/phase3_screenshots/host_overview.png)

### 🎬 Application Showcase
The following video showcases the application's main features and functionality following the release of version 0.1.0.

[![Music Fever - Phase 3 Demo](https://img.youtube.com/vi/whrip9milpE/0.jpg)](https://youtu.be/whrip9milpE)


### 🐳 DockerHub Publication
The Docker image and Docker Compose OCI artifact are available on DockerHub with the `0.1`, `0.1.0`, `latest` and `dev` tags.

**Docker image**
![Docker image tags](/docs/src/docker_image.png)

**Docker Compose OCI artifact**
![Docker Compose OCI tags](/docs/src/docker_oci.png)

### 🔮 Future Versions
It should be noted that the application is still under development. The following features are planned for future versions:
- Introduction of general application statistics.
- Introduction of personalised user statistics.
- Introduction of application-specific statistics for administrators.
- Real-time communication via WebSockets to update the number of pending requests for administrators and room information.
- Email communication between administrators and users.
- Ability for users to link their Apple Music accounts to their Music Fever accounts.
- Advanced search functionality.
- Automated integration of new music releases every Friday.

## 📑 Content Guide
- [State of the Art](/docs/state_of_art.md)
- [Project Initiation](/docs/project_initiation.md)
- [Development Guide](/docs/development_guide.md)
- [Installation and Execution Guide](/docs/app_execution.md)
- [Project Tracking](/docs/tracking.md)
- [AI as a Development Ally](/docs/ai_docs/AI_usage.md)
- [Authors](/docs/authors.md)
- [License](/LICENSE)
