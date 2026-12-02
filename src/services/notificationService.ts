import { ActivityLog, Notification } from '../types';
import { getDatabase, updateDatabase } from './storageService';

export function getNotificationsByUser(userId: string): Notification[] {
  return getDatabase()
    .notifications.filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getUnreadNotificationCount(userId: string): number {
  return getNotificationsByUser(userId).filter((n) => !n.isRead).length;
}

export function markNotificationAsRead(notificationId: string): void {
  updateDatabase((db) => ({
    ...db,
    notifications: db.notifications.map((n) =>
      n.id === notificationId ? { ...n, isRead: true } : n
    ),
  }));
}

export function markAllNotificationsAsRead(userId: string): void {
  updateDatabase((db) => ({
    ...db,
    notifications: db.notifications.map((n) =>
      n.userId === userId ? { ...n, isRead: true } : n
    ),
  }));
}

export function getActivityLogs(userId?: string): ActivityLog[] {
  const logs = getDatabase().activityLogs;
  const list = userId ? logs.filter((l) => l.userId === userId) : logs;
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
