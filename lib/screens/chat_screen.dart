import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../main.dart';
import '../models/chat_models.dart';

/// Vibrant WhatsApp-styled, Instagram-colored conversation screen featuring
/// context-aware replies, swipe/quote replies, gradient message bubbles,
/// Hero avatar transitions, interactive emoji reactions, an animated typing
/// indicator, custom chat wallpaper, keyboard handling, and auto-scroll.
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
  bool _isPeerTyping = false;
  bool _showScrollToBottom = false;
  bool _showQuickEmojiBar = false;
  ChatMessage? _replyingTo;
  final Set<String> _animatedMessageIds = <String>{};

  static const List<String> _quickEmojis = [
    '❤️',
    '🔥',
    '😂',
    '✨',
    '👏',
    '🚀',
  ];

  @override
  void initState() {
    super.initState();
    _room = widget.room;
    WidgetsBinding.instance.addObserver(this);
    _messageController.addListener(_onDraftChanged);
    _scrollController.addListener(_onScrollChanged);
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
    _scrollController
      ..removeListener(_onScrollChanged)
      ..dispose();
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

  void _onScrollChanged() {
    if (!_scrollController.hasClients) return;
    final distanceFromBottom =
        _scrollController.position.maxScrollExtent - _scrollController.offset;
    final shouldShow = distanceFromBottom > 120;
    if (shouldShow != _showScrollToBottom) {
      setState(() {
        _showScrollToBottom = shouldShow;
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
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOutCubic,
        );
      } else {
        _scrollController.jumpTo(target);
      }
    });
  }

  void _setReplyTarget(ChatMessage message) {
    setState(() {
      _replyingTo = message;
    });
    _inputFocusNode.requestFocus();
  }

  void _clearReplyTarget() {
    if (_replyingTo == null) return;
    setState(() {
      _replyingTo = null;
    });
  }

  void _sendMessage() {
    final text = _messageController.text.trim();
    if (text.isEmpty) return;

    final quoted = _replyingTo;
    final outgoing = ChatMessage(
      id: 'msg-${DateTime.now().microsecondsSinceEpoch}',
      senderId: 'me',
      senderName: widget.currentUserName,
      text: text,
      timestamp: DateTime.now(),
      isMe: true,
      replyToSender: quoted?.isMe == true ? 'You' : quoted?.senderName,
      replyToText: quoted?.text,
    );

    _messageController.clear();
    _replyingTo = null;
    _animatedMessageIds.add(outgoing.id);
    _appendMessage(outgoing);
    _scheduleContextualReply(userText: text, quotedMessage: quoted);
  }

  void _appendMessage(ChatMessage message, {bool stopTyping = false}) {
    final updatedMessages = List<ChatMessage>.from(_room.messages)..add(message);
    final updatedRoom = _room.copyWith(
      messages: updatedMessages,
      unreadCount: 0,
      updatedAt: message.timestamp,
    );

    setState(() {
      _room = updatedRoom;
      if (stopTyping) {
        _isPeerTyping = false;
      }
    });
    widget.onRoomUpdated?.call(updatedRoom);
    _scrollToBottom();
  }

  void _scheduleContextualReply({
    required String userText,
    ChatMessage? quotedMessage,
  }) {
    _replyTimer?.cancel();
    setState(() {
      _isPeerTyping = true;
    });
    _scrollToBottom();

    _replyTimer = Timer(widget.replyDelay, () {
      if (!mounted) return;
      final generated = ChatReplyGenerator.generate(
        room: _room,
        userMessage: userText,
        currentUserName: widget.currentUserName,
        quotedMessage: quotedMessage,
      );
      final reply = ChatMessage(
        id: 'reply-${DateTime.now().microsecondsSinceEpoch}',
        senderId: generated.senderId,
        senderName: generated.senderName,
        text: generated.text,
        timestamp: DateTime.now(),
        isMe: false,
      );
      _animatedMessageIds.add(reply.id);
      _appendMessage(reply, stopTyping: true);
    });
  }

  void _toggleReaction(ChatMessage target, String emoji) {
    final updatedMessages = _room.messages.map((msg) {
      if (msg.id != target.id) return msg;
      if (msg.reaction == emoji) {
        return msg.copyWith(clearReaction: true);
      }
      return msg.copyWith(reaction: emoji);
    }).toList();

    final updatedRoom = _room.copyWith(messages: updatedMessages);
    setState(() {
      _room = updatedRoom;
    });
    widget.onRoomUpdated?.call(updatedRoom);
  }

  void _deleteMessage(ChatMessage target) {
    final updatedMessages =
        _room.messages.where((msg) => msg.id != target.id).toList();
    final updatedRoom = _room.copyWith(messages: updatedMessages);
    setState(() {
      _room = updatedRoom;
      if (_replyingTo?.id == target.id) {
        _replyingTo = null;
      }
    });
    widget.onRoomUpdated?.call(updatedRoom);
  }

  Future<void> _showMessageActions(ChatMessage message) async {
    const reactions = ['❤️', '🔥', '😂', '😮', '👏'];
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheetContext) {
        final theme = Theme.of(sheetContext);
        final colorScheme = theme.colorScheme;
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHigh,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: reactions.map((emoji) {
                      final isSelected = message.reaction == emoji;
                      return InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () {
                          Navigator.of(sheetContext).pop();
                          _toggleReaction(message, emoji);
                        },
                        child: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? PulsePalette.magentaPink.withValues(alpha: 0.2)
                                : null,
                            shape: BoxShape.circle,
                          ),
                          child: Text(
                            emoji,
                            style: const TextStyle(fontSize: 24),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 12),
                ListTile(
                  leading: const Icon(Icons.reply_rounded),
                  title: const Text('Reply'),
                  onTap: () {
                    Navigator.of(sheetContext).pop();
                    _setReplyTarget(message);
                  },
                ),
                ListTile(
                  leading: const Icon(Icons.copy_rounded),
                  title: const Text('Copy message'),
                  onTap: () async {
                    Navigator.of(sheetContext).pop();
                    await Clipboard.setData(ClipboardData(text: message.text));
                    if (!mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Message copied to clipboard'),
                        behavior: SnackBarBehavior.floating,
                        duration: Duration(seconds: 2),
                      ),
                    );
                  },
                ),
                ListTile(
                  leading: Icon(
                    Icons.delete_outline_rounded,
                    color: colorScheme.error,
                  ),
                  title: Text(
                    'Delete message',
                    style: TextStyle(color: colorScheme.error),
                  ),
                  onTap: () {
                    Navigator.of(sheetContext).pop();
                    _deleteMessage(message);
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  void _insertQuickEmoji(String emoji) {
    final text = _messageController.text;
    final selection = _messageController.selection;
    final start = selection.isValid ? selection.start : text.length;
    final end = selection.isValid ? selection.end : text.length;
    final newText = text.replaceRange(start, end, emoji);
    _messageController.value = TextEditingValue(
      text: newText,
      selection: TextSelection.collapsed(offset: start + emoji.length),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final isDark = theme.brightness == Brightness.dark;
    final messages = _room.messages;

    return Scaffold(
      resizeToAvoidBottomInset: true,
      appBar: AppBar(
        titleSpacing: 0,
        flexibleSpace: Container(
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(
                color: PulsePalette.magentaPink.withValues(alpha: 0.18),
              ),
            ),
          ),
        ),
        title: Row(
          children: [
            StoryRingAvatar(
              initials: _room.initials,
              gradientColors: _room.gradientColors,
              radius: 18,
              showRing: _room.isOnline,
              isOnline: _room.isOnline,
              heroTag: 'avatar_${_room.id}',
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
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    child: Text(
                      _isPeerTyping
                          ? 'typing...'
                          : (_room.isOnline ? 'Online' : _room.subtitle),
                      key: ValueKey(_isPeerTyping),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: _isPeerTyping
                            ? PulsePalette.magentaPink
                            : (_room.isOnline
                                ? PulsePalette.onlineCyan
                                : colorScheme.onSurfaceVariant),
                      ),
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
      body: Stack(
        children: [
          Positioned.fill(
            child: CustomPaint(
              painter: _ChatWallpaperPainter(isDark: isDark),
            ),
          ),
          Column(
            children: [
              Expanded(
                child: GestureDetector(
                  onTap: () => FocusScope.of(context).unfocus(),
                  behavior: HitTestBehavior.translucent,
                  child: Stack(
                    children: [
                      messages.isEmpty && !_isPeerTyping
                          ? Center(
                              child: Container(
                                margin: const EdgeInsets.all(24),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 20,
                                  vertical: 14,
                                ),
                                decoration: BoxDecoration(
                                  color: colorScheme.surfaceContainerHigh
                                      .withValues(alpha: 0.9),
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Text(
                                  'Say hello to ${_room.name}!',
                                  style: theme.textTheme.bodyLarge?.copyWith(
                                    color: colorScheme.onSurfaceVariant,
                                    fontWeight: FontWeight.w600,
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
                              itemCount:
                                  messages.length + (_isPeerTyping ? 1 : 0),
                              itemBuilder: (context, index) {
                                if (_isPeerTyping && index == messages.length) {
                                  return _TypingIndicatorBubble(
                                    senderName: _room.name,
                                    accentColor: _room.gradientColors.first,
                                  );
                                }

                                final message = messages[index];
                                final showDateHeader = index == 0 ||
                                    !ChatTimeFormatter.isSameCalendarDay(
                                      messages[index - 1].timestamp,
                                      message.timestamp,
                                    );
                                final animateEntrance =
                                    _animatedMessageIds.contains(message.id);

                                return Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    if (showDateHeader)
                                      _DateSeparator(
                                        timestamp: message.timestamp,
                                      ),
                                    Dismissible(
                                      key: ValueKey('swipe_${message.id}'),
                                      direction: DismissDirection.startToEnd,
                                      confirmDismiss: (_) async {
                                        _setReplyTarget(message);
                                        return false;
                                      },
                                      background: Align(
                                        alignment: Alignment.centerLeft,
                                        child: Padding(
                                          padding: const EdgeInsets.only(
                                            left: 16,
                                          ),
                                          child: Icon(
                                            Icons.reply_rounded,
                                            color: PulsePalette.magentaPink,
                                          ),
                                        ),
                                      ),
                                      child: _AnimatedMessageBubble(
                                        key: ValueKey('bubble_${message.id}'),
                                        message: message,
                                        accentColors: _room.gradientColors,
                                        animateEntrance: animateEntrance,
                                        onLongPress: () =>
                                            _showMessageActions(message),
                                        onDoubleTap: () =>
                                            _toggleReaction(message, '❤️'),
                                      ),
                                    ),
                                  ],
                                );
                              },
                            ),
                      Positioned(
                        right: 16,
                        bottom: 14,
                        child: AnimatedScale(
                          scale: _showScrollToBottom ? 1.0 : 0.0,
                          duration: const Duration(milliseconds: 200),
                          curve: Curves.easeOutBack,
                          child: AnimatedOpacity(
                            opacity: _showScrollToBottom ? 1.0 : 0.0,
                            duration: const Duration(milliseconds: 180),
                            child: FloatingActionButton.small(
                              heroTag: null,
                              onPressed: () => _scrollToBottom(),
                              backgroundColor: colorScheme.surfaceContainerHigh,
                              foregroundColor: PulsePalette.magentaPink,
                              child: const Icon(
                                Icons.keyboard_arrow_down_rounded,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              AnimatedSize(
                duration: const Duration(milliseconds: 200),
                curve: Curves.easeOutCubic,
                child: _replyingTo != null
                    ? _ReplyPreviewBanner(
                        key: const ValueKey('reply_quote_banner'),
                        message: _replyingTo!,
                        onCancel: _clearReplyTarget,
                      )
                    : const SizedBox.shrink(),
              ),
              AnimatedSize(
                duration: const Duration(milliseconds: 200),
                curve: Curves.easeOutCubic,
                child: _showQuickEmojiBar
                    ? Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: colorScheme.surfaceContainerLow,
                          border: Border(
                            top: BorderSide(
                              color: colorScheme.outlineVariant
                                  .withValues(alpha: 0.3),
                            ),
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: _quickEmojis.map((emoji) {
                            return InkWell(
                              borderRadius: BorderRadius.circular(12),
                              onTap: () => _insertQuickEmoji(emoji),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 4,
                                ),
                                child: Text(
                                  emoji,
                                  style: const TextStyle(fontSize: 22),
                                ),
                              ),
                            );
                          }).toList(),
                        ),
                      )
                    : const SizedBox.shrink(),
              ),
              _MessageSendBar(
                controller: _messageController,
                focusNode: _inputFocusNode,
                canSend: _hasDraftText,
                showEmojiTray: _showQuickEmojiBar,
                onToggleEmojiTray: () {
                  setState(() {
                    _showQuickEmojiBar = !_showQuickEmojiBar;
                  });
                },
                onSend: _sendMessage,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ReplyPreviewBanner extends StatelessWidget {
  const _ReplyPreviewBanner({
    super.key,
    required this.message,
    required this.onCancel,
  });

  final ChatMessage message;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final senderLabel = message.isMe ? 'You' : message.senderName;

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 8, 8, 8),
      decoration: BoxDecoration(
        color: colorScheme.surfaceContainerLow,
        border: Border(
          top: BorderSide(
            color: colorScheme.outlineVariant.withValues(alpha: 0.3),
          ),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 4,
            height: 36,
            decoration: BoxDecoration(
              gradient: PulsePalette.buttonGradient,
              borderRadius: BorderRadius.circular(99),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Replying to $senderLabel',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: PulsePalette.magentaPink,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  message.text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            key: const ValueKey('cancel_reply_button'),
            tooltip: 'Cancel reply',
            onPressed: onCancel,
            icon: const Icon(Icons.close_rounded, size: 18),
          ),
        ],
      ),
    );
  }
}

class _ChatWallpaperPainter extends CustomPainter {
  const _ChatWallpaperPainter({required this.isDark});

  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    final baseGlow = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: isDark
            ? [
                PulsePalette.magentaPink.withValues(alpha: 0.06),
                PulsePalette.deepIndigo.withValues(alpha: 0.05),
                PulsePalette.sunsetAmber.withValues(alpha: 0.04),
              ]
            : [
                PulsePalette.sunsetAmber.withValues(alpha: 0.05),
                PulsePalette.magentaPink.withValues(alpha: 0.05),
                PulsePalette.deepIndigo.withValues(alpha: 0.05),
              ],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, baseGlow);

    final dotPaint = Paint()
      ..color = (isDark ? Colors.white : PulsePalette.electricViolet)
          .withValues(alpha: isDark ? 0.04 : 0.045)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;

    const spacing = 44.0;
    for (double y = 20; y < size.height; y += spacing) {
      for (double x = 20; x < size.width; x += spacing) {
        final index = ((x + y) ~/ spacing) % 3;
        if (index == 0) {
          canvas.drawCircle(Offset(x, y), 3.2, dotPaint);
        } else if (index == 1) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromCenter(center: Offset(x, y), width: 6, height: 6),
              const Radius.circular(2),
            ),
            dotPaint,
          );
        } else {
          canvas.drawLine(
            Offset(x - 3, y - 3),
            Offset(x + 3, y + 3),
            dotPaint,
          );
        }
      }
    }
  }

  @override
  bool shouldRepaint(_ChatWallpaperPainter oldDelegate) {
    return oldDelegate.isDark != isDark;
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
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
        decoration: BoxDecoration(
          color: colorScheme.surfaceContainerHigh.withValues(alpha: 0.92),
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: PulsePalette.magentaPink.withValues(alpha: 0.16),
          ),
        ),
        child: Text(
          ChatTimeFormatter.formatDayHeader(timestamp),
          style: theme.textTheme.labelSmall?.copyWith(
            color: colorScheme.onSurfaceVariant,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

class _AnimatedMessageBubble extends StatefulWidget {
  const _AnimatedMessageBubble({
    super.key,
    required this.message,
    required this.accentColors,
    required this.animateEntrance,
    required this.onLongPress,
    required this.onDoubleTap,
  });

  final ChatMessage message;
  final List<Color> accentColors;
  final bool animateEntrance;
  final VoidCallback onLongPress;
  final VoidCallback onDoubleTap;

  @override
  State<_AnimatedMessageBubble> createState() => _AnimatedMessageBubbleState();
}

class _AnimatedMessageBubbleState extends State<_AnimatedMessageBubble>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;

  @override
  void initState() {
    super.initState();
    if (widget.animateEntrance) {
      _controller = AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 300),
      )..forward();
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bubble = _MessageBubbleContent(
      message: widget.message,
      accentColors: widget.accentColors,
      onLongPress: widget.onLongPress,
      onDoubleTap: widget.onDoubleTap,
    );

    final controller = _controller;
    if (controller == null) return bubble;

    final scaleAnim = CurvedAnimation(
      parent: controller,
      curve: Curves.easeOutBack,
    );
    final slideAnim = Tween<Offset>(
      begin: Offset(widget.message.isMe ? 0.08 : -0.08, 0.12),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(parent: controller, curve: Curves.easeOutCubic),
    );

    return FadeTransition(
      opacity: controller,
      child: SlideTransition(
        position: slideAnim,
        child: ScaleTransition(
          scale: scaleAnim,
          alignment: widget.message.isMe
              ? Alignment.bottomRight
              : Alignment.bottomLeft,
          child: bubble,
        ),
      ),
    );
  }
}

class _MessageBubbleContent extends StatelessWidget {
  const _MessageBubbleContent({
    required this.message,
    required this.accentColors,
    required this.onLongPress,
    required this.onDoubleTap,
  });

  final ChatMessage message;
  final List<Color> accentColors;
  final VoidCallback onLongPress;
  final VoidCallback onDoubleTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final isMe = message.isMe;
    final hasReaction = message.reaction != null;

    final senderAccent =
        accentColors.length > 1 ? accentColors[1] : accentColors.first;

    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: GestureDetector(
        onLongPress: onLongPress,
        onDoubleTap: onDoubleTap,
        child: Padding(
          padding: EdgeInsets.only(
            top: 4,
            bottom: hasReaction ? 14 : 4,
          ),
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: MediaQuery.sizeOf(context).width * 0.76,
                ),
                child: Container(
                  padding: EdgeInsets.fromLTRB(
                    14,
                    10,
                    14,
                    hasReaction ? 14 : 8,
                  ),
                  decoration: BoxDecoration(
                    gradient: isMe ? PulsePalette.bubbleGradient : null,
                    color: isMe ? null : colorScheme.surfaceContainerHigh,
                    borderRadius: BorderRadius.only(
                      topLeft: const Radius.circular(20),
                      topRight: const Radius.circular(20),
                      bottomLeft: Radius.circular(isMe ? 20 : 4),
                      bottomRight: Radius.circular(isMe ? 4 : 20),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: (isMe
                                ? PulsePalette.magentaPink
                                : colorScheme.shadow)
                            .withValues(alpha: isMe ? 0.22 : 0.06),
                        blurRadius: isMe ? 12 : 6,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: isMe
                        ? CrossAxisAlignment.end
                        : CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (!isMe) ...[
                        Text(
                          message.senderName,
                          style: theme.textTheme.labelSmall?.copyWith(
                            color: senderAccent,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                      ],
                      if (message.hasReplyQuote) ...[
                        Container(
                          width: double.infinity,
                          margin: const EdgeInsets.only(bottom: 6),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: isMe
                                ? Colors.white.withValues(alpha: 0.16)
                                : colorScheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(10),
                            border: Border(
                              left: BorderSide(
                                color: isMe
                                    ? Colors.white
                                    : PulsePalette.magentaPink,
                                width: 3,
                              ),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                message.replyToSender ?? 'Reply',
                                style: theme.textTheme.labelSmall?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: isMe
                                      ? Colors.white
                                      : PulsePalette.magentaPink,
                                ),
                              ),
                              Text(
                                message.replyToText!,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: isMe
                                      ? Colors.white.withValues(alpha: 0.88)
                                      : colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                      Text(
                        message.text,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: isMe ? Colors.white : colorScheme.onSurface,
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
                              color: isMe
                                  ? Colors.white.withValues(alpha: 0.82)
                                  : colorScheme.onSurfaceVariant,
                            ),
                          ),
                          if (isMe) ...[
                            const SizedBox(width: 4),
                            const Icon(
                              Icons.done_all_rounded,
                              size: 14,
                              color: PulsePalette.onlineCyan,
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              if (hasReaction)
                Positioned(
                  right: isMe ? 10 : null,
                  left: isMe ? null : 10,
                  bottom: -12,
                  child: AnimatedScale(
                    scale: 1.0,
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutBack,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: colorScheme.surfaceContainerLow,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: PulsePalette.magentaPink.withValues(
                            alpha: 0.28,
                          ),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.12),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Text(
                        message.reaction!,
                        style: const TextStyle(fontSize: 13),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TypingIndicatorBubble extends StatefulWidget {
  const _TypingIndicatorBubble({
    required this.senderName,
    required this.accentColor,
  });

  final String senderName;
  final Color accentColor;

  @override
  State<_TypingIndicatorBubble> createState() => _TypingIndicatorBubbleState();
}

class _TypingIndicatorBubbleState extends State<_TypingIndicatorBubble>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 6),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: colorScheme.surfaceContainerHigh,
          borderRadius: const BorderRadius.only(
            topLeft: Radius.circular(20),
            topRight: Radius.circular(20),
            bottomLeft: Radius.circular(4),
            bottomRight: Radius.circular(20),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: List.generate(3, (dotIndex) {
            return AnimatedBuilder(
              animation: _controller,
              builder: (context, _) {
                final phase = (_controller.value - dotIndex * 0.2) % 1.0;
                final bounce = phase < 0.5 ? phase * 2 : (1.0 - phase) * 2;
                return Transform.translate(
                  offset: Offset(0, -4 * bounce),
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(
                      color: widget.accentColor.withValues(
                        alpha: 0.45 + 0.55 * bounce,
                      ),
                      shape: BoxShape.circle,
                    ),
                  ),
                );
              },
            );
          }),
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
    required this.showEmojiTray,
    required this.onToggleEmojiTray,
    required this.onSend,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final bool canSend;
  final bool showEmojiTray;
  final VoidCallback onToggleEmojiTray;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
        decoration: BoxDecoration(
          color: colorScheme.surface.withValues(alpha: 0.96),
          border: Border(
            top: BorderSide(
              color: colorScheme.outlineVariant.withValues(alpha: 0.35),
            ),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Expanded(
              child: Container(
                decoration: BoxDecoration(
                  color: colorScheme.surfaceContainerHighest.withValues(
                    alpha: 0.72,
                  ),
                  borderRadius: BorderRadius.circular(26),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    IconButton(
                      tooltip: 'Quick emojis',
                      onPressed: onToggleEmojiTray,
                      icon: Icon(
                        showEmojiTray
                            ? Icons.keyboard_rounded
                            : Icons.emoji_emotions_outlined,
                        color: showEmojiTray
                            ? PulsePalette.magentaPink
                            : colorScheme.onSurfaceVariant,
                      ),
                    ),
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
                        decoration: const InputDecoration(
                          hintText: 'Message...',
                          filled: false,
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.fromLTRB(0, 12, 14, 12),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 8),
            AnimatedScale(
              scale: canSend ? 1.0 : 0.92,
              duration: const Duration(milliseconds: 180),
              curve: Curves.easeOutBack,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: canSend ? PulsePalette.buttonGradient : null,
                  color: canSend ? null : colorScheme.surfaceContainerHighest,
                  shape: BoxShape.circle,
                  boxShadow: canSend
                      ? [
                          BoxShadow(
                            color: PulsePalette.magentaPink
                                .withValues(alpha: 0.35),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ]
                      : null,
                ),
                child: IconButton(
                  key: const ValueKey('chat_send_button'),
                  tooltip: 'Send message',
                  onPressed: canSend ? onSend : null,
                  icon: Icon(
                    Icons.send_rounded,
                    color: canSend ? Colors.white : colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
