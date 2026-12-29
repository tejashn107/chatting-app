# Pulse Chat — Project Report

## 1. Overview

**Pulse Chat** is a lightweight, responsive Flutter messaging application built with **Material 3** (`useMaterial3: true`) and zero heavy external package dependencies. It demonstrates clean state management, adaptive light and dark theming, searchable conversation lists with unread badges, and a full-featured chat view with message bubbles, timestamps, keyboard inset handling, and automatic scrolling.

---

## 2. Objectives

- Deliver an immediately compilable Flutter project using only the core Flutter SDK (`flutter`) and standard `flutter_lints` for static analysis.
- Implement a modern Material 3 design system supporting seamless runtime **Light / Dark** theme switching.
- Provide a smooth three-screen user journey:
  1. **Login Screen** (`LoginScreen`)
  2. **Conversations List** (`ChatsListScreen`)
  3. **Active Conversation** (`ChatScreen`)
- Ensure clean separation of data models, UI components, and automated widget tests.

---

## 3. Architecture & File Structure

```text
pulse_chat/
├── pubspec.yaml                     # Minimal Flutter Material 3 configuration
├── lib/
│   ├── main.dart                    # PulseChatApp, PulseThemeScope, ThemeToggleIconButton
│   ├── models/
│   │   └── chat_models.dart         # ChatRoom, ChatMessage, ChatTimeFormatter, SampleChatData
│   └── screens/
│       ├── login_screen.dart        # Display name validation & entry flow
│       ├── chats_list_screen.dart   # Searchable conversation list, unread badges, new chat
│       └── chat_screen.dart         # Message bubbles, timestamps, send bar, keyboard & auto-scroll
├── test/
│   └── widget_test.dart             # Unit & widget tests covering models, theme, search, and chat
└── docs/
    ├── PROJECT_REPORT.md            # This project report
    └── screenshots/                 # Screenshot assets directory
```

---

## 4. Key Features Implemented

### 4.1 Material 3 Theme & Light/Dark Toggle (`lib/main.dart`)
- Configured with `ColorScheme.fromSeed` (`0xFF4F46E5`) for both light and dark brightness modes.
- `PulseThemeScope` (`InheritedWidget`) exposes the current `ThemeMode` and toggle callback across all routes.
- `ThemeToggleIconButton` is available in the app bar of every screen.

### 4.2 Data Models (`lib/models/chat_models.dart`)
- **`ChatMessage`**: Immutable message entity containing `id`, `senderId`, `senderName`, `text`, `timestamp`, `isMe`, and `isRead` with `copyWith`.
- **`ChatRoom`**: Immutable conversation entity containing `id`, `name`, `subtitle`, `avatarColorSeed`, `messages`, `isOnline`, and `unreadCount`, along with computed `initials`, `lastMessage`, `lastMessagePreview`, and `lastActivity`.
- **`ChatTimeFormatter`**: Formats `HH:mm` message clocks, relative room timestamps (`Yesterday`, weekday names, `dd/MM`), and conversation date separators (`Today`, `Yesterday`).

### 4.3 Login Screen (`lib/screens/login_screen.dart`)
- Centered, scroll-safe layout (`ConstrainedBox(maxWidth: 420)`) compatible with mobile and desktop viewports.
- `TextFormField` with display name validation (non-empty, minimum 2 characters) and keyboard `TextInputAction.done` submission.
- `"Enter Chat"` `FilledButton` routes to `ChatsListScreen` via `pushReplacement`.

### 4.4 Searchable Chats List (`lib/screens/chats_list_screen.dart`)
- Live search bar filtering conversations by contact name, subtitle, or message body, with a one-tap clear button and empty-state prompt.
- Unread count badges on individual rooms plus an aggregate unread pill in the header.
- Online presence indicators and automatic sorting by latest message timestamp.
- Floating Action Button to start a new conversation via dialog.

### 4.5 Chat Screen (`lib/screens/chat_screen.dart`)
- **Message Bubbles**: Distinct left/right alignment, tailored bubble corner radii, sender labels on incoming messages, `HH:mm` timestamps, read-receipt check icons, and calendar day headers.
- **Send Bar**: Multi-line `TextField` (`minLines: 1`, `maxLines: 4`) inside a `SafeArea` with an enabled/disabled `IconButton.filled` send action.
- **Keyboard Handling & Auto-Scroll**: Uses `WidgetsBindingObserver.didChangeMetrics` to detect software keyboard appearance (`viewInsets.bottom`), drag-to-dismiss / tap-to-unfocus behavior, and `ScrollController` post-frame scrolling on open, send, and simulated reply.

---

## 5. Screenshots

> Capture screenshots on a simulator, emulator, or desktop target and save them in `docs/screenshots/` using the filenames below.

### 5.1 Login Screen
| Light Mode | Dark Mode |
| :---: | :---: |
| ![Login Screen - Light](screenshots/login_screen_light.png) | ![Login Screen - Dark](screenshots/login_screen_dark.png) |

### 5.2 Chats List Screen
| Light Mode | Dark Mode |
| :---: | :---: |
| ![Chats List - Light](screenshots/chats_list_light.png) | ![Chats List - Dark](screenshots/chats_list_dark.png) |

### 5.3 Chat Screen
| Light Mode | Dark Mode |
| :---: | :---: |
| ![Chat Screen - Light](screenshots/chat_screen_light.png) | ![Chat Screen - Dark](screenshots/chat_screen_dark.png) |

---

## 6. Verification & Commands

Run the standard Flutter verification suite from the project root:

```bash
flutter pub get
flutter analyze
flutter test
```

---

## 7. Future Enhancements

- Persist messages and theme preferences locally (e.g., SQLite / `shared_preferences`).
- Connect to a real-time WebSocket or Firebase backend for live multi-user messaging.
- Add typing indicators, message reactions, and media attachment previews.
