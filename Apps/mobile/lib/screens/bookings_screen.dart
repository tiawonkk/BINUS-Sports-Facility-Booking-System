import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import 'receipt_screen.dart';

class BookingsScreen extends StatefulWidget {
  final ApiClient api;
  final UserModel user;
  final VoidCallback onFindCourt;

  const BookingsScreen({
    super.key,
    required this.api,
    required this.user,
    required this.onFindCourt,
  });

  @override
  State<BookingsScreen> createState() => _BookingsScreenState();
}

class _BookingsScreenState extends State<BookingsScreen> {
  bool _loading = true;
  String? _error;
  String _segment = 'active'; // active | history | all
  String _search = '';
  final _searchCtrl = TextEditingController();
  List<BookingModel> _items = [];
  List<SportsFacility> _facilities = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  String _todayStr() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.api.listBookings(all: widget.user.canViewReports),
        widget.api.listFacilities(_todayStr()),
      ]);
      if (!mounted) return;
      final list = results[0] as List<BookingModel>;
      final facs = (results[1] as List<FacilityScheduleSummary>)
          .map((e) => e.facility)
          .toList();
      setState(() {
        _items = list;
        _facilities = facs;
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

  Future<void> _openRescheduleSheet(BookingModel b) async {
    String selectedFacId = b.facilityId;
    String selectedDate = b.bookingDate;
    int selectedHour = b.slotHour;
    final notesCtrl = TextEditingController(text: b.notes ?? '');
    bool saving = false;
    String? errMsg;

    final updated = await showModalBottomSheet<BookingModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.surface1,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            20,
            20,
            MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Ubah Jadwal & Catatan',
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(ctx).pop(),
                      icon: const Icon(Icons.close_rounded, size: 20),
                    ),
                  ],
                ),
                Text(
                  b.bookingCode,
                  style: AppTypography.mono(
                    size: 11.5,
                    color: AppColors.inkMuted,
                  ),
                ),
                const SizedBox(height: 14),
                DropdownButtonFormField<String>(
                  initialValue: selectedFacId,
                  decoration: const InputDecoration(labelText: 'Lapangan'),
                  items: _facilities
                      .map(
                        (f) => DropdownMenuItem(
                          value: f.id,
                          child: Text(f.name),
                        ),
                      )
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setSheet(() => selectedFacId = v);
                  },
                ),
                const SizedBox(height: 10),
                InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () async {
                    final now = DateTime.now();
                    final initial =
                        DateTime.tryParse(selectedDate) ?? now;
                    final picked = await showDatePicker(
                      context: ctx,
                      initialDate: initial.isBefore(now) ? now : initial,
                      firstDate: DateTime(now.year, now.month, now.day),
                      lastDate: DateTime(now.year + 1, 12, 31),
                    );
                    if (picked != null) {
                      setSheet(() {
                        selectedDate =
                            '${picked.year.toString().padLeft(4, '0')}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}';
                      });
                    }
                  },
                  child: InputDecorator(
                    decoration: const InputDecoration(
                      labelText: 'Tanggal Main (Kalender)',
                      suffixIcon: Icon(Icons.calendar_month_rounded, size: 18),
                    ),
                    child: Text(
                      selectedDate,
                      style: AppTypography.mono(size: 13),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<int>(
                  initialValue: selectedHour,
                  decoration: const InputDecoration(
                    labelText: 'Slot Jam (06:00–19:00 WIB)',
                  ),
                  items: List.generate(13, (i) => i + 6)
                      .map(
                        (h) => DropdownMenuItem(
                          value: h,
                          child: Text(
                            '${h.toString().padLeft(2, '0')}:00–${(h + 1).toString().padLeft(2, '0')}:00 WIB',
                            style: AppTypography.mono(size: 12.5),
                          ),
                        ),
                      )
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setSheet(() => selectedHour = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: notesCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Catatan Kegiatan',
                    hintText: 'Contoh: Latihan sparring 5v5',
                  ),
                ),
                if (errMsg != null) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.maintBg,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: AppColors.maintBorder),
                    ),
                    child: Text(
                      errMsg!,
                      style: const TextStyle(
                        color: AppColors.maintFg,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          setSheet(() {
                            saving = true;
                            errMsg = null;
                          });
                          try {
                            final res = await widget.api.updateBooking(
                              bookingId: b.id,
                              facilityId: selectedFacId,
                              date: selectedDate,
                              slotHour: selectedHour,
                              notes: notesCtrl.text.trim(),
                            );
                            if (ctx.mounted) Navigator.of(ctx).pop(res);
                          } catch (e) {
                            setSheet(() {
                              saving = false;
                              errMsg = e.toString();
                            });
                          }
                        },
                  child: saving
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Simpan Perubahan Jadwal'),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    notesCtrl.dispose();
    if (updated != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Jadwal & catatan reservasi berhasil diperbarui!'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      _load();
    }
  }

  Future<void> _doCheckIn(BookingModel b) async {
    try {
      await widget.api.checkInBooking(b.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Check-in ${b.bookingCode} berhasil dicatat!'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: AppColors.maintFg,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _confirmCancel(BookingModel booking) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Batalkan Reservasi?'),
        content: Text(
          'Slot ${booking.timeSlot} pada ${booking.facilityName} (${booking.bookingDate}) akan kembali tersedia untuk civitas lain.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Kembali'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.maintFg),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Ya, Batalkan'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;
    try {
      await widget.api.cancelBooking(booking.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Reservasi dibatalkan. Slot kembali tersedia.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
      _load();
    } catch (e) {
      if (!mounted) return;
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
    final query = _search.trim().toLowerCase();
    final filtered = _items.where((b) {
      final segOk = _segment == 'all' ||
          (_segment == 'active' && b.status == 'active') ||
          (_segment == 'history' && b.status != 'active');
      if (!segOk) return false;
      if (query.isEmpty) return true;
      return b.bookingCode.toLowerCase().contains(query) ||
          b.facilityName.toLowerCase().contains(query) ||
          b.bookingDate.toLowerCase().contains(query) ||
          (b.notes ?? '').toLowerCase().contains(query);
    }).toList();

    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
    final secondary = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;

    return RefreshIndicator(
      color: cobalt,
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 108),
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              RichText(
                text: TextSpan(
                  style: AppTypography.heading(size: 25, color: onSurf),
                  children: [
                    const TextSpan(text: 'Riwayat '),
                    TextSpan(
                      text: 'Reservasi',
                      style: AppTypography.serifAccent(
                        size: 28,
                        color: cobalt,
                      ),
                    ),
                  ],
                ),
              ),
              GlassCard(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                borderRadius: 999,
                child: Text(
                  '${filtered.length} sesi',
                  style: AppTypography.mono(
                    size: 11,
                    color: secondary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Search Box
          TextField(
            controller: _searchCtrl,
            onChanged: (v) => setState(() => _search = v),
            decoration: InputDecoration(
              hintText: 'Cari kode booking, lapangan, atau catatan...',
              prefixIcon: const Icon(
                Icons.search_rounded,
                size: 19,
                color: AppColors.inkMuted,
              ),
              suffixIcon: _search.isNotEmpty
                  ? IconButton(
                      onPressed: () {
                        _searchCtrl.clear();
                        setState(() => _search = '');
                      },
                      icon: const Icon(Icons.close_rounded, size: 18),
                    )
                  : null,
            ),
          ),
          const SizedBox(height: 10),

          // 3-Way Segmented Control (Aktif | Riwayat | Semua)
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: AppColors.surface2,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                _segButton('Aktif', _segment == 'active', () {
                  setState(() => _segment = 'active');
                }),
                const SizedBox(width: 4),
                _segButton('Riwayat', _segment == 'history', () {
                  setState(() => _segment = 'history');
                }),
                const SizedBox(width: 4),
                _segButton('Semua', _segment == 'all', () {
                  setState(() => _segment = 'all');
                }),
              ],
            ),
          ),
          const SizedBox(height: 14),

          if (_loading)
            const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_error != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    Text(_error!, textAlign: TextAlign.center),
                    const SizedBox(height: 10),
                    FilledButton(
                      onPressed: _load,
                      child: const Text('Coba Lagi'),
                    ),
                  ],
                ),
              ),
            )
          else if (filtered.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    const Icon(
                      Icons.history_toggle_off_rounded,
                      size: 32,
                      color: AppColors.inkMuted,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      _search.isNotEmpty
                          ? 'Tidak Ada Hasil untuk "$_search"'
                          : 'Belum Ada Data di Tab Ini',
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Buka kalender untuk memilih tanggal dan memesan lapangan olahraga.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 12,
                        color: AppColors.inkSecondary,
                      ),
                    ),
                    const SizedBox(height: 14),
                    FilledButton(
                      onPressed: widget.onFindCourt,
                      child: const Text('Buka Kalender'),
                    ),
                  ],
                ),
              ),
            )
          else
            ...filtered.map((b) {
              final isActive = b.status == 'active';
              final canManage = b.userId == widget.user.id || widget.user.isAdmin;
              final badgeBg = isActive
                  ? (b.isCheckedIn ? AppColors.availBg : AppColors.accentSoft)
                  : b.status == 'completed'
                      ? AppColors.availBg
                      : AppColors.maintBg;
              final badgeFg = isActive
                  ? (b.isCheckedIn ? AppColors.availFg : AppColors.accent)
                  : b.status == 'completed'
                      ? AppColors.availFg
                      : AppColors.maintFg;
              final badgeTxt = isActive
                  ? (b.isCheckedIn ? 'Checked-in' : 'Aktif')
                  : b.status == 'completed'
                      ? 'Selesai'
                      : 'Dibatalkan';

              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    b.bookingCode,
                                    style: AppTypography.mono(
                                      size: 11,
                                      weight: FontWeight.w500,
                                      color: AppColors.inkMuted,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Lapangan Serbaguna',
                                    style: TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w700,
                                      color: onSurf,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Mode ${b.facilityName.replaceFirst('Lapangan ', '')}',
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: cobalt,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '${b.bookingDate}   ${b.timeSlot} WIB',
                                    style: AppTypography.mono(
                                      size: 12,
                                      weight: FontWeight.w500,
                                      color: secondary,
                                    ),
                                  ),
                                  if (b.notes != null &&
                                      b.notes!.isNotEmpty) ...[
                                    const SizedBox(height: 4),
                                    Text(
                                      b.notes!,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: AppColors.inkSecondary,
                                      ),
                                    ),
                                  ],
                                  if (widget.user.canViewReports) ...[
                                    const SizedBox(height: 2),
                                    Text(
                                      'Pemesan: ${b.userName} (${b.userIdentifier})',
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        color: AppColors.inkMuted,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: badgeBg,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                badgeTxt,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: badgeFg,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const Padding(
                          padding: EdgeInsets.symmetric(vertical: 10),
                          child: Divider(),
                        ),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            OutlinedButton(
                              onPressed: () async {
                                final changed =
                                    await Navigator.of(context).push<bool>(
                                  MaterialPageRoute(
                                    builder: (_) => ReceiptScreen(
                                      api: widget.api,
                                      booking: b,
                                    ),
                                  ),
                                );
                                if (changed == true) _load();
                              },
                              child: const Text('E-Receipt'),
                            ),
                            if (isActive && canManage) ...[
                              OutlinedButton.icon(
                                onPressed: () => _openRescheduleSheet(b),
                                icon: const Icon(Icons.edit_calendar_rounded,
                                    size: 16),
                                label: const Text('Ubah Jadwal'),
                              ),
                              if (!b.isCheckedIn)
                                FilledButton.icon(
                                  onPressed: () => _doCheckIn(b),
                                  icon: const Icon(Icons.check_circle_outline,
                                      size: 16),
                                  label: const Text('Check-in'),
                                ),
                              OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  backgroundColor: AppColors.maintBg,
                                  foregroundColor: AppColors.maintFg,
                                  side: const BorderSide(
                                    color: AppColors.maintBorder,
                                  ),
                                ),
                                onPressed: () => _confirmCancel(b),
                                child: const Text('Batalkan'),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _segButton(String title, bool selected, VoidCallback onTap) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeBg = isDark ? const Color(0xFFF8FAFC) : Colors.white;
    final activeFg = AppColors.inkPrimary;
    final idleFg = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: onTap,
        child: Container(
          height: 36,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? activeBg : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            title,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: selected ? activeFg : idleFg,
            ),
          ),
        ),
      ),
    );
  }
}
