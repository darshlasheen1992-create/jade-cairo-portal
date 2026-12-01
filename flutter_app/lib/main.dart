import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() {
  runApp(const JadePanelsApp());
}

class JadePanelsApp extends StatelessWidget {
  const JadePanelsApp({super.key});

  static const Color primaryBlue = Color(0xFF0A4D9C);
  static const Color accentOrange = Color(0xFFF37021);
  static const Color surfaceBg = Color(0xFFF3F7FB);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'JADE TEXTILE EGYPT Panels',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: primaryBlue,
          primary: primaryBlue,
          secondary: accentOrange,
          surface: surfaceBg,
        ),
        scaffoldBackgroundColor: surfaceBg,
      ),
      home: const PanelsHomeShell(),
    );
  }
}

class PanelsHomeShell extends StatefulWidget {
  const PanelsHomeShell({super.key});

  @override
  State<PanelsHomeShell> createState() => _PanelsHomeShellState();
}

class _PanelsHomeShellState extends State<PanelsHomeShell> {
  final TextEditingController _baseUrlController =
      TextEditingController(text: 'http://127.0.0.1:5000');
  final TextEditingController _usernameController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();

  String? _sessionToken;
  String? _role;
  String _statusMessage = 'غير متصل — يرجى تسجيل الدخول';
  bool _loading = false;

  Future<void> _checkHealthAndLogin() async {
    setState(() {
      _loading = true;
      _statusMessage = 'جاري التحقق من الخادم والمصادقة...';
    });

    final baseUrl = _baseUrlController.text.trim().replaceAll(RegExp(r'/+$'), '');
    try {
      final healthResp = await http.get(Uri.parse('$baseUrl/api/health'));
      if (healthResp.statusCode != 200) {
        setState(() {
          _loading = false;
          _statusMessage = 'الخادم غير متاح (${healthResp.statusCode})';
        });
        return;
      }

      final loginResp = await http.post(
        Uri.parse('$baseUrl/api/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'username': _usernameController.text.trim(),
          'password': _passwordController.text,
        }),
      );

      final data = jsonDecode(loginResp.body) as Map<String, dynamic>;
      if (loginResp.statusCode == 200 && data['authenticated'] == true) {
        setState(() {
          _loading = false;
          _sessionToken = data['session_token'] as String?;
          _role = data['role'] as String?;
          _statusMessage = 'تم تسجيل الدخول بنجاح — الدور: $_role';
        });
      } else {
        setState(() {
          _loading = false;
          _statusMessage = 'فشل تسجيل الدخول: ${data['error'] ?? 'بيانات غير صحيحة'}';
        });
      }
    } catch (e) {
      setState(() {
        _loading = false;
        _statusMessage = 'تعذر الاتصال بالخادم: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(
          backgroundColor: JadePanelsApp.primaryBlue,
          foregroundColor: Colors.white,
          title: const Text(
            'JADE TEXTILE EGYPT Panels',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
        ),
        body: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'تسجيل الدخول (أندرويد • آيفون • كمبيوتر)',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _baseUrlController,
                          decoration: const InputDecoration(
                            labelText: 'عنوان الخادم (Backend URL)',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _usernameController,
                          decoration: const InputDecoration(
                            labelText: 'اسم المستخدم',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _passwordController,
                          obscureText: true,
                          decoration: const InputDecoration(
                            labelText: 'كلمة المرور',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 14),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: JadePanelsApp.accentOrange,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                          onPressed: _loading ? null : _checkHealthAndLogin,
                          child: Text(_loading ? 'جاري التنفيذ...' : 'دخول'),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          _statusMessage,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        if (_sessionToken != null) ...[
                          const Divider(height: 24),
                          const Text(
                            'الوضع التشغيلي: فحص وتوثيق فقط (بدون تحكم ON/OFF للقواطع) • صلاحية الأوفلاين: 24 ساعة كحد أقصى.',
                            style: TextStyle(fontSize: 12),
                          ),
                        ],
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
}
