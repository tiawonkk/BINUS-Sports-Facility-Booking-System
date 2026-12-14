import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../models/models.dart';

class ApiException implements Exception {
  final int statusCode;
  final String code;
  final String message;

  const ApiException({
    required this.statusCode,
    required this.code,
    required this.message,
  });

  @override
  String toString() => message;
}

class ApiClient {
  String baseUrl;
  String? token;

  ApiClient({String? baseUrl}) : baseUrl = baseUrl ?? _defaultBaseUrl();

  static String _defaultBaseUrl() {
    if (kIsWeb) return 'http://localhost:8080';
    if (defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:8080';
    }
    return 'http://localhost:8080';
  }

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  dynamic _decodeResponse(http.Response res) {
    final decoded = res.body.isNotEmpty ? jsonDecode(res.body) : null;
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return decoded;
    }
    if (decoded is Map<String, dynamic> && decoded['error'] is Map) {
      final err = decoded['error'] as Map<String, dynamic>;
      throw ApiException(
        statusCode: res.statusCode,
        code: (err['code'] ?? 'ERROR').toString(),
        message: (err['message'] ?? 'Terjadi kesalahan server').toString(),
      );
    }
    throw ApiException(
      statusCode: res.statusCode,
      code: 'HTTP_${res.statusCode}',
      message: 'Permintaan gagal (HTTP ${res.statusCode})',
    );
  }

  Future<LoginResult> login(String identifier, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/v1/auth/login'),
      headers: _headers,
      body: jsonEncode({'identifier': identifier, 'password': password}),
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    final result = LoginResult.fromJson(data);
    token = result.token;
    return result;
  }

  Future<ProfileResponseModel> getProfile() async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/v1/auth/profile'),
      headers: _headers,
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return ProfileResponseModel.fromJson(data);
  }

  Future<ProfileResponseModel> updateProfile({
    String? fullName,
    String? phone,
    String? department,
    String? newPassword,
  }) async {
    final res = await http.patch(
      Uri.parse('$baseUrl/api/v1/auth/profile'),
      headers: _headers,
      body: jsonEncode({
        'full_name': ?fullName,
        'phone': ?phone,
        'department': ?department,
        if (newPassword != null && newPassword.isNotEmpty)
          'new_password': newPassword,
      }),
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return ProfileResponseModel.fromJson(data);
  }

  Future<CalendarMonthResponse> getCalendarMonth(String month) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/v1/calendar?month=$month'),
      headers: _headers,
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return CalendarMonthResponse.fromJson(data);
  }

  Future<List<FacilityScheduleSummary>> listFacilities(String date) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/v1/facilities?date=$date'),
      headers: _headers,
    );
    final list = _decodeResponse(res) as List<dynamic>;
    return list
        .map((e) => FacilityScheduleSummary.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<AvailabilityResponse> checkAvailability(
    String facilityId,
    String date,
  ) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/v1/facilities/$facilityId/availability?date=$date'),
      headers: _headers,
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return AvailabilityResponse.fromJson(data);
  }

  Future<BookingModel> createBooking({
    required String facilityId,
    required String date,
    required int slotHour,
    String? notes,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/v1/bookings'),
      headers: _headers,
      body: jsonEncode({
        'facility_id': facilityId,
        'booking_date': date,
        'slot_hour': slotHour,
        if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
      }),
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return BookingModel.fromJson(data['booking'] as Map<String, dynamic>);
  }

  Future<BookingModel> updateBooking({
    required String bookingId,
    String? facilityId,
    String? date,
    int? slotHour,
    String? notes,
  }) async {
    final res = await http.patch(
      Uri.parse('$baseUrl/api/v1/bookings/$bookingId'),
      headers: _headers,
      body: jsonEncode({
        'facility_id': ?facilityId,
        'booking_date': ?date,
        'slot_hour': ?slotHour,
        'notes': ?notes,
      }),
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return BookingModel.fromJson(data['booking'] as Map<String, dynamic>);
  }

  Future<BookingModel> checkInBooking(String bookingId) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/v1/bookings/$bookingId/check-in'),
      headers: _headers,
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return BookingModel.fromJson(data['booking'] as Map<String, dynamic>);
  }

  Future<List<BookingModel>> listBookings({bool all = false}) async {
    final query = all ? '?scope=all' : '';
    final res = await http.get(
      Uri.parse('$baseUrl/api/v1/bookings/me$query'),
      headers: _headers,
    );
    final list = _decodeResponse(res) as List<dynamic>;
    return list
        .map((e) => BookingModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<BookingModel> cancelBooking(String bookingId) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/v1/bookings/$bookingId/cancel'),
      headers: _headers,
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return BookingModel.fromJson(data['booking'] as Map<String, dynamic>);
  }

  Future<SportsFacility> updateFacility({
    required String facilityId,
    String? name,
    String? location,
    String? status,
    String? maintenanceNote,
    int? openHour,
    int? closeHour,
  }) async {
    final res = await http.patch(
      Uri.parse('$baseUrl/api/v1/admin/facilities/$facilityId'),
      headers: _headers,
      body: jsonEncode({
        'name': ?name,
        'location': ?location,
        'status': ?status,
        'maintenance_note': ?maintenanceNote,
        'open_hour': ?openHour,
        'close_hour': ?closeHour,
      }),
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return SportsFacility.fromJson(data);
  }

  Future<SportsFacility> createFacility({
    required String name,
    required String sportType,
    required String location,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/v1/admin/facilities'),
      headers: _headers,
      body: jsonEncode({
        'name': name,
        'sport_type': sportType,
        'location': location,
      }),
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return SportsFacility.fromJson(data);
  }

  Future<ReportModel> generateReport({
    required String type,
    required String period,
  }) async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/v1/reports?type=$type&period=$period'),
      headers: _headers,
    );
    final data = _decodeResponse(res) as Map<String, dynamic>;
    return ReportModel.fromJson(data);
  }
}
