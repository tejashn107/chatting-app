# Pulse Chat — Project Report

## 1. Overview

**Pulse Chat** is a colorful, animated Flutter messaging application built with **Material 3** (`useMaterial3: true`) and zero heavy external dependencies. It combines **WhatsApp-style messaging ergonomics** (story/status strip, filter pills, custom geometric chat wallpaper, read-receipt checkmarks, typing indicator, and scroll-to-bottom button) with a **vibrant Instagram-inspired gradient palette** (sunset amber, coral rose, magenta pink, electric violet, and deep indigo — with zero green accents) and rich UI motion.

---

## 2. Objectives

- Deliver an immediately compilable Flutter project using only the core Flutter SDK (`flutter`) and standard `flutter_lints` for static analysis.
- Style the app with a vibrant Instagram-inspired multi-stop gradient aesthetic across both **Light** and **Dark** themes.
- Include fluid animations across navigation (`PulsePageRoute`, `Hero` avatars), screen entrances, icon transitions, message bubble pop-ins, typing indicators, story previews, and interactive emoji reactions.
- Maintain clean separation of data models, UI components, and automated widget tests.

---

## 3. Architecture & File Structure

```text
pulse_chat/
├── pubspec.yaml                     # Minimal Flutter Material 3 configuration
├── lib/
│   ├── main.dart                    # PulsePalette, PulsePageRoute, StoryRingAvatar, PulseChatApp
│   ├── models/
│   │   └── chat_models.dart         # ChatRoom, ChatMessage, ChatTimeFormatter, SampleChatData
│   └── screens/
│       ├── login_screen.dart        # Staggered animated login, gradient branding & CTA
│       ├── chats_list_screen.dart   # Stories strip, search, filter pills, Hero avatars, badges
│       └── chat_screen.dart         # Gradient bubbles, custom wallpaper, reactions, typing, scroll
├── test/
│   └── widget_test.dart             # Model & widget tests covering theme, filters, stories, and chat
└── docs/
    ├── PROJECT_REPORT.md            # This project report
    └── screenshots/                 # Rendered application screenshots
```

---

## 4. Key Features Implemented

### 4.1 Instagram-Inspired Palette & Motion Primitives (`lib/main.dart`)
- **`PulsePalette`**: Sunset amber (`#F58529`), coral rose (`#FD5949`), magenta pink (`#DD2A7B`), electric violet (`#8134AF`), deep indigo (`#515BD4`), and electric cyan (`#38BDF8`) for online status and read receipts.
- **`PulsePageRoute`**: Custom slide-and-fade route transition (`340ms`, `Curves.easeOutCubic`).
- **`StoryRingAvatar`**: Gradient-ringed avatars with optional `Hero` transitions and glowing cyan online indicator.
- **`ThemeToggleIconButton`**: `AnimatedSwitcher` rotation-and-scale sun/moon toggle across every screen.

### 4.2 Login Screen (`lib/screens/login_screen.dart`)
- Ambient gradient glow orbs and a staggered `AnimationController` (`700ms`) animating the gradient badge, `ShaderMask` title, and card entrance.
- Display name form validation with a tactile `AnimatedScale` gradient `"Enter Chat"` button.

### 4.3 Chats List Screen (`lib/screens/chats_list_screen.dart`)
- **Stories / Status Strip**: Horizontal Instagram-style gradient avatar rings; tapping any ring opens a spring-scaled Story Preview dialog with a direct `"Reply in Chat"` action.
- **Search & Filter Pills**: Live keyword search plus animated `All`, `Unread`, and `Online` filter pills.
- **Conversation List**: Staggered row entrance, `Hero` avatars, cyan double-check read receipts on outgoing previews, and gradient unread count badges.

### 4.4 Chat Screen (`lib/screens/chat_screen.dart`)
- **Custom Geometric Wallpaper**: Subtle non-green gradient wash and repeating geometric accents painted behind the thread.
- **Animated Gradient Bubbles**: Outgoing messages feature multi-stop Instagram gradients with `ScaleTransition` + `SlideTransition` entrance animations; incoming messages display sender-colored labels and elevated Material 3 surfaces.
- **Emoji Reactions & Typing Indicator**: Double-tap (`❤️`) or long-press any bubble for a floating reaction bar (`❤️`, `🔥`, `😂`, `😮`, `👏`), plus a 3-dot bouncing typing indicator before simulated replies arrive.
- **Send Bar & Keyboard Handling**: Pill-shaped composer with quick emoji tray, animated gradient send button, `WidgetsBindingObserver` keyboard scroll adjustments, and a floating scroll-to-bottom button.

---

## 5. Screenshots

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
