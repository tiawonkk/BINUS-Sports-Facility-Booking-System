import 'package:material_ui/material_ui.dart';

import 'models/models.dart';
import 'screens/app_shell.dart';
import 'screens/login_screen.dart';
import 'services/api_client.dart';
import 'theme/app_theme.dart';

void main() {
  runApp(const BinusSportsApp());
}

class BinusSportsApp extends StatefulWidget {
  const BinusSportsApp({super.key});

  @override
  State<BinusSportsApp> createState() => _BinusSportsAppState();
}

class _BinusSportsAppState extends State<BinusSportsApp> {
  final ApiClient _api = ApiClient();
  UserModel? _user;

  void _logout() {
    _api.token = null;
    setState(() => _user = null);
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<ThemeMode>(
      valueListenable: appThemeMode,
      builder: (context, mode, _) {
        return MaterialApp(
          title: 'BINUS @Malang GOR',
          debugShowCheckedModeBanner: false,
          theme: buildFigCraftTheme(),
          darkTheme: buildFigCraftDarkTheme(),
          themeMode: mode,
          home: _user == null
              ? LoginScreen(
                  api: _api,
                  onLoggedIn: (u) => setState(() => _user = u),
                )
              : AppShell(
                  api: _api,
                  user: _user!,
                  onUserUpdated: (u) => setState(() => _user = u),
                  onLogout: _logout,
                ),
        );
      },
    );
  }
}
