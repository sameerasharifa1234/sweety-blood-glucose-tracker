import { Router } from 'express';
import { asyncHandler, authMiddleware } from './middleware';

// Repositories & Services
import { TypeOrmUserRepository } from '../adapters/repositories/TypeOrmUserRepository';
import { TypeOrmReadingRepository } from '../adapters/repositories/TypeOrmReadingRepository';
import { TypeOrmNotificationRepository } from '../adapters/repositories/TypeOrmNotificationRepository';
import { TypeOrmOtpRepository } from '../adapters/repositories/TypeOrmOtpRepository';
import { EmailService } from '../infrastructure/emailService';
import { SupabaseStorageService } from '../infrastructure/supabaseStorage';

// Use Cases - Auth
import { RegisterUserUseCase } from '../application/usecases/auth/RegisterUserUseCase';
import { LoginUserUseCase } from '../application/usecases/auth/LoginUserUseCase';
import { ForgotPasswordUseCase } from '../application/usecases/auth/ForgotPasswordUseCase';
import { ResetPasswordUseCase } from '../application/usecases/auth/ResetPasswordUseCase';

// Use Cases - User
import { GetUserProfileUseCase } from '../application/usecases/user/GetUserProfileUseCase';
import { UpdateUserProfileUseCase } from '../application/usecases/user/UpdateUserProfileUseCase';
import { UploadAvatarUseCase } from '../application/usecases/user/UploadAvatarUseCase';

// Use Cases - Readings
import { CreateReadingUseCase } from '../application/usecases/readings/CreateReadingUseCase';
import { GetReadingsUseCase } from '../application/usecases/readings/GetReadingsUseCase';
import { GetReadingByIdUseCase } from '../application/usecases/readings/GetReadingByIdUseCase';
import { UpdateReadingUseCase } from '../application/usecases/readings/UpdateReadingUseCase';
import { DeleteReadingUseCase } from '../application/usecases/readings/DeleteReadingUseCase';

// Use Cases - Dashboard & Reports
import { GetDashboardStatsUseCase } from '../application/usecases/dashboard/GetDashboardStatsUseCase';
import { GetRecentReadingsUseCase } from '../application/usecases/dashboard/GetRecentReadingsUseCase';
import { GetReportsUseCase } from '../application/usecases/reports/GetReportsUseCase';

// Use Cases - Notifications
import { GetNotificationsUseCase } from '../application/usecases/notifications/GetNotificationsUseCase';
import { MarkNotificationReadUseCase } from '../application/usecases/notifications/MarkNotificationReadUseCase';
import { DailyReminderJobUseCase } from '../application/usecases/notifications/DailyReminderJobUseCase';
import { initializeBullMQ, scheduleDailyReminderJob } from '../infrastructure/queue/bullmq';

// Use Cases - Doctor
import { GetAssignedPatientsUseCase } from '../application/usecases/doctor/GetAssignedPatientsUseCase';
import { AssignPatientToDoctorUseCase } from '../application/usecases/doctor/AssignPatientToDoctorUseCase';
import { GetPatientReportForDoctorUseCase } from '../application/usecases/doctor/GetPatientReportForDoctorUseCase';

// Controllers
import { AuthController } from '../adapters/controllers/AuthController';
import { UserController } from '../adapters/controllers/UserController';
import { ReadingController } from '../adapters/controllers/ReadingController';
import { DashboardController } from '../adapters/controllers/DashboardController';
import { ReportController } from '../adapters/controllers/ReportController';
import { NotificationController } from '../adapters/controllers/NotificationController';
import { DoctorController } from '../adapters/controllers/DoctorController';

