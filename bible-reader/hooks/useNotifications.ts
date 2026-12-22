
import { useState, useEffect, useCallback } from 'react';
import { NotificationSettings } from '../types';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = Capacitor.isNativePlatform();

const STORAGE_KEY = 'bible-reader-notifications';

const defaultSettings: NotificationSettings = {
    dailyReminder: false,
    dailyReminderTime: '08:00',
    prayerReminders: []
};

export const useNotifications = () => {
    const [settings, setSettings] = useState<NotificationSettings>(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : defaultSettings;
    });
    const [permission, setPermission] = useState<NotificationPermission>('default');

    useEffect(() => {
        if (isNative) { LocalNotifications.checkPermissions().then(r => setPermission(r.display === 'granted' ? 'granted' : 'default')).catch(() => {}); }
        else if ('Notification' in window) setPermission(Notification.permission);
    }, []);

    // Native apps: schedule real OS notifications so reminders fire even when the app is closed.
    useEffect(() => {
        if (!isNative || permission !== 'granted') return;
        (async () => {
            try {
                const pending = await LocalNotifications.getPending();
                if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
                const hm = (t: string) => { const [h, m] = t.split(':').map(Number); return { hour: h, minute: m }; };
                const list = [];
                if (settings.dailyReminder) list.push({ id: 1, title: 'Daily Word', body: "It's time for your daily scripture reading.", schedule: { on: hm(settings.dailyReminderTime), allowWhileIdle: true } });
                settings.prayerReminders.forEach((t, i) => list.push({ id: 100 + i, title: 'Prayer Time', body: 'Take a moment to pray.', schedule: { on: hm(t), allowWhileIdle: true } }));
                if (list.length) await LocalNotifications.schedule({ notifications: list });
            } catch (e) { console.warn('[Notifications] scheduling failed', e); }
        })();
    }, [settings, permission]);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }, [settings]);

    const requestPermission = useCallback(async () => {
        if (isNative) {
            const r = await LocalNotifications.requestPermissions();
            const ok = r.display === 'granted';
            setPermission(ok ? 'granted' : 'denied');
            return ok;
        }
        if (!('Notification' in window)) {
            alert("This browser does not support notifications.");
            return false;
        }
        const result = await Notification.requestPermission();
        setPermission(result);
        return result === 'granted';
    }, []);

    const updateSettings = useCallback((newSettings: NotificationSettings) => {
        setSettings(newSettings);
    }, []);

    // Check loop (runs every minute to see if a notification should fire while app is open)
    useEffect(() => {
        if (isNative) return; // the OS delivers these
        const checkNotifications = () => {
            if (permission !== 'granted') return;

            const now = new Date();
            const currentHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

            // Daily Reminder
            if (settings.dailyReminder && settings.dailyReminderTime === currentHM) {
                 // Simple debounce: check if we already notified this minute? 
                 // We'll trust the interval is ~60s. For robust apps, store 'lastNotifiedTime'.
                 new Notification("Daily Word", {
                     body: "It's time for your daily scripture reading.",
                     icon: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg'
                 });
            }

            // Prayer Reminders
            if (settings.prayerReminders.includes(currentHM)) {
                new Notification("Prayer Time", {
                    body: "Take a moment to pray.",
                    icon: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg'
                });
            }
        };

        // Check immediately then every minute
        const interval = setInterval(checkNotifications, 60000);
        return () => clearInterval(interval);
    }, [settings, permission]);

    return {
        settings,
        permission,
        requestPermission,
        updateSettings
    };
};
