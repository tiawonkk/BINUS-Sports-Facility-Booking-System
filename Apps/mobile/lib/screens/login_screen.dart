import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';

class LoginScreen extends StatefulWidget {
  final ApiClient api;
  final void Function(UserModel user) onLoggedIn;

  const LoginScreen({
    super.key,
    required this.api,
    required this.onLoggedIn,
  });

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _idCtrl = TextEditingController(text: '2702248190');
  final _pwCtrl = TextEditingController(text: 'binus2026');
  late final TextEditingController _urlCtrl;
  bool _obscure = true;
  bool _loading = false;
  bool _showServerConfig = false;
  String? _error;

  static const _demoAccounts = [
    ('Mahasiswa', '2702248190'),
    ('Dosen', 'D5192'),
    ('Staf', 'S1048'),
    ('Admin GOR', 'ADM-01'),
    ('Pengelola', 'MGR-01'),
  ];

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.api.baseUrl);
  }

  @override
  void dispose() {
    _idCtrl.dispose();
    _pwCtrl.dispose();
    _urlCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final id = _idCtrl.text.trim();
    final pw = _pwCtrl.text;
    if (id.isEmpty || pw.isEmpty) {
      setState(() => _error = 'NIM / NIP / Email BINUS dan kata sandi wajib diisi');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    widget.api.baseUrl = _urlCtrl.text.trim().replaceAll(RegExp(r'/+$'), '');

    try {
      final result = await widget.api.login(id, pw);
      if (!mounted) return;
      widget.onLoggedIn(result.user);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e.message);
    } catch (_) {
      if (!mounted) return;
      setState(
        () => _error =
            'Tidak dapat terhubung ke server (${widget.api.baseUrl})',
      );
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final onSurf = Theme.of(context).colorScheme.onSurface;
    final cobalt = isDark ? AppColors.accentDark : AppColors.accent;
    final secondary = isDark ? const Color(0xFFCBD5E1) : AppColors.inkSecondary;

    return Scaffold(
      body: AmbientGlassBackdrop(
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(24, 20, 24, 32),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 11,
                            vertical: 5,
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
                            'BINUS @MALANG',
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.4,
                              color: cobalt,
                            ),
                          ),
                        ),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              '06:00–19:00',
                              style: AppTypography.mono(
                                size: 11.5,
                                weight: FontWeight.w600,
                                color: secondary,
                              ),
                            ),
                            const SizedBox(width: 10),
                            const ThemeToggleButton(),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 22),

                    // Sweet Sans + Serif Italic Pairing (Zero periods / dots)
                    RichText(
                      text: TextSpan(
                        style: AppTypography.heading(size: 31, color: onSurf),
                        children: [
                          const TextSpan(text: 'Satu arena,\n'),
                          TextSpan(
                            text: 'bebas bentrok',
                            style: AppTypography.serifAccent(
                              size: 35,
                              color: cobalt,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Reservasi Lapangan Serbaguna kampus lebih cepat dengan akun resmi BINUS',
                      style: TextStyle(
                        fontSize: 13.5,
                        height: 1.5,
                        color: secondary,
                      ),
                    ),
                    const SizedBox(height: 24),

                    GlassCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'NIM / NIP / Email BINUS',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: secondary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _idCtrl,
                            style: AppTypography.mono(size: 13.5, color: onSurf),
                            decoration: const InputDecoration(
                              hintText: '2702248190 atau email@binus.ac.id',
                            ),
                          ),
                          const SizedBox(height: 14),
                          Text(
                            'Kata Sandi',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: secondary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _pwCtrl,
                            obscureText: _obscure,
                            onSubmitted: (_) => _submit(),
                            decoration: InputDecoration(
                              hintText: 'Masukkan kata sandi',
                              suffixIcon: IconButton(
                                onPressed: () =>
                                    setState(() => _obscure = !_obscure),
                                icon: Icon(
                                  _obscure
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  size: 18,
                                  color: AppColors.inkMuted,
                                ),
                              ),
                            ),
                          ),
                          if (_error != null) ...[
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: AppColors.maintBg,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: AppColors.maintBorder),
                              ),
                              child: Text(
                                _error!,
                                style: const TextStyle(
                                  color: AppColors.maintFg,
                                  fontSize: 12,
                                  height: 1.4,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),

                    const Text(
                      'Akses cepat akun demo',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.inkMuted,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _demoAccounts.map((acc) {
                        final selected = _idCtrl.text.trim() == acc.$2;
                        final selBg =
                            isDark ? const Color(0xFFF8FAFC) : AppColors.inkPrimary;
                        final selFg =
                            isDark ? AppColors.inkPrimary : Colors.white;
                        return InkWell(
                          borderRadius: BorderRadius.circular(999),
                          onTap: () {
                            setState(() {
                              _idCtrl.text = acc.$2;
                              _pwCtrl.text = 'binus2026';
                              _error = null;
                            });
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 13,
                              vertical: 7,
                            ),
                            decoration: BoxDecoration(
                              color: selected
                                  ? selBg
                                  : (isDark
                                      ? AppColors.darkGlass
                                      : Colors.white.withValues(alpha: 0.78)),
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(
                                color: selected
                                    ? selBg
                                    : (isDark
                                        ? AppColors.darkBorder
                                        : AppColors.borderSubtle),
                              ),
                            ),
                            child: Text(
                              acc.$1,
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: selected ? selFg : secondary,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),

                    const SizedBox(height: 24),
                    FilledButton(
                      style: FilledButton.styleFrom(
                        minimumSize: const Size.fromHeight(52),
                        shape: const StadiumBorder(),
                      ),
                      onPressed: _loading ? null : _submit,
                      child: _loading
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Text('Masuk ke GOR  →'),
                    ),

                    const SizedBox(height: 12),
                    TextButton(
                      onPressed: () =>
                          setState(() => _showServerConfig = !_showServerConfig),
                      child: Text(
                        _showServerConfig
                            ? 'Sembunyikan Server'
                            : 'Atur Alamat Server',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.inkMuted,
                        ),
                      ),
                    ),
                    if (_showServerConfig)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: TextField(
                          controller: _urlCtrl,
                          style: AppTypography.mono(size: 12, color: onSurf),
                          decoration: const InputDecoration(
                            labelText: 'Backend Base URL',
                            hintText: 'http://localhost:8080',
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
