import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import 'availability_screen.dart';

class CalendarScreen extends StatefulWidget {
  final ApiClient api;
  final UserModel user;

  const CalendarScreen({
    super.key,
    required this.api,
    required this.user,
  });

  @override
  State<CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends State<CalendarScreen> {
  late DateTime _focusedMonth;
  late DateTime _selectedDate;
  bool _loadingDay = true;
  String? _error;
  Map<String, CalendarDaySummary> _monthMap = {};
  List<FacilityScheduleSummary> _facilities = [];

  static const _monthsId = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  static const _weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _selectedDate = DateTime(now.year, now.month, now.day);
    _focusedMonth = DateTime(now.year, now.month, 1);
    _loadAll();
  }

  String _fmtDate(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  String _fmtMonth(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}';

  Future<void> _loadAll() async {
    setState(() {
      _loadingDay = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.api.getCalendarMonth(_fmtMonth(_focusedMonth)),
        widget.api.listFacilities(_fmtDate(_selectedDate)),
      ]);
      if (!mounted) return;
      final cal = results[0] as CalendarMonthResponse;
      final facs = results[1] as List<FacilityScheduleSummary>;
      setState(() {
        _monthMap = {for (final d in cal.days) d.date: d};
        _facilities = facs;
        _loadingDay = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loadingDay = false;
      });
    }
  }

  Future<void> _selectDay(DateTime day) async {
    final monthChanged =
        day.year != _focusedMonth.year || day.month != _focusedMonth.month;
    setState(() {
      _selectedDate = day;
      if (monthChanged) {
        _focusedMonth = DateTime(day.year, day.month, 1);
      }
      _loadingDay = true;
      _error = null;
    });

    try {
      if (monthChanged) {
        await _loadAll();
      } else {
        final facs = await widget.api.listFacilities(_fmtDate(_selectedDate));
        if (!mounted) return;
        setState(() {
          _facilities = facs;
          _loadingDay = false;
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loadingDay = false;
      });
    }
  }

  void _changeMonth(int delta) {
    setState(() {
      _focusedMonth =
          DateTime(_focusedMonth.year, _focusedMonth.month + delta, 1);
    });
    _loadAll();
  }

  IconData _sportIcon(String sport) {
    switch (sport) {
      case 'basketball':
        return Icons.sports_basketball_outlined;
      case 'futsal':
        return Icons.sports_soccer_outlined;
      case 'volleyball':
        return Icons.sports_volleyball_outlined;
      case 'badminton':
        return Icons.sports_tennis_outlined;
      default:
        return Icons.stadium_outlined;
    }
  }

  Future<void> _openFacility(SportsFacility facility) async {
    final changed = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => AvailabilityScreen(
          api: widget.api,
          user: widget.user,
          initialFacilityId: facility.id,
          allFacilities: _facilities.map((e) => e.facility).toList(),
          selectedDate: _fmtDate(_selectedDate),
        ),
      ),
    );
    if (changed == true) {
      _loadAll();
    }
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final firstWeekday = _focusedMonth.weekday; // 1=Mon..7=Sun
    final daysInMonth =
        DateTime(_focusedMonth.year, _focusedMonth.month + 1, 0).day;
    final leadingBlanks = firstWeekday - 1;
    final totalCells = leadingBlanks + daysInMonth;

    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;

