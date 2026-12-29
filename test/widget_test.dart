import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:pulse_chat/main.dart';
import 'package:pulse_chat/models/chat_models.dart';

void main() {
  group('Chat models & reply generator', () {
    test('ChatRoom computes initials and last message preview', () {
      final now = DateTime(2026, 12, 29, 14, 5);
      final room = ChatRoom(
        id: 'r1',
        name: 'Maya Lin',
        subtitle: 'Designer',
        avatarColorSeed: Colors.pink,
        unreadCount: 2,
        messages: [
          ChatMessage(
            id: 'm1',
            senderId: 'me',
            senderName: 'Alex',
            text: 'Checking the design tokens',
            timestamp: now,
            isMe: true,
          ),
        ],
      );

      expect(room.initials, 'ML');
      expect(room.lastMessagePreview, 'You: Checking the design tokens');
      expect(ChatTimeFormatter.formatClock(now), '14:05');
    });

    test('ChatReplyGenerator produces context-aware, non-generic replies', () {
      final rooms = SampleChatData.createInitialRooms('Alex Morgan');
      final mayaRoom = rooms.firstWhere((r) => r.id == 'room-maya');
      final teamRoom = rooms.firstWhere((r) => r.id == 'room-core-eng');

      final greetingReply = ChatReplyGenerator.generate(
        room: mayaRoom,
        userMessage: 'Hello Maya!',
        currentUserName: 'Alex Morgan',
      );
      expect(greetingReply.senderName, 'Maya Lin');
      expect(greetingReply.text, contains('Alex'));

      final questionReply = ChatReplyGenerator.generate(
        room: mayaRoom,
        userMessage: 'Can we ship the dark theme today?',
        currentUserName: 'Alex Morgan',
      );
      expect(questionReply.text.toLowerCase(), contains('dark'));

      final groupReply = ChatReplyGenerator.generate(
        room: teamRoom,
        userMessage: 'How is the Flutter build looking?',
        currentUserName: 'Alex Morgan',
      );
      expect(
        ['Arjun Patel', 'Elena Rostova'].contains(groupReply.senderName),
        isTrue,
      );
      expect(groupReply.text.toLowerCase(), contains('build'));
    });
  });

  group('PulseChatApp widget flows', () {
    testWidgets('toggles between light and dark themes', (tester) async {
      await tester.pumpWidget(const PulseChatApp());
      await tester.pumpAndSettle();

      MaterialApp app = tester.widget(find.byType(MaterialApp));
      expect(app.themeMode, ThemeMode.light);

      await tester.tap(find.byKey(const ValueKey('theme_toggle_button')));
      await tester.pumpAndSettle();

      app = tester.widget(find.byType(MaterialApp));
      expect(app.themeMode, ThemeMode.dark);

      await tester.tap(find.byKey(const ValueKey('theme_toggle_button')));
      await tester.pumpAndSettle();

      app = tester.widget(find.byType(MaterialApp));
      expect(app.themeMode, ThemeMode.light);
    });

    testWidgets('validates login name and navigates to ChatsListScreen', (
      tester,
    ) async {
      await tester.pumpWidget(const PulseChatApp());
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('enter_chat_button')));
      await tester.pump();
      expect(find.text('Please enter your name'), findsOneWidget);

      await tester.enterText(
        find.byKey(const ValueKey('login_name_field')),
        'Alex Morgan',
      );
      await tester.tap(find.byKey(const ValueKey('enter_chat_button')));
      await tester.pumpAndSettle();

      expect(find.text('Signed in as Alex Morgan'), findsOneWidget);
      expect(find.text('Maya Lin'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('unread_badge_room-maya')),
        findsOneWidget,
      );
    });

    testWidgets('filters conversations by search and filter pills', (
      tester,
    ) async {
      await tester.pumpWidget(const PulseChatApp());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('login_name_field')),
        'Alex',
      );
      await tester.tap(find.byKey(const ValueKey('enter_chat_button')));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('chats_search_field')),
        'Sofia',
      );
      await tester.pump();

      expect(find.text('Sofia Alvarez'), findsOneWidget);
      expect(find.text('Maya Lin'), findsNothing);

      await tester.tap(find.byKey(const ValueKey('clear_search_button')));
      await tester.pump();

      expect(find.text('Maya Lin'), findsOneWidget);
      expect(find.text('Sofia Alvarez'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('filter_unread')));
      await tester.pumpAndSettle();
      expect(find.text('Maya Lin'), findsOneWidget);
      expect(find.text('Liam O’Connor'), findsNothing);

      await tester.tap(find.byKey(const ValueKey('filter_all')));
      await tester.pumpAndSettle();
      expect(find.text('Liam O’Connor'), findsOneWidget);
    });

    testWidgets('opens story preview and jumps into chat', (tester) async {
      await tester.pumpWidget(const PulseChatApp());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('login_name_field')),
        'Alex',
      );
      await tester.tap(find.byKey(const ValueKey('enter_chat_button')));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('story_ring_room-maya')));
      await tester.pumpAndSettle();

      expect(find.text('Reply in Chat'), findsOneWidget);
      await tester.tap(find.text('Reply in Chat'));
      await tester.pumpAndSettle();

      expect(
        find.descendant(
          of: find.byType(AppBar),
          matching: find.text('Maya Lin'),
        ),
        findsOneWidget,
      );
    });

    testWidgets('opens chat, sends message, and receives proper contextual reply',
        (tester) async {
      await tester.pumpWidget(const PulseChatApp());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('login_name_field')),
        'Alex',
      );
      await tester.tap(find.byKey(const ValueKey('enter_chat_button')));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('chat_room_room-maya')));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('chat_message_input')),
        'Hey Maya! Love the gradient animations',
      );
      await tester.pump();

      await tester.tap(find.byKey(const ValueKey('chat_send_button')));
      await tester.pump();

      expect(
        find.text('Hey Maya! Love the gradient animations'),
        findsOneWidget,
      );

      await tester.pump(const Duration(milliseconds: 700));
      await tester.pumpAndSettle();

      // Context-aware greeting reply mentioning Alex
      expect(find.textContaining('Alex'), findsWidgets);

      await tester.pageBack();
      await tester.pumpAndSettle();

      expect(find.byKey(const ValueKey('unread_badge_room-maya')), findsNothing);
    });

    testWidgets('creates a new conversation via dialog without disposal errors', (
      tester,
    ) async {
      await tester.pumpWidget(const PulseChatApp());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('login_name_field')),
        'Alex',
      );
      await tester.tap(find.byKey(const ValueKey('enter_chat_button')));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('new_chat_fab')));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('new_chat_name_field')),
        'Jordan Ray',
      );
      await tester.tap(find.byKey(const ValueKey('new_chat_start_button')));
      await tester.pumpAndSettle();

      expect(
        find.descendant(
          of: find.byType(AppBar),
          matching: find.text('Jordan Ray'),
        ),
        findsOneWidget,
      );

      await tester.pageBack();
      await tester.pumpAndSettle();

      expect(find.text('Jordan Ray'), findsOneWidget);
    });
  });
}
