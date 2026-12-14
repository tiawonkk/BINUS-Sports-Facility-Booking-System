class UserModel {
  final String id;
  final String identifier;
  final String email;
  final String fullName;
  final String role;
  final String status;
  final String? phone;
  final String? department;

  const UserModel({
    required this.id,
    required this.identifier,
    required this.email,
    required this.fullName,
    required this.role,
    required this.status,
    this.phone,
    this.department,
  });

  factory UserModel.fromJson(Map<String, dynamic> j) => UserModel(
        id: j['id'] as String,
        identifier: j['identifier'] as String,
        email: j['email'] as String,
        fullName: j['full_name'] as String,
        role: j['role'] as String,
        status: j['status'] as String,
        phone: j['phone'] as String?,
        department: j['department'] as String?,
      );

  bool get isAdmin => role == 'admin';
  bool get isFacilityManager => role == 'facility_manager';
  bool get canViewReports => isAdmin || isFacilityManager;
  bool get canBook => role == 'student' || role == 'lecturer' || role == 'staff';

  String get roleLabel {
    switch (role) {
      case 'student':
        return 'Mahasiswa';
      case 'lecturer':
        return 'Dosen';
      case 'staff':
        return 'Staf';
      case 'admin':
        return 'Administrator GOR';
      case 'facility_manager':
        return 'Facility Manager';
      default:
        return role;
    }
  }

  String get initials {
    final parts = fullName.trim().split(RegExp(r'\s+'));
    if (parts.length >= 2) {
      return '${parts.first[0]}${parts[1][0]}'.toUpperCase();
    }
    return fullName.substring(0, fullName.length >= 2 ? 2 : 1).toUpperCase();
  }
}

class UserStatsModel {
  final int totalBookings;
  final int activeBookings;
  final int checkedInBookings;
  final int completedBookings;
  final int cancelledBookings;
  final String? favoriteFacility;

  const UserStatsModel({
    required this.totalBookings,
    required this.activeBookings,
    required this.checkedInBookings,
    required this.completedBookings,
    required this.cancelledBookings,
    this.favoriteFacility,
  });

  factory UserStatsModel.fromJson(Map<String, dynamic> j) => UserStatsModel(
        totalBookings: j['total_bookings'] as int,
        activeBookings: j['active_bookings'] as int,
        checkedInBookings: j['checked_in_bookings'] as int,
        completedBookings: j['completed_bookings'] as int,
        cancelledBookings: j['cancelled_bookings'] as int,
        favoriteFacility: j['favorite_facility'] as String?,
      );
}

class ProfileResponseModel {
  final UserModel user;
  final UserStatsModel stats;

  const ProfileResponseModel({required this.user, required this.stats});

  factory ProfileResponseModel.fromJson(Map<String, dynamic> j) =>
      ProfileResponseModel(
        user: UserModel.fromJson(j['user'] as Map<String, dynamic>),
        stats: UserStatsModel.fromJson(j['stats'] as Map<String, dynamic>),
      );
}

class LoginResult {
  final String token;
  final String access;
  final UserModel user;

  const LoginResult({
    required this.token,
    required this.access,
    required this.user,
  });

  factory LoginResult.fromJson(Map<String, dynamic> j) => LoginResult(
        token: j['token'] as String,
        access: j['access'] as String,
        user: UserModel.fromJson(j['user'] as Map<String, dynamic>),
      );
}

class SlotInfo {
  final int slotHour;
  final String label;
  final String status; // available | booked | my_booking | maintenance | past
  final String? bookingId;

  const SlotInfo({
    required this.slotHour,
    required this.label,
    required this.status,
    this.bookingId,
  });

  factory SlotInfo.fromJson(Map<String, dynamic> j) => SlotInfo(
        slotHour: j['slot_hour'] as int,
        label: j['label'] as String,
        status: j['status'] as String,
        bookingId: j['booking_id'] as String?,
      );
}

class SportsFacility {
  final String id;
  final String name;
  final String sportType;
  final String location;
  final String status;
  final String? maintenanceNote;
  final int openHour;
  final int closeHour;

  const SportsFacility({
    required this.id,
    required this.name,
    required this.sportType,
    required this.location,
    required this.status,
    this.maintenanceNote,
    required this.openHour,
    required this.closeHour,
  });

  factory SportsFacility.fromJson(Map<String, dynamic> j) => SportsFacility(
        id: j['id'] as String,
        name: j['name'] as String,
        sportType: j['sport_type'] as String,
        location: j['location'] as String,
        status: j['status'] as String,
        maintenanceNote: j['maintenance_note'] as String?,
        openHour: j['open_hour'] as int,
        closeHour: j['close_hour'] as int,
      );

  bool get isActive => status == 'active';
}

class FacilityScheduleSummary {
  final SportsFacility facility;
  final String date;
  final int availableCount;
  final int totalSlots;
  final List<SlotInfo> slots;

  const FacilityScheduleSummary({
    required this.facility,
    required this.date,
    required this.availableCount,
    required this.totalSlots,
    required this.slots,
  });

