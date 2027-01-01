import 'package:flutter/material.dart';
import 'l10n/jade_i18n.dart';
import 'screens/home_tab.dart';
import 'screens/qr_and_panels_tab.dart';
import 'screens/settings_admin_tab.dart';
import 'services/jade_api_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final api = JadeApiService();
  await api.init();
  runApp(JadeTextileEgyptApp(api: api));
}

class JadeTextileEgyptApp extends StatefulWidget {
  final JadeApiService api;
  const JadeTextileEgyptApp({super.key, required this.api});

  @override
  State<JadeTextileEgyptApp> createState() => _JadeTextileEgyptAppState();
}

class _JadeTextileEgyptAppState extends State<JadeTextileEgyptApp> {
  bool _authenticated = false;
  bool _mustChangePw = false;
  bool _showServerSetupOnLogin = false;
  bool _busyLogin = false;
  String? _loginError;
  int _tabIndex = 0;
  String _panelFilter = 'all';

  final _userCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _curPwCtrl = TextEditingController();
  final _newPwCtrl = TextEditingController();
  late final TextEditingController _loginUrlCtrl;

  @override
  void initState() {
    super.initState();
    _loginUrlCtrl = TextEditingController(text: widget.api.baseUrl);
    _restoreSession();
  }

  Future<void> _restoreSession() async {
    if (widget.api.token.isEmpty) return;
    final ok = await widget.api.refreshSessionAndData();
    if (mounted && ok) {
      setState(() {
        _authenticated = true;
        _mustChangePw = widget.api.me?['must_change_password'] == true;
      });
    }
  }

