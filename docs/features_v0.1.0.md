# ✨ Features (0.1.0 Version)
This document provides a more detailed overview of the core features introduced in version 0.1.0 of Music Fever. These features are demonstrated in the demo video available in the corresponding section of the README. Here, they are explained in greater detail, including screenshots of the user interface and UML diagrams illustrating some of the underlying logic.

## 🏠 Static Information: Home, Info and Policy Pages
Static pages provide different types of information to the user. Starting with the Home page, this is the application's landing page, providing direct access to all its features and a general overview of what users can do in Music Fever. It also contains a brief explanation of rooms, the core and most important feature of the application, with two shortcuts to either create or join a room.

Depending on whether the user is registered or not, the page displays either a default welcome message or a personalised greeting for the registered user.

![Home – Unregistered user](/docs/src/phase3_screenshots/home_unregistered.png)

![Home – Registered user](/docs/src/phase3_screenshots/home_registered.png)

![Home Bottom Section](/docs/src/phase3_screenshots/home_bottom.png)

The Info page provides a more detailed explanation of what rooms are. It describes the rules and principles governing the room system, the steps to follow to make the most of it, situations in which rooms may be useful, and some warnings that should be considered to fully access their functionality. Like the Home page, it provides direct access to creating or joining a room, allowing users to put this knowledge into practice immediately. It also includes a brief section explaining the application's basic features, which do not require as much explanation as Music Fever's room system.

![Information – Section 1](/docs/src/phase3_screenshots/info_p1.png)

![Information – Section 2](/docs/src/phase3_screenshots/info_p2.png)

![Information – Section 3](/docs/src/phase3_screenshots/info_p3.png)

![Information – Section 4](/docs/src/phase3_screenshots/info_p4.png)

Finally, the Privacy and Terms pages are accessible from the application's footer. These entirely static pages present the privacy policies and terms of use governing the application, stating that Music Fever is a non-profit application developed as part of a Bachelor's Thesis. They also cover aspects such as stored personal data, the handling of connected Spotify sessions, and the privacy of this information.

![Privacy](/docs/src/phase3_screenshots/privacy.png)

![Terms](/docs/src/phase3_screenshots/terms.png)

## 🔍 Search Feature
The search feature is one of the most fundamental features of any music streaming application, as it allows users to find the songs they want to listen to or add to a playlist or playback queue. Music Fever's search functionality relies on Spotify's own search engine, querying its external server when the requested data is not yet stored in the application's internal database.

Music Fever's search feature is always available, regardless of the user type. It is located in the top horizontal header of the application, which is present on most pages, except for login and error pages and when inside a room.

![Search bar location](/docs/src/phase3_screenshots/search_bar_location.png)

When a search query is entered and submitted (either by pressing Enter or clicking the magnifying glass icon), the user is redirected to a new Search section, which appears in the vertical navigation menu on the left-hand side of the application (represented by the magnifying glass icon in the bottom navigation menu on mobile devices). The page displays the search results alongside a message inviting users to click on a text link if they cannot find what they are looking for. This triggers a new search, this time connecting directly to Spotify's server.

The results are displayed as small interactive cards that allow users to navigate to the corresponding pages (in the case of artist or album cards) or play a track if they are logged in.

![Search results](/docs/src/phase3_screenshots/search_results.png)

When accessing an artist's page by clicking on the corresponding card, a new page displays the artist's information: name, genres, image, listeners, albums and popular tracks. From this page, users can access any of the artist's albums to view its information or play and add popular tracks, provided they are logged in.

![Artist – Albums](/docs/src/phase3_screenshots/artist_albums.png)

![Artist – Popular tracks](/docs/src/phase3_screenshots/artist_popular_tracks.png)

