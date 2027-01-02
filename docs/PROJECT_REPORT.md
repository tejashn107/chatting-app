# Pulse Chat – A Chatting Application using Flutter

**Srishyla Education Trust (R) — GM UNIVERSITY**
*(Established under the Karnataka State Act No. 19 of 2023)*
Post Box no-4, PB Road, Davangere-577006
**FACULTY OF ENGINEERING AND TECHNOLOGY**
**SCHOOL OF COMPUTER SCIENCE AND ENGINEERING**
**DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING**

---

| Field | Details |
| :--- | :--- |
| **Course** | Mobile Applications |
| **Project Title** | Pulse Chat – A Chatting Application using Flutter |
| **Name of the Student** | **Tejas H N** |
| **USN** | **U25E01CS156** |
| **Semester** | 3rd |
| **Academic Year** | 2026–27 |
| **Faculty In-Charge** | Arihant |
| **Date of Submission** | 02-01-2027 |
| **Printable PDF Report** | [Pulse_Chat_Report_Tejas_HN.pdf](Pulse_Chat_Report_Tejas_HN.pdf) |

**Objective:** To design and develop a chatting application using Flutter for Android, desktop, and the web, and to publish its source code on GitHub.

**Learning Outcome:** Use Flutter widgets, colours, gradients, images, animations, and shapes to build the screens of an application, and manage its code with Git and GitHub.

---

## Abstract

Chatting applications must render new messages immediately, keep prior conversations accessible, and adapt cleanly across mobile and wide-screen viewports. **Pulse Chat** is a cross-platform chatting application built with **Flutter** and **Material 3** (`useMaterial3: true`) from a single Dart codebase targeting Android, Windows desktop, and the web.

The application provides display-name login with form validation, a searchable and filterable conversation list (*All*, *Unread*, and *Online*), gradient story rings with editable status notes (*Your Note*), unread message badges, direct and group chats, swipe-to-reply and quoted replies, interactive message reactions (Heart, Fire, Laugh, Surprised, and Clap), message copy and delete actions, conversation pinning, keyboard inset handling, and automatic scrolling. It supports both Light and Dark themes, along with a context-aware conversational reply generator (`ChatReplyGenerator`) and an animated typing indicator.

This report also documents core topics learnt in class: installing Flutter (`flutter doctor`), running the default counter app, composing widgets, customizing messages, colours, images, and shapes, and managing source history with Git and GitHub. All 8 automated unit and widget tests pass (`flutter test`), static analysis reports zero issues (`flutter analyze`), the web bundle compiles (`flutter build web`), and the source code is published on GitHub.

**Keywords:** Flutter, Dart, Material 3, Widgets, Chatting Application, Animations, Git, GitHub.

---

## 1. Introduction

### 1.1 Background
Chatting is one of the most common everyday uses of mobile and web devices. Although a messaging interface looks simple, it coordinates several engineering pieces: scrollable message lists, keyboard-aware text input, state updates, theming, search and filtering, and responsive layouts. Flutter allows all of these screens to be built from a single Dart codebase for Android, desktop, and web browsers.

### 1.2 Scope of the Project
- Runs from a single Flutter codebase across mobile, Windows desktop, and web browsers (`flutter build web`).
- Supports direct messages and group conversations with text, reactions, story notes, and quote replies.
- Includes a client-side context-aware reply engine (`ChatReplyGenerator`) with simulated typing indicators so the web and desktop builds are immediately interactive offline.

---

## 2. Problem Statement and Objectives

The objective was to design and implement a complete Flutter chatting application, verify it with automated tests, publish it to GitHub, and document the implementation with screenshots:
- Build modular screens with Flutter Material 3 widgets and smooth animations.
- Support sending, quoting, reacting to, copying, and deleting messages in direct and group chats.
- Support live search, unread badges, story previews, and Light/Dark theme switching.
- Keep the complete source code, screenshots, and revision history on GitHub.

---

## 3. Learning from the Class

### 3.1 Installing Flutter
```bash
flutter doctor
```

### 3.2 Running the Default App
```bash
flutter create first_app
cd first_app
flutter run
```

