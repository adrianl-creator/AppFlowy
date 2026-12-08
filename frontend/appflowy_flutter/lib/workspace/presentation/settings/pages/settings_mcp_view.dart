import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:appflowy/workspace/presentation/settings/shared/settings_body.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Settings -> MCP. Manages the built-in MCP server through files in
/// `~/.appflowy-mcp` (config.json, pending.json, decisions/, audit.jsonl).
/// The Rust server (flowy-mcp) re-reads config.json on every request, so changes
/// apply immediately; only a port change needs an app restart.
class SettingsMcpView extends StatefulWidget {
  const SettingsMcpView({super.key});

  @override
  State<SettingsMcpView> createState() => _SettingsMcpViewState();
}

class _SettingsMcpViewState extends State<SettingsMcpView> {
  late final Directory _dir = _mcpDir();
  Map<String, dynamic> _config = _defaultConfig();
  List<Map<String, dynamic>> _pending = [];
  List<Map<String, dynamic>> _audit = [];
  final _nameController = TextEditingController();
  String _newScope = 'read';
  String? _error;
  Timer? _timer;

  static Directory _mcpDir() {
    final env = Platform.environment;
    final home = env['USERPROFILE'] ?? env['HOME'] ?? '.';
    return Directory('${env['APPFLOWY_MCP_DIR'] ?? '$home${Platform.pathSeparator}.appflowy-mcp'}');
  }

  static Map<String, dynamic> _defaultConfig() => {
        'enabled': false,
        'port': 18765,
        'require_approval': true,
        'tokens': <dynamic>[],
      };

  File _file(String name) => File('${_dir.path}${Platform.pathSeparator}$name');

  @override
  void initState() {
    super.initState();
    _loadConfig();
    _refreshLive();
    _timer = Timer.periodic(const Duration(seconds: 2), (_) => _refreshLive());
  }

  @override
  void dispose() {
    _timer?.cancel();
    _nameController.dispose();
    super.dispose();
  }

  void _loadConfig() {
    try {
      final f = _file('config.json');
      if (f.existsSync()) {
        final data = jsonDecode(f.readAsStringSync());
        if (data is Map<String, dynamic>) {
          _config = {..._defaultConfig(), ...data};
        }
      }
    } catch (e) {
      _error = 'Could not read config: $e';
    }
  }

  Future<void> _saveConfig() async {
    try {
      await _dir.create(recursive: true);
      final tmp = _file('config.json.tmp');
      await tmp.writeAsString(const JsonEncoder.withIndent('  ').convert(_config));
      await tmp.rename(_file('config.json').path);
      _error = null;
    } catch (e) {
      _error = 'Could not save config: $e';
    }
    if (mounted) setState(() {});
  }

  void _refreshLive() {
    try {
      final p = _file('pending.json');
      final pending = <Map<String, dynamic>>[];
      if (p.existsSync()) {
        final data = jsonDecode(p.readAsStringSync());
        if (data is List) {
          for (final e in data) {
            if (e is Map<String, dynamic>) pending.add(e);
          }
        }
      }
      final a = _file('audit.jsonl');
      final audit = <Map<String, dynamic>>[];
      if (a.existsSync()) {
        final lines = a.readAsLinesSync();
        for (final l in lines.reversed.take(15)) {
          try {
            final e = jsonDecode(l);
            if (e is Map<String, dynamic>) audit.add(e);
          } catch (_) {}
        }
      }
      if (mounted) {
        setState(() {
          _pending = pending;
          _audit = audit;
        });
      }
    } catch (_) {
      // Files may be mid-write; try again on the next tick.
    }
  }

  String _newToken() {
    final r = Random.secure();
    return List.generate(20, (_) => r.nextInt(256).toRadixString(16).padLeft(2, '0')).join();
  }

  List<Map<String, dynamic>> get _tokens => [
        for (final t in (_config['tokens'] as List))
          if (t is Map<String, dynamic>) t,
      ];

