import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const adb = 'C:\\src\\SDK\\platform-tools\\adb.exe';
const packageName = 'com.example.college_erp_mobile';

function desc(value: string) {
    return $(`android=new UiSelector().description("${value.replaceAll('"', '\\\"')}")`);
}

async function waitDesc(value: string, timeout = 15000) {
    const element = desc(value);
    await element.waitForDisplayed({ timeout });
    return element;
}

async function editField(index: number, value: string) {
    const field = $(`android=new UiSelector().className("android.widget.EditText").instance(${index})`);
    await field.waitForDisplayed();
    await field.click();
    await field.setValue(value);
}

async function waitSourceText(value: string, timeout = 15000) {
    await driver.waitUntil(async () => (await driver.getPageSource()).includes(value), {
        timeout,
        timeoutMsg: `Page source did not contain "${value}"`
    });
}

async function openDrawer() {
    await waitDesc('Open navigation menu');
    await desc('Open navigation menu').click();
    await driver.pause(500);
}

async function drawerItem(value: string) {
    await openDrawer();
    await waitDesc(value);
    await desc(value).click();
    await driver.pause(700);
}

async function clearAndLaunch() {
    execFileSync(adb, ['-s', 'emulator-5554', 'shell', 'pm', 'clear', packageName]);
    execFileSync(adb, ['-s', 'emulator-5554', 'shell', 'am', 'start', '-n', `${packageName}/.MainActivity`]);
    await driver.pause(1500);
}

describe('Skillora ERP Android smoke and role automation', () => {
    before(async () => {
        fs.mkdirSync('./results/logs', { recursive: true });
        await clearAndLaunch();
    });

    it('shows login validation and blocks invalid credentials', async () => {
        await waitDesc('Welcome back.\nYour workspace awaits.');
        await editField(0, 'not-an-email');
        await editField(1, 'wrong');
        await desc('Sign in').click();
        await waitSourceText('Enter a valid email address.');
    });

    it('logs in as Teacher and opens role modules', async () => {
        const teacherAccount = $(
            'android=new UiSelector().descriptionContains("Teacher").descriptionContains("Classes and assigned batches")'
        );
        await teacherAccount.waitForDisplayed();
        await teacherAccount.click();

        await editField(1, '12345678');
        await desc('Sign in').click();
        await waitSourceText('Teacher Dashboard');

        for (const module of ['My Timetable', 'My Batches', 'My Students', 'Attendance', 'My Courses & Materials', 'Assignments', 'Live Classes', 'My Profile']) {
            await drawerItem(module);
            await driver.pause(300);
            const source = await driver.getPageSource();
            expect(source).not.toContain('This module is not available');
        }

        await drawerItem('Dashboard');
        await waitDesc('Teacher Dashboard');
    });

    it('preserves Teacher read-only/permission boundaries', async () => {
        await drawerItem('My Courses & Materials');
        const source = await driver.getPageSource();
        expect(source).not.toContain('Add material');
        expect(source).not.toContain('Publish');
        expect(source).not.toContain('Upload');

        await drawerItem('My Students');
        const studentSource = await driver.getPageSource();
        expect(studentSource).not.toContain('studentId');
        expect(studentSource).not.toContain('Fees');
    });

    it('logs out Teacher, logs in Student, and navigates modules', async () => {
        await openDrawer();
        await waitDesc('Sign out');
        await desc('Sign out').click();
        await waitDesc('Welcome back.\nYour workspace awaits.');

        const studentAccount = $(
            'android=new UiSelector().descriptionContains("Student").descriptionContains("Student portal workspace")'
        );
        await studentAccount.waitForDisplayed();
        await studentAccount.click();
        await editField(1, '12345678');
        await desc('Sign in').click();
        await waitSourceText('Student Dashboard');

        for (const module of ['My Courses', 'My Batches', 'Attendance', 'My Timetable', 'Assignments', 'Live Classes', 'Fees & Receipts', 'Notes & Downloads', 'My Profile']) {
            await drawerItem(module);
            await driver.pause(300);
            const source = await driver.getPageSource();
            expect(source).not.toContain('This module is not available');
        }
    });

    it('logs out Student successfully', async () => {
        await openDrawer();
        await waitDesc('Sign out');
        await desc('Sign out').click();
        await waitDesc('Welcome back.\nYour workspace awaits.');
    });

    after(async () => {
        try {
            const log = execFileSync(adb, ['-s', 'emulator-5554', 'logcat', '-d', '-t', '3000'], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
            fs.writeFileSync('./results/logs/appium-adb.log', log);
        } catch {
            fs.writeFileSync('./results/logs/appium-adb.log', 'Unable to collect adb logcat');
        }
    });
});