  Future<String?> _askAdminPin() async {
    final c = TextEditingController();
    return showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('رمز تأكيد الأدمن (4 أرقام PIN)'),
        content: TextField(
          controller: c,
          obscureText: true,
          maxLength: 4,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(
            hintText: '****',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(JadeI18n.t(widget.api.lang, 'cancel')),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, c.text.trim()),
            child: const Text('تأكيد'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = widget.api.lang;
    return MaterialApp(
      title: 'JADE TEXTILE EGYPT PANELS',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0A4D9C),
          secondary: const Color(0xFFF37021),
        ),
        scaffoldBackgroundColor: const Color(0xFFF3F6FB),
        useMaterial3: true,
      ),
      builder: (ctx, child) => Directionality(
        textDirection: JadeI18n.isRtl(lang) ? TextDirection.rtl : TextDirection.ltr,
        child: child!,
      ),
      home: !_authenticated
          ? _buildLoginScreen(lang)
          : _mustChangePw
              ? _buildForcePasswordScreen(lang)
              : _buildMainShell(lang),
    );
  }

  Widget _buildLoginScreen(String lang) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    SegmentedButton<String>(
                      segments: const [
                        ButtonSegment(value: 'ar', label: Text('AR')),
                        ButtonSegment(value: 'tr', label: Text('TR')),
                        ButtonSegment(value: 'en', label: Text('EN')),
                      ],
                      selected: {lang},
                      onSelectionChanged: (s) async {
                        await widget.api.setLanguage(s.first);
                        setState(() {});
                      },
                    ),
                    TextButton.icon(
                      onPressed: () => setState(() => _showServerSetupOnLogin = !_showServerSetupOnLogin),
                      icon: const Icon(Icons.lan_outlined, size: 18),
                      label: Text(JadeI18n.t(lang, 'server_url'), style: const TextStyle(fontSize: 12)),
                    ),
                  ],
                ),
                if (_showServerSetupOnLogin) ...[
                  const SizedBox(height: 8),
                  Card(
                    color: const Color(0xFFEFF6FF),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextField(
                            controller: _loginUrlCtrl,
                            decoration: InputDecoration(
                              labelText: JadeI18n.t(lang, 'server_url'),
                              hintText: 'http://192.168.1.10:5000',
                              border: const OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Builder(
                            builder: (innerCtx) => OutlinedButton.icon(
                              onPressed: () async {
                                await widget.api.setServerUrl(_loginUrlCtrl.text);
                                _loginUrlCtrl.text = widget.api.baseUrl;
                                final ok = await widget.api.pingHealth();
                                if (!mounted) return;
                                ScaffoldMessenger.of(innerCtx).showSnackBar(
                                  SnackBar(
                                    backgroundColor: ok ? Colors.green.shade700 : Colors.red.shade700,
                                    content: Text(
                                      ok
                                          ? '${JadeI18n.t(lang, 'conn_ok')} (${widget.api.baseUrl})'
                                          : '${JadeI18n.t(lang, 'conn_fail')} (${widget.api.baseUrl})',
                                    ),
                                  ),
                                );
                                setState(() {});
                              },
                              icon: const Icon(Icons.wifi_find),
                              label: Text(JadeI18n.t(lang, 'test_conn')),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                Card(
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      children: [
                        const Icon(Icons.bolt, size: 48, color: Color(0xFFF37021)),
                        const SizedBox(height: 8),
                        const Text(
                          'JADE TEXTILE EGYPT PANELS',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                        ),
                        Text(
                          JadeI18n.t(lang, 'app_sub'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 12, color: Colors.blueGrey),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          widget.api.baseUrl,
                          style: const TextStyle(fontSize: 11, color: Colors.grey),
                        ),
                        const SizedBox(height: 16),
                        TextField(
                          controller: _userCtrl,
                          decoration: InputDecoration(
                            labelText: JadeI18n.t(lang, 'username'),
                            border: const OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _passCtrl,
                          obscureText: true,
                          decoration: InputDecoration(
                            labelText: JadeI18n.t(lang, 'password'),
                            border: const OutlineInputBorder(),
                          ),
                        ),
                        if (_loginError != null) ...[
                          const SizedBox(height: 10),
                          Text(
                            _loginError!,
                            style: const TextStyle(color: Colors.red, fontSize: 12.5, fontWeight: FontWeight.w600),
                            textAlign: TextAlign.center,
                          ),
                        ],
                        const SizedBox(height: 16),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF0A4D9C),
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                            ),
                            onPressed: _busyLogin
                                ? null
                                : () async {
                                    setState(() {
                                      _busyLogin = true;
                                      _loginError = null;
                                    });
                                    await widget.api.setServerUrl(_loginUrlCtrl.text);
                                    final res = await widget.api.login(_userCtrl.text.trim(), _passCtrl.text);
                                    if (!mounted) return;
                                    if (res['status'] == 200 && res['data']['authenticated'] == true) {
                                      final must = res['data']['must_change_password'] == true;
                                      if (!must) await widget.api.refreshSessionAndData();
                                      setState(() {
                                        _busyLogin = false;
                                        _authenticated = true;
                                        _mustChangePw = must;
                                      });
                                    } else {
                                      final errCode = (res['data']['error'] ?? 'login_failed').toString();
                                      setState(() {
                                        _busyLogin = false;
                                        _loginError = res['status'] == 0
                                            ? JadeI18n.t(lang, 'conn_fail')
                                            : 'خطأ دخول: $errCode';
                                        if (res['status'] == 0) _showServerSetupOnLogin = true;
                                      });
                                    }
                                  },
                            child: _busyLogin
                                ? const SizedBox(
                                    width: 20,
                                    height: 20,
                                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                  )
                                : Text(JadeI18n.t(lang, 'login')),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildForcePasswordScreen(String lang) {
    return Scaffold(
      appBar: AppBar(
        title: Text(JadeI18n.t(lang, 'force_pw')),
        backgroundColor: const Color(0xFFF37021),
        foregroundColor: Colors.white,
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            TextField(
              controller: _curPwCtrl,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'كلمة المرور المؤقتة الحالية',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _newPwCtrl,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'كلمة المرور القوية الجديدة (8+ حروف)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () async {
                final r = await widget.api.changeOwnPassword(_curPwCtrl.text, _newPwCtrl.text);
                if (r['status'] == 200) {
                  await widget.api.logout();
                  setState(() {
                    _authenticated = false;
                    _mustChangePw = false;
                  });
                }
              },
              child: Text(JadeI18n.t(lang, 'save')),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMainShell(String lang) {
    final pages = [
      HomeTab(
        api: widget.api,
        onOpenQr: () => setState(() => _tabIndex = 1),
        onOpenFilteredPanels: (flt) => setState(() {
          _panelFilter = flt;
          _tabIndex = 2;
        }),
        onAskAdminPin: _askAdminPin,
        onRefresh: () async {
          await widget.api.refreshSessionAndData();
          if (mounted) setState(() {});
        },
      ),
      Builder(
        builder: (navCtx) => QrScannerTab(
          api: widget.api,
          onPanelResolved: (p) {
            final panelMap = p['panel'] is Map
                ? Map<String, dynamic>.from(p['panel'] as Map)
                : p;
            Navigator.push(
              navCtx,
              MaterialPageRoute(
                builder: (_) => PanelDetailWorkspaceScreen(
                  api: widget.api,
                  panel: panelMap,
                  onAskAdminPin: _askAdminPin,
                  onSaved: () async {
                    await widget.api.refreshSessionAndData();
                    if (mounted) setState(() {});
                  },
                ),
              ),
            );
          },
        ),
      ),
      PanelsDirectoryTab(
        api: widget.api,
        initialFilter: _panelFilter,
        onAskAdminPin: _askAdminPin,
        onRefresh: () async {
          await widget.api.refreshSessionAndData();
          if (mounted) setState(() {});
        },
      ),
      SettingsAdminTab(
        api: widget.api,
        onLangChanged: (nl) async {
          await widget.api.setLanguage(nl);
          if (mounted) setState(() {});
        },
        onAskAdminPin: _askAdminPin,
        onLogout: () async {
          await widget.api.logout();
          if (mounted) setState(() => _authenticated = false);
        },
      ),
    ];

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 64,
        backgroundColor: const Color(0xFF0A4D9C),
        foregroundColor: Colors.white,
        title: const Text(
          'JADE TEXTILE EGYPT PANELS',
          maxLines: 2,
          style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Container(
                  padding: const EdgeInsets.all(2),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.18),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.white.withOpacity(0.28)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: ['ar', 'en', 'tr'].map((code) {
                      final active = lang == code;
                      return GestureDetector(
                        onTap: () async {
                          await widget.api.setLanguage(code);
                          if (mounted) setState(() {});
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                          decoration: BoxDecoration(
                            color: active ? Colors.white : Colors.transparent,
                            borderRadius: BorderRadius.circular(7),
                          ),
                          child: Text(
                            code.toUpperCase(),
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                              color: active ? const Color(0xFF0A4D9C) : Colors.white,
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 3),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 165),
                  child: Text(
                    (widget.api.me?['full_name'] ??
                            widget.api.me?['display_name'] ??
                            widget.api.me?['username'] ??
                            '')
                        .toString()
                        .trim(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: pages[_tabIndex],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _tabIndex,
        selectedItemColor: const Color(0xFF0A4D9C),
        unselectedItemColor: Colors.blueGrey,
        type: BottomNavigationBarType.fixed,
        onTap: (i) => setState(() => _tabIndex = i),
        items: [
          BottomNavigationBarItem(icon: const Icon(Icons.home), label: JadeI18n.t(lang, 'nav_home')),
          BottomNavigationBarItem(icon: const Icon(Icons.qr_code_scanner), label: JadeI18n.t(lang, 'nav_qr')),
          BottomNavigationBarItem(icon: const Icon(Icons.assignment), label: JadeI18n.t(lang, 'nav_panels')),
          BottomNavigationBarItem(icon: const Icon(Icons.settings), label: JadeI18n.t(lang, 'nav_settings')),
        ],
      ),
    );
  }
}