  factory FacilityScheduleSummary.fromJson(Map<String, dynamic> j) =>
      FacilityScheduleSummary(
        facility: SportsFacility.fromJson(j),
        date: j['date'] as String,
        availableCount: j['available_count'] as int,
        totalSlots: j['total_slots'] as int,
        slots: (j['slots'] as List<dynamic>)
            .map((e) => SlotInfo.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class AvailabilityResponse {
  final SportsFacility facility;
  final String date;
  final List<SlotInfo> slots;

  const AvailabilityResponse({
    required this.facility,
    required this.date,
    required this.slots,
  });

  factory AvailabilityResponse.fromJson(Map<String, dynamic> j) =>
      AvailabilityResponse(
        facility:
            SportsFacility.fromJson(j['facility'] as Map<String, dynamic>),
        date: j['date'] as String,
        slots: (j['slots'] as List<dynamic>)
            .map((e) => SlotInfo.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class CalendarDaySummary {
  final String date;
  final int totalBooked;
  final int myBookings;
  final int availableSlots;

  const CalendarDaySummary({
    required this.date,
    required this.totalBooked,
    required this.myBookings,
    required this.availableSlots,
  });

  factory CalendarDaySummary.fromJson(Map<String, dynamic> j) =>
      CalendarDaySummary(
        date: j['date'] as String,
        totalBooked: j['total_booked'] as int,
        myBookings: j['my_bookings'] as int,
        availableSlots: j['available_slots'] as int,
      );
}

class CalendarMonthResponse {
  final String month;
  final List<CalendarDaySummary> days;

  const CalendarMonthResponse({required this.month, required this.days});

  factory CalendarMonthResponse.fromJson(Map<String, dynamic> j) =>
      CalendarMonthResponse(
        month: j['month'] as String,
        days: (j['days'] as List<dynamic>)
            .map((e) => CalendarDaySummary.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class BookingModel {
  final String id;
  final String bookingCode;
  final String userId;
  final String userName;
  final String userIdentifier;
  final String facilityId;
  final String facilityName;
  final String facilityLocation;
  final String bookingDate;
  final int slotHour;
  final String timeSlot;
  final String status;
  final String? notes;
  final String? checkedInAt;
  final String createdAt;
  final String? cancelledAt;

  const BookingModel({
    required this.id,
    required this.bookingCode,
    required this.userId,
    required this.userName,
    required this.userIdentifier,
    required this.facilityId,
    required this.facilityName,
    required this.facilityLocation,
    required this.bookingDate,
    required this.slotHour,
    required this.timeSlot,
    required this.status,
    this.notes,
    this.checkedInAt,
    required this.createdAt,
    this.cancelledAt,
  });

  bool get isCheckedIn => checkedInAt != null && checkedInAt!.isNotEmpty;

  factory BookingModel.fromJson(Map<String, dynamic> j) => BookingModel(
        id: j['id'] as String,
        bookingCode: j['booking_code'] as String,
        userId: j['user_id'] as String,
        userName: j['user_name'] as String,
        userIdentifier: j['user_identifier'] as String,
        facilityId: j['facility_id'] as String,
        facilityName: j['facility_name'] as String,
        facilityLocation: j['facility_location'] as String,
        bookingDate: j['booking_date'] as String,
        slotHour: j['slot_hour'] as int,
        timeSlot: j['time_slot'] as String,
        status: j['status'] as String,
        notes: j['notes'] as String?,
        checkedInAt: j['checked_in_at'] as String?,
        createdAt: j['created_at'] as String,
        cancelledAt: j['cancelled_at'] as String?,
      );
}

class FacilityReportRow {
  final String facilityId;
  final String facilityName;
  final int totalBookings;
  final int activeOrCompleted;
  final int cancelled;
  final double utilizationPct;

  const FacilityReportRow({
    required this.facilityId,
    required this.facilityName,
    required this.totalBookings,
    required this.activeOrCompleted,
    required this.cancelled,
    required this.utilizationPct,
  });

  factory FacilityReportRow.fromJson(Map<String, dynamic> j) =>
      FacilityReportRow(
        facilityId: j['facility_id'] as String,
        facilityName: j['facility_name'] as String,
        totalBookings: j['total_bookings'] as int,
        activeOrCompleted: j['active_or_completed'] as int,
        cancelled: j['cancelled'] as int,
        utilizationPct: (j['utilization_pct'] as num).toDouble(),
      );
}

class ReportModel {
  final String reportType;
  final String period;
  final int totalBookings;
  final int activeBookings;
  final int cancelledBookings;
  final double overallUtilizationPct;
  final String? peakSlot;
  final List<FacilityReportRow> byFacility;
  final List<BookingModel> records;

  const ReportModel({
    required this.reportType,
    required this.period,
    required this.totalBookings,
    required this.activeBookings,
    required this.cancelledBookings,
    required this.overallUtilizationPct,
    this.peakSlot,
    required this.byFacility,
    required this.records,
  });

  factory ReportModel.fromJson(Map<String, dynamic> j) => ReportModel(
        reportType: j['report_type'] as String,
        period: j['period'] as String,
        totalBookings: j['total_bookings'] as int,
        activeBookings: j['active_bookings'] as int,
        cancelledBookings: j['cancelled_bookings'] as int,
        overallUtilizationPct: (j['overall_utilization_pct'] as num).toDouble(),
        peakSlot: j['peak_slot'] as String?,
        byFacility: (j['by_facility'] as List<dynamic>)
            .map((e) => FacilityReportRow.fromJson(e as Map<String, dynamic>))
            .toList(),
        records: (j['records'] as List<dynamic>)
            .map((e) => BookingModel.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}