export function createApiRouter(): Router {
  const router = Router();

  // 1. Dependency Injection Wiring
  const userRepo = new TypeOrmUserRepository();
  const readingRepo = new TypeOrmReadingRepository();
  const notificationRepo = new TypeOrmNotificationRepository();
  const otpRepo = new TypeOrmOtpRepository();
  const emailService = new EmailService();
  const storageService = new SupabaseStorageService();

  // Auth
  const registerUseCase = new RegisterUserUseCase(userRepo);
  const loginUseCase = new LoginUserUseCase(userRepo);
  const forgotPasswordUseCase = new ForgotPasswordUseCase(userRepo, otpRepo, emailService);
  const resetPasswordUseCase = new ResetPasswordUseCase(userRepo, otpRepo);
  const authController = new AuthController(
    registerUseCase,
    loginUseCase,
    forgotPasswordUseCase,
    resetPasswordUseCase
  );

  // User
  const getProfileUseCase = new GetUserProfileUseCase(userRepo);
  const updateProfileUseCase = new UpdateUserProfileUseCase(userRepo);
  const uploadAvatarUseCase = new UploadAvatarUseCase(userRepo, storageService);
  const userController = new UserController(getProfileUseCase, updateProfileUseCase, uploadAvatarUseCase);

  // Readings
  const createReadingUseCase = new CreateReadingUseCase(readingRepo, notificationRepo);
  const getReadingsUseCase = new GetReadingsUseCase(readingRepo);
  const getReadingByIdUseCase = new GetReadingByIdUseCase(readingRepo);
  const updateReadingUseCase = new UpdateReadingUseCase(readingRepo, notificationRepo);
  const deleteReadingUseCase = new DeleteReadingUseCase(readingRepo);
  const readingController = new ReadingController(
    createReadingUseCase,
    getReadingsUseCase,
    getReadingByIdUseCase,
    updateReadingUseCase,
    deleteReadingUseCase,
    readingRepo
  );

  // Dashboard
  const statsUseCase = new GetDashboardStatsUseCase(readingRepo);
  const recentUseCase = new GetRecentReadingsUseCase(readingRepo);
  const dashboardController = new DashboardController(statsUseCase, recentUseCase);

  // Reports
  const reportsUseCase = new GetReportsUseCase(readingRepo);
  const reportController = new ReportController(reportsUseCase);

  // Notifications
  const getNotificationsUseCase = new GetNotificationsUseCase(notificationRepo, readingRepo);
  const markReadUseCase = new MarkNotificationReadUseCase(notificationRepo);
  const notificationController = new NotificationController(
    getNotificationsUseCase,
    markReadUseCase
  );

  // Doctor Role
  const getAssignedPatientsUseCase = new GetAssignedPatientsUseCase(userRepo);
  const assignPatientUseCase = new AssignPatientToDoctorUseCase(userRepo);
  const getPatientReportUseCase = new GetPatientReportForDoctorUseCase(userRepo, reportsUseCase);
  const doctorController = new DoctorController(
    getAssignedPatientsUseCase,
    assignPatientUseCase,
    getPatientReportUseCase,
    userRepo
  );

  // BullMQ Daily Reminder Background Job
  const dailyReminderJobUseCase = new DailyReminderJobUseCase(userRepo, readingRepo, notificationRepo);
  initializeBullMQ(dailyReminderJobUseCase);

  // 2. Health Check
  router.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 3. Auth Routes (Public)
  router.post('/auth/register', asyncHandler(authController.register));
  router.post('/auth/login', asyncHandler(authController.login));
  router.post('/auth/forgot-password', asyncHandler(authController.forgotPassword));
  router.post('/auth/reset-password', asyncHandler(authController.resetPassword));

  // 4. User Profile Routes (Protected)
  router.get('/user/profile', authMiddleware, asyncHandler(userController.getProfile));
  router.put('/user/profile', authMiddleware, asyncHandler(userController.updateProfile));
  router.post('/user/avatar', authMiddleware, asyncHandler(userController.uploadAvatar));

  // 5. Readings Routes (Protected)
  router.post('/readings', authMiddleware, asyncHandler(readingController.create));
  router.get('/readings', authMiddleware, asyncHandler(readingController.getPaginated));
  router.get('/readings/calendar', authMiddleware, asyncHandler(readingController.getCalendarReadings));
  router.get('/readings/:id', authMiddleware, asyncHandler(readingController.getById));
  router.put('/readings/:id', authMiddleware, asyncHandler(readingController.update));
  router.delete('/readings/:id', authMiddleware, asyncHandler(readingController.delete));

  // 6. Dashboard Routes (Protected)
  router.get('/dashboard/stats', authMiddleware, asyncHandler(dashboardController.getStats));
  router.get('/dashboard/recent', authMiddleware, asyncHandler(dashboardController.getRecent));

  // 7. Reports Routes (Protected)
  router.get('/reports/daily', authMiddleware, asyncHandler(reportController.getDaily));
  router.get('/reports/weekly', authMiddleware, asyncHandler(reportController.getWeekly));
  router.get('/reports/monthly', authMiddleware, asyncHandler(reportController.getMonthly));
  router.get('/reports/yearly', authMiddleware, asyncHandler(reportController.getYearly));
  router.get('/reports/custom', authMiddleware, asyncHandler(reportController.getCustom));

  // 8. Notifications Routes (Protected)
  router.get('/notifications', authMiddleware, asyncHandler(notificationController.getAll));
  router.patch('/notifications/read-all', authMiddleware, asyncHandler(notificationController.markAllAsRead));
  router.patch('/notifications/:id/read', authMiddleware, asyncHandler(notificationController.markAsRead));

  // 9. Doctor Role Routes (Protected)
  router.get('/doctor/patients', authMiddleware, asyncHandler(doctorController.getAssignedPatients));
  router.post('/doctor/assign', authMiddleware, asyncHandler(doctorController.assignPatient));
  router.get('/doctor/patients/:patientId/reports', authMiddleware, asyncHandler(doctorController.getPatientReport));
  router.post('/doctor/set-role', authMiddleware, asyncHandler(doctorController.setRole));

  // 10. BullMQ Background Job Trigger Route
  router.post('/jobs/trigger-daily-reminders', asyncHandler(async (req, res) => {
    await scheduleDailyReminderJob(req.body.targetDate);
    const result = await dailyReminderJobUseCase.execute(req.body.targetDate);
    res.status(200).json({
      success: true,
      message: 'Daily reminder job executed successfully.',
      data: result,
    });
  }));

  return router;
}
