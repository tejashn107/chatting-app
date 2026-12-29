import 'package:flutter/material.dart';

import '../main.dart';
import '../models/chat_models.dart';
import 'chat_screen.dart';
import 'login_screen.dart';

/// Displays a searchable list of conversations with unread message badges.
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

class _ChatsListScreenState extends State<ChatsListScreen> {
  final TextEditingController _searchController = TextEditingController();
  late List<ChatRoom> _rooms;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _rooms = List<ChatRoom>.from(
      widget.initialRooms ??
          SampleChatData.createInitialRooms(widget.currentUserName),
    );
    _sortRoomsByActivity();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _sortRoomsByActivity() {
    _rooms.sort((a, b) {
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
    if (query.isEmpty) return _rooms;

    return _rooms.where((room) {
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

  void _openRoom(ChatRoom room) {
    final clearedRoom = room.unreadCount > 0
        ? room.copyWith(unreadCount: 0)
        : room;
    if (clearedRoom != room) {
      _updateRoom(clearedRoom);
    }

    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ChatScreen(
          room: clearedRoom,
          currentUserName: widget.currentUserName,
          onRoomUpdated: _updateRoom,
        ),
      ),
    );
  }

  Future<void> _showNewChatDialog() async {
    final nameController = TextEditingController();
    final createdName = await showDialog<String>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('New Conversation'),
          content: TextField(
            controller: nameController,
            autofocus: true,
            textCapitalization: TextCapitalization.words,
            textInputAction: TextInputAction.done,
            decoration: const InputDecoration(
              labelText: 'Contact Name',
              hintText: 'Enter name',
            ),
            onSubmitted: (value) =>
                Navigator.of(dialogContext).pop(value.trim()),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () =>
                  Navigator.of(dialogContext).pop(nameController.text.trim()),
              child: const Text('Start'),
            ),
          ],
        );
      },
    );
    nameController.dispose();

    if (!mounted || createdName == null || createdName.isEmpty) return;

    final newRoom = ChatRoom(
      id: 'room-${DateTime.now().microsecondsSinceEpoch}',
      name: createdName,
      subtitle: 'Direct message',
      avatarColorSeed: Theme.of(context).colorScheme.primary,
      isOnline: true,
      unreadCount: 0,
      messages: const [],
    );
    _updateRoom(newRoom);
    _openRoom(newRoom);
  }

  void _signOut() {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(builder: (_) => const LoginScreen()),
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
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Chats',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                if (totalUnread > 0) ...[
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: colorScheme.primaryContainer,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '$totalUnread unread',
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: colorScheme.onPrimaryContainer,
                        fontWeight: FontWeight.w600,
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
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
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
                  suffixIcon: _searchQuery.isNotEmpty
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
                      : null,
                ),
              ),
            ),
            Expanded(
              child: visibleRooms.isEmpty
                  ? _EmptySearchState(
                      query: _searchQuery,
                      onClearSearch: () {
                        _searchController.clear();
                        setState(() {
                          _searchQuery = '';
                        });
                      },
                    )
                  : ListView.separated(
                      keyboardDismissBehavior:
                          ScrollViewKeyboardDismissBehavior.onDrag,
                      itemCount: visibleRooms.length,
                      separatorBuilder: (_, _) => Divider(
                        height: 1,
                        indent: 82,
                        endIndent: 16,
                        color: colorScheme.outlineVariant.withValues(
                          alpha: 0.35,
                        ),
                      ),
                      itemBuilder: (context, index) {
                        final room = visibleRooms[index];
                        return _ConversationTile(
                          room: room,
                          onTap: () => _openRoom(room),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        key: const ValueKey('new_chat_fab'),
        tooltip: 'New conversation',
        onPressed: _showNewChatDialog,
        child: const Icon(Icons.add_comment_rounded),
      ),
    );
  }
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({
    required this.room,
    required this.onTap,
  });

  final ChatRoom room;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final hasUnread = room.unreadCount > 0;
    final timestampText = ChatTimeFormatter.formatRoomTimestamp(
      room.lastActivity,
    );

    final avatarBg = Color.alphaBlend(
      room.avatarColorSeed.withValues(alpha: 0.18),
      colorScheme.surfaceContainerHighest,
    );

    return ListTile(
      key: ValueKey('chat_room_${room.id}'),
      onTap: onTap,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      leading: Stack(
        clipBehavior: Clip.none,
        children: [
          CircleAvatar(
            radius: 26,
            backgroundColor: avatarBg,
            child: Text(
              room.initials,
              style: theme.textTheme.titleMedium?.copyWith(
                color: room.avatarColorSeed,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          if (room.isOnline)
            Positioned(
              right: 0,
              bottom: 0,
              child: Container(
                width: 14,
                height: 14,
                decoration: BoxDecoration(
                  color: const Color(0xFF22C55E),
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: colorScheme.surface,
                    width: 2.2,
                  ),
                ),
              ),
            ),
        ],
      ),
      title: Row(
        children: [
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
                    ? colorScheme.primary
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
                constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                decoration: BoxDecoration(
                  color: colorScheme.primary,
                  borderRadius: BorderRadius.circular(999),
                ),
                alignment: Alignment.center,
                child: Text(
                  room.unreadCount > 99 ? '99+' : '${room.unreadCount}',
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: colorScheme.onPrimary,
                    fontWeight: FontWeight.w700,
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
    required this.onClearSearch,
  });

  final String query;
  final VoidCallback onClearSearch;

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
            Icon(
              Icons.search_off_rounded,
              size: 48,
              color: colorScheme.onSurfaceVariant,
            ),
            const SizedBox(height: 12),
            Text(
              query.isEmpty
                  ? 'No conversations yet'
                  : 'No matches for "$query"',
              textAlign: TextAlign.center,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Try another name or message keyword.',
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
            ),
            if (query.isNotEmpty) ...[
              const SizedBox(height: 16),
              TextButton.icon(
                onPressed: onClearSearch,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Clear search'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
