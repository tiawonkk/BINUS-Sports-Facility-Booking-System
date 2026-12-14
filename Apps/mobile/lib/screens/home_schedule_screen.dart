import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import 'availability_screen.dart';
import 'receipt_screen.dart';

class HomeScheduleScreen extends StatefulWidget {
  final ApiClient api;
  final UserModel user;
  final VoidCallback onOpenProfile;
  final VoidCallback onOpenCalendar;
  final VoidCallback onOpenBookings;

  const HomeScheduleScreen({
    super.key,
    required this.api,
    required this.user,
    required this.onOpenProfile,
    required this.onOpenCalendar,
    required this.onOpenBookings,
  });

  @override
  State<HomeScheduleScreen> createState() => _HomeScheduleScreenState();
}

class _HomeScheduleScreenState extends State<HomeScheduleScreen> {
  late final List<DateTime> _dates;
  late String _selectedDate;
  int _selectedFacilityIdx = 0;
  bool _loading = true;
  String? _error;
  List<FacilityScheduleSummary> _facilities = [];
  BookingModel? _nextBooking;

  static const _dayShort = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _dates = List.generate(
      6,
      (i) => DateTime(now.year, now.month, now.day + i),
    );
    _selectedDate = _fmtDate(_dates.first);
    _load();
  }

  String _fmtDate(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  String get _firstName {
    final parts = widget.user.fullName.trim().split(RegExp(r'\s+'));
    return parts.isNotEmpty ? parts.first : widget.user.fullName;
  }

  String _sportLabel(SportsFacility f) {
    switch (f.sportType.toLowerCase()) {
      case 'basketball':
        return 'Basket';
      case 'futsal':
        return 'Futsal';
      case 'volleyball':
        return 'Voli';
      case 'badminton':
        return 'Bulu Tangkis';
      default:
        return f.name;
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.api.listFacilities(_selectedDate),
        widget.api.listBookings(),
      ]);
      if (!mounted) return;
      final facs = results[0] as List<FacilityScheduleSummary>;
      final bookings = results[1] as List<BookingModel>;
      final activeList = bookings.where((b) => b.status == 'active').toList();
      setState(() {
        _facilities = facs;
        if (_selectedFacilityIdx >= facs.length) _selectedFacilityIdx = 0;
        _nextBooking = activeList.isNotEmpty ? activeList.first : null;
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

  Future<void> _openFacility(SportsFacility facility) async {
    final changed = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => AvailabilityScreen(
          api: widget.api,
          user: widget.user,
          initialFacilityId: facility.id,
          allFacilities: _facilities.map((e) => e.facility).toList(),
          selectedDate: _selectedDate,
        ),
      ),
    );
    if (changed == true) _load();
  }

  List<SlotInfo> _futureAvailableSlots(FacilityScheduleSummary summary) {
    final now = DateTime.now();
    final isToday = _selectedDate == _fmtDate(now);
    return summary.slots.where((s) {
      if (s.status != 'available') return false;
      if (isToday && s.slotHour <= now.hour) return false;
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
    final secondary = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;

    final activeSummary = _facilities.isNotEmpty
        ? _facilities[_selectedFacilityIdx]
        : null;
    final futureSlots = activeSummary != null
        ? _futureAvailableSlots(activeSummary)
        : <SlotInfo>[];

    return RefreshIndicator(
      color: cobalt,
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 108),
        children: [
          // Header — Zero middle dots, Sweet Sans + Serif Italic greeting
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 3,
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
                            widget.user.roleLabel,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: cobalt,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          widget.user.identifier,
                          style: AppTypography.mono(
                            size: 11,
                            color: AppColors.inkMuted,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5),
                    RichText(
                      text: TextSpan(
                        style: AppTypography.heading(size: 25, color: onSurf),
                        children: [
                          const TextSpan(text: 'Halo, '),
                          TextSpan(
                            text: _firstName,
                            style: AppTypography.serifAccent(
                              size: 27,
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
              InkWell(
                borderRadius: BorderRadius.circular(999),
                onTap: widget.onOpenProfile,
                child: GlassCard(
                  padding: EdgeInsets.zero,
                  borderRadius: 999,
                  child: SizedBox(
                    width: 40,
                    height: 40,
                    child: Center(
                      child: Text(
                        widget.user.initials,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: onSurf,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // 6-Day Date Strip
          SizedBox(
            height: 58,
            child: Row(
              children: List.generate(_dates.length, (idx) {
                final d = _dates[idx];
                final key = _fmtDate(d);
                final selected = key == _selectedDate;
                final selBg =
                    isDark ? const Color(0xFFF8FAFC) : AppColors.inkPrimary;
                final selFg = isDark ? AppColors.inkPrimary : Colors.white;
                return Expanded(
                  child: Padding(
                    padding:
                        EdgeInsets.only(right: idx < _dates.length - 1 ? 8 : 0),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () {
                        setState(() => _selectedDate = key);
                        _load();
                      },
                      child: Container(
                        decoration: BoxDecoration(
                          color: selected
                              ? selBg
                              : (isDark
                                  ? AppColors.darkGlass
                                  : Colors.white.withValues(alpha: 0.78)),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            color: selected
                                ? selBg
                                : (isDark
                                    ? AppColors.darkBorder
                                    : AppColors.borderSubtle),
                          ),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              _dayShort[d.weekday - 1],
                              style: const TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                                color: AppColors.inkMuted,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              d.day.toString().padLeft(2, '0'),
                              style: AppTypography.mono(
                                size: 14.5,
                                weight: FontWeight.w700,
                                color: selected ? selFg : onSurf,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }),
            ),
          ),
          const SizedBox(height: 14),

          if (_loading) ...[
            GlassCard(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 96,
                    height: 22,
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(99),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    width: 210,
                    height: 24,
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    width: 140,
                    height: 18,
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    height: 44,
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.darkSubtle : AppColors.borderSubtle,
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ],
              ),
            ),
          ] else if (_error != null) ...[
            GlassCard(
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Gagal memuat jadwal',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: AppColors.maintFg,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          _error!,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 11.5, color: secondary),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton(
                    onPressed: _load,
                    child: const Text('Coba Lagi'),
                  ),
                ],
              ),
            ),
          ] else if (activeSummary != null) ...[
            // Sport Mode Selector Pills
            SizedBox(
              height: 34,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _facilities.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final f = _facilities[idx].facility;
                  final active = idx == _selectedFacilityIdx;
                  final activeCol =
                      isDark ? const Color(0xFF2563EB) : AppColors.accent;
                  return InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: () => setState(() => _selectedFacilityIdx = idx),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: active
                            ? activeCol
                            : (isDark
                                ? AppColors.darkGlass
                                : Colors.white.withValues(alpha: 0.78)),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: active
                              ? activeCol
                              : (isDark
                                  ? AppColors.darkBorder
                                  : AppColors.borderSubtle),
                        ),
                      ),
                      child: Text(
                        _sportLabel(f),
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: active ? Colors.white : secondary,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),

            // Frosted Glass Hero Card (Zero top blue stripe! Sweet Sans + Serif title!)
            GlassCard(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
              borderRadius: AppSpacing.radiusHero,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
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
                          'Mode ${_sportLabel(activeSummary.facility)}',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: cobalt,
                          ),
                        ),
                      ),
                      Text(
                        '06:00–19:00',
                        style: AppTypography.mono(
                          size: 11,
                          color: AppColors.inkMuted,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  RichText(
                    text: TextSpan(
                      style: AppTypography.heading(size: 22, color: onSurf),
                      children: [
                        const TextSpan(text: 'Lapangan '),
                        TextSpan(
                          text: 'Serbaguna',
                          style: AppTypography.serifAccent(
                            size: 24,
                            color: onSurf,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        '${activeSummary.availableCount}',
                        style: AppTypography.mono(
                          size: 28,
                          weight: FontWeight.w800,
                          color: onSurf,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        activeSummary.facility.isActive
                            ? 'slot tersedia hari ini'
                            : 'mode maintenance aktif',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                          color: secondary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(99),
                    child: LinearProgressIndicator(
                      minHeight: 6,
                      value: activeSummary.totalSlots > 0
                          ? activeSummary.availableCount /
                              activeSummary.totalSlots
                          : 0,
                      backgroundColor:
                          isDark ? AppColors.darkSubtle : AppColors.surface2,
                      valueColor: AlwaysStoppedAnimation<Color>(
                        isDark ? const Color(0xFF2563EB) : AppColors.accent,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: () => _openFacility(activeSummary.facility),
                      child: const Text('Pilih Jam Bermain  →'),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Active Booking Glass Card (Zero middle dots!)
            if (_nextBooking != null) ...[
              Text(
                'Jadwal kamu hari ini',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: secondary,
                ),
              ),
              const SizedBox(height: 8),
              InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () async {
                  final changed = await Navigator.of(context).push<bool>(
                    MaterialPageRoute(
                      builder: (_) => ReceiptScreen(
                        api: widget.api,
                        booking: _nextBooking!,
                      ),
                    ),
                  );
                  if (changed == true) _load();
                },
                child: GlassCard(
                  padding: const EdgeInsets.all(15),
                  borderRadius: 20,
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isDark
                                        ? const Color(0x661E3A8A)
                                        : AppColors.accentSoft,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    _nextBooking!.facilityName,
                                    style: TextStyle(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w700,
                                      color: cobalt,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  '${_nextBooking!.timeSlot} WIB',
                                  style: AppTypography.mono(
                                    size: 12.5,
                                    weight: FontWeight.w700,
                                    color: onSurf,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              _nextBooking!.bookingCode,
                              style: AppTypography.mono(
                                size: 11,
                                color: AppColors.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        width: 34,
                        height: 34,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: isDark
                              ? AppColors.darkSubtle
                              : AppColors.surface2,
                          borderRadius: BorderRadius.circular(11),
                        ),
                        child: Icon(
                          Icons.north_east_rounded,
                          size: 16,
                          color: onSurf,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 18),
            ],

            // Future Available Slots ONLY
            if (futureSlots.isNotEmpty) ...[
              Text(
                'Slot terdekat',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: secondary,
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: List.generate(
                  futureSlots.length > 3 ? 3 : futureSlots.length,
                  (i) {
                    final slot = futureSlots[i];
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(right: i < 2 ? 10 : 0),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(18),
                          onTap: () => _openFacility(activeSummary.facility),
                          child: GlassCard(
                            padding: const EdgeInsets.symmetric(
                              vertical: 12,
                              horizontal: 8,
                            ),
                            borderRadius: 18,
                            child: Column(
                              children: [
                                Text(
                                  slot.label,
                                  style: AppTypography.mono(
                                    size: 11,
                                    weight: FontWeight.w700,
                                    color: onSurf,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 9,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isDark
                                        ? const Color(0x8014532D)
                                        : AppColors.availBg,
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                      color: isDark
                                          ? const Color(0x5522C55E)
                                          : AppColors.availBorder,
                                    ),
                                  ),
                                  child: Text(
                                    'Tersedia',
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                      color: isDark
                                          ? const Color(0xFF4ADE80)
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
                  },
                ),
              ),
            ],
          ],
        ],
      ),
    );
  }
}
