import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../l10n/jade_i18n.dart';
import '../services/jade_api_service.dart';

class QrScannerTab extends StatefulWidget {
  final JadeApiService api;
  final void Function(Map<String, dynamic> panel) onPanelResolved;
  const QrScannerTab({super.key, required this.api, required this.onPanelResolved});

  @override
  State<QrScannerTab> createState() => _QrScannerTabState();
}

class _QrScannerTabState extends State<QrScannerTab> {
  final TextEditingController _qrCtrl = TextEditingController();
  bool _camActive = false;
  bool _resolving = false;

  Future<void> _resolve(String raw) async {
    if (raw.trim().isEmpty || _resolving) return;
    setState(() => _resolving = true);
    try {
      final res = await widget.api.lookupPanel(raw);
      if (!mounted) return;
      if (res['status'] == 200) {
        setState(() {
          _camActive = false;
          _resolving = false;
        });
        final data = Map<String, dynamic>.from(res['data'] as Map);
        final panelObj = data['panel'] is Map
            ? Map<String, dynamic>.from(data['panel'] as Map)
            : data;
        widget.onPanelResolved(panelObj);
      } else {
        setState(() => _resolving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text((res['data']['error'] ?? 'اللوحة غير موجودة').toString())),
        );
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _resolving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('خطأ اتصال: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final supportsCamera = Platform.isAndroid || Platform.isIOS;
    final lang = widget.api.lang;
    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  JadeI18n.t(lang, 'hero_title'),
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Color(0xFF0A4D9C)),
                ),
                const SizedBox(height: 6),
                Text(JadeI18n.t(lang, 'hero_sub'), style: const TextStyle(fontSize: 12.5, color: Colors.blueGrey)),
                const SizedBox(height: 12),
                if (supportsCamera)
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFF37021),
                      foregroundColor: Colors.white,
                    ),
                    onPressed: () => setState(() => _camActive = !_camActive),
                    icon: Icon(_camActive ? Icons.close : Icons.qr_code_scanner),
                    label: Text(_camActive ? JadeI18n.t(lang, 'cancel') : JadeI18n.t(lang, 'scan_qr')),
                  ),
                if (_camActive && supportsCamera) ...[
                  const SizedBox(height: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: SizedBox(
                      height: 250,
                      child: MobileScanner(
                        onDetect: (capture) {
                          for (final b in capture.barcodes) {
                            final v = b.rawValue;
                            if (v != null && v.isNotEmpty) {
                              _resolve(v);
                              break;
                            }
                          }
                        },
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _qrCtrl,
                        decoration: const InputDecoration(
                          labelText: 'كود اللوحة أو قيمة QR (مثال: 122)',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        onSubmitted: _resolve,
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0A4D9C),
                        foregroundColor: Colors.white,
                      ),
                      onPressed: _resolving ? null : () => _resolve(_qrCtrl.text),
                      child: const Text('فتح'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class PanelsDirectoryTab extends StatefulWidget {
  final JadeApiService api;
  final String initialFilter;
  final VoidCallback onRefresh;
  final Future<String?> Function()? onAskAdminPin;

  const PanelsDirectoryTab({
    super.key,
    required this.api,
    required this.initialFilter,
    required this.onRefresh,
    this.onAskAdminPin,
  });

  @override
  State<PanelsDirectoryTab> createState() => _PanelsDirectoryTabState();
}

class _PanelsDirectoryTabState extends State<PanelsDirectoryTab> {
  late String _filter;
  bool _showArchived = false;
  String _search = '';

  @override
  void initState() {
    super.initState();
    _filter = widget.initialFilter;
  }

  @override
  void didUpdateWidget(covariant PanelsDirectoryTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialFilter != widget.initialFilter) {
      _filter = widget.initialFilter;
    }
  }

  bool _isPanelArchived(Map<String, dynamic> p) {
    final sp = p['stage_photos'];
    if (sp is Map && sp['is_archived'] == true) return true;
    return false;
  }

  Future<void> _openCreatePanelDialog() async {
    final codeCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final deptCtrl = TextEditingController(text: 'الإنتاج');
    final floorCtrl = TextEditingController(text: 'الأرضي');
    final hallCtrl = TextEditingController(text: 'صالة 1');
    final voltCtrl = TextEditingController(text: '380V / 220V');
    final brkCtrl = TextEditingController(text: '250A MCCB');
    final ampCtrl = TextEditingController(text: '250');
    final picker = ImagePicker();
    String pType = 'distribution';
    int trNum = 1;
    bool submitting = false;

    final List<Map<String, dynamic>> extDrafts = [];
    final List<Map<String, dynamic>> intDrafts = [];

    Future<void> pickSlotPhotos(List<Map<String, dynamic>> targetList, StateSetter setSt) async {
      try {
        final files = await picker.pickMultiImage(imageQuality: 78, maxWidth: 1600, maxHeight: 1600);
        if (files.isNotEmpty) {
          setSt(() {
            for (final xf in files) {
              targetList.add({
                'file': File(xf.path),
                'noteCtrl': TextEditingController(),
              });
            }
          });
        }
      } catch (_) {
        final single = await picker.pickImage(source: ImageSource.gallery, imageQuality: 78, maxWidth: 1600, maxHeight: 1600);
        if (single != null) {
          setSt(() {
            targetList.add({
              'file': File(single.path),
              'noteCtrl': TextEditingController(),
            });
          });
        }
      }
    }

    Widget buildDraftSection(String title, String btnLabel, List<Map<String, dynamic>> drafts, StateSetter setSt) {
      return Container(
        margin: const EdgeInsets.only(top: 10),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFE),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFDCE7F7)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5, color: Color(0xFF0A4D9C))),
                Text('${drafts.length} صور', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Colors.blueGrey)),
              ],
            ),
            const SizedBox(height: 8),
            for (int i = 0; i < drafts.length; i++)
              Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2ECF9)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('صورة #${i + 1}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          icon: const Icon(Icons.delete_outline, color: Colors.red, size: 19),
                          onPressed: () => setSt(() => drafts.removeAt(i)),
                        ),
                      ],
                    ),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.file(
                        drafts[i]['file'] as File,
                        height: 135,
                        width: double.infinity,
                        fit: BoxFit.cover,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      controller: drafts[i]['noteCtrl'] as TextEditingController,
                      decoration: const InputDecoration(
                        labelText: 'ملاحظة تحت الصورة',
                        hintText: 'اكتب ملاحظة لهذه الصورة...',
                        isDense: true,
                      ),
                    ),
                  ],
                ),
              ),
            OutlinedButton.icon(
              onPressed: () => pickSlotPhotos(drafts, setSt),
              icon: const Icon(Icons.add_a_photo_outlined, size: 18),
              label: Text(btnLabel),
            ),
          ],
        ),
      );
    }

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) => AlertDialog(
          title: Text(JadeI18n.t(widget.api.lang, 'add_panel')),
          content: SizedBox(
            width: 420,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'كود اللوحة *')),
                  const SizedBox(height: 8),
                  TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'اسم اللوحة *')),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<int>(
                    value: trNum,
                    decoration: const InputDecoration(labelText: 'رقم المحول (إجباري TR 1 - TR 6) *'),
                    items: List.generate(
                      6,
                      (i) => DropdownMenuItem(value: i + 1, child: Text('TR ${i + 1}')),
                    ),
                    onChanged: (v) => setSt(() => trNum = v ?? 1),
                  ),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    value: pType,
                    decoration: const InputDecoration(labelText: 'نوع اللوحة'),
                    items: const [
                      DropdownMenuItem(value: 'main', child: Text('رئيسية (Main)')),
                      DropdownMenuItem(value: 'sub', child: Text('فرعية (Sub)')),
                      DropdownMenuItem(value: 'distribution', child: Text('توزيع (Distribution)')),
                      DropdownMenuItem(value: 'ups', child: Text('UPS')),
                      DropdownMenuItem(value: 'generator', child: Text('مولد (Generator)')),
                    ],
                    onChanged: (v) => setSt(() => pType = v ?? 'distribution'),
                  ),
                  const SizedBox(height: 8),
                  TextField(controller: deptCtrl, decoration: const InputDecoration(labelText: 'القسم *')),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: floorCtrl, decoration: const InputDecoration(labelText: 'الدور *'))),
                      const SizedBox(width: 8),
                      Expanded(child: TextField(controller: hallCtrl, decoration: const InputDecoration(labelText: 'الصالة *'))),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: voltCtrl, decoration: const InputDecoration(labelText: 'الجهد *'))),
                      const SizedBox(width: 8),
                      Expanded(child: TextField(controller: brkCtrl, decoration: const InputDecoration(labelText: 'القاطع الرئيسي *'))),
                    ],
                  ),
                  const SizedBox(height: 8),
                  TextField(controller: ampCtrl, decoration: const InputDecoration(labelText: 'الأمبير المقنن (A)')),
                  buildDraftSection('صور اللوحة من الخارج', '+ إضافة صورة من الخارج', extDrafts, setSt),
                  buildDraftSection('صور اللوحة من الداخل', '+ إضافة صورة من الداخل', intDrafts, setSt),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: submitting ? null : () => Navigator.pop(ctx, false), child: Text(JadeI18n.t(widget.api.lang, 'cancel'))),
            ElevatedButton(
              onPressed: submitting
                  ? null
                  : () async {
                      final pCode = codeCtrl.text.trim();
                      final pName = nameCtrl.text.trim();
                      if (pCode.isEmpty || pName.isEmpty) return;
                      setSt(() => submitting = true);
                      try {
                        final List<Map<String, dynamic>> extUploaded = [];
                        for (int i = 0; i < extDrafts.length; i++) {
                          final note = (extDrafts[i]['noteCtrl'] as TextEditingController).text.trim();
                          final mid = await widget.api.uploadMediaFile(
                            file: extDrafts[i]['file'] as File,
                            category: 'panel_photo',
                            entityType: 'panel',
                            entityId: pCode,
                            caption: note.isNotEmpty ? note : 'صورة خارجية ${i + 1}',
                          );
                          if (mid != null && mid.isNotEmpty) {
                            extUploaded.add({'media_id': mid, 'inline_src': '', 'note': note, 'description': note});
                          }
                        }
                        final List<Map<String, dynamic>> intUploaded = [];
                        for (int i = 0; i < intDrafts.length; i++) {
                          final note = (intDrafts[i]['noteCtrl'] as TextEditingController).text.trim();
                          final mid = await widget.api.uploadMediaFile(
                            file: intDrafts[i]['file'] as File,
                            category: 'panel_photo',
                            entityType: 'panel',
                            entityId: pCode,
                            caption: note.isNotEmpty ? note : 'صورة داخلية ${i + 1}',
                          );
                          if (mid != null && mid.isNotEmpty) {
                            intUploaded.add({'media_id': mid, 'inline_src': '', 'note': note, 'description': note});
                          }
                        }

                        final stagePhotos = <String, dynamic>{
                          'exterior_photos': extUploaded,
                          'interior_photos': intUploaded,
                          'exterior': extUploaded.isNotEmpty ? extUploaded.first : {'media_id': '', 'inline_src': '', 'description': ''},
                          'interior': intUploaded.isNotEmpty ? intUploaded.first : {'media_id': '', 'inline_src': '', 'description': ''},
                        };

                        final res = await widget.api.createPanel({
                          'panel_code': pCode,
                          'name': pName,
                          'panel_type': pType,
                          'transformer_number': trNum,
                          'department': deptCtrl.text.trim(),
                          'floor': floorCtrl.text.trim(),
                          'hall': hallCtrl.text.trim(),
                          'voltage_rating': voltCtrl.text.trim(),
                          'main_breaker_rating': brkCtrl.text.trim(),
                          'rated_current_a': ampCtrl.text.trim(),
                          'stage_photos': stagePhotos,
                        });
                        if (!ctx.mounted) return;
                        if (res['status'] == 200 || res['status'] == 201) {
                          Navigator.pop(ctx, true);
                        } else {
                          setSt(() => submitting = false);
                          ScaffoldMessenger.of(ctx).showSnackBar(
                            SnackBar(content: Text('خطأ: ${res['data']['error'] ?? res['status']}')),
                          );
                        }
                      } catch (e) {
                        if (ctx.mounted) setSt(() => submitting = false);
                      }
                    },
              child: Text(submitting ? 'جاري الحفظ...' : JadeI18n.t(widget.api.lang, 'save')),
            ),
          ],
        ),
      ),
    );

    if (saved == true) {
      await widget.api.refreshSessionAndData();
      widget.onRefresh();
      setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    final canEdit = widget.api.canManagePanels;
    final isAdmin = widget.api.isAdmin;

    final filtered = widget.api.panels.where((raw) {
      final p = Map<String, dynamic>.from(raw as Map);
      final arch = _isPanelArchived(p);
      if (_showArchived != arch) return false;

      if (_filter == 'ups' && p['panel_type'] != 'ups') return false;
      if (_filter == 'generator' && p['panel_type'] != 'generator') return false;
      if (_filter.startsWith('tr:')) {
        final wantTr = int.tryParse(_filter.substring(3));
        if (wantTr != null && p['transformer_number']?.toString() != wantTr.toString()) return false;
      }

      if (_search.trim().isNotEmpty) {
        final q = _search.trim().toLowerCase();
        final hay = '${p['panel_code']} ${p['name']} ${p['hall']} ${p['department']}'.toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 4),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  decoration: const InputDecoration(
                    hintText: 'بحث بكود أو اسم اللوحة أو الصالة...',
                    prefixIcon: Icon(Icons.search),
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  onChanged: (v) => setState(() => _search = v),
                ),
              ),
              if (canEdit) ...[
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0A4D9C),
                    foregroundColor: Colors.white,
                  ),
                  onPressed: _openCreatePanelDialog,
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('لوحة'),
                ),
              ],
            ],
          ),
        ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
          child: Row(
            children: [
              ChoiceChip(
                label: const Text('الكل'),
                selected: _filter == 'all' && !_showArchived,
                onSelected: (_) => setState(() {
                  _filter = 'all';
                  _showArchived = false;
                }),
              ),
              const SizedBox(width: 6),
              for (int tr = 1; tr <= 6; tr++)
                if (widget.api.allowsTransformerRoom(tr)) ...[
                ChoiceChip(
                  label: Text('TR $tr'),
                  selected: _filter == 'tr:$tr',
                  onSelected: (_) => setState(() {
                    _filter = 'tr:$tr';
                    _showArchived = false;
                  }),
                ),
                const SizedBox(width: 6),
              ],
              ChoiceChip(
                label: const Text('UPS'),
                selected: _filter == 'ups',
                onSelected: (_) => setState(() => _filter = 'ups'),
              ),
              const SizedBox(width: 6),
              ChoiceChip(
                label: const Text('Generator'),
                selected: _filter == 'generator',
                onSelected: (_) => setState(() => _filter = 'generator'),
              ),
              if (isAdmin) ...[
                const SizedBox(width: 6),
                FilterChip(
                  label: const Text('الأرشيف'),
                  selected: _showArchived,
                  onSelected: (v) => setState(() => _showArchived = v),
                ),
              ],
            ],
          ),
        ),
        Expanded(
          child: filtered.isEmpty
              ? const Center(child: Text('لا توجد لوحات مطابقة للفلتر الحالي'))
              : ListView.builder(
                  padding: const EdgeInsets.all(12),
                  itemCount: filtered.length,
                  itemBuilder: (ctx, i) {
                    final p = Map<String, dynamic>.from(filtered[i] as Map);
                    final trVal = p['transformer_number'];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: trVal == null ? Colors.orange.shade100 : const Color(0xFFEFF6FF),
                          child: Text(
                            trVal == null ? 'TR?' : 'TR$trVal',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: trVal == null ? Colors.deepOrange : const Color(0xFF0A4D9C),
                            ),
                          ),
                        ),
                        title: Text(
                          '${p['panel_code']} — ${p['name']}',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        subtitle: Text(
                          '${p['department'] ?? ''} • ${p['hall'] ?? ''} • ${p['main_breaker_rating'] ?? ''}'
                          '${trVal == null ? '  ⚠️ بدون محول' : ''}',
                          style: const TextStyle(fontSize: 12),
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () async {
                          await Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => PanelDetailWorkspaceScreen(
                                api: widget.api,
                                panel: p,
                                onAskAdminPin: widget.onAskAdminPin,
                                onSaved: () async {
                                  await widget.api.refreshSessionAndData();
                                  widget.onRefresh();
                                  if (mounted) setState(() {});
                                },
                              ),
                            ),
                          );
                        },
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}

