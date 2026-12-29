import 'package:flutter/material.dart';

/// Represents a single message inside a [ChatRoom].
@immutable
class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.senderId,
    required this.senderName,
    required this.text,
    required this.timestamp,
    required this.isMe,
    this.isRead = true,
    this.reaction,
    this.replyToSender,
    this.replyToText,
  });

  final String id;
  final String senderId;
  final String senderName;
  final String text;
  final DateTime timestamp;
  final bool isMe;
  final bool isRead;
  final String? reaction;
  final String? replyToSender;
  final String? replyToText;

  bool get hasReplyQuote =>
      replyToText != null && replyToText!.trim().isNotEmpty;

  ChatMessage copyWith({
    String? id,
    String? senderId,
    String? senderName,
    String? text,
    DateTime? timestamp,
    bool? isMe,
    bool? isRead,
    String? reaction,
    bool clearReaction = false,
    String? replyToSender,
    String? replyToText,
  }) {
    return ChatMessage(
      id: id ?? this.id,
      senderId: senderId ?? this.senderId,
      senderName: senderName ?? this.senderName,
      text: text ?? this.text,
      timestamp: timestamp ?? this.timestamp,
      isMe: isMe ?? this.isMe,
      isRead: isRead ?? this.isRead,
      reaction: clearReaction ? null : (reaction ?? this.reaction),
      replyToSender: replyToSender ?? this.replyToSender,
      replyToText: replyToText ?? this.replyToText,
    );
  }
}

/// Represents a conversation thread shown in the chats list and chat view.
@immutable
class ChatRoom {
  const ChatRoom({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.avatarColorSeed,
    required this.messages,
    this.gradientColors = const [
      Color(0xFFF58529),
      Color(0xFFDD2A7B),
      Color(0xFF8134AF),
    ],
    this.isOnline = false,
    this.isPinned = false,
    this.unreadCount = 0,
    this.storyNote,
    this.updatedAt,
  });

  final String id;
  final String name;
  final String subtitle;
  final Color avatarColorSeed;
  final List<Color> gradientColors;
  final List<ChatMessage> messages;
  final bool isOnline;
  final bool isPinned;
  final int unreadCount;
  final String? storyNote;
  final DateTime? updatedAt;

