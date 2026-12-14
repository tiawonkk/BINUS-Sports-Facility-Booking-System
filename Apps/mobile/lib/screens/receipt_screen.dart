import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';

class ReceiptScreen extends StatefulWidget {
  final ApiClient? api;
  final BookingModel booking;

  const ReceiptScreen({
    super.key,
    this.api,
    required this.booking,
  });

  @override
  State<ReceiptScreen> createState() => _ReceiptScreenState();
}

class _ReceiptScreenState extends State<ReceiptScreen> {
  late BookingModel _booking;
  bool _busy = false;
  bool _changed = false;

  @override
  void initState() {
    super.initState();
    _booking = widget.booking;
  }

  String _modeLabel(String facilityName) {
    final clean = facilityName.replaceFirst('Lapangan ', '').trim();
    return 'Mode $clean';
  }

  Future<void> _doCheckIn() async {
    if (widget.api == null) return;
    setState(() => _busy = true);
    try {
      final updated = await widget.api!.checkInBooking(_booking.id);
      if (!mounted) return;
      setState(() {
        _booking = updated;
        _changed = true;
        _busy = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Check-in GOR berhasil dicatat'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: AppColors.maintFg,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _doCancel() async {
    if (widget.api == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Batalkan Reservasi?'),
        content: Text(
          'Slot ${_booking.timeSlot} pada ${_booking.bookingDate} akan dibuka kembali untuk pengguna lain.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Kembali'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.maintFg),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Batalkan'),
          ),
        ],
      ),
    );
    if (ok != true) return;

    setState(() => _busy = true);
    try {
      await widget.api!.cancelBooking(_booking.id);
      if (!mounted) return;
      setState(() {
        _booking = BookingModel(
          id: _booking.id,
          bookingCode: _booking.bookingCode,
          userId: _booking.userId,
          userName: _booking.userName,
          userIdentifier: _booking.userIdentifier,
          facilityId: _booking.facilityId,
          facilityName: _booking.facilityName,
          facilityLocation: _booking.facilityLocation,
          bookingDate: _booking.bookingDate,
          slotHour: _booking.slotHour,
          timeSlot: _booking.timeSlot,
          status: 'cancelled',
          notes: _booking.notes,
          checkedInAt: _booking.checkedInAt,
          createdAt: _booking.createdAt,
          cancelledAt: DateTime.now().toIso8601String(),
        );
        _changed = true;
        _busy = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: AppColors.maintFg,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final secondary = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;
    final cobaltFill = isDark ? const Color(0xFF2563EB) : AppColors.accent;
    final isCancelled = _booking.status == 'cancelled';
    final isCheckedIn = _booking.isCheckedIn;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.of(context).pop(_changed);
      },
      child: Scaffold(
        body: AmbientGlassBackdrop(
          child: SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 680),
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(20, 10, 20, 32),
                  children: [
                    // Top Bar
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        InkWell(
                          borderRadius: BorderRadius.circular(999),
                          onTap: () => Navigator.of(context).pop(_changed),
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
                          'Tiket Reservasi',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: onSurf,
                          ),
                        ),
                        const SizedBox(width: 38),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Zeigarnik Step 3 of 3
                    Row(
                      children: List.generate(
                        3,
                        (i) => Expanded(
                          child: Container(
                            height: 4,
                            margin: EdgeInsets.only(right: i < 2 ? 8 : 0),
                            decoration: BoxDecoration(
                              color: isCancelled
                                  ? AppColors.maintFg
                                  : cobaltFill,
                              borderRadius: BorderRadius.circular(99),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Langkah 3 dari 3',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: onSurf,
                          ),
                        ),
                        Text(
                          isCancelled
                              ? 'Reservasi dibatalkan'
                              : isCheckedIn
                                  ? 'Sudah check-in'
                                  : 'Reservasi aktif',
                          style: TextStyle(fontSize: 11, color: secondary),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // Frosted Glass Boarding Pass
                    GlassCard(
                      padding: EdgeInsets.zero,
                      borderRadius: 26,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(20),
                            color: isDark
                                ? const Color(0xFF1E222B)
                                : AppColors.inkPrimary,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      'E-RECEIPT GOR',
                                      style: AppTypography.mono(
                                        size: 10,
                                        weight: FontWeight.w700,
                                        color: const Color(0xFF94A3B8),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: isCancelled
                                            ? AppColors.maintFg
                                            : cobaltFill,
                                        borderRadius:
                                            BorderRadius.circular(999),
                                      ),
                                      child: Text(
                                        isCancelled
                                            ? 'Dibatalkan'
                                            : isCheckedIn
                                                ? 'Checked-in'
                                                : 'Aktif',
                                        style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w700,
                                          color: Colors.white,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                RichText(
                                  text: TextSpan(
                                    style: AppTypography.heading(
                                      size: 22,
                                      color: Colors.white,
                                    ),
                                    children: [
                                      const TextSpan(text: 'Lapangan '),
                                      TextSpan(
                                        text: 'Serbaguna',
                                        style: AppTypography.serifAccent(
                                          size: 24,
                                          color: const Color(0xFF93C5FD),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      _modeLabel(_booking.facilityName),
                                      style: const TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: Color(0xFFCBD5E1),
                                      ),
                                    ),
                                    Text(
                                      '${_booking.timeSlot} WIB',
                                      style: AppTypography.mono(
                                        size: 12,
                                        weight: FontWeight.w700,
                                        color: Colors.white,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),

                          Padding(
                            padding: const EdgeInsets.fromLTRB(20, 18, 20, 16),
                            child: Column(
                              children: [
                                _metaRow(
                                  'Kode Booking',
                                  _booking.bookingCode,
                                  mono: true,
                                  onSurf: onSurf,
                                ),
                                const SizedBox(height: 12),
                                _metaRow(
                                  'Tanggal',
                                  _booking.bookingDate,
                                  onSurf: onSurf,
                                ),
                                const SizedBox(height: 12),
                                _metaRow(
                                  'Pemesan',
                                  _booking.userName,
                                  onSurf: onSurf,
                                ),
                                const SizedBox(height: 12),
                                _metaRow(
                                  'NIM / NIP',
                                  _booking.userIdentifier,
                                  mono: true,
                                  onSurf: secondary,
                                ),
                                if (_booking.notes != null &&
                                    _booking.notes!.isNotEmpty) ...[
                                  const SizedBox(height: 12),
                                  _metaRow(
                                    'Catatan',
                                    _booking.notes!,
                                    onSurf: secondary,
                                  ),
                                ],
                              ],
                            ),
                          ),

                          Divider(
                            height: 1,
                            color: isDark
                                ? AppColors.darkBorder
                                : AppColors.borderSubtle,
                          ),

                          Padding(
                            padding: const EdgeInsets.all(20),
                            child: Row(
                              children: [
                                Container(
                                  width: 78,
                                  height: 78,
                                  padding: const EdgeInsets.all(8),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(
                                      color: AppColors.borderSubtle,
                                    ),
                                  ),
                                  child: CustomPaint(
                                    painter:
                                        _QrPassPainter(_booking.bookingCode),
                                  ),
                                ),
                                const SizedBox(width: 16),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Scan saat tiba di GOR',
                                        style: TextStyle(
                                          fontSize: 13.5,
                                          fontWeight: FontWeight.w700,
                                          color: onSurf,
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        'Pembatalan gratis tersedia sebelum jam sesi dimulai',
                                        style: TextStyle(
                                          fontSize: 11.5,
                                          height: 1.45,
                                          color: secondary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),

                    if (!isCancelled && widget.api != null) ...[
                      const SizedBox(height: 16),
                      if (!isCheckedIn)
                        FilledButton(
                          onPressed: _busy ? null : _doCheckIn,
                          child: const Text('Check-in Kehadiran GOR'),
                        ),
                      const SizedBox(height: 10),
                      OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size.fromHeight(48),
                          backgroundColor: isDark
                              ? const Color(0x667F1D1D)
                              : AppColors.maintBg,
                          foregroundColor: isDark
                              ? const Color(0xFFF87171)
                              : AppColors.maintFg,
                          side: BorderSide(
                            color: isDark
                                ? const Color(0x55EF4444)
                                : AppColors.maintBorder,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(16),
                          ),
                        ),
                        onPressed: _busy ? null : _doCancel,
                        child: const Text(
                          'Batalkan Reservasi',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _metaRow(
    String label,
    String value, {
    bool mono = false,
    required Color onSurf,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 12, color: AppColors.inkMuted),
        ),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: mono
                ? AppTypography.mono(
                    size: 12,
                    weight: FontWeight.w700,
                    color: onSurf,
                  )
                : TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: onSurf,
                  ),
          ),
        ),
      ],
    );
  }
}

class _QrPassPainter extends CustomPainter {
  final String seed;
  _QrPassPainter(this.seed);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = AppColors.inkPrimary;
    const n = 9;
    final cell = size.width / n;
    int hash =
        seed.codeUnits.fold(17, (acc, c) => (acc * 31 + c) & 0x7fffffff);

    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        final corner =
            (r < 3 && c < 3) || (r < 3 && c >= n - 3) || (r >= n - 3 && c < 3);
        final draw = corner
            ? !(r == 1 && c == 1) &&
                !(r == 1 && c == n - 2) &&
                !(r == n - 2 && c == 1)
            : ((hash >> ((r * n + c) % 24)) & 1) == 1;
        if (draw) {
          canvas.drawRect(
            Rect.fromLTWH(c * cell, r * cell, cell - 0.6, cell - 0.6),
            paint,
          );
        }
        hash = (hash * 1103515245 + 12345) & 0x7fffffff;
      }
    }
  }

  @override
  bool shouldRepaint(covariant _QrPassPainter oldDelegate) =>
      oldDelegate.seed != seed;
}
