import 'dart:ui';
import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import 'receipt_screen.dart';

class AvailabilityScreen extends StatefulWidget {
  final ApiClient api;
  final UserModel user;
  final String initialFacilityId;
  final List<SportsFacility> allFacilities;
  final String selectedDate;

  const AvailabilityScreen({
    super.key,
    required this.api,
    required this.user,
    required this.initialFacilityId,
    required this.allFacilities,
    required this.selectedDate,
  });

  @override
  State<AvailabilityScreen> createState() => _AvailabilityScreenState();
}

class _AvailabilityScreenState extends State<AvailabilityScreen> {
  late String _facilityId;
  AvailabilityResponse? _data;
  bool _loading = true;
  bool _submitting = false;
  String? _error;
  int? _selectedHour;
  bool _hasChanged = false;

  @override
  void initState() {
    super.initState();
    _facilityId = widget.initialFacilityId;
    _load();
  }

  String _sportModeLabel(SportsFacility? f) {
    if (f == null) return 'Mode Olahraga';
    switch (f.sportType.toLowerCase()) {
      case 'basketball':
        return 'Mode Basket';
      case 'futsal':
        return 'Mode Futsal';
      case 'volleyball':
        return 'Mode Voli';
      case 'badminton':
        return 'Mode Bulu Tangkis';
      default:
        return f.name;
    }
  }

