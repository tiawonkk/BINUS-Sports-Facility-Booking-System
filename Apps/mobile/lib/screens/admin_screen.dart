import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';

class AdminScreen extends StatefulWidget {
  final ApiClient api;
  final UserModel user;

  const AdminScreen({
    super.key,
    required this.api,
    required this.user,
  });

  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  String _reportType = 'daily';
  bool _loading = true;
  bool _togglingAll = false;
  String? _error;
  List<FacilityScheduleSummary> _facilities = [];
  ReportModel? _report;

  @override
  void initState() {
    super.initState();
    _load();
  }

  String _todayStr() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  String _monthStr() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}';
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final period = _reportType == 'daily' ? _todayStr() : _monthStr();
      final results = await Future.wait([
        widget.api.listFacilities(_todayStr()),
        widget.api.generateReport(type: _reportType, period: period),
      ]);
      if (!mounted) return;
      setState(() {
        _facilities = results[0] as List<FacilityScheduleSummary>;
        _report = results[1] as ReportModel;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  /// Toggle Mode Maintenance for the entire Lapangan Serbaguna (or individual sport mode)
  Future<void> _toggleArenaMaintenance(bool enableMaintenance) async {
    if (!widget.user.isAdmin || _togglingAll) return;
    setState(() => _togglingAll = true);
    final nextStatus = enableMaintenance ? 'maintenance' : 'active';
    try {
      for (final item in _facilities) {
        await widget.api.updateFacility(
          facilityId: item.facility.id,
          status: nextStatus,
          maintenanceNote: enableMaintenance
              ? 'Mode Maintenance diaktifkan oleh Admin GOR'
              : null,
        );
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            enableMaintenance
                ? 'Mode Maintenance diaktifkan untuk Lapangan Serbaguna'
                : 'Lapangan Serbaguna kembali Aktif',
          ),
          behavior: SnackBarBehavior.floating,
        ),
      );
      await _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: AppColors.maintFg,
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      if (mounted) setState(() => _togglingAll = false);
    }
  }

  /// Compute 13-hour occupancy profile (06:00 to 18:00) across the multipurpose hall
  List<int> _hourlyCounts() {
    final counts = List<int>.filled(13, 0);
    for (final fac in _facilities) {
      for (final slot in fac.slots) {
        final idx = slot.slotHour - 6;
        if (idx >= 0 && idx < 13) {
          if (slot.status == 'booked' || slot.status == 'my_booking') {
            counts[idx] += 1;
          }
        }
      }
    }
    return counts;
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
    final cobaltFill = isDark ? const Color(0xFF2563EB) : AppColors.accent;
    final secondary = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;

    final isManagerOnly = widget.user.isFacilityManager;
    final anyMaint =
        _facilities.isNotEmpty && _facilities.every((f) => !f.facility.isActive);
    final hourly = _hourlyCounts();
    final maxHourCount =
        hourly.fold<int>(1, (prev, el) => el > prev ? el : prev);

    return RefreshIndicator(
      color: cobalt,
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 108),
        children: [
          // Header + Harian / Bulanan Segmented Toggle (Zero middle dots)
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isManagerOnly ? 'PENGELOLA FASILITAS' : 'ADMIN GOR',
                      style: AppTypography.mono(
                        size: 10.5,
                        weight: FontWeight.w700,
                        color: cobalt,
                      ),
                    ),
                    const SizedBox(height: 3),
                    RichText(
                      text: TextSpan(
                        style: AppTypography.heading(size: 25, color: onSurf),
                        children: [
                          const TextSpan(text: 'Okupansi '),
                          TextSpan(
                            text: 'Arena',
                            style: AppTypography.serifAccent(
                              size: 28,
                              color: cobalt,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const ThemeToggleButton(),
              const SizedBox(width: 8),
              GlassCard(
                padding: const EdgeInsets.all(3),
                borderRadius: 999,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final entry in [
                      ('daily', 'Harian'),
                      ('monthly', 'Bulanan'),
                    ])
                      InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () {
                          if (_reportType != entry.$1) {
                            setState(() => _reportType = entry.$1);
                            _load();
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: _reportType == entry.$1
                                ? (isDark
                                    ? const Color(0xFFF8FAFC)
                                    : AppColors.inkPrimary)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            entry.$2,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: _reportType == entry.$1
                                  ? (isDark
                                      ? AppColors.inkPrimary
                                      : Colors.white)
                                  : secondary,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          if (_loading) ...[
            GlassCard(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 120,
                    height: 16,
                    decoration: BoxDecoration(
                      color:
                          isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    width: 90,
                    height: 34,
                    decoration: BoxDecoration(
                      color:
                          isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Container(
                    height: 54,
                    decoration: BoxDecoration(
                      color:
                          isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ],
              ),
            ),
          ] else if (_error != null) ...[
            GlassCard(
              child: Column(
                children: [
                  Text(_error!, textAlign: TextAlign.center),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: _load,
                    child: const Text('Coba Lagi'),
                  ),
                ],
              ),
            ),
          ] else ...[
            // 13-Bar Hourly Occupancy Sparkline Glass Card (06:00 to 19:00)
            GlassCard(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        _reportType == 'daily'
                            ? 'Okupansi Hari Ini'
                            : 'Okupansi Bulanan',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: secondary,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: isDark
                              ? const Color(0x661E3A8A)
                              : AppColors.accentSoft,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: isDark
                                ? const Color(0x663B82F6)
                                : AppColors.accentBorder,
                          ),
                        ),
                        child: Text(
                          '${_report?.totalBookings ?? 0} sesi',
                          style: AppTypography.mono(
                            size: 10.5,
                            weight: FontWeight.w700,
                            color: cobalt,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${_report?.overallUtilizationPct ?? 0}%',
                    style: AppTypography.mono(
                      size: 32,
                      weight: FontWeight.w800,
                      color: onSurf,
                    ),
                  ),
                  const SizedBox(height: 14),

                  // 13 Hourly Bars (06:00 .. 18:00)
                  SizedBox(
                    height: 56,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: List.generate(13, (i) {
                        final count = hourly[i];
                        // Subtle baseline profile when 0 bookings today so chart remains structured
                        final ratio = count > 0
                            ? (0.35 + 0.65 * (count / maxHourCount))
                            : 0.22;
                        return Expanded(
                          child: Padding(
                            padding:
                                EdgeInsets.only(right: i < 12 ? 5 : 0),
                            child: Container(
                              height: 56 * ratio,
                              decoration: BoxDecoration(
                                color: count > 0
                                    ? cobaltFill
                                    : (isDark
                                        ? AppColors.darkSubtle
                                        : AppColors.surface2),
                                borderRadius: BorderRadius.circular(4),
                              ),
                            ),
                          ),
                        );
                      }),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '06:00',
                        style: AppTypography.mono(
                          size: 9.5,
                          color: AppColors.inkMuted,
                        ),
                      ),
                      Text(
                        '12:00',
                        style: AppTypography.mono(
                          size: 9.5,
                          color: AppColors.inkMuted,
                        ),
                      ),
                      Text(
                        '19:00',
                        style: AppTypography.mono(
                          size: 9.5,
                          color: AppColors.inkMuted,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Operational Control Card with Explicit Interactive Mode Maintenance Switch
            Text(
              'Kontrol Operasional',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: secondary,
              ),
            ),
            const SizedBox(height: 8),
            GlassCard(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Lapangan Serbaguna',
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                          color: onSurf,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: anyMaint
                              ? (isDark
                                  ? const Color(0x667F1D1D)
                                  : AppColors.maintBg)
                              : (isDark
                                  ? const Color(0x661E3A8A)
                                  : AppColors.accentSoft),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          anyMaint ? 'Maintenance' : 'Aktif',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            color: anyMaint
                                ? (isDark
                                    ? const Color(0xFFF87171)
                                    : AppColors.maintFg)
                                : cobalt,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Divider(
                    height: 1,
                    color: isDark
                        ? AppColors.darkBorder
                        : AppColors.borderSubtle,
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Mode Maintenance',
                              style: TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                                color: onSurf,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              isManagerOnly
                                  ? 'Mode baca saja untuk Pengelola Fasilitas'
                                  : 'Kunci sementara seluruh slot baru',
                              style: const TextStyle(
                                fontSize: 11.5,
                                color: AppColors.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Switch.adaptive(
                        value: anyMaint,
                        activeTrackColor: cobaltFill,
                        onChanged: isManagerOnly || _togglingAll
                            ? null
                            : _toggleArenaMaintenance,
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Sport Distribution Breakdown GlassCard
            if (_report != null && _report!.byFacility.isNotEmpty) ...[
              Text(
                'Distribusi Cabang Olahraga',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: secondary,
                ),
              ),
              const SizedBox(height: 8),
              GlassCard(
                padding: const EdgeInsets.all(18),
                child: Column(
                  children: _report!.byFacility.asMap().entries.map((entry) {
                    final idx = entry.key;
                    final row = entry.value;
                    final pct = (row.utilizationPct / 100.0).clamp(0.0, 1.0);
                    final barCol = idx == 0
                        ? cobaltFill
                        : idx == 1
                            ? onSurf
                            : const Color(0xFF94A3B8);
                    return Padding(
                      padding: EdgeInsets.only(
                        bottom: idx < _report!.byFacility.length - 1 ? 14 : 0,
                      ),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                row.facilityName.replaceFirst('Lapangan ', ''),
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w600,
                                  color: onSurf,
                                ),
                              ),
                              Text(
                                '${row.activeOrCompleted} sesi (${row.utilizationPct}%)',
                                style: AppTypography.mono(
                                  size: 11.5,
                                  weight: FontWeight.w700,
                                  color: idx == 0 ? cobalt : secondary,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(99),
                            child: LinearProgressIndicator(
                              value: pct,
                              minHeight: 7,
                              backgroundColor: isDark
                                  ? AppColors.darkSubtle
                                  : AppColors.surface2,
                              color: barCol,
                            ),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ],
        ],
      ),
    );
  }
}
