import 'package:binus_sports_app/main.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('BinusSportsApp renders Pure Glass Login Screen with 5-actor chips',
      (WidgetTester tester) async {
    await tester.pumpWidget(const BinusSportsApp());

    expect(find.text('BINUS @MALANG'), findsOneWidget);
    expect(find.text('Masuk ke GOR  →'), findsOneWidget);
    expect(find.text('Mahasiswa'), findsOneWidget);
    expect(find.text('Admin GOR'), findsOneWidget);
    expect(find.text('Pengelola'), findsOneWidget);
  });
}
