import 'dart:ui';
import 'package:material_ui/material_ui.dart';

import '../models/models.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import 'admin_screen.dart';
import 'bookings_screen.dart';
import 'calendar_screen.dart';
import 'home_schedule_screen.dart';
import 'profile_screen.dart';

class AppShell extends StatefulWidget {
  final ApiClient api;
  final UserModel user;
  final void Function(UserModel updated) onUserUpdated;
  final VoidCallback onLogout;

  const AppShell({
    super.key,
    required this.api,
    required this.user,
    required this.onUserUpdated,
    required this.onLogout,
  });

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isAdminOrMgr = widget.user.canViewReports;

    final pages = isAdminOrMgr
        ? [
            AdminScreen(api: widget.api, user: widget.user),
            CalendarScreen(api: widget.api, user: widget.user),
            BookingsScreen(
              api: widget.api,
              user: widget.user,
              onFindCourt: () => setState(() => _index = 1),
            ),
            ProfileScreen(
              api: widget.api,
              user: widget.user,
              onUserUpdated: widget.onUserUpdated,
              onLogout: widget.onLogout,
            ),
          ]
        : [
            HomeScheduleScreen(
              api: widget.api,
              user: widget.user,
              onOpenProfile: () => setState(() => _index = 3),
              onOpenCalendar: () => setState(() => _index = 1),
              onOpenBookings: () => setState(() => _index = 2),
            ),
            CalendarScreen(api: widget.api, user: widget.user),
            BookingsScreen(
              api: widget.api,
              user: widget.user,
              onFindCourt: () => setState(() => _index = 1),
            ),
            ProfileScreen(
              api: widget.api,
              user: widget.user,
              onUserUpdated: widget.onUserUpdated,
              onLogout: widget.onLogout,
            ),
          ];

    final navItems = isAdminOrMgr
        ? [
            _NavItem(
              label: widget.user.isAdmin ? 'Kelola' : 'Laporan',
              icon: Icons.bar_chart_outlined,
              activeIcon: Icons.bar_chart_rounded,
            ),
            const _NavItem(
              label: 'Jadwal',
              icon: Icons.calendar_month_outlined,
              activeIcon: Icons.calendar_month_rounded,
            ),
            const _NavItem(
              label: 'Riwayat',
              icon: Icons.receipt_long_outlined,
              activeIcon: Icons.receipt_long_rounded,
            ),
            const _NavItem(
              label: 'Profil',
              icon: Icons.person_outline_rounded,
              activeIcon: Icons.person_rounded,
            ),
          ]
        : const [
            _NavItem(
              label: 'Beranda',
              icon: Icons.home_outlined,
              activeIcon: Icons.home_rounded,
            ),
            _NavItem(
              label: 'Jadwal',
              icon: Icons.calendar_month_outlined,
              activeIcon: Icons.calendar_month_rounded,
            ),
            _NavItem(
              label: 'Riwayat',
              icon: Icons.receipt_long_outlined,
              activeIcon: Icons.receipt_long_rounded,
            ),
            _NavItem(
              label: 'Profil',
              icon: Icons.person_outline_rounded,
              activeIcon: Icons.person_rounded,
            ),
          ];

    final activeBg = isDark ? const Color(0xFFF8FAFC) : AppColors.inkPrimary;
    final activeFg = isDark ? AppColors.inkPrimary : Colors.white;
    final idleFg = isDark ? const Color(0xFF94A3B8) : AppColors.inkMuted;

    return Scaffold(
      extendBody: true,
      body: AmbientGlassBackdrop(
        child: SafeArea(
          bottom: false,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: pages[_index],
            ),
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Center(
          heightFactor: 1,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                  child: Container(
                    height: 62,
                    padding: const EdgeInsets.all(5),
                    decoration: BoxDecoration(
                      color: isDark
                          ? const Color(0xD922262F)
                          : Colors.white.withValues(alpha: 0.84),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: isDark
                            ? AppColors.darkBorder
                            : AppColors.borderSubtle,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black
                              .withValues(alpha: isDark ? 0.28 : 0.07),
                          blurRadius: 24,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Row(
                      children: List.generate(navItems.length, (i) {
                        final item = navItems[i];
                        final selected = _index == i;
                        return Expanded(
                          child: InkWell(
                            borderRadius: BorderRadius.circular(999),
                            onTap: () => setState(() => _index = i),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 160),
                              curve: Curves.easeOutCubic,
                              decoration: BoxDecoration(
                                color: selected ? activeBg : Colors.transparent,
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(
                                    selected ? item.activeIcon : item.icon,
                                    size: 19,
                                    color: selected ? activeFg : idleFg,
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    item.label,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: selected
                                          ? FontWeight.w700
                                          : FontWeight.w600,
                                      color: selected ? activeFg : idleFg,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      }),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NavItem {
  final String label;
  final IconData icon;
  final IconData activeIcon;

  const _NavItem({
    required this.label,
    required this.icon,
    required this.activeIcon,
  });
}