class PanelDetailWorkspaceScreen extends StatefulWidget {
  final JadeApiService api;
  final Map<String, dynamic> panel;
  final VoidCallback onSaved;
  final Future<String?> Function()? onAskAdminPin;

  const PanelDetailWorkspaceScreen({
    super.key,
    required this.api,
    required this.panel,
    required this.onSaved,
    this.onAskAdminPin,
  });

  @override
  State<PanelDetailWorkspaceScreen> createState() => _PanelDetailWorkspaceScreenState();
}

class _PanelDetailWorkspaceScreenState extends State<PanelDetailWorkspaceScreen> {
  late Map<String, dynamic> _p;
  bool _loading = false;
  String _techSubTab = 'tech';
  int _selectedPathIdx = 0;
  final ImagePicker _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _p = Map<String, dynamic>.from(widget.panel);
    _reloadPanel();
  }

  String get _lang => widget.api.lang;
  bool get _isAdmin => widget.api.isAdmin;
  bool get _canManagePanels => widget.api.canManagePanels;
  bool get _canInspect => widget.api.canInspect;
  bool get _canMaintain => widget.api.canMaintain;
  bool get _canReportFault => widget.api.canReportFault;
  bool get _canAddNote => widget.api.canAddNote;
  bool get _canUploadPhoto => widget.api.canUploadPhoto;
  String get _code => (_p['panel_code'] ?? '').toString();

  Map<String, dynamic> get _stagePhotos =>
      _p['stage_photos'] is Map ? Map<String, dynamic>.from(_p['stage_photos'] as Map) : <String, dynamic>{};

  bool get _isArchived => _stagePhotos['is_archived'] == true;

  List<String> _extractStepPhotoIds(Map<String, dynamic> s) {
    final ids = <String>[];
    if (s['photos'] is List) {
      for (final item in (s['photos'] as List)) {
        final mid = JadeApiService.extractMediaId(item);
        if (mid.isNotEmpty) ids.add(mid);
      }
    }
    if (ids.isEmpty) {
      final legacy = JadeApiService.extractMediaId(s);
      if (legacy.isNotEmpty) ids.add(legacy);
    }
    return ids;
  }

  /// Unified multi-path extraction matching jade_wizard.js (stage_photos.feeding_paths + feeder_photo_table)
  List<Map<String, dynamic>> _getFeedingPaths() {
    final sp = _stagePhotos;
    if (sp['feeding_paths'] is List && (sp['feeding_paths'] as List).isNotEmpty) {
      return List<Map<String, dynamic>>.from(
        (sp['feeding_paths'] as List).map((fp) {
          final m = Map<String, dynamic>.from(fp as Map);
          final stList = List<Map<String, dynamic>>.from(
            ((m['steps'] as List?) ?? []).map((s) => Map<String, dynamic>.from(s as Map)),
          );
          m['steps'] = stList;
          return m;
        }),
      );
    }
    final flat = List<Map<String, dynamic>>.from(
      ((_p['feeder_photo_table'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)),
    );
    if (flat.isEmpty) {
      return [
        {'name': 'المسار رقم 1', 'role': 'main', 'role_label': 'المسار الرئيسي', 'steps': <Map<String, dynamic>>[]}
      ];
    }
    final byPath = <int, List<Map<String, dynamic>>>{};
    final roles = <int, String>{};
    for (final r in flat) {
      final pi = int.tryParse((r['path_index'] ?? '1').toString()) ?? 1;
      final pIds = _extractStepPhotoIds(r);
      byPath.putIfAbsent(pi, () => []).add({
        'step_order': r['step_order'] ?? 1,
        'element_type': r['element_type'] ?? 'panel',
        'title': r['title'] ?? r['label'] ?? '',
        'code': r['code'] ?? '',
        'description': r['description'] ?? '',
        'media_id': pIds.isNotEmpty ? pIds.first : '',
        'photos': [for (final id in pIds) {'media_id': id}],
      });
      roles[pi] = (r['path_role'] ?? 'main').toString();
    }
    final keys = byPath.keys.toList()..sort();
    return [
      for (int i = 0; i < keys.length; i++)
        {
          'name': 'المسار رقم ${i + 1}',
          'role': roles[keys[i]] ?? 'main',
          'role_label': roles[keys[i]] == 'backup' ? 'مسار احتياطي' : 'المسار الرئيسي',
          'steps': byPath[keys[i]]!,
        }
    ];
  }

  Future<bool> _persistFeedingPaths(List<Map<String, dynamic>> paths) async {
    final cleanPaths = <Map<String, dynamic>>[];
    final flatTable = <Map<String, dynamic>>[];

    for (int pi = 0; pi < paths.length; pi++) {
      final p = paths[pi];
      final role = p['role'] == 'backup' ? 'backup' : 'main';
      final steps = List<Map<String, dynamic>>.from(
        ((p['steps'] as List?) ?? []).map((s) => Map<String, dynamic>.from(s as Map)),
      );
      final cleanSteps = <Map<String, dynamic>>[];
      for (int si = 0; si < steps.length; si++) {
        final s = steps[si];
        final rawPhList = (s['photos'] is List) ? (s['photos'] as List) : const [];
        final cleanPhotos = <Map<String, dynamic>>[];
        for (final rp in rawPhList) {
          if (rp is Map) {
            final pid = JadeApiService.extractMediaId(rp);
            final pNote = (rp['note'] ?? rp['description'] ?? '').toString();
            if (pid.isNotEmpty) {
              cleanPhotos.add({'media_id': pid, 'inline_src': '', 'note': pNote, 'description': pNote});
            }
          } else {
            final pid = JadeApiService.extractMediaId(rp);
            if (pid.isNotEmpty) cleanPhotos.add({'media_id': pid, 'inline_src': '', 'note': '', 'description': ''});
          }
        }
        if (cleanPhotos.isEmpty) {
          for (final id in _extractStepPhotoIds(s)) {
            cleanPhotos.add({'media_id': id, 'inline_src': '', 'note': '', 'description': ''});
          }
        }
        final mid = cleanPhotos.isNotEmpty ? (cleanPhotos.first['media_id'] as String) : '';
        final title = (s['title'] ?? s['label'] ?? 'خطوة ${si + 1}').toString();
        cleanSteps.add({
          'step_order': si + 1,
          'element_type': s['element_type'] ?? 'panel',
          'type_label': s['type_label'] ?? s['element_type'] ?? 'لوحة',
          'title': title,
          'code': (s['code'] ?? '').toString(),
          'description': (s['description'] ?? '').toString(),
          'media_id': mid,
          'inline_src': (s['inline_src'] ?? '').toString(),
          'photos': cleanPhotos,
        });
        flatTable.add({
          'path_index': pi + 1,
          'path_role': role,
          'step_order': si + 1,
          'element_type': s['element_type'] ?? 'panel',
          'label': 'المسار رقم ${pi + 1} - $title',
          'title': title,
          'code': (s['code'] ?? '').toString(),
          'description': (s['description'] ?? '').toString(),
          'photo_id': mid,
          'media_id': mid,
          'photos': cleanPhotos,
        });
      }
      cleanPaths.add({
        'name': 'المسار رقم ${pi + 1}',
        'role': role,
        'role_label': role == 'backup' ? 'مسار احتياطي' : 'المسار الرئيسي',
        'note': (p['note'] ?? '').toString(),
        'steps': cleanSteps,
      });
    }

    final newSp = Map<String, dynamic>.from(_stagePhotos);
    newSp['feeding_paths'] = cleanPaths;
    return await _patchPanel({
      'stage_photos': newSp,
      'feeder_photo_table': flatTable,
    });
  }

  Future<String?> _getPin() async {
    if (widget.onAskAdminPin != null) return await widget.onAskAdminPin!();
    final c = TextEditingController();
    return showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('أدخل رمز PIN الأدمن (4 أرقام)'),
        content: TextField(controller: c, obscureText: true, maxLength: 4, keyboardType: TextInputType.number),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, c.text.trim()), child: const Text('تأكيد')),
        ],
      ),
    );
  }

  Future<void> _reloadPanel() async {
    if (_code.isEmpty) return;
    setState(() => _loading = true);
    try {
      final res = await widget.api.lookupPanel(_code);
      if (mounted && res['status'] == 200) {
        final d = Map<String, dynamic>.from(res['data'] as Map);
        setState(() {
          _p = d['panel'] is Map ? Map<String, dynamic>.from(d['panel'] as Map) : d;
        });
      }
      await widget.api.refreshSessionAndData();
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
  }

  Future<String?> _pickAndUploadPhoto({
    required String category,
    String entityType = 'panel',
    String? caption,
    bool cameraOnly = false,
  }) async {
    if (category == 'inspection_photo' ? (!_canInspect && !_canUploadPhoto) : !_canUploadPhoto) {
      return null;
    }
    final ImageSource? src;
    if (cameraOnly || category == 'inspection_photo') {
      src = ImageSource.camera;
    } else {
      src = await showModalBottomSheet<ImageSource>(
        context: context,
        builder: (ctx) => SafeArea(
          child: Wrap(
            children: [
              ListTile(
                leading: const Icon(Icons.camera_alt, color: Color(0xFF0A4D9C)),
                title: const Text('التقاط صورة بالكاميرا'),
                onTap: () => Navigator.pop(ctx, ImageSource.camera),
              ),
              ListTile(
                leading: const Icon(Icons.photo_library, color: Color(0xFFF37021)),
                title: const Text('اختيار من معرض الصور'),
                onTap: () => Navigator.pop(ctx, ImageSource.gallery),
              ),
            ],
          ),
        ),
      );
    }
    if (src == null) return null;
    final xfile = await _picker.pickImage(source: src, imageQuality: 78, maxWidth: 1600, maxHeight: 1600);
    if (xfile == null) return null;

    if (!mounted) return null;
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('جاري رفع الصورة...')));
    final mediaId = await widget.api.uploadMediaFile(
      file: File(xfile.path),
      category: category,
      entityType: entityType,
      entityId: _code,
      caption: caption,
    );
    return mediaId;
  }

  void _previewMedia(String mediaId, {String? title}) {
    if (mediaId.isEmpty) return;
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AppBar(
              title: Text(title ?? 'معاينة الصورة', style: const TextStyle(fontSize: 14)),
              automaticallyImplyLeading: false,
              actions: [IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close))],
            ),
            InteractiveViewer(
              child: Image.network(
                widget.api.mediaUrl(mediaId),
                fit: BoxFit.contain,
                errorBuilder: (_, __, ___) => const Padding(
                  padding: EdgeInsets.all(24),
                  child: Text('تعذر تحميل الصورة'),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _mediaThumb(String mediaId, {double size = 58, String? label}) {
    if (mediaId.isEmpty) {
      return Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: Colors.grey.shade200,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: Colors.grey.shade300),
        ),
        child: const Icon(Icons.image_not_supported_outlined, size: 20, color: Colors.grey),
      );
    }
    return InkWell(
      onTap: () => _previewMedia(mediaId, title: label),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(10),
        child: Image.network(
          widget.api.mediaUrl(mediaId, thumb: true),
          width: size,
          height: size,
          cacheWidth: (size * 2.5).round(),
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => Container(
            width: size,
            height: size,
            color: Colors.grey.shade200,
            child: const Icon(Icons.broken_image_outlined, size: 20),
          ),
        ),
      ),
    );
  }

  Future<bool> _patchPanel(Map<String, dynamic> patch) async {
    final res = await widget.api.updatePanel(_code, patch);
    if (!mounted) return false;
    if (res['status'] == 200 || res['status'] == 201) {
      await _reloadPanel();
      widget.onSaved();
      return true;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('تعذر الحفظ: ${res['data']['error'] ?? res['status']}')),
    );
    return false;
  }

  // --- CARD 1: Technical Specs & 6-Checkpoint Monthly Inspection ---

  Future<void> _openEditSpecsDialog() async {
    final nameCtrl = TextEditingController(text: (_p['name'] ?? '').toString());
    final deptCtrl = TextEditingController(text: (_p['department'] ?? '').toString());
    final floorCtrl = TextEditingController(text: (_p['floor'] ?? '').toString());
    final hallCtrl = TextEditingController(text: (_p['hall'] ?? '').toString());
    final voltCtrl = TextEditingController(text: (_p['voltage_rating'] ?? '').toString());
    final brkCtrl = TextEditingController(text: (_p['main_breaker_rating'] ?? '').toString());
    final ampCtrl = TextEditingController(text: (_p['rated_current_a'] ?? '').toString());
    final cblCtrl = TextEditingController(text: (_p['cable_and_description'] ?? '').toString());
    int trNum = int.tryParse((_p['transformer_number'] ?? '1').toString()) ?? 1;
    if (trNum < 1 || trNum > 6) trNum = 1;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) => AlertDialog(
          title: const Text('تعديل البيانات الفنية والمحول'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'اسم اللوحة')),
                const SizedBox(height: 8),
                DropdownButtonFormField<int>(
                  value: trNum,
                  decoration: const InputDecoration(labelText: 'رقم المحول (TR 1 - TR 6) *'),
                  items: List.generate(6, (i) => DropdownMenuItem(value: i + 1, child: Text('TR ${i + 1}'))),
                  onChanged: (v) => setSt(() => trNum = v ?? 1),
                ),
                const SizedBox(height: 8),
                TextField(controller: deptCtrl, decoration: const InputDecoration(labelText: 'القسم')),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(child: TextField(controller: floorCtrl, decoration: const InputDecoration(labelText: 'الدور'))),
                    const SizedBox(width: 8),
                    Expanded(child: TextField(controller: hallCtrl, decoration: const InputDecoration(labelText: 'الصالة'))),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(child: TextField(controller: voltCtrl, decoration: const InputDecoration(labelText: 'الجهد'))),
                    const SizedBox(width: 8),
                    Expanded(child: TextField(controller: ampCtrl, decoration: const InputDecoration(labelText: 'الأمبير المقنن (A)'))),
                  ],
                ),
                const SizedBox(height: 8),
                TextField(controller: brkCtrl, decoration: const InputDecoration(labelText: 'القاطع الرئيسي')),
                const SizedBox(height: 8),
                TextField(controller: cblCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'الكابل والوصف الفني')),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: Text(JadeI18n.t(_lang, 'cancel'))),
            ElevatedButton(
              onPressed: () async {
                final ok = await _patchPanel({
                  'name': nameCtrl.text.trim(),
                  'transformer_number': trNum,
                  'strict_transformer': true,
                  'department': deptCtrl.text.trim(),
                  'floor': floorCtrl.text.trim(),
                  'hall': hallCtrl.text.trim(),
                  'voltage_rating': voltCtrl.text.trim(),
                  'main_breaker_rating': brkCtrl.text.trim(),
                  'rated_current_a': ampCtrl.text.trim(),
                  'cable_and_description': cblCtrl.text.trim(),
                });
                if (ok && ctx.mounted) Navigator.pop(ctx);
              },
              child: Text(JadeI18n.t(_lang, 'save')),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openMonthly6PtInspectionDialog({Map<String, dynamic>? existing, int editIdx = -1}) async {
    final now = DateTime.now();
    final defaultMonth = '${now.year}-${now.month.toString().padLeft(2, '0')}';
    final monthCtrl = TextEditingController(text: (existing?['month_label'] ?? defaultMonth).toString());
    final tempCtrl = TextEditingController(text: (existing?['temp_c'] ?? '').toString());
    final a1Ctrl = TextEditingController(text: (existing?['amp_l1'] ?? '').toString());
    final a2Ctrl = TextEditingController(text: (existing?['amp_l2'] ?? '').toString());
    final a3Ctrl = TextEditingController(text: (existing?['amp_l3'] ?? '').toString());
    final v12Ctrl = TextEditingController(text: (existing?['v_l12'] ?? '').toString());
    final v13Ctrl = TextEditingController(text: (existing?['v_l13'] ?? '').toString());
    final v32Ctrl = TextEditingController(text: (existing?['v_l32'] ?? '').toString());
    final v1nCtrl = TextEditingController(text: (existing?['v_l1n'] ?? '').toString());
    final v2nCtrl = TextEditingController(text: (existing?['v_l2n'] ?? '').toString());
    final v3nCtrl = TextEditingController(text: (existing?['v_l3n'] ?? '').toString());
    final vneCtrl = TextEditingController(text: (existing?['v_ne'] ?? '').toString());
    final vleCtrl = TextEditingController(text: (existing?['v_le'] ?? '').toString());
    final earthCtrl = TextEditingController(text: (existing?['earth_ohm'] ?? '').toString());
    final notesCtrl = TextEditingController(text: (existing?['notes'] ?? '').toString());

    final rawBolts = existing?['bolts'] is Map ? Map<String, dynamic>.from(existing!['bolts'] as Map) : <String, dynamic>{};
    final bolts = <String, bool>{
      'l1': rawBolts['l1'] != false,
      'l2': rawBolts['l2'] != false,
      'l3': rawBolts['l3'] != false,
      'n': rawBolts['n'] != false,
      'pe': rawBolts['pe'] != false,
    };

    final rawPhotos = existing?['photos'] is Map ? Map<String, dynamic>.from(existing!['photos'] as Map) : <String, dynamic>{};
    String _initPh(String k, [String? legacy]) {
      final v = JadeApiService.extractMediaId(rawPhotos[k]);
      if (v.isNotEmpty) return v;
      return legacy != null ? JadeApiService.extractMediaId(rawPhotos[legacy]) : '';
    }
    final photos = <String, String>{
      'temp_c': _initPh('temp_c', 'temp'),
      'amp_l1': _initPh('amp_l1', 'amp'),
      'amp_l2': _initPh('amp_l2'),
      'amp_l3': _initPh('amp_l3'),
      'v_l12': _initPh('v_l12', 'volt'),
      'v_l13': _initPh('v_l13'),
      'v_l32': _initPh('v_l32'),
      'v_l1n': _initPh('v_l1n', 'neutral'),
      'v_l2n': _initPh('v_l2n'),
      'v_l3n': _initPh('v_l3n'),
      'v_le': _initPh('v_le', 'earth'),
      'v_ne': _initPh('v_ne'),
      'earth_ohm': _initPh('earth_ohm'),
      'bolts': _initPh('bolts'),
    };

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) {
          Widget cpPhotoButton(String cpKey, String label) {
            final mid = photos[cpKey] ?? '';
            return Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (mid.isNotEmpty) _mediaThumb(mid, size: 38, label: label),
                if (_canInspect || _canUploadPhoto)
                  IconButton(
                  tooltip: 'صورة شاشة القياس ($label)',
                  icon: Icon(
                    mid.isNotEmpty ? Icons.check_circle : Icons.add_a_photo_outlined,
                    color: mid.isNotEmpty ? Colors.green.shade700 : const Color(0xFF0A4D9C),
                  ),
                  onPressed: () async {
                    final uploaded = await _pickAndUploadPhoto(
                      category: 'inspection_photo',
                      entityType: 'inspection',
                      caption: '$_code - $label',
                    );
                    if (uploaded != null) {
                      setSt(() => photos[cpKey] = uploaded);
                    }
                  },
                ),
              ],
            );
          }

          return AlertDialog(
            title: Text(editIdx >= 0 ? 'تعديل الفحص الشهري' : 'إضافة فحص شهري جديد (6 نقاط)'),
            content: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(
                    controller: monthCtrl,
                    decoration: const InputDecoration(labelText: 'الشهر (YYYY-MM)', border: OutlineInputBorder(), isDense: true),
                  ),
                  const Divider(height: 20),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: tempCtrl,
                          keyboardType: TextInputType.number,
                          decoration: InputDecoration(labelText: JadeI18n.t(_lang, 'cp_temp'), isDense: true),
                        ),
                      ),
                      cpPhotoButton('temp_c', 'شاشة الحرارة'),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(JadeI18n.t(_lang, 'cp_amp'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  Row(children: [Expanded(child: TextField(controller: a1Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L1 (A)', isDense: true))), cpPhotoButton('amp_l1', 'L1')]),
                  Row(children: [Expanded(child: TextField(controller: a2Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L2 (A)', isDense: true))), cpPhotoButton('amp_l2', 'L2')]),
                  Row(children: [Expanded(child: TextField(controller: a3Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L3 (A)', isDense: true))), cpPhotoButton('amp_l3', 'L3')]),
                  const SizedBox(height: 10),
                  Text(JadeI18n.t(_lang, 'cp_volt'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  Row(children: [Expanded(child: TextField(controller: v12Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L1-L2 (V)', isDense: true))), cpPhotoButton('v_l12', 'L1-L2')]),
                  Row(children: [Expanded(child: TextField(controller: v13Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L1-L3 (V)', isDense: true))), cpPhotoButton('v_l13', 'L1-L3')]),
                  Row(children: [Expanded(child: TextField(controller: v32Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L3-L2 (V)', isDense: true))), cpPhotoButton('v_l32', 'L3-L2')]),
                  const SizedBox(height: 10),
                  const Text('النيوترال (220V~)', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  Row(children: [Expanded(child: TextField(controller: v1nCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L1-N (V)', isDense: true))), cpPhotoButton('v_l1n', 'L1-N')]),
                  Row(children: [Expanded(child: TextField(controller: v2nCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L2-N (V)', isDense: true))), cpPhotoButton('v_l2n', 'L2-N')]),
                  Row(children: [Expanded(child: TextField(controller: v3nCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'L3-N (V)', isDense: true))), cpPhotoButton('v_l3n', 'L3-N')]),
                  const SizedBox(height: 10),
                  Text(JadeI18n.t(_lang, 'cp_earth'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  Row(children: [Expanded(child: TextField(controller: vleCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'V L-E', isDense: true))), cpPhotoButton('v_le', 'L-E')]),
                  Row(children: [Expanded(child: TextField(controller: vneCtrl, keyboardType: TextInputType.number, decoration: InputDecoration(labelText: JadeI18n.t(_lang, 'cp_neutral'), isDense: true))), cpPhotoButton('v_ne', 'N-E')]),
                  Row(children: [Expanded(child: TextField(controller: earthCtrl, keyboardType: TextInputType.number, decoration: InputDecoration(labelText: JadeI18n.t(_lang, 'cp_earth'), isDense: true))), cpPhotoButton('earth_ohm', 'المقاومة Ω')]),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(child: Text(JadeI18n.t(_lang, 'cp_bolts'), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
                      cpPhotoButton('bolts', 'تربيط البسبارات'),
                    ],
                  ),
                  Wrap(
                    spacing: 6,
                    children: ['l1', 'l2', 'l3', 'n', 'pe'].map((bKey) {
                      return FilterChip(
                        label: Text(bKey.toUpperCase()),
                        selected: bolts[bKey] == true,
                        onSelected: (v) => setSt(() => bolts[bKey] = v),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: notesCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(labelText: 'ملاحظات الفحص', border: OutlineInputBorder(), isDense: true),
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx), child: Text(JadeI18n.t(_lang, 'cancel'))),
              ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0A4D9C), foregroundColor: Colors.white),
                onPressed: () async {
                  final rec = <String, dynamic>{
                    'id': existing?['id'] ?? 'mi-${DateTime.now().millisecondsSinceEpoch}',
                    'month_label': monthCtrl.text.trim().isEmpty ? defaultMonth : monthCtrl.text.trim(),
                    'created_at': existing?['created_at'] ?? DateTime.now().toIso8601String(),
                    'inspector': (widget.api.me?['full_name'] ?? widget.api.me?['display_name'] ?? widget.api.me?['username'] ?? '').toString(),
                    'recorded_by_name': existing?['recorded_by_name'] ?? (widget.api.me?['full_name'] ?? widget.api.me?['display_name'] ?? widget.api.me?['username'] ?? '').toString(),
                    'recorded_by_username': existing?['recorded_by_username'] ?? (widget.api.me?['username'] ?? '').toString(),
                    'temp_c': tempCtrl.text.trim(),
                    'amp_l1': a1Ctrl.text.trim(),
                    'amp_l2': a2Ctrl.text.trim(),
                    'amp_l3': a3Ctrl.text.trim(),
                    'v_l12': v12Ctrl.text.trim(),
                    'v_l13': v13Ctrl.text.trim(),
                    'v_l32': v32Ctrl.text.trim(),
                    'v_l1n': v1nCtrl.text.trim(),
                    'v_l2n': v2nCtrl.text.trim(),
                    'v_l3n': v3nCtrl.text.trim(),
                    'v_ne': vneCtrl.text.trim(),
                    'v_le': vleCtrl.text.trim(),
                    'earth_ohm': earthCtrl.text.trim(),
                    'bolts': bolts,
                    'photos': {
                      for (final e in photos.entries)
                        if (e.value.isNotEmpty) e.key: {'media_id': e.value},
                    },
                    'notes': notesCtrl.text.trim(),
                  };
                  final res = await widget.api.saveMonthly6PtInspection(
                    _code,
                    rec,
                    editIndex: editIdx,
                    offlinePanelRef: {'panel_code': _code},
                  );
                  if (!ctx.mounted) return;
                  if (res['status'] == 200 || res['status'] == 201 || res['status'] == 202) {
                    Navigator.pop(ctx);
                    await _reloadPanel();
                    widget.onSaved();
                  } else {
                    ScaffoldMessenger.of(ctx).showSnackBar(
                      SnackBar(content: Text('فشل حفظ الفحص: ${res['data']['error'] ?? res['status']}')),
                    );
                  }
                },
                child: Text(JadeI18n.t(_lang, 'submit')),
              ),
            ],
          );
        },
      ),
    );
  }

  // --- CARD 2: Feeder Multi-Path + Finger Drag-and-Drop Step Builder & Earthing Pit ---

  Future<void> _openFeederStepDialog({Map<String, dynamic>? existing, int editIdx = -1}) async {
    final paths = _getFeedingPaths();
    if (_selectedPathIdx >= paths.length) _selectedPathIdx = 0;
    final steps = List<Map<String, dynamic>>.from(paths[_selectedPathIdx]['steps'] as List);

    final titleCtrl = TextEditingController(text: (existing?['title'] ?? existing?['label'] ?? '').toString());
    final codeCtrl = TextEditingController(text: (existing?['code'] ?? '').toString());
    final descCtrl = TextEditingController(text: (existing?['description'] ?? existing?['notes'] ?? '').toString());
    String elType = (existing?['element_type'] ?? 'panel').toString();
    final List<Map<String, dynamic>> photoDrafts = [];
    if (existing != null) {
      if (existing['photos'] is List && (existing['photos'] as List).isNotEmpty) {
        for (final rp in (existing['photos'] as List)) {
          final pid = JadeApiService.extractMediaId(rp);
          final pNote = rp is Map ? ((rp['note'] ?? rp['description']) ?? '').toString() : '';
          if (pid.isNotEmpty) {
            photoDrafts.add({'media_id': pid, 'noteCtrl': TextEditingController(text: pNote)});
          }
        }
      }
      if (photoDrafts.isEmpty) {
        for (final pid in _extractStepPhotoIds(existing)) {
          photoDrafts.add({'media_id': pid, 'noteCtrl': TextEditingController()});
        }
      }
    }

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) {
          return AlertDialog(
            title: Text(editIdx >= 0 ? 'تعديل خطوة التغذية' : 'إضافة خطوة في مسار التغذية'),
            content: SizedBox(
              width: 420,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    DropdownButtonFormField<String>(
                      value: ['transformer', 'tr_room', 'panel', 'breaker', 'cable', 'other'].contains(elType) ? elType : 'panel',
                      decoration: const InputDecoration(labelText: 'نوع العنصر'),
                      items: const [
                        DropdownMenuItem(value: 'tr_room', child: Text('غرفة محول (TR Room)')),
                        DropdownMenuItem(value: 'transformer', child: Text('محول (Transformer)')),
                        DropdownMenuItem(value: 'panel', child: Text('لوحة (Panel)')),
                        DropdownMenuItem(value: 'breaker', child: Text('قاطع (Breaker)')),
                        DropdownMenuItem(value: 'cable', child: Text('كابل (Cable)')),
                        DropdownMenuItem(value: 'other', child: Text('أخرى')),
                      ],
                      onChanged: (v) => setSt(() => elType = v ?? 'panel'),
                    ),
                    const SizedBox(height: 8),
                    TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'المسمى *')),
                    const SizedBox(height: 8),
                    TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'رقم اللوحة / الغرفة / القاطع')),
                    const SizedBox(height: 8),
                    TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'الوصف والتفاصيل')),
                    const SizedBox(height: 12),
                    Text('📸 صور الخطوة والملاحظات (${photoDrafts.length} صور):', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF0A4D9C))),
                    const SizedBox(height: 8),
                    for (int pi = 0; pi < photoDrafts.length; pi++)
                      Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFE),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFFDCE7F7)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text('صورة الخطوة #${pi + 1}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                IconButton(
                                  visualDensity: VisualDensity.compact,
                                  icon: const Icon(Icons.delete_outline, color: Colors.red, size: 19),
                                  onPressed: () => setSt(() => photoDrafts.removeAt(pi)),
                                ),
                              ],
                            ),
                            Center(child: _mediaThumb(photoDrafts[pi]['media_id'] as String, size: 96, label: '${titleCtrl.text} (${pi + 1})')),
                            const SizedBox(height: 6),
                            TextField(
                              controller: photoDrafts[pi]['noteCtrl'] as TextEditingController,
                              decoration: const InputDecoration(
                                labelText: 'ملاحظة تحت الصورة',
                                hintText: 'اكتب ملاحظة توضيحية تحت هذه الصورة...',
                                isDense: true,
                              ),
                            ),
                          ],
                        ),
                      ),
                    if (_canUploadPhoto)
                      OutlinedButton.icon(
                        onPressed: () async {
                          final up = await _pickAndUploadPhoto(
                            category: 'panel_photo',
                            entityType: 'panel',
                            caption: 'Feeder step $_code #${photoDrafts.length + 1}',
                          );
                          if (up != null) {
                            setSt(() => photoDrafts.add({'media_id': up, 'noteCtrl': TextEditingController()}));
                          }
                        },
                        icon: const Icon(Icons.add_a_photo_outlined, size: 18),
                        label: Text(photoDrafts.isEmpty ? '+ إضافة صورة للخطوة' : '+ إضافة صورة أخرى للخطوة'),
                      ),
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx), child: Text(JadeI18n.t(_lang, 'cancel'))),
              ElevatedButton(
                onPressed: () async {
                  final builtPhotos = [
                    for (final pd in photoDrafts)
                      {
                        'media_id': pd['media_id'] as String,
                        'inline_src': '',
                        'note': (pd['noteCtrl'] as TextEditingController).text.trim(),
                        'description': (pd['noteCtrl'] as TextEditingController).text.trim(),
                      }
                  ];
                  final stepObj = <String, dynamic>{
                    if (existing != null) ...existing,
                    'element_type': elType,
                    'title': titleCtrl.text.trim(),
                    'code': codeCtrl.text.trim(),
                    'description': descCtrl.text.trim(),
                    'media_id': builtPhotos.isNotEmpty ? (builtPhotos.first['media_id'] as String) : '',
                    'photos': builtPhotos,
                  };
                if (editIdx >= 0 && editIdx < steps.length) {
                  steps[editIdx] = stepObj;
                } else {
                  steps.add(stepObj);
                }
                paths[_selectedPathIdx]['steps'] = steps;
                  final ok = await _persistFeedingPaths(paths);
                  if (ok && ctx.mounted) Navigator.pop(ctx);
                },
                child: Text(JadeI18n.t(_lang, 'save')),
              ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _openEarthingPitDialog() async {
    final ep = _p['earthing_pit_data'] is Map
        ? Map<String, dynamic>.from(_p['earthing_pit_data'] as Map)
        : <String, dynamic>{};
    final rawPhotos = (ep['photos'] as List?) ?? [];
    String ph1 = rawPhotos.isNotEmpty ? JadeApiService.extractMediaId(rawPhotos[0]) : '';
    String ph2 = rawPhotos.length > 1 ? JadeApiService.extractMediaId(rawPhotos[1]) : '';
    final codeCtrl = TextEditingController(text: (ep['pit_code'] ?? '').toString());
    final ohmCtrl = TextEditingController(text: (ep['resistance_ohm'] ?? '').toString());
    final descCtrl = TextEditingController(text: (ep['description'] ?? '').toString());
    final fedCtrl = TextEditingController(text: (_p['fed_from_panel_code'] ?? '').toString());
    final fBrkCtrl = TextEditingController(text: (_p['feeder_breaker_info'] ?? '').toString());

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) => AlertDialog(
          title: const Text('تعديل التغذية وبئر الأرث'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: fedCtrl, decoration: const InputDecoration(labelText: 'مغذاة من لوحة (Fed From Code)')),
                const SizedBox(height: 8),
                TextField(controller: fBrkCtrl, decoration: const InputDecoration(labelText: 'بيانات قاطع التغذية')),
                const Divider(height: 22),
                const Text('بيانات بئر الأرث (Earthing Pit)', style: TextStyle(fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(child: TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'كود البئر'))),
                    const SizedBox(width: 8),
                    Expanded(child: TextField(controller: ohmCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'المقاومة (Ω)'))),
                  ],
                ),
                const SizedBox(height: 8),
                TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'وصف وملاحظات بئر الأرث')),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    Column(
                      children: [
                        _mediaThumb(ph1, size: 64, label: 'صورة بئر الأرث 1'),
                        if (_canUploadPhoto)
                          TextButton.icon(
                          onPressed: () async {
                            final id = await _pickAndUploadPhoto(category: 'panel_photo', caption: 'Earthing Pit 1 $_code');
                            if (id != null) setSt(() => ph1 = id);
                          },
                          icon: const Icon(Icons.camera_alt, size: 16),
                          label: const Text('صورة 1'),
                        ),
                      ],
                    ),
                    Column(
                      children: [
                        _mediaThumb(ph2, size: 64, label: 'صورة بئر الأرث 2'),
                        if (_canUploadPhoto)
                          TextButton.icon(
                          onPressed: () async {
                            final id = await _pickAndUploadPhoto(category: 'panel_photo', caption: 'Earthing Pit 2 $_code');
                            if (id != null) setSt(() => ph2 = id);
                          },
                          icon: const Icon(Icons.camera_alt, size: 16),
                          label: const Text('صورة 2'),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: Text(JadeI18n.t(_lang, 'cancel'))),
            ElevatedButton(
              onPressed: () async {
                final phList = <Map<String, dynamic>>[
                  if (ph1.isNotEmpty) {'media_id': ph1},
                  if (ph2.isNotEmpty) {'media_id': ph2},
                ];
                final ok = await _patchPanel({
                  'fed_from_panel_code': fedCtrl.text.trim(),
                  'feeder_breaker_info': fBrkCtrl.text.trim(),
                  'earthing_pit_data': {
                    'pit_code': codeCtrl.text.trim(),
                    'resistance_ohm': ohmCtrl.text.trim(),
                    'description': descCtrl.text.trim(),
                    'photos': phList,
                  },
                });
                if (ok && ctx.mounted) Navigator.pop(ctx);
              },
              child: Text(JadeI18n.t(_lang, 'save')),
            ),
          ],
        ),
      ),
    );
  }

  // --- CARD 3: Outgoing Circuit Breakers (Monitoring & CRUD Only) ---

  Future<void> _openBreakerDialog({Map<String, dynamic>? existing, int editIdx = -1}) async {
    final list = List<Map<String, dynamic>>.from(
      ((_p['outgoing_breakers'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)),
    );
    final codeCtrl = TextEditingController(text: (existing?['code'] ?? '').toString());
    final ratingCtrl = TextEditingController(text: (existing?['rating'] ?? '').toString());
    final labelCtrl = TextEditingController(text: (existing?['label'] ?? '').toString());
    final targetCtrl = TextEditingController(text: (existing?['target'] ?? '').toString());

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(editIdx >= 0 ? 'تعديل بيانات القاطع' : 'إضافة قاطع خاص باللوحة'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'رقم / كود القاطع (مثال: Q1)')),
              const SizedBox(height: 8),
              TextField(controller: ratingCtrl, decoration: const InputDecoration(labelText: 'سعة القاطع (مثال: 63A 3P)')),
              const SizedBox(height: 8),
              TextField(controller: labelCtrl, decoration: const InputDecoration(labelText: 'الاسم / الوصف')),
              const SizedBox(height: 8),
              TextField(controller: targetCtrl, decoration: const InputDecoration(labelText: 'الجهة المغذاة (Target)')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: Text(JadeI18n.t(_lang, 'cancel'))),
          ElevatedButton(
            onPressed: () async {
              final item = <String, dynamic>{
                if (existing != null) ...existing,
                'code': codeCtrl.text.trim(),
                'rating': ratingCtrl.text.trim(),
                'label': labelCtrl.text.trim(),
                'target': targetCtrl.text.trim(),
              };
              if (editIdx >= 0 && editIdx < list.length) {
                list[editIdx] = item;
              } else {
                list.add(item);
              }
              final ok = await _patchPanel({'outgoing_breakers': list});
              if (ok && ctx.mounted) Navigator.pop(ctx);
            },
            child: Text(JadeI18n.t(_lang, 'save')),
          ),
        ],
      ),
    );
  }

  // --- CARD 4: Maintenance, Photos & Fault Reports ---

  Future<void> _openAddMaintenanceOrFaultDialog({required bool isFault, bool isNote = false}) async {
    if (isNote && !_canAddNote) return;
    if (isFault && !_canReportFault) return;
    if (!isFault && !isNote && !_canMaintain) return;

    final titleCtrl = TextEditingController();
    final notesCtrl = TextEditingController();
    String severity = 'medium';
    bool urgent = false;
    String mediaId = '';

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSt) => AlertDialog(
          title: Text(isNote ? 'إضافة ملاحظة فنية للوحة' : (isFault ? 'إبلاغ عن عطل في اللوحة' : 'تسجيل صيانة وقائية')),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: titleCtrl,
                  decoration: InputDecoration(labelText: isNote ? 'عنوان الملاحظة الفنية *' : (isFault ? 'عنوان العطل *' : 'نوع / عنوان الصيانة *')),
                ),
                const SizedBox(height: 8),
                if (isFault && !isNote) ...[
                  DropdownButtonFormField<String>(
                    value: severity,
                    decoration: const InputDecoration(labelText: 'درجة الخطورة'),
                    items: const [
                      DropdownMenuItem(value: 'low', child: Text('منخفضة (Low)')),
                      DropdownMenuItem(value: 'medium', child: Text('متوسطة (Medium)')),
                      DropdownMenuItem(value: 'high', child: Text('عالية (High)')),
                      DropdownMenuItem(value: 'critical', child: Text('حرجة (Critical)')),
                    ],
                    onChanged: (v) => setSt(() => severity = v ?? 'medium'),
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('عطل طارئ عاجل (Urgent)'),
                    value: urgent,
                    onChanged: (v) => setSt(() => urgent = v),
                  ),
                ],
                TextField(
                  controller: notesCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'التفاصيل والملاحظات الفنية'),
                ),
                if (_canUploadPhoto) ...[
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      _mediaThumb(mediaId, size: 52),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final up = await _pickAndUploadPhoto(
                            category: isFault ? 'fault_photo' : 'maintenance_photo',
                            entityType: isFault ? 'fault' : 'maintenance',
                          );
                          if (up != null) setSt(() => mediaId = up);
                        },
                        icon: const Icon(Icons.camera_alt),
                        label: const Text('إرفاق صورة'),
                      ),
                    ),
                  ],
                ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: Text(JadeI18n.t(_lang, 'cancel'))),
            ElevatedButton(
              onPressed: () async {
                if (titleCtrl.text.trim().isEmpty) return;
                final res = await widget.api.addPanelCardRecord(
                  _code,
                  isNote ? 'note' : (isFault ? 'fault' : 'maintenance'),
                  {
                    'title': titleCtrl.text.trim(),
                    'details': notesCtrl.text.trim(),
                    'notes': notesCtrl.text.trim(),
                    'sub_type': isFault ? severity : 'monthly',
                    'status': urgent ? 'urgent' : 'open',
                    if (mediaId.isNotEmpty) 'media_id': mediaId,
                  },
                );
                if (!ctx.mounted) return;
                if (res['status'] == 200 || res['status'] == 201) {
                  Navigator.pop(ctx);
                  await _reloadPanel();
                  widget.onSaved();
                } else {
                  ScaffoldMessenger.of(ctx).showSnackBar(
                    SnackBar(content: Text('تعذر الحفظ: ${res['data']['error'] ?? res['status']}')),
                  );
                }
              },
              child: Text(JadeI18n.t(_lang, 'submit')),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final sp = _stagePhotos;
    final monthlyLogs = List<Map<String, dynamic>>.from(
      ((sp['monthly_inspections'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)),
    );
    final feedingPaths = _getFeedingPaths();
    if (_selectedPathIdx >= feedingPaths.length) _selectedPathIdx = 0;
    final activePath = feedingPaths[_selectedPathIdx];
    final feederSteps = List<Map<String, dynamic>>.from(activePath['steps'] as List);

    final breakers = List<Map<String, dynamic>>.from(
      ((_p['outgoing_breakers'] as List?) ?? []).map((e) => Map<String, dynamic>.from(e as Map)),
    );
    final ep = _p['earthing_pit_data'] is Map
        ? Map<String, dynamic>.from(_p['earthing_pit_data'] as Map)
        : <String, dynamic>{};
    final epPhotos = (ep['photos'] as List?) ?? [];

    final panelId = (_p['id'] ?? '').toString();
    final panelFaults = widget.api.faults
        .where((f) => f is Map && (f['panel_id']?.toString() == panelId || f['panel_code']?.toString() == _code))
        .map((f) => Map<String, dynamic>.from(f as Map))
        .toList();
    final panelMaint = widget.api.maintenanceRecords
        .where((m) => m is Map && (m['panel_id']?.toString() == panelId || m['panel_code']?.toString() == _code))
        .map((m) => Map<String, dynamic>.from(m as Map))
        .toList();

    final trNum = _p['transformer_number'];

    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFF0A4D9C),
        foregroundColor: Colors.white,
        title: Text('${_p['panel_code']} — ${_p['name']}'),
        actions: [
          IconButton(
            tooltip: 'كود QR اللوحة',
            icon: const Icon(Icons.qr_code_2),
            onPressed: () {
              showDialog<void>(
                context: context,
                builder: (ctx) => AlertDialog(
                  title: Text('QR: $_code'),
                  content: Image.network(
                    widget.api.panelQrPngUrl(_code),
                    height: 220,
                    width: 220,
                    errorBuilder: (_, __, ___) => const Text('تعذر تحميل صورة QR'),
                  ),
                  actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إغلاق'))],
                ),
              );
            },
          ),
          if (_isAdmin)
            PopupMenuButton<String>(
              onSelected: (act) async {
                final pin = await _getPin();
                if (pin == null || pin.isEmpty) return;
                if (act == 'archive_toggle') {
                  final r = await widget.api.archiveOrRestorePanel(_code, archived: !_isArchived, adminPin: pin);
                  if (r['status'] == 200) {
                    await _reloadPanel();
                    widget.onSaved();
                  }
                } else if (act == 'delete_perm') {
                  final r = await widget.api.deletePanelPermanently(_code, adminPin: pin);
                  if (r['status'] == 200 && mounted) {
                    widget.onSaved();
                    Navigator.pop(context);
                  }
                }
              },
              itemBuilder: (_) => [
                PopupMenuItem(
                  value: 'archive_toggle',
                  child: Text(_isArchived ? JadeI18n.t(_lang, 'restore_panel') : JadeI18n.t(_lang, 'archive_panel')),
                ),
                PopupMenuItem(
                  value: 'delete_perm',
                  child: Text(JadeI18n.t(_lang, 'delete_panel_perm'), style: const TextStyle(color: Colors.red)),
                ),
              ],
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _reloadPanel,
        child: ListView(
          padding: const EdgeInsets.all(12),
          children: [
            if (_loading) const LinearProgressIndicator(),
            if (trNum == null || trNum.toString().trim().isEmpty)
              Card(
                color: const Color(0xFFFFF7ED),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: const BorderSide(color: Color(0xFFF37021)),
                ),
                child: ListTile(
                  leading: const Icon(Icons.warning_amber_rounded, color: Color(0xFFF37021)),
                  title: const Text('هذه اللوحة غير مربوطة برقم محول (TR 1 - TR 6)', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                  subtitle: const Text('اضغط لتحديد المحول وتفعيل العزل الكامل للشبكة', style: TextStyle(fontSize: 12)),
                  trailing: _canManagePanels
                      ? ElevatedButton(
                          onPressed: _openEditSpecsDialog,
                          child: const Text('تحديد المحول'),
                        )
                      : null,
                ),
              ),

            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    Chip(
                      avatar: const Icon(Icons.electric_bolt, size: 16, color: Color(0xFFF37021)),
                      label: Text(trNum != null ? 'المحول: TR $trNum' : 'بدون محول'),
                    ),
                    Chip(label: Text('القسم: ${_p['department'] ?? '-'}')),
                    Chip(label: Text('الصالة: ${_p['hall'] ?? '-'} (${_p['floor'] ?? '-'})')),
                    if (_isArchived)
                      Chip(
                        backgroundColor: Colors.amber.shade100,
                        label: const Text('مؤرشفة', style: TextStyle(fontWeight: FontWeight.bold)),
                      ),
                  ],
                ),
              ),
            ),

            // ================= CARD 1: TECHNICAL SPECS & 6PT MONTHLY INSPECTION =================
            Card(
              margin: const EdgeInsets.only(top: 10),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            JadeI18n.t(_lang, 'card1_title'),
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                          ),
                        ),
                        if (_canManagePanels)
                          IconButton(
                            tooltip: JadeI18n.t(_lang, 'edit'),
                            icon: const Icon(Icons.edit_note, color: Color(0xFF0A4D9C)),
                            onPressed: _openEditSpecsDialog,
                          ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEEF4FC),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFD5E3F7)),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _techSubTab = 'tech'),
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 9),
                                decoration: BoxDecoration(
                                  color: _techSubTab == 'tech' ? const Color(0xFF0A4D9C) : Colors.transparent,
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  '⚡ البيانات الفنية',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: _techSubTab == 'tech' ? Colors.white : const Color(0xFF334155),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _techSubTab = 'monthly'),
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 9),
                                decoration: BoxDecoration(
                                  color: _techSubTab == 'monthly' ? const Color(0xFF0A4D9C) : Colors.transparent,
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  '📋 سجل الفحص الشهري (${monthlyLogs.length})',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: _techSubTab == 'monthly' ? Colors.white : const Color(0xFF334155),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    if (_techSubTab == 'tech') ...[
                      Text('• الجهد: ${_p['voltage_rating'] ?? '-'}   |   الأمبير المقنن: ${_p['rated_current_a'] ?? '-'} A'),
                      const SizedBox(height: 4),
                      Text('• القاطع الرئيسي: ${_p['main_breaker_rating'] ?? '-'}'),
                      if ((_p['cable_and_description'] ?? '').toString().isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text('• الكابل والوصف: ${_p['cable_and_description']}'),
                      ],
                    ] else ...[
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('سجل الفحص الشهري (${monthlyLogs.length})', style: const TextStyle(fontWeight: FontWeight.w800)),
                          if (_canInspect)
                            ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF0A4D9C),
                                foregroundColor: Colors.white,
                                visualDensity: VisualDensity.compact,
                              ),
                              onPressed: () => _openMonthly6PtInspectionDialog(),
                              icon: const Icon(Icons.add, size: 16),
                              label: const Text('إضافة فحص شهري'),
                            ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      if (monthlyLogs.isEmpty)
                        const Text('لا توجد فحوصات شهرية مسجلة بعد.', style: TextStyle(color: Colors.grey, fontSize: 12.5))
                      else
                        ...monthlyLogs.asMap().entries.map((entry) {
                        final idx = entry.key;
                        final m = entry.value;
                        final phMap = m['photos'] is Map ? Map<String, dynamic>.from(m['photos'] as Map) : <String, dynamic>{};
                        final boltsMap = m['bolts'] is Map ? Map<String, dynamic>.from(m['bolts'] as Map) : <String, dynamic>{};
                        final allBoltsOk = !boltsMap.values.contains(false);
                        return Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: Colors.blueGrey.shade100),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    '📅 شهر ${m['month_label'] ?? '-'}',
                                    style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF0A4D9C)),
                                  ),
                                  Row(
                                    children: [
                                      if (_canInspect)
                                        IconButton(
                                          visualDensity: VisualDensity.compact,
                                          icon: const Icon(Icons.edit, size: 18),
                                          onPressed: () => _openMonthly6PtInspectionDialog(existing: m, editIdx: idx),
                                        ),
                                      if (_isAdmin)
                                        IconButton(
                                          visualDensity: VisualDensity.compact,
                                          icon: const Icon(Icons.delete_outline, size: 18, color: Colors.red),
                                          onPressed: () async {
                                            await widget.api.deleteMonthly6PtInspection(
                                              _code,
                                              id: m['id']?.toString(),
                                              index: idx,
                                            );
                                            await _reloadPanel();
                                            widget.onSaved();
                                          },
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                              Padding(
                                padding: const EdgeInsets.only(bottom: 5),
                                child: Wrap(
                                  spacing: 10,
                                  runSpacing: 3,
                                  children: [
                                    Text(
                                      '🕒 ${(m['created_at'] ?? m['inspected_at'] ?? '-').toString()}',
                                      style: const TextStyle(fontSize: 11.5, color: Color(0xFF475569), fontWeight: FontWeight.w600),
                                    ),
                                    Text(
                                      '👤 الحساب: ${(m['recorded_by_name'] ?? m['created_by_name'] ?? m['inspector'] ?? m['recorded_by_username'] ?? '-').toString()}',
                                      style: const TextStyle(fontSize: 11.5, color: Color(0xFF0A4D9C), fontWeight: FontWeight.w700),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                '1) الحرارة: ${m['temp_c'] ?? '-'}°C  |  2) الأمبير: ${m['amp_l1'] ?? '-'}/${m['amp_l2'] ?? '-'}/${m['amp_l3'] ?? '-'} A\n'
                                '3) الفولت: ${m['v_l12'] ?? '-'}/${m['v_l13'] ?? '-'}/${m['v_l32'] ?? '-'} V  |  4) النيوترال: ${m['v_ne'] ?? '-'} V\n'
                                '5) الإيرث: ${m['earth_ohm'] ?? '-'} Ω  |  6) تربيط البسبارات: ${allBoltsOk ? "سليم ✓" : "يحتاج مراجعة ⚠️"}',
                                style: const TextStyle(fontSize: 12, height: 1.45),
                              ),
                              if ((m['notes'] ?? '').toString().isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text('ملاحظات: ${m['notes']}', style: const TextStyle(fontSize: 12, color: Colors.blueGrey)),
                                ),
                              if (phMap.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 6,
                                  children: phMap.entries.map((pe) {
                                    final mid = JadeApiService.extractMediaId(pe.value);
                                    return _mediaThumb(mid, size: 46, label: '${m['month_label']} - ${pe.key}');
                                  }).toList(),
                                ),
                              ],
                            ],
                          ),
                        );
                      }),
                    ],
                  ],
                ),
              ),
            ),

            if (!_isVisitor) ...[
            // ================= CARD 2: FEEDING PATH (WITH FINGER DRAG REORDER!) & EARTHING PIT =================
            Card(
              margin: const EdgeInsets.only(top: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            JadeI18n.t(_lang, 'card2_title'),
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                          ),
                        ),
                        if (_canManagePanels)
                          IconButton(
                            icon: const Icon(Icons.edit_note, color: Color(0xFF0A4D9C)),
                            onPressed: _openEarthingPitDialog,
                          ),
                      ],
                    ),
                    const Divider(),
                    Text('• مغذاة من لوحة: ${_p['fed_from_panel_code'] ?? 'لوحة رئيسية / محول مباشر'}'),
                    Text('• قاطع التغذية: ${_p['feeder_breaker_info'] ?? '-'}'),
                    const SizedBox(height: 10),

                    // Multi-path selector + path reorder / add path
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          for (int pi = 0; pi < feedingPaths.length; pi++) ...[
                            ChoiceChip(
                              label: Text('المسار رقم ${pi + 1}'),
                              selected: _selectedPathIdx == pi,
                              onSelected: (_) => setState(() => _selectedPathIdx = pi),
                            ),
                            const SizedBox(width: 6),
                          ],
                          if (_canManagePanels)
                            ActionChip(
                              avatar: const Icon(Icons.add, size: 16),
                              label: const Text('مسار جديد'),
                              onPressed: () async {
                                final updated = List<Map<String, dynamic>>.from(feedingPaths)
                                  ..add({
                                    'name': 'المسار رقم ${feedingPaths.length + 1}',
                                    'role': 'backup',
                                    'steps': <Map<String, dynamic>>[],
                                  });
                                final ok = await _persistFeedingPaths(updated);
                                if (ok && mounted) {
                                  setState(() => _selectedPathIdx = updated.length - 1);
                                }
                              },
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            '${JadeI18n.t(_lang, 'feeder_steps')} (اسحب بإصبعك للترتيب)',
                            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                          ),
                        ),
                        if (_canManagePanels)
                          TextButton.icon(
                            onPressed: () => _openFeederStepDialog(),
                            icon: const Icon(Icons.add_circle_outline, size: 18),
                            label: const Text('خطوة +'),
                          ),
                      ],
                    ),
                    if (feederSteps.isEmpty)
                      const Text('لم يتم تسجيل خطوات مصورة لهذا المسار بعد.', style: TextStyle(fontSize: 12, color: Colors.grey))
                    else if (_canManagePanels)
                      ReorderableListView.builder(
                        shrinkWrap: true,
                        buildDefaultDragHandles: false,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: feederSteps.length,
                        onReorder: (oldIndex, newIndex) async {
                          if (newIndex > oldIndex) newIndex -= 1;
                          if (oldIndex == newIndex) return;
                          final reordered = List<Map<String, dynamic>>.from(feederSteps);
                          final moved = reordered.removeAt(oldIndex);
                          reordered.insert(newIndex, moved);
                          final pathsCopy = List<Map<String, dynamic>>.from(feedingPaths);
                          pathsCopy[_selectedPathIdx]['steps'] = reordered;
                          await _persistFeedingPaths(pathsCopy);
                        },
                        itemBuilder: (ctx, idx) {
                          final st = feederSteps[idx];
                          final stepPhotos = _extractStepPhotoIds(st);
                          final mid = stepPhotos.isNotEmpty ? stepPhotos.first : '';
                          final title = (st['title'] ?? st['label'] ?? st['element_type'] ?? '').toString();
                          return Container(
                            key: ValueKey('fstep_${_selectedPathIdx}_${idx}_$title'),
                            margin: const EdgeInsets.only(bottom: 8),
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: Colors.blue.shade100),
                            ),
                            child: Row(
                              children: [
                                ReorderableDragStartListener(
                                  index: idx,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFEFF6FF),
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: const Icon(Icons.drag_indicator, color: Color(0xFF0A4D9C), size: 20),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                _mediaThumb(mid, size: 52, label: title),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'الخطوة ${idx + 1}: $title',
                                        style: const TextStyle(fontWeight: FontWeight.w800),
                                      ),
                                      if ((st['code'] ?? '').toString().isNotEmpty)
                                        Text('رقم: ${st['code']}', style: const TextStyle(fontSize: 12, color: Color(0xFF0A4D9C))),
                                      if ((st['description'] ?? '').toString().isNotEmpty)
                                        Text('${st['description']}', style: const TextStyle(fontSize: 12)),
                                      if (stepPhotos.length > 1) ...[
                                        const SizedBox(height: 6),
                                        Wrap(
                                          spacing: 6,
                                          runSpacing: 6,
                                          children: [
                                            for (int pi = 0; pi < stepPhotos.length; pi++)
                                              _mediaThumb(stepPhotos[pi], size: 42, label: '$title (${pi + 1})'),
                                          ],
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                                IconButton(
                                  visualDensity: VisualDensity.compact,
                                  icon: const Icon(Icons.edit, size: 18),
                                  onPressed: () => _openFeederStepDialog(existing: st, editIdx: idx),
                                ),
                                IconButton(
                                  visualDensity: VisualDensity.compact,
                                  icon: const Icon(Icons.delete_outline, size: 18, color: Colors.red),
                                  onPressed: () async {
                                    final updatedSteps = List<Map<String, dynamic>>.from(feederSteps)..removeAt(idx);
                                    final pathsCopy = List<Map<String, dynamic>>.from(feedingPaths);
                                    pathsCopy[_selectedPathIdx]['steps'] = updatedSteps;
                                    await _persistFeedingPaths(pathsCopy);
                                  },
                                ),
                              ],
                            ),
                          );
                        },
                      )
                    else
                      ...feederSteps.asMap().entries.map((entry) {
                        final idx = entry.key;
                        final st = entry.value;
                        final stepPhotos = _extractStepPhotoIds(st);
                        final mid = stepPhotos.isNotEmpty ? stepPhotos.first : '';
                        final title = (st['title'] ?? st['label'] ?? '').toString();
                        return ListTile(
                          leading: _mediaThumb(mid, size: 48, label: title),
                          title: Text('الخطوة ${idx + 1}: $title'),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if ((st['description'] ?? '').toString().isNotEmpty)
                                Text('${st['description']}'),
                              if (stepPhotos.length > 1)
                                Padding(
                                  padding: const EdgeInsets.only(top: 6),
                                  child: Wrap(
                                    spacing: 6,
                                    runSpacing: 6,
                                    children: [
                                      for (int pi = 0; pi < stepPhotos.length; pi++)
                                        _mediaThumb(stepPhotos[pi], size: 40, label: '$title (${pi + 1})'),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                        );
                      }),
                    const Divider(height: 22),
                    Text('⚡ ${JadeI18n.t(_lang, 'earthing_pit')}', style: const TextStyle(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    Text('• كود البئر: ${ep['pit_code'] ?? '-'}   |   المقاومة: ${ep['resistance_ohm'] ?? '-'} Ω'),
                    if ((ep['description'] ?? '').toString().isNotEmpty)
                      Text('• الوصف: ${ep['description']}', style: const TextStyle(fontSize: 12.5)),
                    if (epPhotos.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 10,
                        children: epPhotos
                            .map((ph) => _mediaThumb(JadeApiService.extractMediaId(ph), size: 68, label: 'بئر الأرث'))
                            .toList(),
                      ),
                    ],
                  ],
                ),
              ),
            ),

            // ================= CARD 3: PANEL CIRCUIT BREAKERS (NO ON/OFF) =================
            Card(
              margin: const EdgeInsets.only(top: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            JadeI18n.t(_lang, 'card3_title'),
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                          ),
                        ),
                        if (_canManagePanels)
                          TextButton.icon(
                            onPressed: () => _openBreakerDialog(),
                            icon: const Icon(Icons.add, size: 18),
                            label: const Text('إضافة قاطع'),
                          ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF7ED),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        JadeI18n.t(_lang, 'no_breaker'),
                        style: const TextStyle(fontSize: 11.5, color: Color(0xFFC2410C), fontWeight: FontWeight.w700),
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (breakers.isEmpty)
                      const Text('لا توجد قواطع فرعية مسجلة.', style: TextStyle(fontSize: 12.5, color: Colors.grey))
                    else
                      ...breakers.asMap().entries.map((entry) {
                        final idx = entry.key;
                        final br = entry.value;
                        return ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: CircleAvatar(
                            radius: 16,
                            backgroundColor: const Color(0xFFEFF6FF),
                            child: Text(
                              (br['code'] ?? 'Q${idx + 1}').toString(),
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF0A4D9C)),
                            ),
                          ),
                          title: Text('${br['label'] ?? '-'} (${br['rating'] ?? '-'})', style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: (br['target'] ?? '').toString().isNotEmpty ? Text('يغذي: ${br['target']}') : null,
                          trailing: _canManagePanels
                              ? Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    IconButton(
                                      icon: const Icon(Icons.edit, size: 18),
                                      onPressed: () => _openBreakerDialog(existing: br, editIdx: idx),
                                    ),
                                    IconButton(
                                      icon: const Icon(Icons.delete_outline, size: 18, color: Colors.red),
                                      onPressed: () async {
                                        final updated = List<Map<String, dynamic>>.from(breakers)..removeAt(idx);
                                        await _patchPanel({'outgoing_breakers': updated});
                                      },
                                    ),
                                  ],
                                )
                              : null,
                        );
                      }),
                  ],
                ),
              ),
            ),

            // ================= CARD 4: MAINTENANCE, PHOTOS & FAULT REPORTS =================
            Card(
              margin: const EdgeInsets.only(top: 12, bottom: 20),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      JadeI18n.t(_lang, 'card4_title'),
                      style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF0A4D9C)),
                    ),
                    const Divider(),
                    const Text('صور اللوحة من الخارج والداخل:', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                    const SizedBox(height: 8),
                    for (final slotDef in [
                      ('exterior', 'صور اللوحة من الخارج'),
                      ('interior', 'صور اللوحة من الداخل'),
                    ]) ...[
                      Builder(
                        builder: (ctx) {
                          final listKey = '${slotDef.$1}_photos';
                          final List<Map<String, dynamic>> items = [];
                          if (sp[listKey] is List && (sp[listKey] as List).isNotEmpty) {
                            for (final raw in (sp[listKey] as List)) {
                              if (raw is Map) {
                                final mid = JadeApiService.extractMediaId(raw);
                                if (mid.isNotEmpty) {
                                  items.add({
                                    'media_id': mid,
                                    'note': (raw['note'] ?? raw['description'] ?? '').toString(),
                                  });
                                }
                              }
                            }
                          } else {
                            final legMid = JadeApiService.extractMediaId(sp[slotDef.$1]);
                            if (legMid.isNotEmpty) {
                              final legNote = sp[slotDef.$1] is Map
                                  ? ((sp[slotDef.$1]['note'] ?? sp[slotDef.$1]['description']) ?? '').toString()
                                  : '';
                              items.add({'media_id': legMid, 'note': legNote});
                            }
                          }
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFE),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFDCE7F7)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text('${slotDef.$2} (${items.length})', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                                    if (_canUploadPhoto)
                                      TextButton.icon(
                                        onPressed: () async {
                                          final noteCtrl = TextEditingController();
                                          final up = await _pickAndUploadPhoto(category: 'panel_photo', caption: '${slotDef.$2} $_code');
                                          if (up == null || !mounted) return;
                                          final confirmed = await showDialog<bool>(
                                            context: context,
                                            builder: (dCtx) => AlertDialog(
                                              title: Text('ملاحظة تحت الصورة (${slotDef.$2})'),
                                              content: TextField(
                                                controller: noteCtrl,
                                                decoration: const InputDecoration(
                                                  labelText: 'ملاحظة تحت الصورة (اختياري)',
                                                  hintText: 'اكتب ملاحظة توضيحية للصورة...',
                                                ),
                                              ),
                                              actions: [
                                                ElevatedButton(
                                                  onPressed: () => Navigator.pop(dCtx, true),
                                                  child: const Text('حفظ الصورة'),
                                                ),
                                              ],
                                            ),
                                          );
                                          if (confirmed != true) return;
                                          final res = await widget.api.addPanelCardRecord(
                                            _code,
                                            'panel_photos',
                                            {
                                              'op_sub': 'append_slot',
                                              'slot': slotDef.$1,
                                              'media_id': up,
                                              'note': noteCtrl.text.trim(),
                                              'description': noteCtrl.text.trim(),
                                            },
                                          );
                                          if (res['status'] == 200 || res['status'] == 201) {
                                            await _reloadPanel();
                                            widget.onSaved();
                                          }
                                        },
                                        icon: const Icon(Icons.add_a_photo_outlined, size: 16),
                                        label: const Text('+ إضافة صورة', style: TextStyle(fontSize: 12)),
                                      ),
                                  ],
                                ),
                                if (items.isEmpty)
                                  const Padding(
                                    padding: EdgeInsets.symmetric(vertical: 6),
                                    child: Text('لا توجد صور مضافة بعد.', style: TextStyle(fontSize: 11.5, color: Colors.blueGrey)),
                                  ),
                                for (int i = 0; i < items.length; i++)
                                  Container(
                                    margin: const EdgeInsets.only(top: 8),
                                    padding: const EdgeInsets.all(8),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(10),
                                      border: Border.all(color: const Color(0xFFE2ECF9)),
                                    ),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.stretch,
                                      children: [
                                        Row(
                                          children: [
                                            _mediaThumb(items[i]['media_id'] as String, size: 78, label: '${slotDef.$2} #${i + 1}'),
                                            const SizedBox(width: 10),
                                            Expanded(
                                              child: Text(
                                                (items[i]['note'] as String).isNotEmpty
                                                    ? 'ملاحظة: ${items[i]['note']}'
                                                    : 'صورة #${i + 1}',
                                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          );
                        },
                      ),
                    ],
                    const Divider(height: 22),
                    if (_canMaintain || _canReportFault || _canAddNote)
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          if (_canMaintain)
                            ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0A4D9C), foregroundColor: Colors.white),
                              onPressed: () => _openAddMaintenanceOrFaultDialog(isFault: false),
                              icon: const Icon(Icons.build_circle_outlined, size: 18),
                              label: Text(JadeI18n.t(_lang, 'add_maint')),
                            ),
                          if (_canReportFault)
                            ElevatedButton.icon(
                              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFF37021), foregroundColor: Colors.white),
                              onPressed: () => _openAddMaintenanceOrFaultDialog(isFault: true),
                              icon: const Icon(Icons.report_problem_outlined, size: 18),
                              label: Text(JadeI18n.t(_lang, 'add_fault')),
                            ),
                          if (_canAddNote)
                            OutlinedButton.icon(
                              onPressed: () => _openAddMaintenanceOrFaultDialog(isFault: false, isNote: true),
                              icon: const Icon(Icons.note_add_outlined, size: 18),
                              label: Text(JadeI18n.t(_lang, 'add_note')),
                            ),
                        ],
                      ),
                    const SizedBox(height: 12),
                    Text('بلاغات الأعطال (${panelFaults.length}):', style: const TextStyle(fontWeight: FontWeight.w800)),
                    if (panelFaults.isEmpty)
                      const Text('لا توجد بلاغات أعطال مسجلة.', style: TextStyle(fontSize: 12, color: Colors.grey))
                    else
                      ...panelFaults.map((f) {
                        final resolved = f['resolution_status'] == 'resolved';
                        return ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(
                            resolved ? Icons.check_circle : Icons.error_outline,
                            color: resolved ? Colors.green : Colors.red,
                          ),
                          title: Text('${f['title'] ?? 'عطل'} (${f['severity'] ?? ''})'),
                          subtitle: Text('الحالة: ${f['resolution_status'] ?? 'open'}'),
                          trailing: (_isAdmin && !resolved)
                              ? TextButton(
                                  onPressed: () async {
                                    await widget.api.resolveFault(f['id'].toString(), note: 'تم الحل');
                                    await _reloadPanel();
                                    widget.onSaved();
                                  },
                                  child: const Text('حل العطل'),
                                )
                              : null,
                        );
                      }),
                    const SizedBox(height: 8),
                    Text('سجلات الصيانة الوقائية (${panelMaint.length}):', style: const TextStyle(fontWeight: FontWeight.w800)),
                    if (panelMaint.isEmpty)
                      const Text('لا توجد سجلات صيانة وقائية.', style: TextStyle(fontSize: 12, color: Colors.grey))
                    else
                      ...panelMaint.map((m) => ListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            leading: const Icon(Icons.engineering, color: Color(0xFF0A4D9C)),
                            title: Text('صيانة ${m['schedule_type'] ?? 'دورية'} — ${m['overall_level'] ?? ''}'),
                            subtitle: Text('الحالة: ${m['approval_status'] ?? ''} | ${(m['created_at'] ?? '').toString().split('T').first}'),
                          )),
                  ],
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