  Future<void> _addToken() async {
    final name = _nameController.text.trim();
    if (name.isEmpty) {
      setState(() => _error = 'Give the token a name first (for example "Claude desktop").');
      return;
    }
    final token = _newToken();
    _config['tokens'] = [
      ..._tokens,
      {'id': _newToken().substring(0, 8), 'name': name, 'scope': _newScope, 'token': token},
    ];
    _nameController.clear();
    await _saveConfig();
    await Clipboard.setData(ClipboardData(text: token));
    if (mounted) {
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        const SnackBar(content: Text('Token created and copied to the clipboard.')),
      );
    }
  }

  Future<void> _revoke(String id) async {
    _config['tokens'] = _tokens.where((t) => t['id'] != id).toList();
    await _saveConfig();
  }

  Future<void> _decide(String changeId, bool approve) async {
    try {
      final d = Directory('${_dir.path}${Platform.pathSeparator}decisions');
      await d.create(recursive: true);
      await File('${d.path}${Platform.pathSeparator}$changeId.${approve ? 'approve' : 'reject'}')
          .writeAsString('');
      _error = null;
    } catch (e) {
      _error = 'Could not record your decision: $e';
    }
    if (mounted) setState(() {});
  }

  String _mask(String token) =>
      token.length > 8 ? '${token.substring(0, 4)}…${token.substring(token.length - 4)}' : '••••';

  String _time(dynamic ts) {
    if (ts is! num) return '';
    final t = DateTime.fromMillisecondsSinceEpoch(ts.toInt() * 1000).toLocal();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${two(t.hour)}:${two(t.minute)}:${two(t.second)}';
  }

  @override
  Widget build(BuildContext context) {
    final port = _config['port'];
    final enabled = _config['enabled'] == true;
    return SettingsBody(
      title: 'MCP server',
      description:
          'Lets AI apps read this workspace over a local connection (127.0.0.1 only). '
          'Every request needs one of your tokens.',
      autoSeparate: true,
      children: [
        if (_error != null)
          Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
        _section(
          context,
          'Server',
          [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Enable MCP server'),
              subtitle: Text(enabled
                  ? 'Listening at http://127.0.0.1:$port/ (changing the port needs an app restart).'
                  : 'Off: every request is refused.'),
              value: enabled,
              onChanged: (v) {
                _config['enabled'] = v;
                _saveConfig();
              },
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Ask me before any change is applied'),
              subtitle: const Text(
                  'Edits proposed by an AI wait here until you press Approve. Turn off only if you fully trust the token.'),
              value: _config['require_approval'] != false,
              onChanged: (v) {
                _config['require_approval'] = v;
                _saveConfig();
              },
            ),
          ],
        ),
        _section(
          context,
          'Tokens',
          [
            if (_tokens.isEmpty) const Text('No tokens yet. Create one below.'),
            for (final t in _tokens)
              ListTile(
                contentPadding: EdgeInsets.zero,
                dense: true,
                title: Text('${t['name']}'),
                subtitle: Text(
                    '${t['scope'] == 'write' ? 'Read & write' : 'Read only'}  ·  ${_mask('${t['token']}')}'),
                trailing: Wrap(
                  spacing: 8,
                  children: [
                    OutlinedButton(
                      onPressed: () async {
                        await Clipboard.setData(ClipboardData(text: '${t['token']}'));
                        if (mounted) {
                          ScaffoldMessenger.maybeOf(context)?.showSnackBar(
                            const SnackBar(content: Text('Token copied.')),
                          );
                        }
                      },
                      child: const Text('Copy'),
                    ),
                    OutlinedButton(
                      onPressed: () => _revoke('${t['id']}'),
                      child: const Text('Revoke'),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 8),
            Row(
              children: [
                SizedBox(
                  width: 220,
                  child: TextField(
                    controller: _nameController,
                    decoration: const InputDecoration(
                      isDense: true,
                      hintText: 'Name, e.g. Claude desktop',
                      border: OutlineInputBorder(),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                DropdownButton<String>(
                  value: _newScope,
                  items: const [
                    DropdownMenuItem(value: 'read', child: Text('Read only')),
                    DropdownMenuItem(value: 'write', child: Text('Read & write')),
                  ],
                  onChanged: (v) => setState(() => _newScope = v ?? 'read'),
                ),
                const SizedBox(width: 8),
                FilledButton(onPressed: _addToken, child: const Text('Create token')),
              ],
            ),
          ],
        ),
        _section(
          context,
          'Waiting for your approval',
          [
            if (_pending.isEmpty) const Text('Nothing is waiting.'),
            for (final p in _pending)
              Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${p['by'] ?? 'token'} wants to ${p['title'] ?? 'make a change'}',
                          style: const TextStyle(fontWeight: FontWeight.w600)),
                      const SizedBox(height: 4),
                      Text('Now:  ${p['old']}'),
                      Text('New:   ${p['new']}'),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          FilledButton(
                            onPressed: () => _decide('${p['change_id']}', true),
                            child: const Text('Approve'),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton(
                            onPressed: () => _decide('${p['change_id']}', false),
                            child: const Text('Reject'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
        _section(
          context,
          'Recent activity',
          [
            if (_audit.isEmpty) const Text('No requests yet.'),
            for (final e in _audit)
              Text(
                '${_time(e['ts'])}   ${e['scope']}   ${e['tool']}   ${e['outcome']}',
                style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                overflow: TextOverflow.ellipsis,
              ),
          ],
        ),
      ],
    );
  }

  Widget _section(BuildContext context, String title, List<Widget> children) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        ...children,
      ],
    );
  }
}
