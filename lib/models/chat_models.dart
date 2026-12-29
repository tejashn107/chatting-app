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
  });

  final String id;
  final String senderId;
  final String senderName;
  final String text;
  final DateTime timestamp;
  final bool isMe;
  final bool isRead;
  final String? reaction;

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
    this.unreadCount = 0,
    this.storyNote,
  });

  final String id;
  final String name;
  final String subtitle;
  final Color avatarColorSeed;
  final List<Color> gradientColors;
  final List<ChatMessage> messages;
  final bool isOnline;
  final int unreadCount;
  final String? storyNote;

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

  /// Returns the timestamp of the latest message, or null if empty.
  DateTime? get lastActivity => lastMessage?.timestamp;

  ChatRoom copyWith({
    String? id,
    String? name,
    String? subtitle,
    Color? avatarColorSeed,
    List<Color>? gradientColors,
    List<ChatMessage>? messages,
    bool? isOnline,
    int? unreadCount,
    String? storyNote,
  }) {
    return ChatRoom(
      id: id ?? this.id,
      name: name ?? this.name,
      subtitle: subtitle ?? this.subtitle,
      avatarColorSeed: avatarColorSeed ?? this.avatarColorSeed,
      gradientColors: gradientColors ?? this.gradientColors,
      messages: messages ?? this.messages,
      isOnline: isOnline ?? this.isOnline,
      unreadCount: unreadCount ?? this.unreadCount,
      storyNote: storyNote ?? this.storyNote,
    );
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
