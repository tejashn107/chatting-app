import 'dart:async';

import 'package:flutter/material.dart';

import '../main.dart';
import '../models/chat_models.dart';

/// Conversation screen featuring Material 3 message bubbles, timestamps,
/// a responsive send bar, keyboard inset handling, and automatic scrolling.
class ChatScreen extends StatefulWidget {
  const ChatScreen({
    super.key,
    required this.room,
    required this.currentUserName,
    this.onRoomUpdated,
    this.replyDelay = const Duration(milliseconds: 650),
  });

  final ChatRoom room;
  final String currentUserName;
  final ValueChanged<ChatRoom>? onRoomUpdated;
  final Duration replyDelay;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> with WidgetsBindingObserver {
  final TextEditingController _messageController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final FocusNode _inputFocusNode = FocusNode();

  late ChatRoom _room;
  Timer? _replyTimer;
  double _lastBottomInset = 0;
  bool _hasDraftText = false;

  static const List<String> _simulatedReplies = [
    'Got it — thanks for the update!',
    'Sounds good, let us keep moving forward.',
    'Nice! I just checked that on my end too.',
    'Perfect, appreciate the quick follow-up.',
  ];

  @override
  void initState() {
    super.initState();
    _room = widget.room;
    WidgetsBinding.instance.addObserver(this);
    _messageController.addListener(_onDraftChanged);
    _scrollToBottom(animated: false);
  }

  @override
  void didChangeMetrics() {
    super.didChangeMetrics();
    if (!mounted) return;
    final view = View.of(context);
    final bottomInset = view.viewInsets.bottom;
    if (bottomInset > _lastBottomInset) {
      _scrollToBottom();
    }
    _lastBottomInset = bottomInset;
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _replyTimer?.cancel();
    _messageController
      ..removeListener(_onDraftChanged)
      ..dispose();
    _scrollController.dispose();
    _inputFocusNode.dispose();
    super.dispose();
  }

  void _onDraftChanged() {
    final hasText = _messageController.text.trim().isNotEmpty;
    if (hasText != _hasDraftText) {
      setState(() {
        _hasDraftText = hasText;
      });
    }
  }

  void _scrollToBottom({bool animated = true}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_scrollController.hasClients) return;
      final target = _scrollController.position.maxScrollExtent;
      if (animated) {
        _scrollController.animateTo(
          target,
          duration: const Duration(milliseconds: 240),
          curve: Curves.easeOutCubic,
        );
      } else {
        _scrollController.jumpTo(target);
      }
    });
  }

  void _sendMessage() {
    final text = _messageController.text.trim();
    if (text.isEmpty) return;

    final outgoing = ChatMessage(
      id: 'msg-${DateTime.now().microsecondsSinceEpoch}',
      senderId: 'me',
      senderName: widget.currentUserName,
      text: text,
      timestamp: DateTime.now(),
      isMe: true,
    );

    _messageController.clear();
    _appendMessage(outgoing);
    _scheduleSimulatedReply();
  }

  void _appendMessage(ChatMessage message) {
    final updatedMessages = List<ChatMessage>.from(_room.messages)..add(message);
    final updatedRoom = _room.copyWith(
      messages: updatedMessages,
      unreadCount: 0,
    );

    setState(() {
      _room = updatedRoom;
    });
    widget.onRoomUpdated?.call(updatedRoom);
    _scrollToBottom();
  }

  void _scheduleSimulatedReply() {
    _replyTimer?.cancel();
    _replyTimer = Timer(widget.replyDelay, () {
      if (!mounted) return;
      final replyText =
          _simulatedReplies[_room.messages.length % _simulatedReplies.length];
      final reply = ChatMessage(
        id: 'reply-${DateTime.now().microsecondsSinceEpoch}',
        senderId: _room.id,
        senderName: _room.name,
        text: replyText,
        timestamp: DateTime.now(),
        isMe: false,
      );
      _appendMessage(reply);
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final messages = _room.messages;

    final avatarBg = Color.alphaBlend(
      _room.avatarColorSeed.withValues(alpha: 0.18),
      colorScheme.surfaceContainerHighest,
    );

    return Scaffold(
      resizeToAvoidBottomInset: true,
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          children: [
            CircleAvatar(
              radius: 18,
              backgroundColor: avatarBg,
              child: Text(
                _room.initials,
                style: theme.textTheme.labelLarge?.copyWith(
                  color: _room.avatarColorSeed,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _room.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    _room.isOnline ? 'Online' : _room.subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: _room.isOnline
                          ? const Color(0xFF16A34A)
                          : colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: const [
          ThemeToggleIconButton(),
          SizedBox(width: 4),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: GestureDetector(
              onTap: () => FocusScope.of(context).unfocus(),
              behavior: HitTestBehavior.translucent,
              child: messages.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Text(
                          'Say hello to ${_room.name}!',
                          style: theme.textTheme.bodyLarge?.copyWith(
                            color: colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                    )
                  : ListView.builder(
                      key: const ValueKey('chat_messages_list'),
                      controller: _scrollController,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      keyboardDismissBehavior:
                          ScrollViewKeyboardDismissBehavior.onDrag,
                      itemCount: messages.length,
                      itemBuilder: (context, index) {
                        final message = messages[index];
                        final showDateHeader = index == 0 ||
                            !ChatTimeFormatter.isSameCalendarDay(
                              messages[index - 1].timestamp,
                              message.timestamp,
                            );

                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (showDateHeader)
                              _DateSeparator(timestamp: message.timestamp),
                            _MessageBubble(message: message),
                          ],
                        );
                      },
                    ),
            ),
          ),
          _MessageSendBar(
            controller: _messageController,
            focusNode: _inputFocusNode,
            canSend: _hasDraftText,
            onSend: _sendMessage,
          ),
        ],
      ),
    );
  }
}

class _DateSeparator extends StatelessWidget {
  const _DateSeparator({required this.timestamp});

  final DateTime timestamp;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return Center(
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 10),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        decoration: BoxDecoration(
          color: colorScheme.surfaceContainerHigh,
          borderRadius: BorderRadius.circular(999),
        ),
        child: Text(
          ChatTimeFormatter.formatDayHeader(timestamp),
          style: theme.textTheme.labelSmall?.copyWith(
            color: colorScheme.onSurfaceVariant,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({required this.message});

  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final isMe = message.isMe;

    final bubbleColor =
        isMe ? colorScheme.primaryContainer : colorScheme.surfaceContainerHigh;
    final textColor =
        isMe ? colorScheme.onPrimaryContainer : colorScheme.onSurface;
    final metaColor = isMe
        ? colorScheme.onPrimaryContainer.withValues(alpha: 0.72)
        : colorScheme.onSurfaceVariant;

    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.sizeOf(context).width * 0.76,
        ),
        child: Container(
          margin: const EdgeInsets.symmetric(vertical: 4),
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
          decoration: BoxDecoration(
            color: bubbleColor,
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(18),
              topRight: const Radius.circular(18),
              bottomLeft: Radius.circular(isMe ? 18 : 4),
              bottomRight: Radius.circular(isMe ? 4 : 18),
            ),
          ),
          child: Column(
            crossAxisAlignment:
                isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (!isMe) ...[
                Text(
                  message.senderName,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: colorScheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
              ],
              Text(
                message.text,
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: textColor,
                  height: 1.35,
                ),
              ),
              const SizedBox(height: 4),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    ChatTimeFormatter.formatClock(message.timestamp),
                    style: theme.textTheme.labelSmall?.copyWith(
                      fontSize: 11,
                      color: metaColor,
                    ),
                  ),
                  if (isMe) ...[
                    const SizedBox(width: 4),
                    Icon(
                      Icons.done_all_rounded,
                      size: 14,
                      color: metaColor,
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MessageSendBar extends StatelessWidget {
  const _MessageSendBar({
    required this.controller,
    required this.focusNode,
    required this.canSend,
    required this.onSend,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final bool canSend;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
        decoration: BoxDecoration(
          color: colorScheme.surface,
          border: Border(
            top: BorderSide(
              color: colorScheme.outlineVariant.withValues(alpha: 0.4),
            ),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Expanded(
              child: TextField(
                key: const ValueKey('chat_message_input'),
                controller: controller,
                focusNode: focusNode,
                minLines: 1,
                maxLines: 4,
                textCapitalization: TextCapitalization.sentences,
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => onSend(),
                decoration: InputDecoration(
                  hintText: 'Message...',
                  filled: true,
                  fillColor: colorScheme.surfaceContainerHighest.withValues(
                    alpha: 0.65,
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 11,
                  ),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(24),
                    borderSide: BorderSide.none,
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(24),
                    borderSide: BorderSide.none,
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(24),
                    borderSide: BorderSide(
                      color: colorScheme.primary.withValues(alpha: 0.6),
                      width: 1.2,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            IconButton.filled(
              key: const ValueKey('chat_send_button'),
              tooltip: 'Send message',
              onPressed: canSend ? onSend : null,
              icon: const Icon(Icons.send_rounded),
            ),
          ],
        ),
      ),
    );
  }
}
