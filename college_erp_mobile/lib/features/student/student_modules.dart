import 'package:flutter/material.dart';

class StudentModule {
  const StudentModule({
    required this.id,
    required this.label,
    required this.icon,
    this.showInMenu = true,
  });

  final String id;
  final String label;
  final IconData icon;
  final bool showInMenu;
}

const studentModules = <StudentModule>[
  StudentModule(
    id: 'dashboard',
    label: 'Dashboard',
    icon: Icons.dashboard_outlined,
  ),
  StudentModule(
    id: 'my-courses',
    label: 'My Courses',
    icon: Icons.menu_book_outlined,
  ),
  StudentModule(
    id: 'my-batches',
    label: 'My Batches',
    icon: Icons.groups_2_outlined,
  ),
  StudentModule(
    id: 'my-attendance',
    label: 'Attendance',
    icon: Icons.fact_check_outlined,
  ),
  StudentModule(
    id: 'my-timetable',
    label: 'My Timetable',
    icon: Icons.calendar_month_outlined,
  ),
  StudentModule(
    id: 'assignments',
    label: 'Assignments',
    icon: Icons.assignment_outlined,
  ),
  StudentModule(
    id: 'live-classes',
    label: 'Live Classes',
    icon: Icons.videocam_outlined,
  ),
  StudentModule(
    id: 'fees',
    label: 'Fees & Receipts',
    icon: Icons.receipt_long_outlined,
  ),
  StudentModule(
    id: 'study-materials',
    label: 'Notes & Downloads',
    icon: Icons.download_outlined,
  ),
  StudentModule(
    id: 'notifications',
    label: 'Notifications',
    icon: Icons.notifications_none_outlined,
    showInMenu: false,
  ),
  StudentModule(
    id: 'my-profile',
    label: 'My Profile',
    icon: Icons.person_outline,
  ),
];
