import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../l10n/jade_i18n.dart';
import '../services/jade_api_service.dart';

class SettingsAdminTab extends StatefulWidget {
  final JadeApiService api;
  final void Function(String newLang) onLangChanged;
  final Future<String?> Function() onAskAdminPin;
  final VoidCallback onLogout;

  const SettingsAdminTab({
    super.key,
    required this.api,
    required this.onLangChanged,
    required this.onAskAdminPin,
    required this.onLogout,
  });

  @override
  State<SettingsAdminTab> createState() => _SettingsAdminTabState();
}

class _SettingsAdminTabState extends State<SettingsAdminTab> {
  static const Map<String, String> _permLabelsAr = {
    'add_panel': 'إضافة وتعديل اللوحات والمسارات والقواطع',
    'photograph_panel': 'تصوير اللوحات ورفع الصور',
    'inspect_panel': 'تسجيل وتعديل الفحص الشهري والدوري',
    'submit_readings': 'إرسال قراءات الأمبير والفولت والحرارة والأرضي',
    'report_fault': 'الإبلاغ عن الأعطال',
    'add_note': 'إضافة ملاحظات فنية',
    'perform_maintenance': 'تسجيل الصيانة الوقائية',
  };

  late TextEditingController _urlCtrl;
  final TextEditingController _accSearchCtrl = TextEditingController();
  final TextEditingController _secCurPwCtrl = TextEditingController();
  final TextEditingController _secNewPwCtrl = TextEditingController();
  final TextEditingController _pinPwCtrl = TextEditingController();
  final TextEditingController _pinOldCtrl = TextEditingController();
  final TextEditingController _pinNewCtrl = TextEditingController();
  final TextEditingController _recEmailCtrl = TextEditingController();
  final TextEditingController _recPinCtrl = TextEditingController();

  String _adminSection = 'menu'; // 'menu' | 'accounts' | 'security' | 'operations' | 'maintenance'
  String _roleFilter = 'split';  // 'split' | 'technician' | 'visitor' | 'admin'
  String _accSearch = '';