### 3.3 Core Widgets
| Name | Use |
| :--- | :--- |
| `StatelessWidget` | Renders immutable UI from its constructor inputs |
| `StatefulWidget` | Holds mutable state such as drafts, messages, and theme mode |
| `setState()` | Notifies Flutter to rebuild the affected widget subtree |
| `Scaffold`, `AppBar` | Provides standard page structure, top bar, and floating actions |
| `Row`, `Column` | Arranges child widgets horizontally or vertically |
| `Container` | Applies padding, gradients, borders, shadows, and rounded shapes |

### 3.4 Customizing a Simple Demo App
- **Message and colour:** Using `Container` with padding and background decoration.
- **Images & Icons:** Displaying icons/assets and gradient avatars.
- **Shapes:** Using `BoxDecoration` with `BoxShape.circle` and rounded `BorderRadius`.

### 3.5 Git and GitHub
```bash
git add .
git commit -m "Describe the change"
git push origin main
```

### 3.6 Application of Class Topics in Pulse Chat
| Class Topic | Usage in Pulse Chat |
| :--- | :--- |
| Default app entry | Starts from `main()` and `runApp(const PulseChatApp())` in `lib/main.dart` |
| Widgets | Composes `StoryRingAvatar`, `_ConversationTile`, `_AnimatedMessageBubble`, and `_MessageSendBar` |
| Messages | Styled gradient outgoing bubbles and elevated incoming bubbles with timestamps |
| Colours | Vibrant sunset-amber, coral, magenta, and violet palette with Light & Dark modes |
| Shapes | Circular story rings, pill filter chips, rounded message corners, and stadium unread badges |
| Commit and push | Entire source tree, tests, and screenshots hosted at `https://github.com/tejashn107/chatting-app` |

---

## 4. Design

### 4.1 System Architecture
| Module | File | Function |
| :--- | :--- | :--- |
| App Entry & Theme | `lib/main.dart` | `PulseChatApp`, `PulseThemeScope`, `PulsePalette`, `PulsePageRoute`, `StoryRingAvatar` |
| Data Models & Replies | `lib/models/chat_models.dart` | `ChatRoom`, `ChatMessage`, `ChatTimeFormatter`, `ChatReplyGenerator`, `SampleChatData` |
| Login Screen | `lib/screens/login_screen.dart` | Staggered entrance animations, display-name validation, gradient CTA |
| Chats List Screen | `lib/screens/chats_list_screen.dart` | Story rings, `Your Note`, search bar, filter pills, unread badges, pin/read/delete sheet |
| Chat Screen | `lib/screens/chat_screen.dart` | Gradient bubbles, custom wallpaper painter, swipe/quote reply, reactions, typing dots, auto-scroll |
| Automated Tests | `test/widget_test.dart` | Model unit tests and end-to-end widget interaction tests |

### 4.2 How a Message & Reply Are Processed
1. The user enters text in `_MessageSendBar` (optionally swiping right on an existing message to attach a quote).
2. `_sendMessage()` creates an immutable `ChatMessage`, clears the composer, and updates `_room` via `setState()`.
3. `_scrollToBottom()` smoothly scrolls the `ListView.builder` to the newest bubble.
4. `_scheduleContextualReply()` displays `_TypingIndicatorBubble` and invokes `ChatReplyGenerator.generate(...)` to produce a contextual reply matching greetings, questions, design/code topics, or quoted text.
5. `onRoomUpdated` propagates the updated `ChatRoom` back to `ChatsListScreen` so previews and unread counts stay synchronized.

---

## 5. Implementation

### 5.1 Tools and Environment
| Item | Details |
| :--- | :--- |
| Language | Dart (`3.13.5`) |
| Framework | Flutter (`3.47.6`, Material 3) |
| Target Platforms | Web (`flutter build web`), Windows Desktop, Android |
| Dependencies | Zero external runtime dependencies (`flutter` SDK only) |
| Testing & Linting | `flutter_test`, `flutter_lints` |
| Version Control | Git & GitHub |

