import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../l10n/jade_i18n.dart';
import '../services/jade_api_service.dart';

class HomeTab extends StatefulWidget {
  final JadeApiService api;
  final VoidCallback onOpenQr;
  final ValueChanged<String> onOpenFilteredPanels;
  final Future<String?> Function() onAskAdminPin;
  final Future<void> Function() onRefresh;

  const HomeTab({
    super.key,
    required this.api,
    required this.onOpenQr,
    required this.onOpenFilteredPanels,
    required this.onAskAdminPin,
    required this.onRefresh,
  });

  @override
  State<HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<HomeTab> {
  final ImagePicker _picker = ImagePicker();
  List<dynamic> _pendingApprovals = [];
  bool _syncing = false;
  int _imgCacheBust = 0;

  @override
  void initState() {
    super.initState();
    _loadAdminPendingIfAllowed();
  }

  Future<void> _loadAdminPendingIfAllowed() async {
    if (!widget.api.isAdmin) {
      if (_pendingApprovals.isNotEmpty && mounted) {
        setState(() => _pendingApprovals = []);
      }
      return;
    }
    try {
      final r = await widget.api.getJson('/api/approvals/pending');
      if (mounted && r['status'] == 200) {
        final items = (r['data']['pending'] ?? r['data']['items'] ?? []) as List<dynamic>;
        setState(() => _pendingApprovals = items);
      }
    } catch (_) {}
  }

  Future<void> _openTransformerRoomViewer(int roomNumber, Map<String, dynamic>? roomMeta) async {
    if (!widget.api.allowsTransformerRoom(roomNumber)) return;
    final lang = widget.api.lang;
    final isAdmin = widget.api.isAdmin;
    List<dynamic> networkPanels = [];
    try {
      final netResp = await widget.api.getJson('/api/transformers/$roomNumber/network');
      if (netResp['status'] == 200) {
        networkPanels = (netResp['data']['panels'] ?? netResp['data']['roots'] ?? []) as List<dynamic>;
      }
    } catch (_) {}

    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) {
          final imgUrl = '${widget.api.transformerImageUrl(roomNumber)}&v=$_imgCacheBust';
          final roomTitle = (roomMeta?['title_$lang'] ?? roomMeta?['title_ar'] ?? '${JadeI18n.t(lang, 'tr_room')} TR $roomNumber').toString();

          return Dialog(
            insetPadding: const EdgeInsets.all(14),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          roomTitle,
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                        ),
                      ),
                      IconButton(
                        onPressed: () => Navigator.pop(ctx),
                        icon: const Icon(Icons.close),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  SizedBox(
                    height: 240,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        color: const Color(0xFFF1F5F9),
                        child: InteractiveViewer(
                          minScale: 0.8,
                          maxScale: 4.0,
                          child: Image.network(
                            imgUrl,
                            fit: BoxFit.contain,
                            errorBuilder: (_, __, ___) => Center(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Icon(Icons.electrical_services, size: 46, color: Color(0xFF0A4D9C)),
                                  const SizedBox(height: 6),
                                  Text('TR $roomNumber', style: const TextStyle(fontWeight: FontWeight.w800)),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () {
                            Navigator.pop(ctx);
                            widget.onOpenFilteredPanels('tr:$roomNumber');
                          },
                          icon: const Icon(Icons.list_alt, size: 18),
                          label: Text('عرض لوحات TR $roomNumber (${networkPanels.isNotEmpty ? networkPanels.length : widget.api.panels.where((p) => p is Map && p['transformer_number'] == roomNumber).length})'),
                        ),
                      ),
                    ],
                  ),
                  if (isAdmin) ...[
                    const SizedBox(height: 8),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFF37021),
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () async {
                        final pin = await widget.onAskAdminPin();
                        if (pin == null || pin.length != 4) return;
                        final picked = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 78, maxWidth: 1600, maxHeight: 1600);
                        if (picked == null) return;
                        final ok = await widget.api.uploadTransformerRoomImage(
                          roomNumber: roomNumber,
                          file: File(picked.path),
                          adminPin: pin,
                        );
                        if (!ctx.mounted) return;
                        if (ok) {
                          setState(() => _imgCacheBust++);
                          setSt(() {});
                          await widget.onRefresh();
                          if (ctx.mounted) {
                            ScaffoldMessenger.of(ctx).showSnackBar(
                              const SnackBar(content: Text('تم تحديث مخطط غرفة المحول بنجاح')),
                            );
                          }
                        } else {
                          ScaffoldMessenger.of(ctx).showSnackBar(
                            const SnackBar(backgroundColor: Colors.red, content: Text('تعذر رفع الصورة - تأكد من رمز PIN الأدمن')),
                          );
                        }
                      },
                      icon: const Icon(Icons.upload_file, size: 18),
                      label: Text(JadeI18n.t(lang, 'tr_upload')),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = widget.api.lang;
    final isAdmin = widget.api.isAdmin;
    final hasScope = widget.api.hasAnyScope;
    final canWriteAny = widget.api.hasAnyWritePermission;

    final allowedRooms = <int>[
      for (int r = 1; r <= 6; r++)
        if (widget.api.allowsTransformerRoom(r)) r,
    ];

    final trMetaByNum = <int, Map<String, dynamic>>{};
    for (final raw in widget.api.transformers) {
      if (raw is Map) {
        final rn = int.tryParse((raw['room_number'] ?? '').toString());
        if (rn != null) trMetaByNum[rn] = Map<String, dynamic>.from(raw);
      }
    }

    return RefreshIndicator(
      onRefresh: () async {
        await widget.onRefresh();
        await _loadAdminPendingIfAllowed();
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
        children: [
          Transform.translate(
            offset: const Offset(0, 0),
            child: Container(
              margin: const EdgeInsets.only(bottom: 12, top: 10),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                boxShadow: const [
                  BoxShadow(color: Color(0x220A4D9C), blurRadius: 12, offset: Offset(0, 4)),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: Image.asset(
                  'assets/images/jade_cover_banner.jpg',
                  width: double.infinity,
                  fit: BoxFit.fitWidth,
                  errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                ),
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF7ED),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color(0xFFFDBA74)),
            ),
            child: Row(
              children: [
                const Icon(Icons.shield_outlined, size: 18, color: Color(0xFFC2410C)),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    JadeI18n.t(lang, 'no_breaker'),
                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: Color(0xFF9A3412)),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Offline Sync Banner: Strictly hidden if user has zero write permissions
          if (canWriteAny && widget.api.offlineQueue.isNotEmpty) ...[
            const SizedBox(height: 10),
            Card(
              color: const Color(0xFFEFF6FF),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              child: ListTile(
                leading: const Icon(Icons.cloud_upload_outlined, color: Color(0xFF0A4D9C)),
                title: Text(
                  'عناصر محفوظة بانتظار المزامنة (${widget.api.offlineQueue.length})',
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                ),
                trailing: ElevatedButton(
                  onPressed: _syncing
                      ? null
                      : () async {
                          setState(() => _syncing = true);
                          await widget.api.syncOfflineQueueNow();
                          await widget.onRefresh();
                          if (mounted) setState(() => _syncing = false);
                        },
                  child: Text(_syncing ? '...' : 'مزامنة'),
                ),
              ),
            ),
          ],

          // Admin-Only Pending Approvals Banner
          if (isAdmin && _pendingApprovals.isNotEmpty) ...[
            const SizedBox(height: 10),
            Card(
              color: const Color(0xFFFEF3C7),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              child: ListTile(
                leading: const Icon(Icons.verified_user_outlined, color: Color(0xFFB45309)),
                title: Text(
                  '${JadeI18n.t(lang, 'pending_title')} (${_pendingApprovals.length})',
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                ),
                subtitle: const Text('افتح تبويب الإعدادات لمراجعة واعتماد السجلات', style: TextStyle(fontSize: 11.5)),
              ),
            ),
          ],

          if (!hasScope) ...[
            const SizedBox(height: 14),
            Card(
              color: const Color(0xFFFEF2F2),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              child: const Padding(
                padding: EdgeInsets.all(16),
                child: Row(
                  children: [
                    Icon(Icons.lock_outline, color: Colors.red),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'لا يوجد نطاق محولات أو لوحات مخصص لحسابك حالياً. تواصل مع مدير النظام لتحديد النطاق.',
                        style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF991B1B), fontSize: 12.5),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ] else ...[
            if (allowedRooms.isNotEmpty) ...[
              const SizedBox(height: 16),
              Text(
                JadeI18n.t(lang, 'tr_rooms'),
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
              ),
              const SizedBox(height: 8),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: allowedRooms.length,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 8,
                  crossAxisSpacing: 8,
                  childAspectRatio: 1.55,
                ),
                itemBuilder: (ctx, idx) {
                  final rn = allowedRooms[idx];
                  final meta = trMetaByNum[rn];
                  final count = widget.api.panels.where((p) => p is Map && p['transformer_number'] == rn).length;
                  return Card(
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => _openTransformerRoomViewer(rn, meta),
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEFF6FF),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    'TR $rn',
                                    style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C), fontSize: 12.5),
                                  ),
                                ),
                                const Icon(Icons.zoom_in_map, size: 18, color: Colors.blueGrey),
                              ],
                            ),
                            Text(
                              '${JadeI18n.t(lang, 'tr_room')} $rn ($count)',
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ],
          ],
        ],
      ),
    );
  }
}