    return RefreshIndicator(
      color: cobalt,
      onRefresh: _loadAll,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 108),
        children: [
          // Header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              RichText(
                text: TextSpan(
                  style: AppTypography.heading(size: 25, color: onSurf),
                  children: [
                    const TextSpan(text: 'Kalender '),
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
              OutlinedButton(
                onPressed: () => _selectDay(today),
                child: const Text('Hari Ini'),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Apple Modern Monthly Calendar Card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  // Month Navigation
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      IconButton(
                        tooltip: 'Bulan sebelumnya',
                        onPressed: () => _changeMonth(-1),
                        icon: const Icon(
                          Icons.chevron_left_rounded,
                          color: AppColors.inkPrimary,
                        ),
                      ),
                      Text(
                        '${_monthsId[_focusedMonth.month - 1]} ${_focusedMonth.year}',
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.2,
                        ),
                      ),
                      IconButton(
                        tooltip: 'Bulan berikutnya',
                        onPressed: () => _changeMonth(1),
                        icon: const Icon(
                          Icons.chevron_right_rounded,
                          color: AppColors.inkPrimary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),

                  // Weekday Headers
                  Row(
                    children: _weekdays
                        .map(
                          (w) => Expanded(
                            child: Center(
                              child: Text(
                                w,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.inkMuted,
                                ),
                              ),
                            ),
                          ),
                        )
                        .toList(),
                  ),
                  const SizedBox(height: 8),

                  // Calendar Days Grid
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 7,
                      mainAxisSpacing: 4,
                      crossAxisSpacing: 4,
                      mainAxisExtent: 46,
                    ),
                    itemCount: totalCells,
                    itemBuilder: (_, index) {
                      if (index < leadingBlanks) return const SizedBox.shrink();
                      final dayNum = index - leadingBlanks + 1;
                      final date = DateTime(
                        _focusedMonth.year,
                        _focusedMonth.month,
                        dayNum,
                      );
                      final key = _fmtDate(date);
                      final isSelected = key == _fmtDate(_selectedDate);
                      final isToday = key == _fmtDate(today);
                      final isPast = date.isBefore(today);
                      final summary = _monthMap[key];
                      final hasMine = (summary?.myBookings ?? 0) > 0;
                      final hasAny = (summary?.totalBooked ?? 0) > 0;

                      return InkWell(
                        borderRadius: BorderRadius.circular(10),
                        onTap: () => _selectDay(date),
                        child: Container(
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppColors.accent
                                : isToday
                                    ? AppColors.accentSoft
                                    : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                            border: isToday && !isSelected
                                ? Border.all(color: AppColors.accentBorder)
                                : null,
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                '$dayNum',
                                style: AppTypography.mono(
                                  size: 13,
                                  weight: isSelected || isToday
                                      ? FontWeight.w700
                                      : FontWeight.w500,
                                  color: isSelected
                                      ? Colors.white
                                      : isPast
                                          ? AppColors.borderMuted
                                          : isToday
                                              ? AppColors.accent
                                              : AppColors.inkPrimary,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  if (hasMine)
                                    Container(
                                      width: 5,
                                      height: 5,
                                      margin: const EdgeInsets.symmetric(
                                          horizontal: 1),
                                      decoration: BoxDecoration(
                                        color: isSelected
                                            ? Colors.white
                                            : AppColors.accent,
                                        shape: BoxShape.circle,
                                      ),
                                    ),
                                  if (hasAny && !hasMine)
                                    Container(
                                      width: 5,
                                      height: 5,
                                      margin: const EdgeInsets.symmetric(
                                          horizontal: 1),
                                      decoration: BoxDecoration(
                                        color: isSelected
                                            ? Colors.white.withValues(alpha: 0.7)
                                            : const Color(0xFF34C759),
                                        shape: BoxShape.circle,
                                      ),
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 10),
                    child: Divider(),
                  ),

                  // Legend
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _dotLegend(AppColors.accent, 'Pesanan Anda'),
                      const SizedBox(width: 14),
                      _dotLegend(const Color(0xFF34C759), 'Ada Reservasi'),
                      const SizedBox(width: 14),
                      _dotLegend(AppColors.accentSoft, 'Hari Ini',
                          border: AppColors.accentBorder),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Selected Date Schedule List
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'JADWAL · ${_fmtDate(_selectedDate)}',
                style: AppTypography.mono(
                  size: 11.5,
                  weight: FontWeight.w700,
                  color: AppColors.inkMuted,
                ),
              ),
              Text(
                'Ketuk lapangan untuk booking',
                style: const TextStyle(fontSize: 11.5, color: AppColors.inkMuted),
              ),
            ],
          ),
          const SizedBox(height: 10),

          if (_loadingDay)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_error != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    Text(_error!, textAlign: TextAlign.center),
                    const SizedBox(height: 8),
                    FilledButton(
                      onPressed: _loadAll,
                      child: const Text('Muat Ulang'),
                    ),
                  ],
                ),
              ),
            )
          else
            ..._facilities.map((item) {
              final f = item.facility;
              final isMaint = !f.isActive;
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(AppSpacing.radiusCard),
                  onTap: () => _openFacility(f),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          Container(
                            width: 42,
                            height: 42,
                            decoration: BoxDecoration(
                              color: isMaint
                                  ? AppColors.maintBg
                                  : AppColors.accentSoft,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(
                              _sportIcon(f.sportType),
                              color: isMaint
                                  ? AppColors.maintFg
                                  : AppColors.accent,
                              size: 22,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  f.name,
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  f.location,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.inkMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 5,
                            ),
                            decoration: BoxDecoration(
                              color: isMaint
                                  ? AppColors.maintBg
                                  : AppColors.availBg,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              isMaint
                                  ? 'Maintenance'
                                  : '${item.availableCount}/${item.totalSlots} slot',
                              style: AppTypography.mono(
                                size: 11,
                                weight: FontWeight.w700,
                                color: isMaint
                                    ? AppColors.maintFg
                                    : AppColors.availFg,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _dotLegend(Color color, String label, {Color? border}) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
            border: border != null ? Border.all(color: border) : null,
          ),
        ),
        const SizedBox(width: 5),
        Text(
          label,
          style: const TextStyle(fontSize: 11, color: AppColors.inkSecondary),
        ),
      ],
    );
  }
}
