import 'package:flutter/material.dart';

import '../main.dart';
import '../models/chat_models.dart';
import 'chat_screen.dart';
import 'login_screen.dart';

enum _ChatsFilter { all, unread, online }

/// WhatsApp-inspired, Instagram-styled conversations screen with animated
/// story rings, user status notes, filter pills, search, Hero avatars,
/// conversation pin/read/delete actions, and gradient unread badges.
class ChatsListScreen extends StatefulWidget {
  const ChatsListScreen({
    super.key,
    required this.currentUserName,
    this.initialRooms,
  });

  final String currentUserName;
  final List<ChatRoom>? initialRooms;

  @override
  State<ChatsListScreen> createState() => _ChatsListScreenState();
}

class _ChatsListScreenState extends State<ChatsListScreen>
    with SingleTickerProviderStateMixin {
  final TextEditingController _searchController = TextEditingController();
  late List<ChatRoom> _rooms;
  String _searchQuery = '';
  String _myStoryNote = 'Available on Pulse Chat ✨';
  _ChatsFilter _activeFilter = _ChatsFilter.all;
  late final AnimationController _listAnimController;

  @override
  void initState() {
    super.initState();
    _rooms = List<ChatRoom>.from(
      widget.initialRooms ??
          SampleChatData.createInitialRooms(widget.currentUserName),
    );
    _sortRoomsByActivity();
    _listAnimController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 520),
    )..forward();
  }

  @override
  void dispose() {
    _listAnimController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _sortRoomsByActivity() {
    _rooms.sort((a, b) {
      if (a.isPinned != b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      final aTime = a.lastActivity;
      final bTime = b.lastActivity;
      if (aTime == null && bTime == null) return a.name.compareTo(b.name);
      if (aTime == null) return 1;
      if (bTime == null) return -1;
      return bTime.compareTo(aTime);
    });
  }

  List<ChatRoom> get _filteredRooms {
    final query = _searchQuery.trim().toLowerCase();
    return _rooms.where((room) {
      if (_activeFilter == _ChatsFilter.unread && room.unreadCount == 0) {
        return false;
      }
      if (_activeFilter == _ChatsFilter.online && !room.isOnline) {
        return false;
      }
      if (query.isEmpty) return true;
      final matchesName = room.name.toLowerCase().contains(query);
      final matchesSubtitle = room.subtitle.toLowerCase().contains(query);
      final matchesMessage = room.messages.any(
        (msg) => msg.text.toLowerCase().contains(query),
      );
      return matchesName || matchesSubtitle || matchesMessage;
    }).toList();
  }

  int get _totalUnreadCount {
    return _rooms.fold<int>(0, (sum, room) => sum + room.unreadCount);
  }

  String get _userInitials {
    final parts = widget.currentUserName
        .trim()
        .split(RegExp(r'\s+'))
        .where((p) => p.isNotEmpty)
        .toList();
    if (parts.isEmpty) return 'ME';
    if (parts.length == 1) {
      return parts.first
          .substring(0, parts.first.length >= 2 ? 2 : 1)
          .toUpperCase();
    }
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  void _updateRoom(ChatRoom updatedRoom) {
    if (!mounted) return;
    setState(() {
      final index = _rooms.indexWhere((r) => r.id == updatedRoom.id);
      if (index != -1) {
        _rooms[index] = updatedRoom;
      } else {
        _rooms.add(updatedRoom);
      }
      _sortRoomsByActivity();
    });
  }

  void _markAllRead() {
    setState(() {
      _rooms = _rooms
          .map((room) =>
              room.unreadCount > 0 ? room.copyWith(unreadCount: 0) : room)
          .toList();
    });
  }

  void _openRoom(ChatRoom room) {
    final clearedRoom =
        room.unreadCount > 0 ? room.copyWith(unreadCount: 0) : room;
    if (clearedRoom != room) {
      _updateRoom(clearedRoom);
    }

    Navigator.of(context).push(
      PulsePageRoute<void>(
        builder: (_) => ChatScreen(
          room: clearedRoom,
          currentUserName: widget.currentUserName,
          onRoomUpdated: _updateRoom,
        ),
      ),
    );
  }

  Future<void> _editMyNote() async {
    final updatedNote = await showDialog<String>(
      context: context,
      builder: (_) => _TextInputDialog(
        title: 'Your Status Note',
        label: 'Status Note',
        hint: 'What are you up to?',
        confirmLabel: 'Save',
        initialValue: _myStoryNote,
        fieldKey: const ValueKey('my_note_field'),
        confirmKey: const ValueKey('my_note_save_button'),
      ),
    );
    if (!mounted || updatedNote == null || updatedNote.isEmpty) return;
    setState(() {
      _myStoryNote = updatedNote;
    });
  }

  void _openStoryPreview(ChatRoom room) {
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Close story',
      barrierColor: Colors.black.withValues(alpha: 0.72),
      transitionDuration: const Duration(milliseconds: 280),
      pageBuilder: (dialogContext, _, _) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Material(
              color: Colors.transparent,
              child: Container(
                constraints: const BoxConstraints(maxWidth: 380),
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: room.gradientColors,
                  ),
                  borderRadius: BorderRadius.circular(28),
                  boxShadow: [
                    BoxShadow(
                      color: room.gradientColors.first.withValues(alpha: 0.45),
                      blurRadius: 30,
                      offset: const Offset(0, 14),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        StoryRingAvatar(
                          initials: room.initials,
                          gradientColors: const [Colors.white, Colors.white70],
                          radius: 20,
                          showRing: false,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                room.name,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 16,
                                ),
                              ),
                              Text(
                                room.subtitle,
                                style: TextStyle(
                                  color: Colors.white.withValues(alpha: 0.85),
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                        IconButton(
                          onPressed: () => Navigator.of(dialogContext).pop(),
                          icon: const Icon(
                            Icons.close_rounded,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 28),
                    Text(
                      room.storyNote ?? 'Sharing good vibes on Pulse Chat!',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        height: 1.35,
                      ),
                    ),
                    const SizedBox(height: 28),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: room.gradientColors.last,
                      ),
                      onPressed: () {
                        Navigator.of(dialogContext).pop();
                        _openRoom(room);
                      },
                      icon: const Icon(Icons.chat_bubble_rounded),
                      label: const Text('Reply in Chat'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
      transitionBuilder: (_, animation, _, child) {
        final curved = CurvedAnimation(
          parent: animation,
          curve: Curves.easeOutBack,
        );
        return FadeTransition(
          opacity: animation,
          child: ScaleTransition(scale: curved, child: child),
        );
      },
    );
  }

  Future<void> _showRoomOptions(ChatRoom room) async {
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheetContext) {
        final colorScheme = Theme.of(sheetContext).colorScheme;
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ListTile(
                  leading: Icon(
                    room.isPinned
                        ? Icons.push_pin_outlined
                        : Icons.push_pin_rounded,
                  ),
                  title: Text(
                    room.isPinned ? 'Unpin conversation' : 'Pin to top',
                  ),
                  onTap: () {
                    Navigator.of(sheetContext).pop();
                    _updateRoom(room.copyWith(isPinned: !room.isPinned));
                  },
                ),
                ListTile(
                  leading: Icon(
                    room.unreadCount > 0
                        ? Icons.mark_chat_read_rounded
                        : Icons.mark_chat_unread_rounded,
                  ),
                  title: Text(
                    room.unreadCount > 0 ? 'Mark as read' : 'Mark as unread',
                  ),
                  onTap: () {
                    Navigator.of(sheetContext).pop();
                    _updateRoom(
                      room.copyWith(
                        unreadCount: room.unreadCount > 0 ? 0 : 1,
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
                    'Delete conversation',
                    style: TextStyle(color: colorScheme.error),
                  ),
                  onTap: () {
                    Navigator.of(sheetContext).pop();
                    setState(() {
                      _rooms.removeWhere((r) => r.id == room.id);
                    });
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _showNewChatDialog() async {
    final createdName = await showDialog<String>(
      context: context,
      builder: (_) => const _TextInputDialog(
        title: 'New Conversation',
        label: 'Contact Name',
        hint: 'Enter name',
        confirmLabel: 'Start',
        fieldKey: ValueKey('new_chat_name_field'),
        confirmKey: ValueKey('new_chat_start_button'),
      ),
    );

    if (!mounted || createdName == null || createdName.isEmpty) return;

    final now = DateTime.now();
    final newRoom = ChatRoom(
      id: 'room-${now.microsecondsSinceEpoch}',
      name: createdName,
      subtitle: 'Direct message',
      avatarColorSeed: PulsePalette.magentaPink,
      gradientColors: const [
        PulsePalette.sunsetAmber,
        PulsePalette.magentaPink,
        PulsePalette.deepIndigo,
      ],
      isOnline: true,
      unreadCount: 0,
      storyNote: 'Just joined Pulse Chat!',
      updatedAt: now,
      messages: const [],
    );
    _updateRoom(newRoom);
    _openRoom(newRoom);
  }

  void _signOut() {
    Navigator.of(context).pushReplacement(
      PulsePageRoute<void>(builder: (_) => const LoginScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final visibleRooms = _filteredRooms;
    final totalUnread = _totalUnreadCount;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                ShaderMask(
                  shaderCallback: (bounds) =>
                      PulsePalette.brandGradient.createShader(bounds),
                  child: const Text(
                    'Pulse Chat',
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                      letterSpacing: -0.4,
                    ),
                  ),
                ),
                if (totalUnread > 0) ...[
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      gradient: PulsePalette.buttonGradient,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '$totalUnread unread',
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ],
            ),
            Text(
              'Signed in as ${widget.currentUserName}',
              style: theme.textTheme.bodySmall?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
        actions: [
          if (totalUnread > 0)
            IconButton(
              key: const ValueKey('mark_all_read_button'),
              tooltip: 'Mark all read',
              onPressed: _markAllRead,
              icon: const Icon(
                Icons.done_all_rounded,
                color: PulsePalette.onlineCyan,
              ),
            ),
          const ThemeToggleIconButton(),
          IconButton(
            key: const ValueKey('logout_button'),
            tooltip: 'Switch user',
            onPressed: _signOut,
            icon: const Icon(Icons.logout_rounded),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: GestureDetector(
        onTap: () => FocusScope.of(context).unfocus(),
        behavior: HitTestBehavior.translucent,
        child: Column(
          children: [
            // Instagram-style horizontal Stories / Status bar
            SizedBox(
              height: 100,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                itemCount: _rooms.length + 1,
                separatorBuilder: (_, _) => const SizedBox(width: 14),
                itemBuilder: (context, index) {
                  if (index == 0) {
                    return InkWell(
                      key: const ValueKey('my_story_ring'),
                      borderRadius: BorderRadius.circular(16),
                      onTap: _editMyNote,
                      child: SizedBox(
                        width: 66,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Stack(
                              clipBehavior: Clip.none,
                              children: [
                                StoryRingAvatar(
                                  initials: _userInitials,
                                  gradientColors: const [
                                    PulsePalette.sunsetAmber,
                                    PulsePalette.magentaPink,
                                  ],
                                  radius: 24,
                                  showRing: true,
                                ),
                                Positioned(
                                  right: -2,
                                  bottom: -2,
                                  child: Container(
                                    width: 20,
                                    height: 20,
                                    decoration: BoxDecoration(
                                      gradient: PulsePalette.buttonGradient,
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: colorScheme.surface,
                                        width: 2,
                                      ),
                                    ),
                                    child: const Icon(
                                      Icons.edit_rounded,
                                      size: 11,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'Your Note',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.labelSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }

                  final room = _rooms[index - 1];
                  final firstName = room.name.split(' ').first;
                  return InkWell(
                    key: ValueKey('story_ring_${room.id}'),
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => _openStoryPreview(room),
                    child: SizedBox(
                      width: 64,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          StoryRingAvatar(
                            initials: room.initials,
                            gradientColors: room.gradientColors,
                            radius: 24,
                            showRing: true,
                            isOnline: room.isOnline,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            firstName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.labelSmall?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
              child: TextField(
                key: const ValueKey('chats_search_field'),
                controller: _searchController,
                textInputAction: TextInputAction.search,
                onChanged: (value) {
                  setState(() {
                    _searchQuery = value;
                  });
                },
                decoration: InputDecoration(
                  hintText: 'Search conversations or messages...',
                  prefixIcon: const Icon(Icons.search_rounded),
                  suffixIcon: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    child: _searchQuery.isNotEmpty
                        ? IconButton(
                            key: const ValueKey('clear_search_button'),
                            tooltip: 'Clear search',
                            onPressed: () {
                              _searchController.clear();
                              setState(() {
                                _searchQuery = '';
                              });
                            },
                            icon: const Icon(Icons.close_rounded),
                          )
                        : const SizedBox.shrink(),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
              child: Row(
                children: [
                  _FilterPill(
                    key: const ValueKey('filter_all'),
                    label: 'All',
                    selected: _activeFilter == _ChatsFilter.all,
                    onTap: () =>
                        setState(() => _activeFilter = _ChatsFilter.all),
                  ),
                  const SizedBox(width: 8),
                  _FilterPill(
                    key: const ValueKey('filter_unread'),
                    label: 'Unread',
                    selected: _activeFilter == _ChatsFilter.unread,
                    onTap: () =>
                        setState(() => _activeFilter = _ChatsFilter.unread),
                  ),
                  const SizedBox(width: 8),
                  _FilterPill(
                    key: const ValueKey('filter_online'),
                    label: 'Online',
                    selected: _activeFilter == _ChatsFilter.online,
                    onTap: () =>
                        setState(() => _activeFilter = _ChatsFilter.online),
                  ),
                ],
              ),
            ),
            Expanded(
              child: visibleRooms.isEmpty
                  ? _EmptySearchState(
                      query: _searchQuery,
                      hasFilter: _activeFilter != _ChatsFilter.all,
                      onReset: () {
                        _searchController.clear();
                        setState(() {
                          _searchQuery = '';
                          _activeFilter = _ChatsFilter.all;
                        });
                      },
                    )
                  : ListView.separated(
                      keyboardDismissBehavior:
                          ScrollViewKeyboardDismissBehavior.onDrag,
                      padding: const EdgeInsets.only(bottom: 88),
                      itemCount: visibleRooms.length,
                      separatorBuilder: (_, _) => Divider(
                        height: 1,
                        indent: 86,
                        endIndent: 16,
                        color: colorScheme.outlineVariant.withValues(
                          alpha: 0.28,
                        ),
                      ),
                      itemBuilder: (context, index) {
                        final room = visibleRooms[index];
                        final start = (index * 0.08).clamp(0.0, 0.5);
                        final end = (start + 0.5).clamp(0.0, 1.0);
                        final anim = CurvedAnimation(
                          parent: _listAnimController,
                          curve: Interval(
                            start,
                            end,
                            curve: Curves.easeOutCubic,
                          ),
                        );

                        return FadeTransition(
                          opacity: anim,
                          child: SlideTransition(
                            position: Tween<Offset>(
                              begin: const Offset(0, 0.06),
                              end: Offset.zero,
                            ).animate(anim),
                            child: _ConversationTile(
                              room: room,
                              onTap: () => _openRoom(room),
                              onLongPress: () => _showRoomOptions(room),
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
      floatingActionButton: Container(
        decoration: BoxDecoration(
          gradient: PulsePalette.brandGradient,
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: PulsePalette.magentaPink.withValues(alpha: 0.36),
              blurRadius: 16,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: FloatingActionButton(
          key: const ValueKey('new_chat_fab'),
          tooltip: 'New conversation',
          backgroundColor: Colors.transparent,
          foregroundColor: Colors.white,
          elevation: 0,
          highlightElevation: 0,
          onPressed: _showNewChatDialog,
          child: const Icon(Icons.add_comment_rounded),
        ),
      ),
    );
  }
}

class _FilterPill extends StatelessWidget {
  const _FilterPill({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        decoration: BoxDecoration(
          gradient: selected ? PulsePalette.buttonGradient : null,
          color: selected ? null : colorScheme.surfaceContainerHigh,
          borderRadius: BorderRadius.circular(999),
        ),
        child: Text(
          label,
          style: theme.textTheme.labelMedium?.copyWith(
            color: selected ? Colors.white : colorScheme.onSurfaceVariant,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
          ),
        ),
      ),
    );
  }
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({
    required this.room,
    required this.onTap,
    required this.onLongPress,
  });

  final ChatRoom room;
  final VoidCallback onTap;
  final VoidCallback onLongPress;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final hasUnread = room.unreadCount > 0;
    final lastMessage = room.lastMessage;
    final timestampText = ChatTimeFormatter.formatRoomTimestamp(
      room.lastActivity,
    );

    return ListTile(
      key: ValueKey('chat_room_${room.id}'),
      onTap: onTap,
      onLongPress: onLongPress,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
      leading: StoryRingAvatar(
        initials: room.initials,
        gradientColors: room.gradientColors,
        radius: 25,
        showRing: hasUnread || room.isOnline,
        isOnline: room.isOnline,
        heroTag: 'avatar_${room.id}',
      ),
      title: Row(
        children: [
          if (room.isPinned) ...[
            Icon(
              Icons.push_pin_rounded,
              size: 14,
              color: PulsePalette.magentaPink,
            ),
            const SizedBox(width: 4),
          ],
          Expanded(
            child: Text(
              room.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: hasUnread ? FontWeight.w700 : FontWeight.w600,
              ),
            ),
          ),
          if (timestampText.isNotEmpty) ...[
            const SizedBox(width: 8),
            Text(
              timestampText,
              style: theme.textTheme.labelSmall?.copyWith(
                color: hasUnread
                    ? PulsePalette.magentaPink
                    : colorScheme.onSurfaceVariant,
                fontWeight: hasUnread ? FontWeight.w700 : FontWeight.w500,
              ),
            ),
          ],
        ],
      ),
      subtitle: Padding(
        padding: const EdgeInsets.only(top: 4),
        child: Row(
          children: [
            if (lastMessage != null && lastMessage.isMe) ...[
              const Icon(
                Icons.done_all_rounded,
                size: 16,
                color: PulsePalette.onlineCyan,
              ),
              const SizedBox(width: 4),
            ],
            Expanded(
              child: Text(
                room.lastMessagePreview,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: hasUnread
                      ? colorScheme.onSurface
                      : colorScheme.onSurfaceVariant,
                  fontWeight: hasUnread ? FontWeight.w500 : FontWeight.w400,
                ),
              ),
            ),
            if (hasUnread) ...[
              const SizedBox(width: 10),
              Container(
                key: ValueKey('unread_badge_${room.id}'),
                constraints: const BoxConstraints(minWidth: 24, minHeight: 24),
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                decoration: BoxDecoration(
                  gradient: PulsePalette.buttonGradient,
                  borderRadius: BorderRadius.circular(999),
                  boxShadow: [
                    BoxShadow(
                      color: PulsePalette.magentaPink.withValues(alpha: 0.35),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                alignment: Alignment.center,
                child: Text(
                  room.unreadCount > 99 ? '99+' : '${room.unreadCount}',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _EmptySearchState extends StatelessWidget {
  const _EmptySearchState({
    required this.query,
    required this.hasFilter,
    required this.onReset,
  });

  final String query;
  final bool hasFilter;
  final VoidCallback onReset;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: const BoxDecoration(
                gradient: PulsePalette.brandGradient,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.search_off_rounded,
                size: 32,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 14),
            Text(
              query.isEmpty
                  ? 'No conversations in this filter'
                  : 'No matches for "$query"',
              textAlign: TextAlign.center,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Try another keyword or show all chats.',
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
            ),
            if (query.isNotEmpty || hasFilter) ...[
              const SizedBox(height: 16),
              TextButton.icon(
                onPressed: onReset,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Show all chats'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _TextInputDialog extends StatefulWidget {
  const _TextInputDialog({
    required this.title,
    required this.label,
    required this.hint,
    required this.confirmLabel,
    this.initialValue = '',
    this.fieldKey,
    this.confirmKey,
  });

  final String title;
  final String label;
  final String hint;
  final String confirmLabel;
  final String initialValue;
  final Key? fieldKey;
  final Key? confirmKey;

  @override
  State<_TextInputDialog> createState() => _TextInputDialogState();
}

class _TextInputDialogState extends State<_TextInputDialog> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialValue);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _submit() {
    Navigator.of(context).pop(_controller.text.trim());
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.title),
      content: TextField(
        key: widget.fieldKey,
        controller: _controller,
        autofocus: true,
        textCapitalization: TextCapitalization.sentences,
        textInputAction: TextInputAction.done,
        decoration: InputDecoration(
          labelText: widget.label,
          hintText: widget.hint,
        ),
        onSubmitted: (_) => _submit(),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
        FilledButton(
          key: widget.confirmKey,
          onPressed: _submit,
          child: Text(widget.confirmLabel),
        ),
      ],
    );
  }
}
