import 'package:flutter/material.dart';

class TeacherModule {
  const TeacherModule({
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

const teacherModules = <TeacherModule>[
  TeacherModule(
    id: 'dashboard',
    label: 'Dashboard',
    icon: Icons.dashboard_outlined,
  ),
  TeacherModule(
    id: 'my-timetable',
    label: 'My Timetable',
    icon: Icons.calendar_month_outlined,
  ),
  TeacherModule(
    id: 'my-batches',
    label: 'My Batches',
    icon: Icons.groups_2_outlined,
  ),
  TeacherModule(
    id: 'my-students',
    label: 'My Students',
    icon: Icons.people_outline,
  ),
  TeacherModule(
    id: 'attendance',
    label: 'Attendance',
    icon: Icons.fact_check_outlined,
  ),
  TeacherModule(
    id: 'my-courses',
    label: 'My Courses & Materials',
    icon: Icons.menu_book_outlined,
  ),
  TeacherModule(
    id: 'course-content',
    label: 'Course Content',
    icon: Icons.library_books_outlined,
    showInMenu: false,
  ),
  TeacherModule(
    id: 'study-materials',
    label: 'Study Materials',
    icon: Icons.folder_outlined,
    showInMenu: false,
  ),
  TeacherModule(
    id: 'assignments',
    label: 'Assignments',
    icon: Icons.assignment_outlined,
  ),
  TeacherModule(
    id: 'live-classes',
    label: 'Live Classes',
    icon: Icons.videocam_outlined,
  ),
  TeacherModule(
    id: 'notifications',
    label: 'Notifications',
    icon: Icons.notifications_none_outlined,
    showInMenu: false,
  ),
  TeacherModule(
    id: 'my-profile',
    label: 'My Profile',
    icon: Icons.person_outline,
  ),
];