  /// Derives up to two uppercase initials from [name].
  String get initials {
    final parts = name
        .trim()
        .split(RegExp(r'\s+'))
        .where((part) => part.isNotEmpty)
        .toList();
    if (parts.isEmpty) return '?';
    if (parts.length == 1) {
      return parts.first
          .substring(0, parts.first.length >= 2 ? 2 : 1)
          .toUpperCase();
    }
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  /// Returns the most recent message in this room, if any.
  ChatMessage? get lastMessage => messages.isNotEmpty ? messages.last : null;

  /// Returns a single-line preview of the latest message.
  String get lastMessagePreview {
    final latest = lastMessage;
    if (latest == null) return 'Start a conversation';
    return latest.isMe ? 'You: ${latest.text}' : latest.text;
  }

  /// Returns the timestamp of the latest message or room update.
  DateTime? get lastActivity => lastMessage?.timestamp ?? updatedAt;

  ChatRoom copyWith({
    String? id,
    String? name,
    String? subtitle,
    Color? avatarColorSeed,
    List<Color>? gradientColors,
    List<ChatMessage>? messages,
    bool? isOnline,
    bool? isPinned,
    int? unreadCount,
    String? storyNote,
    DateTime? updatedAt,
  }) {
    return ChatRoom(
      id: id ?? this.id,
      name: name ?? this.name,
      subtitle: subtitle ?? this.subtitle,
      avatarColorSeed: avatarColorSeed ?? this.avatarColorSeed,
      gradientColors: gradientColors ?? this.gradientColors,
      messages: messages ?? this.messages,
      isOnline: isOnline ?? this.isOnline,
      isPinned: isPinned ?? this.isPinned,
      unreadCount: unreadCount ?? this.unreadCount,
      storyNote: storyNote ?? this.storyNote,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }
}

/// Represents a context-aware reply generated for a conversation.
@immutable
class GeneratedReply {
  const GeneratedReply({
    required this.senderId,
    required this.senderName,
    required this.text,
  });

  final String senderId;
  final String senderName;
  final String text;
}

/// Produces natural, context-aware conversational replies tailored to
/// the user's message, quoted context, and contact persona.
class ChatReplyGenerator {
  const ChatReplyGenerator._();

  static GeneratedReply generate({
    required ChatRoom room,
    required String userMessage,
    required String currentUserName,
    ChatMessage? quotedMessage,
  }) {
    final firstName = currentUserName.trim().split(RegExp(r'\s+')).first;
    final contactFirst = room.name.trim().split(RegExp(r'\s+')).first;
    final lower = userMessage.trim().toLowerCase();

    final sender = _resolveSender(room);
    final recentReplies = room.messages
        .where((m) => !m.isMe)
        .map((m) => m.text)
        .toList();

    String choose(List<String> candidates) {
      for (final option in candidates) {
        if (!recentReplies.contains(option)) return option;
      }
      return candidates[room.messages.length % candidates.length];
    }

    String buildReplyBody() {
      // 1. Greetings
      if (_matchesAny(lower, [
        'hi',
        'hello',
        'hey',
        'heyy',
        'good morning',
        'good afternoon',
        'good evening',
        'gm',
        'hola',
        'namaste',
      ])) {
        return choose([
          'Hey $firstName! Good to hear from you — how is your day going?',
          'Hi $firstName! Ready whenever you want to chat or review updates.',
          'Hey there $firstName! What are we working on right now?',
        ]);
      }

      // 2. How are you / small talk
      if (_matchesAny(lower, [
        'how are you',
        'how r u',
        'hows it going',
        "how's it going",
        'whats up',
        "what's up",
        'how doing',
      ])) {
        return choose([
          'Doing great, $firstName! Just wrapping up a few updates here — how about you?',
          'All good on my side! Feeling energized today. What are you up to?',
        ]);
      }

      // 3. Thanks / appreciation
      if (_matchesAny(lower, [
        'thank',
        'thanks',
        'thx',
        'appreciate',
      ])) {
        return choose([
          'Anytime, $firstName! Glad I could help — ping me if anything else comes up.',
          'You are very welcome, $firstName! Always happy to team up.',
        ]);
      }

      // 4. Goodbyes
      if (_matchesAny(lower, [
        'bye',
        'goodbye',
        'good night',
        'gn',
        'see you',
        'cya',
        'talk later',
      ])) {
        return choose([
          'Talk soon, $firstName! Have an awesome rest of your day.',
          'Catch you later, $firstName! Drop a message anytime.',
        ]);
      }

      // 5. Design / UI / Colors / Animations
      if (_matchesAny(lower, [
        'color',
        'colour',
        'theme',
        'dark',
        'light',
        'gradient',
        'instagram',
        'whatsapp',
        'animation',
        'anim',
        'ui',
        'design',
        'look',
        'style',
      ])) {
        return choose([
          'Love how vibrant the coral-magenta-violet palette looks! Dark mode makes those gradients really pop.',
          'The transitions and gradient bubbles feel super snappy now — want to tweak anything else in the UI?',
        ]);
      }

      // 6. Code / Flutter / Tests / GitHub
      if (_matchesAny(lower, [
        'flutter',
        'dart',
        'test',
        'bug',
        'error',
        'fix',
        'build',
        'github',
        'push',
        'repo',
        'code',
        'app',
        'work',
      ])) {
        return choose([
          'Just checked the latest build — widget tests and static analysis are green, and everything runs cleanly!',
          'Nice! Keep pushing updates to the repo and let me know which screen you want reviewed next.',
        ]);
      }

      // 7. Schedule / meetings / time
      if (_matchesAny(lower, [
        'meet',
        'meeting',
        'call',
        'standup',
        'schedule',
        'what time',
        'tomorrow',
      ])) {
        return choose([
          'Let us sync at 4:30 PM today — does that slot work for you, $firstName?',
          'I am free right after standup! Want me to send over the quick agenda?',
        ]);
      }

      // 8. Questions
      if (lower.endsWith('?') ||
          RegExp(r'^(can|could|will|would|do|did|is|are|what|why|how|where|who)\b')
              .hasMatch(lower)) {
        final topic = _extractTopic(userMessage);
        return choose([
          'Good question about "$topic" — yes, that looks ready to go from my end, $firstName!',
          'On "$topic", I would say let us move forward with the cleaner approach and verify it right away.',
          'Here is my take on "$topic": everything aligns well with what we planned.',
        ]);
      }

      // 9. Short positive / emoji responses
      if (_matchesAny(lower, [
        'ok',
        'okay',
        'sure',
        'yes',
        'yeah',
        'yep',
        'cool',
        'nice',
        'awesome',
        'great',
        'perfect',
        'love',
        'super',
        'done',
      ])) {
        return choose([
          'Awesome, $firstName! Keep me posted if anything changes.',
          'Perfect — glad we are aligned on that, $firstName!',
        ]);
      }

      // 10. Contextual general reply referencing topic + persona
      final topic = _extractTopic(userMessage);
      if (room.id == 'room-maya') {
        return choose([
          'Makes total sense about "$topic"! I can reflect that in the next design pass.',
          'Got your note on "$topic", $firstName — looks super promising!',
        ]);
      }
      if (room.id == 'room-core-eng') {
        return choose([
          'Noted on "$topic" — we will include that in the next team sync.',
          'Thanks for flagging "$topic", $firstName! Tracking it with the core team now.',
        ]);
      }
      return choose([
        'Got it about "$topic", $firstName! What is our next step from here?',
        'Thanks for sharing "$topic" — $contactFirst here, I am right on it!',
        'Sounds solid on "$topic", $firstName. Let me know once you want to test it together.',
      ]);
    }

    var replyText = buildReplyBody();
    if (quotedMessage != null && !replyText.contains(quotedMessage.text)) {
      final quoteSnippet = _shorten(quotedMessage.text, maxLength: 32);
      replyText = 'Re: "$quoteSnippet" — $replyText';
    }

    return GeneratedReply(
      senderId: sender.$1,
      senderName: sender.$2,
      text: replyText,
    );
  }

  static (String, String) _resolveSender(ChatRoom room) {
    if (room.id == 'room-core-eng') {
      const members = [
        ('arjun', 'Arjun Patel'),
        ('elena', 'Elena Rostova'),
      ];
      return members[room.messages.length % members.length];
    }
    return (room.id, room.name);
  }

  static bool _matchesAny(String input, List<String> keywords) {
    for (final keyword in keywords) {
      if (keyword.contains(' ')) {
        if (input.contains(keyword)) return true;
      } else {
        if (RegExp('\\b${RegExp.escape(keyword)}\\b').hasMatch(input)) {
          return true;
        }
      }
    }
    return false;
  }

  static String _extractTopic(String raw) {
    final cleaned = raw.trim().replaceAll(RegExp(r'[?!.]+$'), '');
    return _shorten(cleaned, maxLength: 34);
  }

  static String _shorten(String text, {int maxLength = 34}) {
    final collapsed = text.trim().replaceAll(RegExp(r'\s+'), ' ');
    if (collapsed.length <= maxLength) return collapsed;
    return '${collapsed.substring(0, maxLength - 1).trimRight()}…';
  }
}

/// Formats timestamps concisely for chat list previews and message bubbles.
class ChatTimeFormatter {
  const ChatTimeFormatter._();

  static String formatClock(DateTime time) {
    final hour = time.hour.toString().padLeft(2, '0');
    final minute = time.minute.toString().padLeft(2, '0');
    return '$hour:$minute';
  }

  static String formatRoomTimestamp(DateTime? time, {DateTime? reference}) {
    if (time == null) return '';
    final now = reference ?? DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final date = DateTime(time.year, time.month, time.day);
    final dayDiff = today.difference(date).inDays;

    if (dayDiff == 0) {
      return formatClock(time);
    }
    if (dayDiff == 1) {
      return 'Yesterday';
    }
    if (dayDiff > 1 && dayDiff < 7) {
      const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return weekdays[time.weekday - 1];
    }
    final month = time.month.toString().padLeft(2, '0');
    final day = time.day.toString().padLeft(2, '0');
    return '$day/$month';
  }

  static String formatDayHeader(DateTime time, {DateTime? reference}) {
    final now = reference ?? DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final date = DateTime(time.year, time.month, time.day);
    final dayDiff = today.difference(date).inDays;

    if (dayDiff == 0) return 'Today';
    if (dayDiff == 1) return 'Yesterday';
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return '${months[time.month - 1]} ${time.day}, ${time.year}';
  }

  static bool isSameCalendarDay(DateTime a, DateTime b) {
    return a.year == b.year && a.month == b.month && a.day == b.day;
  }
}

/// Provides seeded sample conversations with vibrant non-green palettes.
class SampleChatData {
  const SampleChatData._();

  static List<ChatRoom> createInitialRooms(String currentUserName) {
    final now = DateTime.now();

    return [
      ChatRoom(
        id: 'room-maya',
        name: 'Maya Lin',
        subtitle: 'Product Designer',
        avatarColorSeed: const Color(0xFFDD2A7B),
        gradientColors: const [
          Color(0xFFF58529),
          Color(0xFFDD2A7B),
          Color(0xFF8134AF),
        ],
        isOnline: true,
        unreadCount: 2,
        storyNote: 'Polishing gradient micro-interactions ✨',
        messages: [
          ChatMessage(
            id: 'm-1',
            senderId: 'maya',
            senderName: 'Maya Lin',
            text:
                'Hey $currentUserName! Did you review the new gradient chat cards?',
            timestamp: now.subtract(const Duration(hours: 2, minutes: 15)),
            isMe: false,
            reaction: '❤️',
          ),
          ChatMessage(
            id: 'm-2',
            senderId: 'me',
            senderName: currentUserName,
            text: 'Yes, the bubble colors and transitions feel super lively.',
            timestamp: now.subtract(const Duration(hours: 2, minutes: 10)),
            isMe: true,
          ),
          ChatMessage(
            id: 'm-3',
            senderId: 'maya',
            senderName: 'Maya Lin',
            text: 'Awesome! I swapped every green tone for coral-violet.',
            timestamp: now.subtract(const Duration(minutes: 14)),
            isMe: false,
            isRead: false,
          ),
          ChatMessage(
            id: 'm-4',
            senderId: 'maya',
            senderName: 'Maya Lin',
            text: 'Let me know how the animations feel on your device!',
            timestamp: now.subtract(const Duration(minutes: 12)),
            isMe: false,
            isRead: false,
          ),
        ],
      ),
      ChatRoom(
        id: 'room-core-eng',
        name: 'Pulse Core Team',
        subtitle: '4 members • Engineering',
        avatarColorSeed: const Color(0xFF515BD4),
        gradientColors: const [
          Color(0xFF38BDF8),
          Color(0xFF6366F1),
          Color(0xFFA855F7),
        ],
        isOnline: true,
        unreadCount: 5,
        storyNote: 'Shipping smooth 60fps route transitions 🚀',
        messages: [
          ChatMessage(
            id: 'c-1',
            senderId: 'arjun',
            senderName: 'Arjun Patel',
            text: 'Release candidate build passed all widget checks.',
            timestamp: now.subtract(const Duration(days: 1, hours: 3)),
            isMe: false,
            reaction: '🔥',
          ),
          ChatMessage(
            id: 'c-2',
            senderId: 'me',
            senderName: currentUserName,
            text: 'Great news! I am testing keyboard scroll behavior next.',
            timestamp: now.subtract(const Duration(days: 1, hours: 2)),
            isMe: true,
          ),
          ChatMessage(
            id: 'c-3',
            senderId: 'elena',
            senderName: 'Elena Rostova',
            text: 'Standup starts in 10 minutes — dropping the notes here.',
            timestamp: now.subtract(const Duration(minutes: 42)),
            isMe: false,
            isRead: false,
          ),
        ],
      ),
      ChatRoom(
        id: 'room-liam',
        name: 'Liam O’Connor',
        subtitle: 'QA Lead',
        avatarColorSeed: const Color(0xFF8134AF),
        gradientColors: const [
          Color(0xFFEC4899),
          Color(0xFF8B5CF6),
          Color(0xFF3B82F6),
        ],
        isOnline: false,
        unreadCount: 0,
        storyNote: 'Verifying dark mode contrast & reactions',
        messages: [
          ChatMessage(
            id: 'l-1',
            senderId: 'me',
            senderName: currentUserName,
            text: 'Can you verify search filtering with empty queries?',
            timestamp: now.subtract(const Duration(days: 1, minutes: 35)),
            isMe: true,
          ),
          ChatMessage(
            id: 'l-2',
            senderId: 'liam',
            senderName: 'Liam O’Connor',
            text: 'Verified! Both clear button and live filter work smoothly.',
            timestamp: now.subtract(const Duration(days: 1, minutes: 20)),
            isMe: false,
            reaction: '👏',
          ),
        ],
      ),
      ChatRoom(
        id: 'room-sofia',
        name: 'Sofia Alvarez',
        subtitle: 'Mobile Architect',
        avatarColorSeed: const Color(0xFFF58529),
        gradientColors: const [
          Color(0xFFFB923C),
          Color(0xFFF43F5E),
          Color(0xFFC026D3),
        ],
        isOnline: true,
        unreadCount: 1,
        storyNote: 'Zero heavy dependencies, instant builds ⚡',
        messages: [
          ChatMessage(
            id: 's-1',
            senderId: 'sofia',
            senderName: 'Sofia Alvarez',
            text: 'Zero external packages makes cold builds blazingly fast.',
            timestamp: now.subtract(const Duration(hours: 5)),
            isMe: false,
            isRead: false,
          ),
        ],
      ),
      ChatRoom(
        id: 'room-notes',
        name: 'Design Feedback',
        subtitle: 'Announcements',
        avatarColorSeed: const Color(0xFFEC4899),
        gradientColors: const [
          Color(0xFFF472B6),
          Color(0xFFD946EF),
          Color(0xFF6366F1),
        ],
        isOnline: false,
        unreadCount: 0,
        storyNote: 'New story rings & emoji reactions live!',
        messages: [
          ChatMessage(
            id: 'n-1',
            senderId: 'me',
            senderName: currentUserName,
            text: 'Remember to capture light and dark mode screenshots for docs.',
            timestamp: now.subtract(const Duration(days: 3)),
            isMe: true,
          ),
        ],
      ),
    ];
  }
}