When accessing an album page by clicking on its corresponding card (either from the search results page or from the corresponding tab on the artist's page), the main information about the album is displayed: cover artwork, artist, release date, genre, number of tracks and a complete tracklist. As in the previous interfaces, users can play tracks, add them to the queue, set them to play next or add them to a playlist, provided they are logged in. Otherwise, a shortcut to the Login page is displayed.

![Album – Unregistered user](/docs/src/phase3_screenshots/album_unregistered.png)

![Album – Registered user](/docs/src/phase3_screenshots/album_registered.png)

It is also worth noting that users can navigate directly from the album page to the artist's page by clicking on the artist's name.

## 🔐 Login & Register Feature
Authentication in Music Fever is relatively straightforward. To register in the application, users only need a unique username, a contact email address and a password to access their account in the future. However, several restrictions must be taken into account:
- The username may only contain letters, numbers and underscores (\_).
- The username must contain at least three characters.
- The email address must contain all the required components of a valid email address: `local_part@domain.top_level_domain`.
- No two Music Fever accounts can be associated with the same email address.

![Register](/docs/src/phase3_screenshots/register.png)

Users can log in to the application using either their email address or their username, selecting their preferred login method directly from the Login page. In both cases, the password associated with the account must be entered to gain access.

![Login](/docs/src/phase3_screenshots/login.png)

On both authentication pages, if a login attempt fails due to incorrect credentials, or if registration fails because the username or email address is already in use or does not meet the previously specified requirements, the user is notified through an error message displayed directly in the user interface.

## 👤 Profile Feature
Registered users can access their profile to view their personal information, room history and a preview of their application statistics (a feature not implemented in this version). Initially, the profile displays the profile picture, username, email address and account creation date. Only the profile picture and email address can be modified by clicking the Edit Profile button. The profile also displays the account's connection status with an external music streaming service (currently, only Spotify is supported). From Edit Profile, users can link their Music Fever account to a Spotify account or disconnect it.

![Profile – Section 1](/docs/src/phase3_screenshots/profile_p1.png)

![Profile – Section 2](/docs/src/phase3_screenshots/profile_p2.png)

![Edit Profile](/docs/src/phase3_screenshots/edit_profile.png)

The My Rooms tab contains the history of all rooms created or joined by the user. These rooms are displayed as interactive cards, similar to the artist, album and track cards in the search feature, allowing users to access the information of the selected room.

![Profile – My Rooms tab](/docs/src/phase3_screenshots/profile_rooms_overview.png)

The room information displayed varies depending on whether the user was the host or a participant. In both cases, a brief overview displays the room code, host's username, creation date and number of participants. Users can also access the Participants tab to view everyone who joined the room, and the Your Songs tab, which contains all the tracks they added to the room's playback queue, regardless of whether they were eventually played.

![Room overview – Participants](/docs/src/phase3_screenshots/room_participants.png)

![Room overview – My Songs](/docs/src/phase3_screenshots/room_your_songs.png)

In addition to the information described above, the room host can access the Played Songs tab, which displays all the tracks played in the room, including their playback time and the user who added them, as well as the room statistics tab (a feature not implemented in this version).

![Room overview – Played Songs](/docs/src/phase3_screenshots/room_played_songs.png)

![Room overview – Stats](/docs/src/phase3_screenshots/room_stats.png)

## 🎵 Player Feature
The Player feature is only available to registered Music Fever users. This feature is divided into two main areas: the playback logic of the user's personal player and the creation of personal playlists to organise their favourite tracks.

Starting with the playback queue, it has already been explained how it can be modified by searching for tracks using the application's Search feature. From either the Player page or the mini-player located in the top horizontal header, users can play or pause the current track or skip to the next one. The Player page also allows users to view the current playback progress, seek through the track or return to the previous one. Additionally, users can view the playback queue and select playlists to play, whether personal playlists or those provided by Music Fever.

![Player](/docs/src/phase3_screenshots/player.png)

In the upper corner of the playlist container, there is a button to create a new playlist, which opens a new page containing a playlist creation form. The only mandatory requirement is to provide a name, meaning that users can also create empty playlists. An optional description and cover image can also be added.

From the same form, users can add tracks to the playlist through an integrated search bar, which works in the same way as the Search feature but with more compact displays (clicking on an artist only provides access to their albums). As tracks are added to the playlist, they can be viewed by expanding the tracklist in the interface. To save the playlist, users must click the Save Changes button, while the Discard Changes button clears the entered data after displaying a confirmation message.

![Playlist Editor](/docs/src/phase3_screenshots/playlist_editor.png)

Personal playlists can also be edited by clicking the Edit button (represented by a pencil icon) located on their corresponding cards in the user's playlist collection.

## 👥 Rooms Feature
Rooms are the defining feature of Music Fever. They introduce a new approach to music playback when friends or family gather together and add songs simultaneously. Through a new queue-ordering algorithm, the entire playback queue is managed fairly, allowing everyone to focus on having fun.

When accessing the Rooms section, users are presented with two options: creating a room or joining an existing one. To create a room, users must be registered and, ideally, have their Music Fever account connected to a Spotify Premium account to enable music playback.

> [!NOTE]\
> Due to Spotify's Playback API limitations, only five Spotify accounts can be connected to the application, and these must be registered in the application's Spotify dashboard. For this reason, simulated music playback is supported in both the personal player and rooms. A warning message is displayed before creating a room or when playing a track through the Search feature.

![Rooms lobby](/docs/src/phase3_screenshots/rooms_lobby.png)

On the other hand, the only requirement for joining a room is having the code of an active room. Registered Music Fever users join using their username, while anonymous users join as guests and can optionally choose a username for the room, provided it is not already being used by another participant. If no username is specified, the application automatically generates one based on the date and time the user joins the room.

![Create Room](/docs/src/phase3_screenshots/create_room.png)

![Join Room](/docs/src/phase3_screenshots/join_room.png)

Once inside a room, all available actions are displayed. Participants can view the currently playing track and the playback queue, and use an integrated search bar to add tracks to the queue. They can also view the host's username, the room code and the number of connected participants.

In addition to these features, the host can control playback by skipping to the next or previous track, pausing playback or seeking through the current track. The host can also view the selected default playlist and choose whether to add tracks as a participant (following the queue-ordering algorithm) or as a host (placing them at the beginning of the queue).

The host also has access to the room's QR code, which can be downloaded as a PNG file for printing, or can copy the room code to the clipboard to share it with anyone who wishes to join.

![Room – Host view](/docs/src/phase3_screenshots/host_overview.png)

![Room – Participant view](/docs/src/phase3_screenshots/participant_overview.png)

Participants can leave the room whenever they wish and rejoin using either the room code or the QR code. The host, however, can only close the room, automatically disconnecting all remaining participants.

## ▶️ Playback Feature
The Playback feature allows users to connect their Music Fever account to Spotify, enabling music playback directly within Music Fever. As previously described in the Profile section, users can link their Music Fever account to a Spotify account by editing their profile and completing Spotify's authentication process. This establishes a connection with the application's music players, allowing music to be played directly within Music Fever.

This integration embeds Spotify's player functionality into Music Fever's players, enabling users to play tracks and control their playback state directly through the application's user interface.

## ❓ FAQ Feature
The Frequently Asked Questions (FAQ) page displays the most common questions submitted to Music Fever's administrators, helping users resolve their doubts. Both registered and anonymous users can access this page to find answers to their questions, provided they have already been addressed.

![FAQ – Normal User view](/docs/src/phase3_screenshots/faq_user.png)

Administrators, on the other hand, can create new Q&A cards, edit existing ones or hide questions from the user view.

![FAQ – Admin User view – Section 1](/docs/src/phase3_screenshots/faq_admin_p1.png)

![FAQ – Admin User view – Section 2](/docs/src/phase3_screenshots/faq_admin_p2.png)

## 🛡️ Admin Portal
Instead of a Profile page, administrators have access to an Admin Portal, where they can perform most of their administrative tasks. These include blocking tracks (preventing them from being played by any user within the application, even if they appear in search results), reviewing user requests and questions submitted through the Contact Us feature, and managing Spotify accounts connected to the application's dashboard (a restriction to be implemented in future versions of the application).

![Admin portal – Profile](/docs/src/phase3_screenshots/admin_profile.png)

![Admin portal – Track Moderation](/docs/src/phase3_screenshots/admin_track_moderation.png)

![Admin portal – Inbox](/docs/src/phase3_screenshots/admin_inbox.png)

![Admin portal – Users](/docs/src/phase3_screenshots/admin_users.png)

## ✉️ Contact Us
Users can submit questions, report issues or send feedback through the Contact Us feature. Messages are classified by category and sent to the Admin Portal, where administrators can review and manage them.

![Contact Us Pop-up](/docs/src/phase3_screenshots/contact_us.png)

## ⚠️ Error Page
The application provides a dedicated error page that informs users when an error occurs or a requested page cannot be accessed, allowing them to return to the application.

![Error](/docs/src/phase3_screenshots/error.png)

## 🔗 External Links
Through the images and links in the application's footer, users can access the Music Fever blog, GitHub repository and Instagram profile.

[<-- Back to README](../README.md)