  List<Map<String, dynamic>> _pending = [];
  List<Map<String, dynamic>> _users = [];
  Map<String, dynamic>? _sysHealth;
  String? _sysMessage;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.api.baseUrl);
    if (widget.api.isAdmin) {
      _loadAdminData();
    }
  }

  Future<void> _loadAdminData() async {
    await Future.wait([
      _loadAdminPending(),
      _loadAdminUsers(),
      _loadSystemMaintenanceStatus(),
    ]);
  }

  Future<void> _loadAdminPending() async {
    try {
      final res = await widget.api.getJson('/api/approvals/pending');
      if (res['status'] == 200 && mounted) {
        final d = res['data'] as Map<String, dynamic>;
        final list = <Map<String, dynamic>>[];
        for (final bucket in ['pending_panels', 'pending_inspections', 'pending_maintenance', 'pending_faults', 'pending']) {
          if (d[bucket] is List) {
            for (final item in (d[bucket] as List)) {
              if (item is Map) {
                final m = Map<String, dynamic>.from(item);
                m['_bucket'] ??= bucket;
                list.add(m);
              }
            }
          }
        }
        setState(() => _pending = list);
      }
    } catch (_) {}
  }

  Future<void> _loadAdminUsers() async {
    try {
      final res = await widget.api.getJson('/api/admin/users');
      if (res['status'] == 200 && mounted) {
        final d = res['data'] as Map<String, dynamic>;
        final raw = (d['users'] as List?) ?? [];
        setState(() {
          _users = raw
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .where((u) => u['status'] != 'deleted')
              .toList();
        });
      }
    } catch (_) {}
  }

  Future<void> _loadSystemMaintenanceStatus() async {
    try {
      final res = await widget.api.getJson('/api/admin/system/maintenance-status');
      if (res['status'] == 200 && mounted) {
        setState(() => _sysHealth = Map<String, dynamic>.from(res['data'] as Map));
      }
    } catch (_) {}
  }

  void _toast(String msg, {bool isErr = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: isErr ? Colors.red.shade700 : const Color(0xFF0A4D9C),
        content: Text(msg),
      ),
    );
  }

  Future<void> _showGeneratedPasswordDialog(String username, String roleLabel, String tempPw) async {
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('✅ بيانات الدخول المؤقتة', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C))),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('انسخ كلمة المرور المؤقتة وسلمها للمستخدم (سيُطلب منه تغييرها عند أول دخول):', style: TextStyle(fontSize: 12.5)),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFF93C5FD)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('التصنيف: $roleLabel', style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text('اسم المستخدم: $username', style: const TextStyle(fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  SelectableText(
                    'كلمة المرور المؤقتة: $tempPw',
                    style: const TextStyle(fontWeight: FontWeight.w900, color: Colors.red, fontSize: 14),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إغلاق')),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0A4D9C), foregroundColor: Colors.white),
            onPressed: () async {
              await Clipboard.setData(ClipboardData(text: 'اسم المستخدم: $username
كلمة المرور المؤقتة: $tempPw'));
              if (ctx.mounted) Navigator.pop(ctx);
              _toast('✅ تم نسخ بيانات الحساب للحافظة');
            },
            icon: const Icon(Icons.copy, size: 16),
            label: const Text('نسخ البيانات'),
          ),
        ],
      ),
    );
  }

  String _formatScopesSummary(List<dynamic> scopes, bool isAdm) {
    if (isAdm) return 'المصنع بالكامل (Admin)';
    if (scopes.isEmpty) return '🚫 بدون نطاق (محجوب)';
    final parts = <String>[];
    for (final s in scopes) {
      if (s is Map) {
        final st = (s['scope_type'] ?? '').toString();
        final sv = (s['scope_value'] ?? '').toString();
        if (st == 'all_factory') {
          parts.add('المصنع بالكامل');
        } else if (st == 'transformer') {
          parts.add('محول TR $sv');
        } else {
          parts.add('$st:$sv');
        }
      }
    }
    return parts.isEmpty ? '🚫 بدون نطاق' : parts.join(' ، ');
  }

  Future<void> _quickGrantOrRevokeAll(Map<String, dynamic> user, {required bool grantAll}) async {
    final pin = await widget.onAskAdminPin();
    if (pin == null || pin.trim().length != 4) return;

    final newPerms = grantAll ? _permLabelsAr.keys.toList() : <String>[];
    final existingScopes = <Map<String, String>>[];
    if (user['scopes'] is List) {
      for (final s in (user['scopes'] as List)) {
        if (s is Map) {
          existingScopes.add({
            'scope_type': (s['scope_type'] ?? '').toString(),
            'scope_value': (s['scope_value'] ?? '').toString(),
          });
        }
      }
    }
    if (existingScopes.isEmpty && grantAll) {
      existingScopes.add({'scope_type': 'all_factory', 'scope_value': '*'});
    }

    final res = await widget.api.updateManagedUserAccess(
      userId: user['id'].toString(),
      displayName: (user['display_name'] ?? user['username'] ?? '').toString(),
      role: 'technician',
      permissions: newPerms,
      scopes: existingScopes,
      adminPin: pin.trim(),
    );

    if (res['status'] == 200) {
      _toast(grantAll
          ? '✅ تم منح كل الصلاحيات للفني ${user['username']}'
          : '🚫 تم نزع كل الصلاحيات من الفني ${user['username']} فوراً');
      await _loadAdminUsers();
    } else {
      _toast('فشل تعديل الصلاحيات: ${res['data']?['error'] ?? res['status']}', isErr: true);
    }
  }

  Future<void> _quickConvertToVisitor(Map<String, dynamic> user) async {
    final pin = await widget.onAskAdminPin();
    if (pin == null || pin.trim().length != 4) return;

    final existingScopes = <Map<String, String>>[];
    if (user['scopes'] is List) {
      for (final s in (user['scopes'] as List)) {
        if (s is Map) {
          existingScopes.add({
            'scope_type': (s['scope_type'] ?? '').toString(),
            'scope_value': (s['scope_value'] ?? '').toString(),
          });
        }
      }
    }

    final res = await widget.api.updateManagedUserAccess(
      userId: user['id'].toString(),
      displayName: (user['display_name'] ?? user['username'] ?? '').toString(),
      role: 'visitor',
      permissions: const <String>[],
      scopes: existingScopes,
      adminPin: pin.trim(),
    );
    if (res['status'] == 200) {
      _toast('👁️ تم نقل الحساب ${user['username']} إلى قائمة الزوار (مشاهدة فقط)');
      await _loadAdminUsers();
    } else {
      _toast('تعذر تحويل الحساب: ${res['data']?['error'] ?? res['status']}', isErr: true);
    }
  }

  Future<void> _quickResetPassword(Map<String, dynamic> user) async {
    final pin = await widget.onAskAdminPin();
    if (pin == null || pin.trim().length != 4) return;

    final res = await widget.api.resetManagedUserPassword(
      userId: user['id'].toString(),
      adminPin: pin.trim(),
    );
    if (res['status'] == 200 && res['data']?['temporary_password'] != null) {
      await _showGeneratedPasswordDialog(
        (user['username'] ?? '').toString(),
        user['role'] == 'visitor' ? 'زائر (مشاهدة فقط)' : 'فني',
        res['data']['temporary_password'].toString(),
      );
    } else {
      _toast('فشل إعادة تعيين كلمة المرور: ${res['data']?['error'] ?? res['status']}', isErr: true);
    }
  }

  Future<void> _toggleSuspendUser(Map<String, dynamic> user) async {
    final isSuspended = user['status'] == 'suspended';
    final act = isSuspended ? 'reactivate' : 'suspend';
    final pin = await widget.onAskAdminPin();
    if (pin == null || pin.trim().length != 4) return;

    final res = await widget.api.setManagedUserStatus(
      userId: user['id'].toString(),
      action: act,
      adminPin: pin.trim(),
    );
    if (res['status'] == 200) {
      _toast(act == 'suspend'
          ? '⏸️ تم إيقاف الحساب ${user['username']} وإنهاء جلسته فوراً'
          : '✅ تم إعادة تفعيل الحساب ${user['username']}');
      await _loadAdminUsers();
    } else {
      _toast('فشل العملية: ${res['data']?['error'] ?? res['status']}', isErr: true);
    }
  }

  Future<void> _openUserRbacEditorDialog({Map<String, dynamic>? existing, String? forcedInitialRole}) async {
    final isCreate = existing == null;
    final unameCtrl = TextEditingController();
    final tempPwCtrl = TextEditingController();
    final dispCtrl = TextEditingController(
      text: isCreate ? '' : (existing['display_name'] ?? existing['username'] ?? '').toString(),
    );
    final customScopeCtrl = TextEditingController();
    final pinCtrl = TextEditingController();

    String role = forcedInitialRole ??
        (isCreate ? 'technician' : ((existing['role'] == 'visitor') ? 'visitor' : 'technician'));

    final selectedPerms = <String>{};
    if (isCreate && role == 'technician') {
      selectedPerms.addAll(_permLabelsAr.keys);
    } else if (!isCreate && existing['permissions'] is List) {
      for (final p in (existing['permissions'] as List)) {
        selectedPerms.add(p.toString());
      }
    }

    String scopeMode = 'all_factory';
    final selectedTrs = <int>{};

    if (!isCreate) {
      final rawScopes = (existing['scopes'] as List?) ?? [];
      if (rawScopes.isEmpty) {
        scopeMode = 'none';
      } else if (rawScopes.any((s) => s is Map && s['scope_type'] == 'all_factory')) {
        scopeMode = 'all_factory';
      } else if (rawScopes.any((s) => s is Map && s['scope_type'] == 'transformer')) {
        scopeMode = 'transformer';
        for (final s in rawScopes) {
          if (s is Map && s['scope_type'] == 'transformer') {
            final n = int.tryParse((s['scope_value'] ?? '').toString());
            if (n != null && n >= 1 && n <= 6) selectedTrs.add(n);
          }
        }
      } else if (rawScopes.first is Map) {
        final first = rawScopes.first as Map;
        scopeMode = (first['scope_type'] ?? 'department').toString();
        customScopeCtrl.text = (first['scope_value'] ?? '').toString();
      }
    }

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) => AlertDialog(
          title: Text(
            isCreate
                ? (role == 'visitor' ? '👁️ إنشاء حساب زائر جديد' : '🔧 إنشاء حساب فني جديد')
                : (role == 'visitor'
                    ? '👁️ إعدادات حساب الزائر (${existing['username']})'
                    : '🔧 صلاحيات ونطاق الفني (${existing['username']})'),
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w900,
              color: role == 'visitor' ? const Color(0xFF0F766E) : const Color(0xFF0A4D9C),
            ),
          ),
          content: SizedBox(
            width: double.maxFinite,
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (isCreate) ...[
                    TextField(
                      controller: unameCtrl,
                      decoration: const InputDecoration(
                        labelText: 'اسم المستخدم (3 حروف على الأقل) *',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: tempPwCtrl,
                      decoration: const InputDecoration(
                        labelText: 'كلمة مرور مؤقتة (8 خانات أو اتركها للتوليد التلقائي)',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],
                  TextField(
                    controller: dispCtrl,
                    decoration: const InputDecoration(
                      labelText: 'الاسم المعروض للحساب *',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    value: role,
                    decoration: const InputDecoration(
                      labelText: 'تصنيف الحساب (فني / زائر)',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                    items: const [
                      DropdownMenuItem(value: 'technician', child: Text('🔧 حساب فني (بصلاحيات قابلة للتخصيص)')),
                      DropdownMenuItem(value: 'visitor', child: Text('👁️ حساب زائر (مشاهدة وقراءة فقط)')),
                    ],
                    onChanged: (v) => setSt(() => role = v ?? 'technician'),
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    value: scopeMode,
                    decoration: InputDecoration(
                      labelText: role == 'visitor' ? 'نطاق المشاهدة المسموح للزائر' : 'نطاق العمل والعزل للفني',
                      border: const OutlineInputBorder(),
                      isDense: true,
                    ),
                    items: const [
                      DropdownMenuItem(value: 'all_factory', child: Text('المصنع بالكامل (TR 1 - TR 6)')),
                      DropdownMenuItem(value: 'transformer', child: Text('غرف محولات محددة (TR 1 - TR 6)')),
                      DropdownMenuItem(value: 'department', child: Text('قسم محدد (Department)')),
                      DropdownMenuItem(value: 'hall', child: Text('صالة محددة (Hall)')),
                      DropdownMenuItem(value: 'floor', child: Text('طابق محدد (Floor)')),
                      DropdownMenuItem(value: 'panel_code', child: Text('لوحة محددة (Panel Code)')),
                      DropdownMenuItem(value: 'none', child: Text('🚫 نزع النطاق بالكامل (حجب كل اللوحات)')),
                    ],
                    onChanged: (v) => setSt(() => scopeMode = v ?? 'all_factory'),
                  ),
                  if (scopeMode == 'transformer') ...[
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: List.generate(6, (i) {
                        final tr = i + 1;
                        final picked = selectedTrs.contains(tr);
                        return FilterChip(
                          label: Text('TR $tr', style: const TextStyle(fontWeight: FontWeight.bold)),
                          selected: picked,
                          selectedColor: const Color(0xFFDBEAFE),
                          onSelected: (val) => setSt(() {
                            if (val) {
                              selectedTrs.add(tr);
                            } else {
                              selectedTrs.remove(tr);
                            }
                          }),
                        );
                      }),
                    ),
                  ] else if (!['all_factory', 'transformer', 'none'].contains(scopeMode)) ...[
                    const SizedBox(height: 8),
                    TextField(
                      controller: customScopeCtrl,
                      decoration: const InputDecoration(
                        labelText: 'قيمة النطاق (مثال: صالة 1 أو كود اللوحة)',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                  ],
                  if (role == 'visitor') ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF0FDFA),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFF99F6E4)),
                      ),
                      child: const Text(
                        '👁️ حساب الزائر مخصص للمشاهدة والمتابعة فقط — يتم إخفاء كافة أزرار الإضافة والتعديل والحذف تلقائياً.',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF0F766E)),
                      ),
                    ),
                  ] else ...[
                    const Divider(height: 22),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'صلاحيات الفني (${selectedPerms.length} / 7):',
                          style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF0A4D9C)),
                        ),
                        Row(
                          children: [
                            TextButton(
                              onPressed: () => setSt(() => selectedPerms.addAll(_permLabelsAr.keys)),
                              child: const Text('✅ منح الكل', style: TextStyle(color: Colors.green, fontSize: 12)),
                            ),
                            TextButton(
                              onPressed: () => setSt(() => selectedPerms.clear()),
                              child: const Text('🚫 نزع الكل', style: TextStyle(color: Colors.red, fontSize: 12)),
                            ),
                          ],
                        ),
                      ],
                    ),
                    ..._permLabelsAr.entries.map((e) => CheckboxListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          controlAffinity: ListTileControlAffinity.leading,
                          value: selectedPerms.contains(e.key),
                          title: Text(e.value, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
                          onChanged: (v) => setSt(() {
                            if (v == true) {
                              selectedPerms.add(e.key);
                            } else {
                              selectedPerms.remove(e.key);
                            }
                          }),
                        )),
                  ],
                  const Divider(height: 20),
                  TextField(
                    controller: pinCtrl,
                    keyboardType: TextInputType.number,
                    maxLength: 4,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'رمز PIN الأدمن (4 أرقام لتأكيد الحفظ) *',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: role == 'visitor' ? const Color(0xFF0F766E) : const Color(0xFF0A4D9C),
                foregroundColor: Colors.white,
              ),
              onPressed: () async {
                final disp = dispCtrl.text.trim();
                final pin = pinCtrl.text.trim();
                if (disp.isEmpty) {
                  _toast('يرجى إدخال الاسم المعروض', isErr: true);
                  return;
                }
                if (pin.length != 4 || int.tryParse(pin) == null) {
                  _toast('يرجى إدخال رمز PIN المكون من 4 أرقام', isErr: true);
                  return;
                }

                final scopes = <Map<String, String>>[];
                if (scopeMode == 'all_factory') {
                  scopes.add({'scope_type': 'all_factory', 'scope_value': '*'});
                } else if (scopeMode == 'transformer') {
                  if (selectedTrs.isEmpty) {
                    _toast('اختر محولاً واحداً على الأقل (TR 1..6) أو اختر نزع النطاق', isErr: true);
                    return;
                  }
                  final sortedTrs = selectedTrs.toList()..sort();
                  for (final tr in sortedTrs) {
                    scopes.add({'scope_type': 'transformer', 'scope_value': tr.toString()});
                  }
                } else if (scopeMode != 'none') {
                  final val = customScopeCtrl.text.trim();
                  if (val.isEmpty) {
                    _toast('يرجى إدخال قيمة النطاق', isErr: true);
                    return;
                  }
                  scopes.add({'scope_type': scopeMode, 'scope_value': val});
                }

                final perms = role == 'technician' ? selectedPerms.toList() : <String>[];

                Map<String, dynamic> res;
                final createdUname = unameCtrl.text.trim();
                if (isCreate) {
                  if (createdUname.length < 3) {
                    _toast('اسم المستخدم يجب ألا يقل عن 3 حروف', isErr: true);
                    return;
                  }
                  if (tempPwCtrl.text.trim().isNotEmpty && tempPwCtrl.text.trim().length < 8) {
                    _toast('كلمة المرور المؤقتة يجب ألا تقل عن 8 خانات', isErr: true);
                    return;
                  }
                  res = await widget.api.createManagedUser(
                    username: createdUname,
                    displayName: disp,
                    role: role,
                    tempPassword: tempPwCtrl.text.trim(),
                    permissions: perms,
                    scopes: scopes,
                    adminPin: pin,
                  );
                } else {
                  res = await widget.api.updateManagedUserAccess(
                    userId: existing['id'].toString(),
                    displayName: disp,
                    role: role,
                    permissions: perms,
                    scopes: scopes,
                    adminPin: pin,
                  );
                }

                if (res['status'] == 200 || res['status'] == 201) {
                  if (ctx.mounted) Navigator.pop(ctx);
                  final tmpPw = res['data']?['temporary_password'];
                  await _loadAdminUsers();
                  if (isCreate && tmpPw != null) {
                    await _showGeneratedPasswordDialog(
                      (res['data']?['username'] ?? createdUname).toString(),
                      role == 'visitor' ? 'زائر (مشاهدة فقط)' : 'فني',
                      tmpPw.toString(),
                    );
                  } else {
                    _toast(role == 'visitor'
                        ? '✅ تم حفظ إعدادات حساب الزائر ونطاق المشاهدة'
                        : '✅ تم حفظ صلاحيات ونطاق الفني (${perms.length} صلاحيات)');
                  }
                } else {
                  _toast('فشل الحفظ: ${res['data']?['error'] ?? res['status']}', isErr: true);
                }
              },
              child: const Text('حفظ الحساب'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMyPermissionsBanner() {
    final me = widget.api.me ?? {};
    final isAdmin = widget.api.isAdmin;
    final perms = widget.api.grantedPermissions.toList();
    final sc = me['scope'] is Map ? Map<String, dynamic>.from(me['scope'] as Map) : <String, dynamic>{};

    final scopeParts = <String>[];
    if (isAdmin || sc['all_factory'] == true) {
      scopeParts.add('المصنع بالكامل');
    } else {
      if ((sc['transformers'] as List?)?.isNotEmpty == true) {
        scopeParts.add('محولات: TR ${(sc['transformers'] as List).join(", TR ")}');
      }
      if ((sc['departments'] as List?)?.isNotEmpty == true) {
        scopeParts.add('أقسام: ${(sc['departments'] as List).join("، ")}');
      }
      if ((sc['halls'] as List?)?.isNotEmpty == true) {
        scopeParts.add('صالات: ${(sc['halls'] as List).join("، ")}');
      }
      if ((sc['panel_ids'] as List?)?.isNotEmpty == true) {
        scopeParts.add('لوحات: ${(sc['panel_ids'] as List).join("، ")}');
      }
    }

    return Card(
      color: const Color(0xFFF8FAFC),
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: Colors.blueGrey.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(13),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              isAdmin
                  ? '🛡️ حساب المدير النشط: ${me['display_name'] ?? me['username'] ?? 'admin'} (@${me['username'] ?? 'admin'})'
                  : '👤 صلاحيات ونطاق حسابك الحالي (${me['username'] ?? ''}):',
              style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C), fontSize: 13.5),
            ),
            const SizedBox(height: 5),
            Text(
              '📍 النطاق: ${scopeParts.isNotEmpty ? scopeParts.join(" | ") : "🚫 لا يوجد نطاق مخصص"}',
              style: const TextStyle(fontSize: 12.2, fontWeight: FontWeight.w600),
            ),
            if (!isAdmin) ...[
              const SizedBox(height: 6),
              if (perms.isEmpty)
                const Text(
                  '🔒 الصلاحيات: 0 صلاحيات تعديل (وضع قراءة ومشاهدة فقط)',
                  style: TextStyle(fontSize: 12.2, color: Colors.red, fontWeight: FontWeight.w800),
                )
              else
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: perms
                      .map((p) => Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFFDBEAFE),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              _permLabelsAr[p] ?? p,
                              style: const TextStyle(fontSize: 11.2, fontWeight: FontWeight.w700, color: Color(0xFF1E40AF)),
                            ),
                          ))
                      .toList(),
                ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildAdminMenuCard({
    required String icon,
    required Color iconBg,
    required String title,
    required String subtitle,
    required List<Widget> badges,
    required VoidCallback onTap,
  }) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFFD5E3F7), width: 1.4),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              Container(
                width: 46,
                height: 46,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(13)),
                child: Text(icon, style: const TextStyle(fontSize: 22)),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF0F294A))),
                    const SizedBox(height: 3),
                    Text(subtitle, style: const TextStyle(fontSize: 12, color: Colors.blueGrey)),
                    if (badges.isNotEmpty) ...[
                      const SizedBox(height: 7),
                      Wrap(spacing: 6, runSpacing: 4, children: badges),
                    ],
                  ],
                ),
              ),
              const Icon(Icons.arrow_forward_ios, size: 16, color: Color(0xFF0A4D9C)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _pillBadge(String text, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999)),
      child: Text(text, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: fg)),
    );
  }

  Widget _buildAdminSubSectionHeader(String title) {
    return Card(
      margin: const EdgeInsets.only(top: 10, bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: Colors.blueGrey.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(11),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(title, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: Color(0xFF0F294A))),
                ),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact),
                  onPressed: () => setState(() => _adminSection = 'menu'),
                  icon: const Icon(Icons.arrow_back, size: 15),
                  label: const Text('قائمة الإعدادات', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                ),
              ],
            ),
            const Divider(height: 14),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final entry in [
                    ('accounts', '👥 الحسابات'),
                    ('security', '🔐 الحماية'),
                    ('operations', '⚡ الاعتمادات'),
                    ('maintenance', '💾 الصيانة والنسخ'),
                  ])
                    Padding(
                      padding: const EdgeInsets.only(left: 6),
                      child: ChoiceChip(
                        label: Text(entry.$2, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
                        selected: _adminSection == entry.$1,
                        onSelected: (_) => setState(() => _adminSection = entry.$1),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTechnicianCard(Map<String, dynamic> u) {
    final isSusp = u['status'] == 'suspended';
    final perms = (u['permissions'] as List?) ?? [];
    final scopes = (u['scopes'] as List?) ?? [];

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isSusp ? const Color(0xFFFEF2F2) : Colors.white,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: isSusp ? const Color(0xFFFECACA) : const Color(0xFFBFDBFE)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  '${u['display_name'] ?? u['username']} (@${u['username']})',
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.8),
                ),
              ),
              _pillBadge(
                '🔧 فني • ${isSusp ? "موقوف" : "نشط"}',
                isSusp ? const Color(0xFFFEE2E2) : const Color(0xFFDBEAFE),
                isSusp ? const Color(0xFFB91C1C) : const Color(0xFF1E40AF),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text('📍 نطاق العمل: ${_formatScopesSummary(scopes, false)}', style: const TextStyle(fontSize: 12)),
          const SizedBox(height: 4),
          if (perms.isEmpty)
            const Text(
              '🛡️ الصلاحيات: 0 صلاحيات مفعّلة (يشاهد النطاق فقط بدون أزرار تعديل)',
              style: TextStyle(fontSize: 11.8, fontWeight: FontWeight.w800, color: Color(0xFFD97706)),
            )
          else ...[
            Text(
              '🛡️ الصلاحيات (${perms.length} من 7):',
              style: const TextStyle(fontSize: 11.8, fontWeight: FontWeight.w800, color: Color(0xFF0A4D9C)),
            ),
            const SizedBox(height: 4),
            Wrap(
              spacing: 5,
              runSpacing: 4,
              children: perms
                  .map((p) => _pillBadge(
                        (_permLabelsAr[p.toString()] ?? p.toString()),
                        const Color(0xFFEFF6FF),
                        const Color(0xFF1E40AF),
                      ))
                  .toList(),
            ),
          ],
          const Divider(height: 16),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0A4D9C),
                  foregroundColor: Colors.white,
                  visualDensity: VisualDensity.compact,
                ),
                onPressed: () => _openUserRbacEditorDialog(existing: u),
                icon: const Icon(Icons.tune, size: 15),
                label: const Text('الصلاحيات والنطاق', style: TextStyle(fontSize: 11.5)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(foregroundColor: Colors.green.shade700, visualDensity: VisualDensity.compact),
                onPressed: () => _quickGrantOrRevokeAll(u, grantAll: true),
                child: const Text('✅ منح الكل', style: TextStyle(fontSize: 11.2)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(foregroundColor: Colors.red.shade700, visualDensity: VisualDensity.compact),
                onPressed: () => _quickGrantOrRevokeAll(u, grantAll: false),
                child: const Text('🚫 نزع الكل', style: TextStyle(fontSize: 11.2)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact),
                onPressed: () => _quickResetPassword(u),
                child: const Text('🔄 كلمة مرور', style: TextStyle(fontSize: 11.2)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(foregroundColor: const Color(0xFF0F766E), visualDensity: VisualDensity.compact),
                onPressed: () => _quickConvertToVisitor(u),
                child: const Text('👁️ تحويل لزائر', style: TextStyle(fontSize: 11.2)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact),
                onPressed: () => _toggleSuspendUser(u),
                child: Text(isSusp ? '▶️ تفعيل' : '⏸️ إيقاف', style: const TextStyle(fontSize: 11.2)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildVisitorCard(Map<String, dynamic> u) {
    final isSusp = u['status'] == 'suspended';
    final scopes = (u['scopes'] as List?) ?? [];

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isSusp ? const Color(0xFFFEF2F2) : Colors.white,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: isSusp ? const Color(0xFFFECACA) : const Color(0xFF99F6E4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  '${u['display_name'] ?? u['username']} (@${u['username']})',
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.8),
                ),
              ),
              _pillBadge(
                '👁️ زائر • ${isSusp ? "موقوف" : "نشط"}',
                isSusp ? const Color(0xFFFEE2E2) : const Color(0xFFCCFBF1),
                isSusp ? const Color(0xFFB91C1C) : const Color(0xFF0F766E),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text('📍 نطاق المشاهدة: ${_formatScopesSummary(scopes, false)}', style: const TextStyle(fontSize: 12)),
          const SizedBox(height: 4),
          const Text(
            '🔒 وضع الزائر: قراءة ومشاهدة فقط (كافة أزرار التعديل والإضافة مخفية)',
            style: TextStyle(fontSize: 11.8, fontWeight: FontWeight.w700, color: Color(0xFF0F766E)),
          ),
          const Divider(height: 16),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFF0F766E),
                  visualDensity: VisualDensity.compact,
                ),
                onPressed: () => _openUserRbacEditorDialog(existing: u),
                icon: const Icon(Icons.visibility_outlined, size: 15),
                label: const Text('تعديل نطاق المشاهدة', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(foregroundColor: const Color(0xFF0A4D9C), visualDensity: VisualDensity.compact),
                onPressed: () => _openUserRbacEditorDialog(existing: u, forcedInitialRole: 'technician'),
                child: const Text('🔧 ترقية لفني', style: TextStyle(fontSize: 11.2)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact),
                onPressed: () => _quickResetPassword(u),
                child: const Text('🔄 كلمة مرور', style: TextStyle(fontSize: 11.2)),
              ),
              OutlinedButton(
                style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact),
                onPressed: () => _toggleSuspendUser(u),
                child: Text(isSusp ? '▶️ تفعيل' : '⏸️ إيقاف', style: const TextStyle(fontSize: 11.2)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAccountsSectionView() {
    final q = _accSearch.trim().toLowerCase();
    bool matches(Map<String, dynamic> u) {
      if (q.isEmpty) return true;
      return (u['username'] ?? '').toString().toLowerCase().contains(q) ||
          (u['display_name'] ?? '').toString().toLowerCase().contains(q);
    }

    final allTechs = _users.where((u) => u['role'] == 'technician').toList();
    final allVisitors = _users.where((u) => u['role'] == 'visitor').toList();
    final allAdmins = _users.where((u) => u['role'] == 'admin').toList();

    final techs = allTechs.where(matches).toList();
    final visitors = allVisitors.where(matches).toList();
    final admins = allAdmins.where(matches).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0A4D9C),
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () => _openUserRbacEditorDialog(forcedInitialRole: 'technician'),
                        icon: const Icon(Icons.engineering, size: 17),
                        label: const Text('+ حساب فني', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800)),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0F766E),
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () => _openUserRbacEditorDialog(forcedInitialRole: 'visitor'),
                        icon: const Icon(Icons.visibility, size: 17),
                        label: const Text('+ حساب زائر', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    ChoiceChip(
                      label: Text('الكل مقسم (${allTechs.length + allVisitors.length})'),
                      selected: _roleFilter == 'split',
                      onSelected: (_) => setState(() => _roleFilter = 'split'),
                    ),
                    ChoiceChip(
                      label: Text('🔧 الفنيون (${allTechs.length})'),
                      selected: _roleFilter == 'technician',
                      onSelected: (_) => setState(() => _roleFilter = 'technician'),
                    ),
                    ChoiceChip(
                      label: Text('👁️ الزوار (${allVisitors.length})'),
                      selected: _roleFilter == 'visitor',
                      onSelected: (_) => setState(() => _roleFilter = 'visitor'),
                    ),
                    ChoiceChip(
                      label: Text('🛡️ المدير (${allAdmins.length})'),
                      selected: _roleFilter == 'admin',
                      onSelected: (_) => setState(() => _roleFilter = 'admin'),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _accSearchCtrl,
                  decoration: const InputDecoration(
                    hintText: 'بحث باسم الفني أو الزائر أو @username...',
                    prefixIcon: Icon(Icons.search),
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  onChanged: (v) => setState(() => _accSearch = v),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),

        if (_roleFilter == 'split' || _roleFilter == 'technician')
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFF4F8FF),
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: const Color(0xFFBFDBFE), width: 1.4),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('🔧 قائمة حسابات الفنيين', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: Color(0xFF0A4D9C))),
                          Text('حسابات العمل الميداني بصلاحيات مخصصة للفحص والصيانة', style: TextStyle(fontSize: 11.2, color: Colors.blueGrey)),
                        ],
                      ),
                    ),
                    _pillBadge('${techs.length} فني', const Color(0xFFDBEAFE), const Color(0xFF1E40AF)),
                  ],
                ),
                const SizedBox(height: 10),
                if (techs.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(10),
                    child: Text('لا توجد حسابات فنيين مطابقة.', textAlign: TextAlign.center, style: TextStyle(color: Colors.blueGrey)),
                  )
                else
                  ...techs.map(_buildTechnicianCard),
              ],
            ),
          ),

        if (_roleFilter == 'split' || _roleFilter == 'visitor')
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFF0FDFA),
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: const Color(0xFF99F6E4), width: 1.4),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('👁️ قائمة حسابات الزوار (مشاهدة فقط)', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: Color(0xFF0F766E))),
                          Text('حسابات المتابعة والمراجعة بدون أي صلاحية تعديل أو إضافة', style: TextStyle(fontSize: 11.2, color: Colors.blueGrey)),
                        ],
                      ),
                    ),
                    _pillBadge('${visitors.length} زائر', const Color(0xFFCCFBF1), const Color(0xFF0F766E)),
                  ],
                ),
                const SizedBox(height: 10),
                if (visitors.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(10),
                    child: Text('لا توجد حسابات زوار مطابقة.', textAlign: TextAlign.center, style: TextStyle(color: Colors.blueGrey)),
                  )
                else
                  ...visitors.map(_buildVisitorCard),
              ],
            ),
          ),

        if (_roleFilter == 'admin')
          ...admins.map((u) => Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                child: ListTile(
                  leading: const Icon(Icons.admin_panel_settings, color: Color(0xFF0A4D9C)),
                  title: Text('${u['display_name'] ?? u['username']} (@${u['username']})', style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: const Text('مدير النظام الأساسي • كامل الصلاحيات على المصنع بالكامل'),
                ),
              )),
      ],
    );
  }

  Widget _buildSecuritySectionView() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // 1. Change Admin Own Password
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
          child: Padding(
            padding: const EdgeInsets.all(15),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('🔑 تغيير كلمة مرور حساب المدير', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: Color(0xFF0A4D9C))),
                const SizedBox(height: 4),
                const Text('تحديث كلمة المرور الرئيسية لحساب مدير النظام (تشفير Argon2id).', style: TextStyle(fontSize: 12, color: Colors.blueGrey)),
                const SizedBox(height: 10),
                TextField(
                  controller: _secCurPwCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'كلمة المرور الحالية', border: OutlineInputBorder(), isDense: true),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _secNewPwCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'كلمة المرور القوية الجديدة (8 خانات فأكثر)', border: OutlineInputBorder(), isDense: true),
                ),
                const SizedBox(height: 10),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0A4D9C), foregroundColor: Colors.white),
                  onPressed: () async {
                    if (_secCurPwCtrl.text.isEmpty || _secNewPwCtrl.text.trim().length < 8) {
                      _toast('يرجى إدخال كلمة المرور الحالية وكلمة مرور جديدة 8 خانات فأكثر', isErr: true);
                      return;
                    }
                    final r = await widget.api.changeOwnPassword(_secCurPwCtrl.text, _secNewPwCtrl.text.trim());
                    if (r['status'] == 200) {
                      _secCurPwCtrl.clear();
                      _secNewPwCtrl.clear();
                      _toast('✅ تم تحديث كلمة مرور المدير بنجاح');
                    } else {
                      _toast('تعذر تحديث كلمة المرور: ${r['data']?['error'] ?? r['status']}', isErr: true);
                    }
                  },
                  child: const Text('حفظ كلمة المرور الجديدة'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),

        // 2. Configure / Update 4-Digit Admin PIN
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
          child: Padding(
            padding: const EdgeInsets.all(15),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('🔐 إعداد وتحديث رمز التأكيد الأمني (Admin PIN)', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: Color(0xFFB45309))),
                const SizedBox(height: 4),
                const Text('رمز مكون من 4 أرقام يُطلب قبل إنشاء أو تعديل الحسابات أو العمليات الحساسة.', style: TextStyle(fontSize: 12, color: Colors.blueGrey)),
                const SizedBox(height: 10),
                TextField(
                  controller: _pinPwCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'كلمة مرور المدير الحالية *', border: OutlineInputBorder(), isDense: true),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _pinOldCtrl,
                        obscureText: true,
                        maxLength: 4,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'رمز PIN الحالي (إن وجد)', border: OutlineInputBorder(), isDense: true),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: _pinNewCtrl,
                        obscureText: true,
                        maxLength: 4,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'رمز PIN الجديد (4 أرقام) *', border: OutlineInputBorder(), isDense: true),
                      ),
                    ),
                  ],
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFF37021), foregroundColor: Colors.white),
                  onPressed: () async {
                    if (_pinPwCtrl.text.isEmpty || _pinNewCtrl.text.trim().length != 4) {
                      _toast('يرجى إدخال كلمة المرور ورمز PIN الجديد المكون من 4 أرقام', isErr: true);
                      return;
                    }
                    final r = await widget.api.configureAdminPin(
                      currentPassword: _pinPwCtrl.text,
                      newPin: _pinNewCtrl.text.trim(),
                      currentPin: _pinOldCtrl.text.trim(),
                    );
                    if (r['status'] == 200) {
                      _pinPwCtrl.clear();
                      _pinOldCtrl.clear();
                      _pinNewCtrl.clear();
                      _toast('✅ تم حفظ رمز Admin PIN بنجاح');
                    } else {
                      _toast('تعذر حفظ الرمز: ${r['data']?['error'] ?? r['status']}', isErr: true);
                    }
                  },
                  child: const Text('حفظ رمز Admin PIN'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),

        // 3. Recovery Email
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
          child: Padding(
            padding: const EdgeInsets.all(15),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('📧 البريد الإلكتروني لاسترداد حساب المدير', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: Color(0xFF0A4D9C))),
                const SizedBox(height: 8),
                TextField(
                  controller: _recEmailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'البريد الإلكتروني للاسترداد', border: OutlineInputBorder(), isDense: true),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _recPinCtrl,
                  obscureText: true,
                  maxLength: 4,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'رمز PIN الأدمن للتأكيد *', border: OutlineInputBorder(), isDense: true),
                ),
                OutlinedButton(
                  onPressed: () async {
                    if (!_recEmailCtrl.text.contains('@') || _recPinCtrl.text.trim().length != 4) {
                      _toast('أدخل بريداً صحيحاً ورمز PIN من 4 أرقام', isErr: true);
                      return;
                    }
                    final r = await widget.api.setAdminRecoveryEmail(
                      email: _recEmailCtrl.text.trim(),
                      adminPin: _recPinCtrl.text.trim(),
                    );
                    if (r['status'] == 200) {
                      _recPinCtrl.clear();
                      _toast('✅ تم حفظ بريد الاسترداد بنجاح');
                    } else {
                      _toast('تعذر الحفظ: ${r['data']?['error'] ?? r['status']}', isErr: true);
                    }
                  },
                  child: const Text('حفظ بريد الاسترداد'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),

        // 4. Security Policies Status
        Card(
          color: const Color(0xFFF8FAFC),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: const Padding(
            padding: EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('🛡️ سياسات الحماية النشطة في النظام', style: TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0F294A))),
                SizedBox(height: 6),
                Text('• تشفير كلمات المرور والـ PIN بمعيار Argon2id.'),
                Text('• جلسة نشطة واحدة فقط لكل حساب + قفل تلقائي بعد 10 دقائق خمول.'),
                Text('• العزل اللحظي للصلاحيات وإيقاف الحسابات النشطة فوراً.'),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildOperationsSectionView(String lang) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '${JadeI18n.t(lang, 'pending_title')} (${_pending.length})',
              style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
            ),
            const SizedBox(height: 8),
            if (_pending.isEmpty)
              const Text('لا توجد طلبات معلقة حالياً.', style: TextStyle(color: Colors.grey, fontSize: 12.5))
            else
              ..._pending.map((item) => ListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    title: Text('${item['target_type'] ?? item['_bucket']} — ${item['title'] ?? item['panel_code'] ?? item['id'] ?? ''}'),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.check_circle, color: Colors.green),
                          onPressed: () async {
                            final pin = await widget.onAskAdminPin();
                            if (pin == null || pin.isEmpty) return;
                            await widget.api.postJson(
                              '/api/approvals/decide',
                              {
                                'target_type': item['target_type'] ?? 'inspection',
                                'target_id': item['id'],
                                'decision': 'approve',
                                'admin_pin': pin,
                              },
                              adminPin: pin,
                            );
                            await _loadAdminPending();
                          },
                        ),
                        IconButton(
                          icon: const Icon(Icons.cancel, color: Colors.red),
                          onPressed: () async {
                            final pin = await widget.onAskAdminPin();
                            if (pin == null || pin.isEmpty) return;
                            await widget.api.postJson(
                              '/api/approvals/decide',
                              {
                                'target_type': item['target_type'] ?? 'inspection',
                                'target_id': item['id'],
                                'decision': 'reject',
                                'admin_pin': pin,
                              },
                              adminPin: pin,
                            );
                            await _loadAdminPending();
                          },
                        ),
                      ],
                    ),
                  )),
          ],
        ),
      ),
    );
  }

  Widget _buildMaintenanceSectionView(String lang) {
    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFF0A4D9C)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    '💾 ${JadeI18n.t(lang, 'sys_maint')}',
                    style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                  ),
                ),
                IconButton(icon: const Icon(Icons.refresh), onPressed: _loadSystemMaintenanceStatus),
              ],
            ),
            if (_sysHealth != null) ...[
              Text('• حجم قاعدة البيانات: ${_sysHealth!['db_size_kb']} KB | اللوحات: ${_sysHealth!['total_panels']}'),
              Text('• الصور المسجلة: ${_sysHealth!['registered_media_count']} | ملفات uploads/: ${_sysHealth!['uploads_file_count']} (${_sysHealth!['uploads_size_mb']} MB)'),
              Text('• الصور اليتيمة غير المربوطة: ${_sysHealth!['orphan_count']} (${_sysHealth!['orphan_size_kb']} KB)'),
              if ((_sysHealth!['unassigned_panels'] as List?)?.isNotEmpty == true) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF7ED),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.orange),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('⚠️ لوحات بدون رقم محول (TR 1..6):', style: TextStyle(fontWeight: FontWeight.bold)),
                      ...((_sysHealth!['unassigned_panels'] as List).map((up) {
                        final m = Map<String, dynamic>.from(up as Map);
                        final pcode = m['panel_code'].toString();
                        return Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('لوحة $pcode (${m['name'] ?? ''})'),
                            PopupMenuButton<int>(
                              child: const Chip(label: Text('ربط بمحول TR ▾')),
                              onSelected: (tr) async {
                                await widget.api.updatePanel(pcode, {
                                  'transformer_number': tr,
                                  'strict_transformer': true,
                                });
                                await widget.api.refreshSessionAndData();
                                await _loadSystemMaintenanceStatus();
                              },
                              itemBuilder: (_) => List.generate(6, (i) => PopupMenuItem(value: i + 1, child: Text('TR ${i + 1}'))),
                            ),
                          ],
                        );
                      })),
                    ],
                  ),
                ),
              ],
            ],
            if (_sysMessage != null) ...[
              const SizedBox(height: 8),
              Text(_sysMessage!, style: const TextStyle(color: Colors.green, fontWeight: FontWeight.w700, fontSize: 12.5)),
            ],
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0A4D9C), foregroundColor: Colors.white),
                  onPressed: () async {
                    final res = await widget.api.postJson('/api/admin/system/backup-now', {});
                    if (res['status'] == 200) {
                      setState(() {
                        _sysMessage = '✅ تم حفظ النسخة الاحتياطية: ${res['data']['backup_path']} (${res['data']['size_mb']} MB)';
                      });
                    }
                  },
                  icon: const Icon(Icons.backup_outlined, size: 18),
                  label: const Text('نسخ احتياطي فوري (Download)'),
                ),
                OutlinedButton.icon(
                  onPressed: () async {
                    final pin = await widget.onAskAdminPin();
                    if (pin == null || pin.isEmpty) return;
                    final res = await widget.api.postJson(
                      '/api/admin/system/cleanup-orphan-media',
                      {'admin_pin': pin},
                      adminPin: pin,
                    );
                    if (res['status'] == 200) {
                      setState(() {
                        _sysMessage = '✅ تم تنظيف ${res['data']['deleted_count']} ملف يتيم (${res['data']['freed_kb']} KB)';
                      });
                      await _loadSystemMaintenanceStatus();
                    }
                  },
                  icon: const Icon(Icons.cleaning_services_outlined, size: 18, color: Colors.red),
                  label: const Text('تنظيف الصور اليتيمة (PIN)', style: TextStyle(color: Colors.red)),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = widget.api.lang;
    final isAdmin = widget.api.isAdmin;
    final techCount = _users.where((u) => u['role'] == 'technician').length;
    final visCount = _users.where((u) => u['role'] == 'visitor').length;
    final suspCount = _users.where((u) => u['status'] == 'suspended').length;

    final sectionTitles = {
      'accounts': '👥 إعدادات الحسابات (الفنيون والزوار)',
      'security': '🔐 إعدادات الحماية والأمان',
      'operations': '⚡ إعدادات التشغيل والاعتمادات',
      'maintenance': '💾 صيانة النظام والنسخ الاحتياطي',
    };

    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        if (!isAdmin) _buildMyPermissionsBanner(),

        // Compact Server URL Card (Language moved to top AppBar; Logout moved to bottom)
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _urlCtrl,
                    decoration: InputDecoration(
                      labelText: JadeI18n.t(lang, 'server_url'),
                      border: const OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0A4D9C), foregroundColor: Colors.white),
                  onPressed: () async {
                    await widget.api.setServerUrl(_urlCtrl.text);
                    _urlCtrl.text = widget.api.baseUrl;
                    final ok = await widget.api.pingHealth();
                    _toast(ok ? JadeI18n.t(lang, 'conn_ok') : JadeI18n.t(lang, 'conn_fail'), isErr: !ok);
                  },
                  child: const Text('فحص'),
                ),
              ],
            ),
          ),
        ),

        // Organized Admin Control Menu Hub
        if (isAdmin) ...[
          if (_adminSection == 'menu') ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(15),
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [Color(0xFF0A4D9C), Color(0xFF0F294A)]),
                borderRadius: BorderRadius.circular(16),
              ),
              child: const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('⚙️ قائمة إعدادات مدير النظام (Admin)', style: TextStyle(color: Colors.white, fontSize: 15.5, fontWeight: FontWeight.w900)),
                  SizedBox(height: 3),
                  Text('اختر القسم المطلوب لإدارة حسابات الفنيين والزوار أو ضبط إعدادات الحماية', style: TextStyle(color: Color(0xFFDBEAFE), fontSize: 12)),
                ],
              ),
            ),
            _buildAdminMenuCard(
              icon: '👥',
              iconBg: const Color(0xFFEFF6FF),
              title: 'إعدادات الحسابات',
              subtitle: 'قائمة منفصلة لحسابات الفنيين وحسابات الزوار وتخصيص الصلاحيات ونطاقات المحولات',
              badges: [
                _pillBadge('🔧 الفنيون: $techCount', const Color(0xFFDBEAFE), const Color(0xFF1E40AF)),
                _pillBadge('👁️ الزوار: $visCount', const Color(0xFFCCFBF1), const Color(0xFF0F766E)),
                if (suspCount > 0) _pillBadge('⏸️ موقوف: $suspCount', const Color(0xFFFEE2E2), const Color(0xFFB91C1C)),
              ],
              onTap: () => setState(() => _adminSection = 'accounts'),
            ),
            _buildAdminMenuCard(
              icon: '🔐',
              iconBg: const Color(0xFFFEF3C7),
              title: 'إعدادات الحماية',
              subtitle: 'رمز التأكيد الأمني (Admin PIN)، بريد الاسترداد، وتغيير كلمة مرور المدير',
              badges: [
                _pillBadge('🛡️ Argon2id • رمز PIN رباعي', const Color(0xFFFEF3C7), const Color(0xFFB45309)),
              ],
              onTap: () => setState(() => _adminSection = 'security'),
            ),
            _buildAdminMenuCard(
              icon: '⚡',
              iconBg: const Color(0xFFF0FDF4),
              title: 'إعدادات التشغيل والاعتمادات',
              subtitle: 'مراجعة واعتماد سجلات الفحص والصيانة المعلقة من الفنيين',
              badges: [
                if (_pending.isNotEmpty)
                  _pillBadge('طلبات معلقة: ${_pending.length}', const Color(0xFFFEF3C7), const Color(0xFFB45309)),
              ],
              onTap: () => setState(() => _adminSection = 'operations'),
            ),
            _buildAdminMenuCard(
              icon: '💾',
              iconBg: const Color(0xFFF1F5F9),
              title: 'صيانة النظام والنسخ الاحتياطي',
              subtitle: 'فحص ربط المحولات (TR 1-6)، تنظيف الصور اليتيمة، ونسخ احتياطي فوري',
              badges: const [],
              onTap: () => setState(() => _adminSection = 'maintenance'),
            ),
          ] else ...[
            _buildAdminSubSectionHeader(sectionTitles[_adminSection] ?? ''),
            if (_adminSection == 'accounts') _buildAccountsSectionView(),
            if (_adminSection == 'security') _buildSecuritySectionView(),
            if (_adminSection == 'operations') _buildOperationsSectionView(lang),
            if (_adminSection == 'maintenance') _buildMaintenanceSectionView(lang),
          ],
        ],
        if (!isAdmin || _adminSection == 'menu') ...[
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: const Color(0xFFDC2626),
                backgroundColor: const Color(0xFFFEF2F2),
                side: const BorderSide(color: Color(0xFFFECACA), width: 1.5),
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: widget.onLogout,
              icon: const Icon(Icons.logout, size: 18),
              label: Text(
                JadeI18n.t(lang, 'logout'),
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
              ),
            ),
          ),
        ],
      ],
    );
  }
}
