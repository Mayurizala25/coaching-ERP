export const config: any = {
    runner: 'local',
    tsConfigPath: './tsconfig.json',
    specs: ['./specs/**/*.e2e.ts'],
    exclude: [],
    maxInstances: 1,
    capabilities: [{
        platformName: 'Android',
        'appium:automationName': 'UiAutomator2',
        'appium:deviceName': 'Android Emulator',
        'appium:udid': 'emulator-5554',
        'appium:appPackage': 'com.example.college_erp_mobile',
        'appium:appActivity': '.MainActivity',
        'appium:noReset': false,
        'appium:autoGrantPermissions': true,
        'appium:newCommandTimeout': 240
    }],
    logLevel: 'info',
    bail: 0,
    waitforTimeout: 10000,
    connectionRetryTimeout: 120000,
    connectionRetryCount: 2,
    hostname: '127.0.0.1',
    port: 4723,
    path: '/',
    framework: 'mocha',
    reporters: [
        'spec',
        ['junit', { outputDir: './results', outputFileFormat: (options: any) => `wdio-${options.cid}.xml` }]
    ],
    mochaOpts: { ui: 'bdd', timeout: 120000 },
    afterTest: async function(_test: unknown, _context: unknown, { error: _error, passed }: { error?: unknown; passed: boolean }) {
        if (!passed) {
            const fs = await import('node:fs');
            fs.mkdirSync('./results/screenshots', { recursive: true });
            await driver.saveScreenshot(`./results/screenshots/${Date.now()}-failure.png`);
        }
    },
    onPrepare: async () => {
        const { execFileSync } = await import('node:child_process');
        execFileSync('C:\\src\\SDK\\platform-tools\\adb.exe', ['-s', 'emulator-5554', 'shell', 'pm', 'clear', 'com.example.college_erp_mobile']);
    }
};
