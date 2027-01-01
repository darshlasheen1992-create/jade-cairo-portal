import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class JadeApiService {
  static const int offlineMaxHours = 24;
  String baseUrl = 'http://127.0.0.1:5000';
  String lang = 'ar';
  String token = '';
  DateTime? lastSyncUtc;
  Map<String, dynamic>? me;
  List<dynamic> panels = [];
  List<dynamic> transformers = [];
  List<dynamic> faults = [];
  List<dynamic> maintenanceRecords = [];
  List<Map<String, dynamic>> offlineQueue = [];

  // --- Granular RBAC Helpers synced with Server /api/auth/me ---
  String get currentRole => (me?['role'] ?? 'visitor').toString();
  bool get isAdmin => currentRole == 'admin';
  bool get isVisitor => currentRole == 'visitor';

  Set<String> get grantedPermissions {
    final raw = me?['permissions'];
    if (raw is List) {
      return raw.map((e) => e.toString()).toSet();
    }
    return <String>{};
  }

  bool hasPermission(String perm) {
    if (isAdmin) return true;
    if (isVisitor) return false;
    return grantedPermissions.contains(perm);
  }

  bool get canManagePanels => hasPermission('add_panel');
  bool get canInspect => hasPermission('inspect_panel') || hasPermission('submit_readings');
  bool get canMaintain => hasPermission('perform_maintenance');
  bool get canReportFault => hasPermission('report_fault');
  bool get canAddNote => hasPermission('add_note');
  bool get canUploadPhoto => hasPermission('photograph_panel');
  bool get hasAnyWritePermission => isAdmin || (!isVisitor && grantedPermissions.isNotEmpty);

  bool get hasAnyScope {
    if (me == null) return false;
    if (isAdmin) return true;
    final sc = me?['scope'];
    if (sc is! Map) return false;
    if (sc['all_factory'] == true) return true;
    for (final k in ['transformers', 'departments', 'floors', 'halls', 'warehouses', 'panel_ids']) {
      final v = sc[k];
      if (v is List && v.isNotEmpty) return true;
    }
    return false;
  }

  bool allowsTransformerRoom(int roomNumber) {
    if (me == null) return false;
    if (isAdmin) return true;
    final sc = me?['scope'];
    if (sc is! Map) return false;
    if (sc['all_factory'] == true) return true;
    if (!hasAnyScope) return false;
    final trs = sc['transformers'];
    if (trs is List && trs.isNotEmpty) {
      return trs.map((e) => e.toString()).contains(roomNumber.toString());
    }
    if (panels.isNotEmpty) {
      return panels.any((p) => p is Map && p['transformer_number']?.toString() == roomNumber.toString());
    }
    return true;
  }

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    baseUrl = prefs.getString('jade_base_url') ?? 'http://127.0.0.1:5000';
    lang = prefs.getString('jade_active_lang') ?? 'ar';
    token = prefs.getString('jade_session_token') ?? '';
    final syncRaw = prefs.getString('jade_last_sync_utc');
    if (syncRaw != null && syncRaw.isNotEmpty) {
      lastSyncUtc = DateTime.tryParse(syncRaw)?.toUtc();
    }
    final cachedP = prefs.getString('jade_cached_panels');
    if (cachedP != null) {
      try {
        panels = jsonDecode(cachedP) as List<dynamic>;
      } catch (_) {}
    }
    final cachedQ = prefs.getString('jade_offline_queue');
    if (cachedQ != null) {
      try {
        offlineQueue = List<Map<String, dynamic>>.from(
          (jsonDecode(cachedQ) as List).map((e) => Map<String, dynamic>.from(e as Map)),
        );
      } catch (_) {}
    }
  }

  Future<void> setLanguage(String newLang) async {
    lang = newLang;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('jade_active_lang', newLang);
  }

  Future<void> setServerUrl(String url) async {
    var clean = url.trim().replaceAll(RegExp(r'/$'), '');
    if (clean.isNotEmpty && !clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = 'http://$clean';
    }
    baseUrl = clean.isEmpty ? 'http://127.0.0.1:5000' : clean;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('jade_base_url', baseUrl);
  }

  Future<bool> pingHealth() async {
    try {
      final resp = await http
          .get(Uri.parse('$baseUrl/api/health'))
          .timeout(const Duration(seconds: 4));
      return resp.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  bool get isOfflineValid24h {
    if (lastSyncUtc == null) return false;
    return DateTime.now().toUtc().difference(lastSyncUtc!) < const Duration(hours: offlineMaxHours);
  }

  double get remainingOfflineHours {
    if (lastSyncUtc == null) return 0.0;
    final used = DateTime.now().toUtc().difference(lastSyncUtc!).inMinutes / 60.0;
    return (offlineMaxHours - used).clamp(0.0, 24.0);
  }

  Map<String, String> _headers({String? adminPin, bool jsonBody = true}) {
    final h = <String, String>{};
    if (jsonBody) h['Content-Type'] = 'application/json';
    if (token.isNotEmpty) h['Authorization'] = 'Bearer $token';
    if (adminPin != null && adminPin.isNotEmpty) h['X-Admin-Pin'] = adminPin;
    return h;
  }

  String mediaUrl(String mediaId, {bool thumb = false}) =>
      '$baseUrl/api/media/${Uri.encodeComponent(mediaId)}?token=${Uri.encodeComponent(token)}${thumb ? '&thumb=1' : ''}';

  String mediaThumbUrl(String mediaId) => mediaUrl(mediaId, thumb: true);

  String transformerImageUrl(int roomNumber) =>
      '$baseUrl/api/transformers/$roomNumber/image?token=${Uri.encodeComponent(token)}';

  String panelQrPngUrl(String panelCode) =>
      '$baseUrl/api/panels/${Uri.encodeComponent(panelCode)}/qr.png?token=${Uri.encodeComponent(token)}';

  static String extractMediaId(dynamic entry) {
    if (entry == null) return '';
    if (entry is String) return entry.trim();
    if (entry is Map) {
      return (entry['media_id'] ?? entry['id'] ?? entry['photo_id'] ?? '').toString().trim();
    }
    return '';
  }

  Map<String, dynamic> _safeJson(String body) {
    try {
      final d = jsonDecode(body);
      if (d is Map<String, dynamic>) return d;
      return {'data': d};
    } catch (_) {
      return {'raw': body};
    }
  }

  Future<Map<String, dynamic>> login(String username, String password) async {
    try {
      final resp = await http
          .post(
            Uri.parse('$baseUrl/api/auth/login'),
            headers: _headers(),
            body: jsonEncode({'username': username, 'password': password}),
          )
          .timeout(const Duration(seconds: 8));
      final data = _safeJson(resp.body);
      if (resp.statusCode == 200 && data['authenticated'] == true) {
        token = (data['session_token'] ?? '').toString();
        lastSyncUtc = DateTime.now().toUtc();
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('jade_session_token', token);
        await prefs.setString('jade_last_sync_utc', lastSyncUtc!.toIso8601String());
      }
      return {'status': resp.statusCode, 'data': data};
    } catch (e) {
      return {
        'status': 0,
        'data': {'error': 'network_unreachable', 'detail': e.toString()}
      };
    }
  }

  Future<Map<String, dynamic>> updateMyProfile({
    required String fullName,
    String? recoveryEmail,
    String? avatarDataUrl,
  }) async {
    final body = <String, dynamic>{
      'full_name': fullName.trim(),
      if (recoveryEmail != null) 'recovery_email': recoveryEmail.trim(),
      if (avatarDataUrl != null) 'avatar_data_url': avatarDataUrl,
    };
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/profile'),
      headers: _headers(),
      body: jsonEncode(body),
    );
    final data = res.body.isNotEmpty ? jsonDecode(res.body) as Map<String, dynamic> : <String, dynamic>{};
    if (res.statusCode == 200) {
      await fetchMe();
      return {'ok': true, ...data};
    }
    return {'ok': false, 'error': data['error'] ?? 'HTTP ${res.statusCode}'};
  }

  Future<Map<String, dynamic>> changeOwnPassword(String curPw, String newPw) async {
    final resp = await http.post(
      Uri.parse('$baseUrl/api/auth/password/change'),
      headers: _headers(),
      body: jsonEncode({'current_password': curPw, 'new_password': newPw}),
    );
    return {'status': resp.statusCode, 'data': _safeJson(resp.body)};
  }

  Future<void> logout() async {
    if (token.isNotEmpty) {
      try {
        await http.post(Uri.parse('$baseUrl/api/auth/logout'), headers: _headers());
      } catch (_) {}
    }
    token = '';
    me = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('jade_session_token');
  }

  Future<bool> refreshSessionAndData() async {
    try {
      final meResp = await http
          .get(Uri.parse('$baseUrl/api/auth/me'), headers: _headers())
          .timeout(const Duration(seconds: 8));
      if (meResp.statusCode != 200) return false;
      me = _safeJson(meResp.body);
      lastSyncUtc = DateTime.now().toUtc();

      final pResp = await http.get(Uri.parse('$baseUrl/api/panels'), headers: _headers());
      if (pResp.statusCode == 200) {
        panels = (_safeJson(pResp.body)['panels'] as List<dynamic>?) ?? [];
      }

      final trResp = await http.get(Uri.parse('$baseUrl/api/transformers'), headers: _headers());
      if (trResp.statusCode == 200) {
        transformers = (_safeJson(trResp.body)['transformers'] as List<dynamic>?) ?? [];
      }

      final fResp = await http.get(Uri.parse('$baseUrl/api/faults'), headers: _headers());
      if (fResp.statusCode == 200) {
        faults = (_safeJson(fResp.body)['faults'] as List<dynamic>?) ?? [];
      }

      final mResp = await http.get(Uri.parse('$baseUrl/api/maintenance'), headers: _headers());
      if (mResp.statusCode == 200) {
        maintenanceRecords = (_safeJson(mResp.body)['maintenance_records'] as List<dynamic>?) ?? [];
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('jade_last_sync_utc', lastSyncUtc!.toIso8601String());
      await prefs.setString('jade_cached_panels', jsonEncode(panels));
      return true;
    } catch (_) {
      return isOfflineValid24h && panels.isNotEmpty;
    }
  }

  Future<Map<String, dynamic>> lookupPanel(String codeOrQr) async {
    final clean = codeOrQr.trim();
    final path = clean.startsWith('JADE-QR:')
        ? '$baseUrl/api/panels/scan/${Uri.encodeComponent(clean)}'
        : '$baseUrl/api/panels/${Uri.encodeComponent(clean)}';
    final resp = await http.get(Uri.parse(path), headers: _headers());
    return {'status': resp.statusCode, 'data': _safeJson(resp.body)};
  }

  Future<String?> uploadMediaFile({
    required File file,
    required String category,
    required String entityType,
    required String entityId,
    String? caption,
  }) async {
    final req = http.MultipartRequest('POST', Uri.parse('$baseUrl/api/media/upload'));
    req.headers.addAll(_headers(jsonBody: false));
    req.fields['category'] = category;
    req.fields['entity_type'] = entityType;
    req.fields['entity_id'] = entityId;
    if (caption != null && caption.isNotEmpty) req.fields['caption'] = caption;
    req.files.add(await http.MultipartFile.fromPath('file', file.path));
    final streamed = await req.send();
    final body = await streamed.stream.bytesToString();
    if (streamed.statusCode == 200 || streamed.statusCode == 201) {
      final parsed = _safeJson(body);
      return (parsed['id'] ?? parsed['media_id'])?.toString();
    }
    return null;
  }

  Future<bool> uploadTransformerRoomImage({
    required int roomNumber,
    required File file,
    required String adminPin,
  }) async {
    final req = http.MultipartRequest(
      'POST',
      Uri.parse('$baseUrl/api/admin/transformers/$roomNumber/image'),
    );
    req.headers.addAll(_headers(adminPin: adminPin, jsonBody: false));
    req.files.add(await http.MultipartFile.fromPath('file', file.path));
    final streamed = await req.send();
    return streamed.statusCode == 200;
  }

  Future<Map<String, dynamic>> postJson(
    String apiPath,
    Map<String, dynamic> payload, {
    String? adminPin,
    Map<String, dynamic>? offlineFallbackTarget,
  }) async {
    try {
      final resp = await http.post(
        Uri.parse('$baseUrl$apiPath'),
        headers: _headers(adminPin: adminPin),
        body: jsonEncode(payload),
      );
      return {'status': resp.statusCode, 'data': _safeJson(resp.body)};
    } catch (_) {
      if (offlineFallbackTarget != null && isOfflineValid24h) {
        offlineQueue.add({
          'id': 'off-${DateTime.now().millisecondsSinceEpoch}',
          'action': 'inspect_panel',
          'api_path': apiPath,
          'target_panel': offlineFallbackTarget,
          'payload': payload,
        });
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('jade_offline_queue', jsonEncode(offlineQueue));
        return {
          'status': 202,
          'data': {'queued_offline': true}
        };
      }
      rethrow;
    }
  }

  Future<Map<String, dynamic>> getJson(String apiPath) async {
    final resp = await http.get(Uri.parse('$baseUrl$apiPath'), headers: _headers());
    return {'status': resp.statusCode, 'data': _safeJson(resp.body)};
  }

  Future<Map<String, dynamic>> patchJson(
    String apiPath,
    Map<String, dynamic> payload, {
    String? adminPin,
  }) async {
    final resp = await http.patch(
      Uri.parse('$baseUrl$apiPath'),
      headers: _headers(adminPin: adminPin),
      body: jsonEncode(payload),
    );
    return {'status': resp.statusCode, 'data': _safeJson(resp.body)};
  }

  Future<Map<String, dynamic>> deleteRequest(
    String apiPath, {
    String? adminPin,
    Map<String, dynamic>? payload,
  }) async {
    final req = http.Request('DELETE', Uri.parse('$baseUrl$apiPath'));
    req.headers.addAll(_headers(adminPin: adminPin));
    if (payload != null) req.body = jsonEncode(payload);
    final streamed = await req.send();
    final body = await streamed.stream.bytesToString();
    return {'status': streamed.statusCode, 'data': _safeJson(body)};
  }

  // --- Dedicated Synced Operations matching Web UI ---

  Future<Map<String, dynamic>> createPanel(Map<String, dynamic> payload) {
    final body = Map<String, dynamic>.from(payload)..['strict_transformer'] = true;
    return postJson('/api/panels', body);
  }

  Future<Map<String, dynamic>> updatePanel(String panelCode, Map<String, dynamic> payload) {
    return patchJson('/api/panels/${Uri.encodeComponent(panelCode)}', payload);
  }

  Future<Map<String, dynamic>> createManagedUser({
    required String username,
    required String displayName,
    required String role,
    String? tempPassword,
    required List<String> permissions,
    required List<Map<String, String>> scopes,
    required String adminPin,
  }) {
    return postJson(
      '/api/admin/users',
      {
        'username': username,
        'display_name': displayName,
        'role': role,
        if (tempPassword != null && tempPassword.trim().isNotEmpty) 'temp_password': tempPassword.trim(),
        'permissions': permissions,
        'scopes': scopes,
        'admin_pin': adminPin,
      },
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> updateManagedUserAccess({
    required String userId,
    required String displayName,
    required String role,
    required List<String> permissions,
    required List<Map<String, String>> scopes,
    required String adminPin,
  }) {
    return patchJson(
      '/api/admin/users/${Uri.encodeComponent(userId)}',
      {
        'action': 'update_access',
        'display_name': displayName,
        'role': role,
        'permissions': permissions,
        'scopes': scopes,
        'admin_pin': adminPin,
      },
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> resetManagedUserPassword({
    required String userId,
    required String adminPin,
    String? tempPassword,
  }) {
    return patchJson(
      '/api/admin/users/${Uri.encodeComponent(userId)}',
      {
        'action': 'reset_password',
        if (tempPassword != null && tempPassword.trim().isNotEmpty) 'temp_password': tempPassword.trim(),
        'admin_pin': adminPin,
      },
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> configureAdminPin({
    required String currentPassword,
    required String newPin,
    String? currentPin,
  }) {
    return postJson(
      '/api/admin/pin/setup',
      {
        'current_password': currentPassword,
        'new_pin': newPin,
        if (currentPin != null && currentPin.trim().isNotEmpty) 'current_pin': currentPin.trim(),
      },
      adminPin: currentPin,
    );
  }

  Future<Map<String, dynamic>> setAdminRecoveryEmail({
    required String email,
    required String adminPin,
  }) {
    return postJson(
      '/api/admin/recovery/email',
      {
        'email': email.trim(),
        'admin_pin': adminPin,
      },
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> setManagedUserStatus({
    required String userId,
    required String action,
    required String adminPin,
  }) {
    return patchJson(
      '/api/admin/users/${Uri.encodeComponent(userId)}',
      {
        'action': action,
        'admin_pin': adminPin,
      },
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> saveMonthly6PtInspection(
    String panelCode,
    Map<String, dynamic> record, {
    int editIndex = -1,
    Map<String, dynamic>? offlinePanelRef,
  }) {
    return postJson(
      '/api/panels/${Uri.encodeComponent(panelCode)}/monthly-inspections',
      {'edit_index': editIndex, 'record': record},
      offlineFallbackTarget: offlinePanelRef,
    );
  }

  Future<Map<String, dynamic>> deleteMonthly6PtInspection(
    String panelCode, {
    String? id,
    int index = -1,
    String? adminPin,
  }) {
    return postJson(
      '/api/panels/${Uri.encodeComponent(panelCode)}/monthly-inspections/delete',
      {'id': id, 'index': index},
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> addPanelCardRecord(
    String panelCode,
    String recordType,
    Map<String, dynamic> item,
  ) {
    return postJson(
      '/api/panels/${Uri.encodeComponent(panelCode)}/card-record',
      {'record_type': recordType, 'item': item},
    );
  }

  Future<Map<String, dynamic>> archiveOrRestorePanel(
    String panelCode, {
    required bool archived,
    String? adminPin,
  }) {
    return postJson(
      '/api/admin/panels/${Uri.encodeComponent(panelCode)}/archive',
      {'archived': archived, if (adminPin != null) 'admin_pin': adminPin},
      adminPin: adminPin,
    );
  }

  Future<Map<String, dynamic>> deletePanelPermanently(
    String panelCode, {
    String? adminPin,
  }) {
    return deleteRequest(
      '/api/admin/panels/${Uri.encodeComponent(panelCode)}',
      adminPin: adminPin,
      payload: adminPin != null ? {'admin_pin': adminPin} : null,
    );
  }

  Future<Map<String, dynamic>> resolveFault(
    String faultId, {
    String? note,
    String? adminPin,
  }) {
    return postJson(
      '/api/admin/faults/${Uri.encodeComponent(faultId)}/resolve',
      {'note': note ?? '', if (adminPin != null) 'admin_pin': adminPin},
      adminPin: adminPin,
    );
  }

  Future<bool> syncOfflineQueueNow() async {
    if (offlineQueue.isEmpty) return true;
    final resp = await postJson('/api/sync', {
      'last_server_sync_at': lastSyncUtc?.toIso8601String(),
      'items': offlineQueue,
    });
    if (resp['status'] != 200) return false;
    for (final item in offlineQueue) {
      final path = item['api_path'] as String? ?? '/api/inspections';
      final body = Map<String, dynamic>.from(item['payload'] as Map);
      await postJson(path, body);
    }
    offlineQueue.clear();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('jade_offline_queue', '[]');
    await refreshSessionAndData();
    return true;
  }
}