  String _shortSport(SportsFacility f) {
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
        return f.name.replaceFirst('Lapangan ', '');
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
      _selectedHour = null;
    });
    try {
      final res =
          await widget.api.checkAvailability(_facilityId, widget.selectedDate);
      if (!mounted) return;
      setState(() {
        _data = res;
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

  Future<void> _confirmBookingWithNotes() async {
    final hour = _selectedHour;
    if (hour == null) return;
    if (!widget.user.canBook) {
      _showSnack(
        'Hanya Mahasiswa, Dosen, atau Staf yang dapat membuat reservasi',
        isError: true,
      );
      return;
    }

    final isDark = Theme.of(context).brightness == Brightness.dark;
    final notesCtrl = TextEditingController();
    final slotText =
        '${hour.toString().padLeft(2, '0')}:00–${(hour + 1).toString().padLeft(2, '0')}:00 WIB';

    final proceed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: isDark ? const Color(0xFF1E222B) : Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          MediaQuery.of(ctx).viewInsets.bottom + 24,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Konfirmasi Reservasi',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  _sportModeLabel(_data?.facility),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: isDark ? AppColors.accentDark : AppColors.accent,
                  ),
                ),
                Text(
                  '${widget.selectedDate}  $slotText',
                  style: AppTypography.mono(size: 12, weight: FontWeight.w700),
                ),
              ],
            ),
            const SizedBox(height: 14),
            TextField(
              controller: notesCtrl,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'Catatan Kegiatan (opsional)',
                hintText: 'Contoh: Latihan rutin UKM Basket',
              ),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Kunci Slot Sekarang  →'),
            ),
          ],
        ),
      ),
    );

    final notes = notesCtrl.text.trim();
    notesCtrl.dispose();
    if (proceed != true) return;

    setState(() => _submitting = true);
    try {
      final booking = await widget.api.createBooking(
        facilityId: _facilityId,
        date: widget.selectedDate,
        slotHour: hour,
        notes: notes,
      );
      if (!mounted) return;
      _hasChanged = true;
      await Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => ReceiptScreen(api: widget.api, booking: booking),
        ),
      );
      if (mounted) _load();
    } on ApiException catch (e) {
      if (!mounted) return;
      _showSnack(e.message, isError: true);
      if (e.statusCode == 409) _load();
    } catch (e) {
      if (!mounted) return;
      _showSnack(e.toString(), isError: true);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _showSnack(String msg, {bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: isError ? AppColors.maintFg : AppColors.inkPrimary,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Widget _buildSlotTile(SlotInfo slot, bool isDark) {
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
    final cobaltFill = isDark ? const Color(0xFF2563EB) : AppColors.accent;
    final selected =
        _selectedHour == slot.slotHour && slot.status == 'available';
    final canTap = slot.status == 'available';

    if (selected) {
      return InkWell(
        borderRadius: BorderRadius.circular(13),
        onTap: () => setState(() => _selectedHour = null),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 11),
          decoration: BoxDecoration(
            color: cobaltFill,
            borderRadius: BorderRadius.circular(13),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                slot.label,
                style: AppTypography.mono(
                  size: 11,
                  weight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
              const Text(
                'Dipilih ✓',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (slot.status == 'my_booking') {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 11),
        decoration: BoxDecoration(
          color: isDark ? const Color(0x661E3A8A) : AppColors.accentSoft,
          borderRadius: BorderRadius.circular(13),
          border: Border.all(
            color: isDark ? const Color(0x663B82F6) : AppColors.accentBorder,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              slot.label,
              style: AppTypography.mono(
                size: 11,
                weight: FontWeight.w700,
                color: cobalt,
              ),
            ),
            Text(
              'Jadwalmu',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: cobalt,
              ),
            ),
          ],
        ),
      );
    }

    if (canTap) {
      return InkWell(
        borderRadius: BorderRadius.circular(13),
        onTap: () => setState(() => _selectedHour = slot.slotHour),
        child: GlassCard(
          padding: const EdgeInsets.symmetric(horizontal: 10),
          borderRadius: 13,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                slot.label,
                style: AppTypography.mono(
                  size: 11,
                  weight: FontWeight.w700,
                  color: onSurf,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0x8014532D) : AppColors.availBg,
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
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    color: isDark ? const Color(0xFF4ADE80) : AppColors.availFg,
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    final tag = slot.status == 'maintenance'
        ? 'Tutup'
        : slot.status == 'past'
            ? 'Selesai'
            : 'Terisi';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11),
      decoration: BoxDecoration(
        color: isDark ? AppColors.darkSubtle : AppColors.surface2,
        borderRadius: BorderRadius.circular(13),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            slot.label,
            style: AppTypography.mono(
              size: 11,
              weight: FontWeight.w600,
              color: AppColors.inkMuted,
            ),
          ),
          Text(
            tag,
            style: const TextStyle(
              fontSize: 9.5,
              fontWeight: FontWeight.w600,
              color: AppColors.inkMuted,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
    final cobaltFill = isDark ? const Color(0xFF2563EB) : AppColors.accent;
    final secondary = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;

    final fac = _data?.facility;
    final isMaint = fac != null && !fac.isActive;
    final slots = _data?.slots ?? const <SlotInfo>[];

    final morning = slots.where((s) => s.slotHour < 11).toList();
    final midday =
        slots.where((s) => s.slotHour >= 11 && s.slotHour < 15).toList();
    final afternoon = slots.where((s) => s.slotHour >= 15).toList();

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.of(context).pop(_hasChanged);
      },
      child: Scaffold(
        body: AmbientGlassBackdrop(
          child: SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 680),
                child: Stack(
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // Top Navigation Bar
                        Padding(
                          padding: const EdgeInsets.fromLTRB(20, 10, 20, 8),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              InkWell(
                                borderRadius: BorderRadius.circular(999),
                                onTap: () =>
                                    Navigator.of(context).pop(_hasChanged),
                                child: GlassCard(
                                  padding: EdgeInsets.zero,
                                  borderRadius: 999,
                                  child: SizedBox(
                                    width: 38,
                                    height: 38,
                                    child: Icon(
                                      Icons.arrow_back_rounded,
                                      size: 18,
                                      color: onSurf,
                                    ),
                                  ),
                                ),
                              ),
                              Text(
                                'Pilih Jam',
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  color: onSurf,
                                ),
                              ),
                              const SizedBox(width: 38),
                            ],
                          ),
                        ),

                        // Zeigarnik 3-Step Progress Indicator (Step 2 of 3)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
                          child: Column(
                            children: [
                              Row(
                                children: List.generate(3, (i) {
                                  final active = i < 2;
                                  return Expanded(
                                    child: Container(
                                      height: 4,
                                      margin: EdgeInsets.only(
                                        right: i < 2 ? 8 : 0,
                                      ),
                                      decoration: BoxDecoration(
                                        color: active
                                            ? cobaltFill
                                            : (isDark
                                                ? AppColors.darkSubtle
                                                : AppColors.surface2),
                                        borderRadius: BorderRadius.circular(99),
                                      ),
                                    ),
                                  );
                                }),
                              ),
                              const SizedBox(height: 6),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    'Langkah 2 dari 3',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                      color: onSurf,
                                    ),
                                  ),
                                  Text(
                                    'Pilih slot 1 jam',
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: secondary,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),

                        // Sport Mode Selector Pills
                        if (widget.allFacilities.isNotEmpty)
                          SizedBox(
                            height: 34,
                            child: ListView.separated(
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 20),
                              scrollDirection: Axis.horizontal,
                              itemCount: widget.allFacilities.length,
                              separatorBuilder: (_, _) =>
                                  const SizedBox(width: 8),
                              itemBuilder: (_, idx) {
                                final f = widget.allFacilities[idx];
                                final active = f.id == _facilityId;
                                return InkWell(
                                  borderRadius: BorderRadius.circular(999),
                                  onTap: () {
                                    setState(() => _facilityId = f.id);
                                    _load();
                                  },
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 14,
                                    ),
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: active
                                          ? cobaltFill
                                          : (isDark
                                              ? AppColors.darkGlass
                                              : Colors.white
                                                  .withValues(alpha: 0.78)),
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                        color: active
                                            ? cobaltFill
                                            : (isDark
                                                ? AppColors.darkBorder
                                                : AppColors.borderSubtle),
                                      ),
                                    ),
                                    child: Text(
                                      _shortSport(f),
                                      style: TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                        color:
                                            active ? Colors.white : secondary,
                                      ),
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        const SizedBox(height: 12),

                        Expanded(
                          child: _loading
                              ? Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 20,
                                  ),
                                  child: GridView.builder(
                                    itemCount: 8,
                                    gridDelegate:
                                        const SliverGridDelegateWithFixedCrossAxisCount(
                                      crossAxisCount: 2,
                                      crossAxisSpacing: 10,
                                      mainAxisSpacing: 10,
                                      mainAxisExtent: 46,
                                    ),
                                    itemBuilder: (_, _) => Container(
                                      decoration: BoxDecoration(
                                        color: isDark
                                            ? AppColors.darkSubtle
                                            : AppColors.borderSubtle,
                                        borderRadius: BorderRadius.circular(13),
                                      ),
                                    ),
                                  ),
                                )
                              : _error != null
                                  ? Center(
                                      child: Padding(
                                        padding: const EdgeInsets.all(24),
                                        child: GlassCard(
                                          child: Column(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              Text(
                                                _error!,
                                                textAlign: TextAlign.center,
                                              ),
                                              const SizedBox(height: 12),
                                              FilledButton(
                                                onPressed: _load,
                                                child: const Text('Muat Ulang'),
                                              ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    )
                                  : ListView(
                                      padding: EdgeInsets.fromLTRB(
                                        20,
                                        2,
                                        20,
                                        _selectedHour != null ? 104 : 28,
                                      ),
                                      children: [
                                        // Sans + Serif Heading + Sport Pill (Zero middle dots)
                                        Row(
                                          mainAxisAlignment:
                                              MainAxisAlignment.spaceBetween,
                                          children: [
                                            Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                RichText(
                                                  text: TextSpan(
                                                    style:
                                                        AppTypography.heading(
                                                      size: 21,
                                                      color: onSurf,
                                                    ),
                                                    children: [
                                                      const TextSpan(
                                                        text: 'Lapangan ',
                                                      ),
                                                      TextSpan(
                                                        text: 'Serbaguna',
                                                        style: AppTypography
                                                            .serifAccent(
                                                          size: 23,
                                                          color: onSurf,
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                                const SizedBox(height: 3),
                                                Text(
                                                  widget.selectedDate,
                                                  style: AppTypography.mono(
                                                    size: 12,
                                                    color: secondary,
                                                  ),
                                                ),
                                              ],
                                            ),
                                            Container(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                horizontal: 10,
                                                vertical: 5,
                                              ),
                                              decoration: BoxDecoration(
                                                color: isDark
                                                    ? const Color(0x661E3A8A)
                                                    : AppColors.accentSoft,
                                                borderRadius:
                                                    BorderRadius.circular(999),
                                                border: Border.all(
                                                  color: isDark
                                                      ? const Color(0x663B82F6)
                                                      : AppColors.accentBorder,
                                                ),
                                              ),
                                              child: Text(
                                                _sportModeLabel(fac),
                                                style: TextStyle(
                                                  fontSize: 11,
                                                  fontWeight: FontWeight.w700,
                                                  color: cobalt,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 16),

                                        if (isMaint)
                                          Container(
                                            margin: const EdgeInsets.only(
                                              bottom: 16,
                                            ),
                                            padding: const EdgeInsets.all(14),
                                            decoration: BoxDecoration(
                                              color: isDark
                                                  ? const Color(0x667F1D1D)
                                                  : AppColors.maintBg,
                                              borderRadius:
                                                  BorderRadius.circular(16),
                                              border: Border.all(
                                                color: AppColors.maintBorder,
                                              ),
                                            ),
                                            child: Text(
                                              fac.maintenanceNote ??
                                                  'Mode Maintenance sedang aktif untuk sesi ini',
                                              style: TextStyle(
                                                fontSize: 12.5,
                                                fontWeight: FontWeight.w600,
                                                color: isDark
                                                    ? const Color(0xFFF87171)
                                                    : AppColors.maintFg,
                                              ),
                                            ),
                                          ),

                                        for (final grp in [
                                          ('Pagi', morning),
                                          ('Siang', midday),
                                          ('Sore', afternoon),
                                        ])
                                          if (grp.$2.isNotEmpty) ...[
                                            Text(
                                              grp.$1,
                                              style: TextStyle(
                                                fontSize: 12,
                                                fontWeight: FontWeight.w700,
                                                color: secondary,
                                              ),
                                            ),
                                            const SizedBox(height: 8),
                                            GridView.builder(
                                              shrinkWrap: true,
                                              physics:
                                                  const NeverScrollableScrollPhysics(),
                                              itemCount: grp.$2.length,
                                              gridDelegate:
                                                  const SliverGridDelegateWithFixedCrossAxisCount(
                                                crossAxisCount: 2,
                                                crossAxisSpacing: 10,
                                                mainAxisSpacing: 10,
                                                mainAxisExtent: 46,
                                              ),
                                              itemBuilder: (_, i) =>
                                                  _buildSlotTile(
                                                grp.$2[i],
                                                isDark,
                                              ),
                                            ),
                                            const SizedBox(height: 16),
                                          ],
                                      ],
                                    ),
                        ),
                      ],
                    ),

                    // Frosted Glass Bottom Confirmation Bar (Fitts's Law)
                    if (_selectedHour != null && !isMaint)
                      Positioned(
                        left: 16,
                        right: 16,
                        bottom: 14,
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(22),
                          child: BackdropFilter(
                            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 12,
                              ),
                              decoration: BoxDecoration(
                                color: isDark
                                    ? const Color(0xE022262F)
                                    : Colors.white.withValues(alpha: 0.88),
                                borderRadius: BorderRadius.circular(22),
                                border: Border.all(
                                  color: isDark
                                      ? AppColors.darkBorder
                                      : AppColors.borderSubtle,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(
                                      alpha: isDark ? 0.32 : 0.08,
                                    ),
                                    blurRadius: 24,
                                    offset: const Offset(0, 8),
                                  ),
                                ],
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          _sportModeLabel(fac),
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            color: cobalt,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          '${_selectedHour!.toString().padLeft(2, '0')}:00–${(_selectedHour! + 1).toString().padLeft(2, '0')}:00 WIB',
                                          style: AppTypography.mono(
                                            size: 13.5,
                                            weight: FontWeight.w700,
                                            color: onSurf,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  FilledButton(
                                    onPressed: _submitting
                                        ? null
                                        : _confirmBookingWithNotes,
                                    child: _submitting
                                        ? const SizedBox(
                                            width: 16,
                                            height: 16,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                            ),
                                          )
                                        : const Text('Pesan Slot  →'),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