### 5.2 Key Features
- **Login & Navigation:** Display name validation with `PulsePageRoute` slide-and-fade transitions.
- **Chats List:** Stories strip with `Your Note` editor, `All` / `Unread` / `Online` filter pills, live search, pin/mark-read/delete bottom sheet, and new conversation dialog.
- **Chat Thread:** Custom-painted geometric wallpaper, gradient outgoing bubbles, double-tap Heart reaction, long-press reaction/reply/copy/delete sheet, swipe-to-reply, quick reaction tray, and keyboard-aware auto-scroll.
- **Themes:** Seamless Light and Dark mode switching via `PulseThemeScope`.

### 5.3 Code Highlight (`lib/screens/chats_list_screen.dart`)
```dart
Container(
  key: ValueKey('unread_badge_${room.id}'),
  constraints: const BoxConstraints(minWidth: 24, minHeight: 24),
  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
  decoration: BoxDecoration(
    gradient: PulsePalette.buttonGradient,
    borderRadius: BorderRadius.circular(999),
  ),
  alignment: Alignment.center,
  child: Text(
    room.unreadCount > 99 ? '99+' : '${room.unreadCount}',
    style: theme.textTheme.labelSmall?.copyWith(
      color: Colors.white,
      fontWeight: FontWeight.w800,
    ),
  ),
)
```

---

## 6. Results

### 6.1 Screenshots & Live Web Website

#### Login & Live Web Browser
| Login (Light) | Login (Dark) | Live Flutter Web (`build/web` in Chrome) |
| :---: | :---: | :---: |
| ![Login Light](screenshots/login_screen_light.png) | ![Login Dark](screenshots/login_screen_dark.png) | ![Flutter Web Live](screenshots/web_browser_live.png) |

#### Chats List & Story Preview
| Chats List (Light) | Chats List (Dark) | Story Preview Modal |
| :---: | :---: | :---: |
| ![Chats List Light](screenshots/chats_list_light.png) | ![Chats List Dark](screenshots/chats_list_dark.png) | ![Story Preview](screenshots/story_preview.png) |

#### Direct Chat, Reactions & Wide Layout
| Chat Screen (Light) | Chat Screen (Dark) | Message Actions & Reactions |
| :---: | :---: | :---: |
| ![Chat Light](screenshots/chat_screen_light.png) | ![Chat Dark](screenshots/chat_screen_dark.png) | ![Message Actions](screenshots/message_actions.png) |

| Wide Web / Desktop Layout |
| :---: |
| ![Wide Web Chats](screenshots/web_wide_chats.png) |

#### Project on GitHub
| GitHub Repository (`tejashn107/chatting-app`) |
| :---: |
| ![GitHub Repository](screenshots/github_repo.png) |

### 6.2 Testing
| Suite | Tests | Verified Behaviour |
| :--- | :---: | :--- |
| Model & Reply Unit Tests | 2 | `ChatRoom` initials/preview formatting, `ChatReplyGenerator` contextual & group replies |
| Widget & Flow Tests | 6 | Light/dark toggle, login validation, search & filter pills, story preview, send/reply flow, new-chat dialog |
| **Total** | **8** | **All 8 tests pass (`flutter test`) + `flutter analyze` reports 0 issues** |

---

## 7. Conclusion and Future Scope

**Pulse Chat** demonstrates a complete, responsive Flutter Material 3 messaging application with expressive gradient styling, animations, searchable conversation management, and verified automated tests, published cleanly to GitHub.

**Future Scope:**
- Real-time multi-device WebSocket / Firebase Cloud Firestore synchronization.
- Push notifications and offline local persistence with SQLite/Hive.
- Media attachments and voice notes.

---

## 8. References
1. Flutter Documentation — https://docs.flutter.dev
2. Dart Language Documentation — https://dart.dev/language
3. Material 3 for Flutter — https://docs.flutter.dev/ui/design/material
4. `StatefulWidget` Class API — https://api.flutter.dev/flutter/widgets/StatefulWidget-class.html
5. Pro Git (Git & GitHub) — https://git-scm.com/book/en/v2

---

## 9. Project Links
- **GitHub Source Code:** https://github.com/tejashn107/chatting-app
- **Flutter Web Build Output:** [build/web](file:///d:/chatting/build/web/index.html) (`flutter build web`)
- **Printable Project Report PDF:** [Pulse_Chat_Report_Tejas_HN.pdf](Pulse_Chat_Report_Tejas_HN.pdf)
