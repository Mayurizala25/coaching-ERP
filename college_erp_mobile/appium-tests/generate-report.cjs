const fs = require('node:fs');

const junitFiles = fs.existsSync('./results')
    ? fs.readdirSync('./results').filter((name) => name.endsWith('.xml'))
    : [];

const lines = [
    '# Skillora ERP Android Appium Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    `JUnit result files: ${junitFiles.length}`,
    '',
    '- Target: Android emulator-5554',
    '- Appium: 127.0.0.1:4723',
    '- Package: com.example.college_erp_mobile',
    '- Screenshots/logs: see `results/screenshots` and `results/logs`',
];

for (const file of junitFiles) {
    const xml = fs.readFileSync(`./results/${file}`, 'utf8');
    const root = xml.match(/<testsuites[^>]*tests="(\d+)"[^>]*failures="(\d+)"/);
    const tests = root ? Number(root[1]) : 0;
    const failures = root ? Number(root[2]) : 0;
    lines.push(`- ${file}: ${tests} tests, ${failures} failures`);
}

fs.writeFileSync('./TEST_REPORT.md', `${lines.join('\n')}\n`);
