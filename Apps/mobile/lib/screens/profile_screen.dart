import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';

class ProfileScreen extends StatefulWidget {
  final ApiClient api;
  final UserModel user;
  final void Function(UserModel updated) onUserUpdated;
  final VoidCallback onLogout;

  const ProfileScreen({
    super.key,
    required this.api,
    required this.user,
    required this.onUserUpdated,
    required this.onLogout,
  });

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _loading = true;
  String? _error;
  late UserModel _user;
  UserStatsModel? _stats;

  @override
  void initState() {
    super.initState();
    _user = widget.user;
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await widget.api.getProfile();
      if (!mounted) return;
      setState(() {
        _user = res.user;
        _stats = res.stats;
        _loading = false;
      });
      widget.onUserUpdated(res.user);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _openEditProfileSheet() async {
    final nameCtrl = TextEditingController(text: _user.fullName);
    final phoneCtrl = TextEditingController(text: _user.phone ?? '');
    final deptCtrl = TextEditingController(text: _user.department ?? '');
    final pwCtrl = TextEditingController();
    bool saving = false;
    String? formErr;

    final updated = await showModalBottomSheet<ProfileResponseModel>(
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
                      'Edit Profil Pengguna',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(ctx).pop(),
                      icon: const Icon(Icons.close_rounded, size: 20),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Nama Lengkap'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(
                    labelText: 'Nomor WhatsApp / Telepon',
                    hintText: '0812-xxxx-xxxx',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: deptCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Program Studi / Unit Kerja',
                    hintText: 'Computer Science · BINUS @Malang',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: pwCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(
                    labelText: 'Kata Sandi Baru (opsional)',
                    hintText: 'Kosongkan jika tidak ingin mengubah',
                  ),
                ),
                if (formErr != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    formErr!,
                    style: const TextStyle(
                      color: AppColors.maintFg,
                      fontSize: 12,
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (nameCtrl.text.trim().isEmpty) {
                            setSheet(() => formErr = 'Nama lengkap wajib diisi.');
                            return;
                          }
                          setSheet(() {
                            saving = true;
                            formErr = null;
                          });
                          try {
                            final res = await widget.api.updateProfile(
                              fullName: nameCtrl.text.trim(),
                              phone: phoneCtrl.text.trim(),
                              department: deptCtrl.text.trim(),
                              newPassword: pwCtrl.text.trim(),
                            );
                            if (ctx.mounted) Navigator.of(ctx).pop(res);
                          } catch (e) {
                            setSheet(() {
                              saving = false;
                              formErr = e.toString();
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
                      : const Text('Simpan Perubahan'),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    nameCtrl.dispose();
    phoneCtrl.dispose();
    deptCtrl.dispose();
    pwCtrl.dispose();

    if (updated != null && mounted) {
      setState(() {
        _user = updated.user;
        _stats = updated.stats;
      });
      widget.onUserUpdated(updated.user);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Profil berhasil diperbarui.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _editServerUrl() async {
    final ctrl = TextEditingController(text: widget.api.baseUrl);
    final saved = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Alamat Server Backend'),
        content: TextField(
          controller: ctrl,
          style: AppTypography.mono(size: 12.5),
          decoration: const InputDecoration(
            hintText: 'http://localhost:8080',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(ctrl.text.trim()),
            child: const Text('Simpan'),
          ),
        ],
      ),
    );
    ctrl.dispose();
    if (saved != null && saved.isNotEmpty) {
      setState(() {
        widget.api.baseUrl = saved.replaceAll(RegExp(r'/+$'), '');
      });
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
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
                    const TextSpan(text: 'Profil '),
                    TextSpan(
                      text: 'Akun',
                      style: AppTypography.serifAccent(
                        size: 28,
                        color: cobalt,
                      ),
                    ),
                  ],
                ),
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const ThemeToggleButton(),
                  const SizedBox(width: 8),
                  OutlinedButton.icon(
                    onPressed: _openEditProfileSheet,
                    icon: const Icon(Icons.edit_outlined, size: 16),
                    label: const Text('Edit'),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Identity Card (Apple Modern Charcoal Header)
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: AppColors.inkPrimary,
              borderRadius: BorderRadius.circular(AppSpacing.radiusCard),
            ),
            child: Row(
              children: [
                Container(
                  width: 56,
                  height: 56,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppColors.accent,
                    shape: BoxShape.circle,
                  ),
                  child: Text(
                    _user.initials,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _user.fullName,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 16.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        _user.email,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Color(0xFFC7C7CC),
                          fontSize: 12,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children: [
                          _darkPill(_user.roleLabel, accent: true),
                          _darkPill(_user.identifier, mono: true),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Personal Activity Stats
          if (_loading)
            const Padding(
              padding: EdgeInsets.all(20),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_error != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        _error!,
                        style: const TextStyle(fontSize: 12),
                      ),
                    ),
                    TextButton(onPressed: _load, child: const Text('Ulangi')),
                  ],
                ),
              ),
            )
          else if (_stats != null) ...[
            Row(
              children: [
                _statTile('Total', '${_stats!.totalBookings}'),
                const SizedBox(width: 8),
                _statTile('Aktif', '${_stats!.activeBookings}', accent: true),
                const SizedBox(width: 8),
                _statTile('Check-in', '${_stats!.checkedInBookings}'),
                const SizedBox(width: 8),
                _statTile('Batal', '${_stats!.cancelledBookings}'),
              ],
            ),
            if (_stats!.favoriteFacility != null) ...[
              const SizedBox(height: 10),
              Card(
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          color: AppColors.accentSoft,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(
                          Icons.star_outline_rounded,
                          size: 18,
                          color: AppColors.accent,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Lapangan Favorit Anda',
                              style: TextStyle(
                                fontSize: 11,
                                color: AppColors.inkMuted,
                              ),
                            ),
                            Text(
                              _stats!.favoriteFacility!,
                              style: const TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
          const SizedBox(height: 14),

          // Detail Information Card
          Card(
            child: Column(
              children: [
                _infoRow(
                  Icons.badge_outlined,
                  'Program Studi / Unit',
                  (_user.department != null && _user.department!.isNotEmpty)
                      ? _user.department!
                      : 'Belum diatur',
                  onTap: _openEditProfileSheet,
                ),
                const Divider(),
                _infoRow(
                  Icons.phone_outlined,
                  'Nomor Telepon',
                  (_user.phone != null && _user.phone!.isNotEmpty)
                      ? _user.phone!
                      : 'Belum diatur',
                  mono: true,
                  onTap: _openEditProfileSheet,
                ),
                const Divider(),
                _infoRow(
                  Icons.access_time_rounded,
                  'Jam Operasional GOR',
                  'Setiap hari · 06:00–19:00 WIB (slot 1 jam)',
                ),
                const Divider(),
                _infoRow(
                  Icons.dns_outlined,
                  'Backend Rust API',
                  widget.api.baseUrl,
                  mono: true,
                  onTap: _editServerUrl,
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Logout Button
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              backgroundColor: AppColors.maintBg,
              foregroundColor: AppColors.maintFg,
              side: const BorderSide(color: AppColors.maintBorder),
              minimumSize: const Size.fromHeight(48),
            ),
            onPressed: widget.onLogout,
            icon: const Icon(Icons.logout_rounded, size: 18),
            label: const Text('Keluar dari Akun'),
          ),
        ],
      ),
    );
  }

  Widget _darkPill(String label, {bool accent = false, bool mono = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(
        color: accent
            ? AppColors.accent.withValues(alpha: 0.25)
            : Colors.white.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: mono
            ? AppTypography.mono(
                size: 11,
                weight: FontWeight.w600,
                color: Colors.white,
              )
            : TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: accent ? const Color(0xFF64B5FF) : Colors.white,
              ),
      ),
    );
  }

  Widget _statTile(String label, String value, {bool accent = false}) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
          child: Column(
            children: [
              Text(
                value,
                style: AppTypography.mono(
                  size: 17,
                  weight: FontWeight.w700,
                  color: accent ? AppColors.accent : AppColors.inkPrimary,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                label,
                style: const TextStyle(fontSize: 11, color: AppColors.inkMuted),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _infoRow(
    IconData icon,
    String title,
    String value, {
    bool mono = false,
    VoidCallback? onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        child: Row(
          children: [
            Icon(icon, size: 19, color: AppColors.inkSecondary),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.inkMuted,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    value,
                    style: mono
                        ? AppTypography.mono(size: 12.5, weight: FontWeight.w600)
                        : const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                          ),
                  ),
                ],
              ),
            ),
            if (onTap != null)
              const Icon(
                Icons.chevron_right_rounded,
                size: 18,
                color: AppColors.inkMuted,
              ),
          ],
        ),
      ),
    );
  }
}
