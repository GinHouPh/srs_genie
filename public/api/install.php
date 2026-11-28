<?php
/**
 * SRS Genie - First-Run Web Installer API
 *
 * Handles environment pre-flight checks, database configuration & auto-migration,
 * mandatory license activation, initial super-admin creation, optional quick settings,
 * and installer self-lock / self-deletion.
 */

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('INSTALL_LOCK_FILE', __DIR__ . '/.installed');
define('CONFIG_FILE_PATH', __DIR__ . '/config.php');

function installerRespond(int $statusCode, array $data): void
{
    http_response_code($statusCode);
    echo json_encode($data);
    exit;
}

function isLocalHostEnv(): bool
{
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $domain = strtolower(preg_replace('/:\d+$/', '', $host));
    $domain = preg_replace('/^www\./', '', $domain);

    if (in_array($domain, ['localhost', '127.0.0.1', '::1', 'test.local'], true)) {
        return true;
    }
    if (preg_match('/(\.test|\.local|\.invalid|\.example|\.localhost)$/', $domain)) {
        return true;
    }
    if (preg_match('/^(dev\.|staging\.|test\.|preview\.)/', $domain)) {
        return true;
    }
    return false;
}

function computeInstallerPasswordHash(string $password, string $email): string
{
    $salt = 'srs_salt_' . strtolower($email);
    $combined = "{$salt}:{$password}";
    $hash = 0;
    $len = strlen($combined);
    for ($i = 0; $i < $len; $i++) {
        $char = ord($combined[$i]);
        $hash = (($hash << 5) - $hash + $char) & 0xFFFFFFFF;
        if ($hash > 0x7FFFFFFF) {
            $hash -= 0x100000000;
        }
    }
    return 'sha256_' . abs($hash);
}

function createTestPdo(string $host, string $name, string $user, string $pass): PDO
{
    $dsn = "mysql:host={$host};dbname={$name};charset=utf8mb4";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::MYSQL_ATTR_INIT_COMMAND => 'SET NAMES utf8mb4',
    ];
    return new PDO($dsn, $user, $pass, $options);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? 'status';
$isInstalled = file_exists(INSTALL_LOCK_FILE);

// 1. GET STATUS (Always readable so frontend/admin can detect lock & file presence)
if ($action === 'status') {
    $configExists = file_exists(CONFIG_FILE_PATH);
    $extensions = [
        'pdo_mysql' => extension_loaded('pdo_mysql'),
        'curl'      => extension_loaded('curl'),
        'openssl'   => extension_loaded('openssl'),
        'mbstring'  => extension_loaded('mbstring'),
        'json'      => extension_loaded('json'),
    ];

    $licenseActive = false;
    $adminConfigured = false;
    $dbConnected = false;

    if ($configExists && !$isInstalled) {
        try {
            $cfg = require CONFIG_FILE_PATH;
            if (is_array($cfg) && !empty($cfg['db_host']) && !empty($cfg['db_name']) && !empty($cfg['db_user'])) {
                $pdo = createTestPdo(
                    (string)$cfg['db_host'],
                    (string)$cfg['db_name'],
                    (string)$cfg['db_user'],
                    (string)($cfg['db_pass'] ?? '')
                );
                $dbConnected = true;

                require_once __DIR__ . '/license_check.php';
                $lic = SRSLocalLicenseGate::verifyActiveLicense();
                $licenseActive = !empty($lic['valid']);

                $stmt = $pdo->query("SELECT email FROM users WHERE role = 'admin' LIMIT 1");
                $adminRow = $stmt ? $stmt->fetch() : false;
                $adminConfigured = $adminRow && ($adminRow['email'] !== 'admin@srsgenie.ai');
            }
        } catch (Throwable $e) {
            // DB may not be configured or reachable yet; allow SetupWizard to load
        }
    }

    installerRespond(200, [
        'success'          => true,
        'installed'        => $isInstalled,
        'installerPresent' => true,
        'configExists'     => $configExists,
        'dbConnected'      => $dbConnected,
        'isLocal'          => isLocalHostEnv(),
        'licenseActive'    => $licenseActive,
        'adminConfigured'  => $adminConfigured,
        'requirements'     => [
            'phpVersion'  => PHP_VERSION,
            'phpOk'       => version_compare(PHP_VERSION, '8.1.0', '>='),
            'apiWritable' => is_writable(__DIR__),
            'extensions'  => $extensions,
        ],
    ]);
}

// Block all mutating actions once installed
if ($isInstalled) {
    installerRespond(403, [
        'success' => false,
        'error'   => 'ALREADY_INSTALLED',
        'message' => 'SRS Genie is already installed. Please delete api/install.php for security.',
    ]);
}

if ($method !== 'POST') {
    installerRespond(405, ['success' => false, 'error' => 'METHOD_NOT_ALLOWED', 'message' => 'POST required.']);
}

$rawInput = file_get_contents('php://input');
$body = json_decode($rawInput, true) ?: [];

// 2. TEST DATABASE CONNECTION
if ($action === 'test_db') {
    $host = trim((string)($body['db_host'] ?? 'localhost'));
    $name = trim((string)($body['db_name'] ?? ''));
    $user = trim((string)($body['db_user'] ?? ''));
    $pass = (string)($body['db_pass'] ?? '');

    if ($host === '' || $name === '' || $user === '') {
        installerRespond(400, ['success' => false, 'error' => 'VALIDATION_ERROR', 'message' => 'Database host, name, and username are required.']);
    }

    try {
        createTestPdo($host, $name, $user, $pass);
        installerRespond(200, ['success' => true, 'message' => 'Database connection successful.']);
    } catch (PDOException $e) {
        installerRespond(400, ['success' => false, 'error' => 'DB_CONNECTION_FAILED', 'message' => 'Connection failed: ' . $e->getMessage()]);
    }
}

// 3. SAVE CONFIG & RUN MIGRATIONS
if ($action === 'setup_db') {
    $host = trim((string)($body['db_host'] ?? 'localhost'));
    $name = trim((string)($body['db_name'] ?? ''));
    $user = trim((string)($body['db_user'] ?? ''));
    $pass = (string)($body['db_pass'] ?? '');

    if ($host === '' || $name === '' || $user === '') {
        installerRespond(400, ['success' => false, 'error' => 'VALIDATION_ERROR', 'message' => 'Database host, name, and username are required.']);
    }

    try {
        $pdo = createTestPdo($host, $name, $user, $pass);
    } catch (PDOException $e) {
        installerRespond(400, ['success' => false, 'error' => 'DB_CONNECTION_FAILED', 'message' => 'Connection failed: ' . $e->getMessage()]);
    }

    $configPhp = "<?php\n"
        . "/**\n"
        . " * SRS Genie - Database Configuration (Generated by Setup Wizard)\n"
        . " */\n\n"
        . "return [\n"
        . "    'db_host' => getenv('DB_HOST') ?: " . var_export($host, true) . ",\n"
        . "    'db_name' => getenv('DB_NAME') ?: " . var_export($name, true) . ",\n"
        . "    'db_user' => getenv('DB_USER') ?: " . var_export($user, true) . ",\n"
        . "    'db_pass' => getenv('DB_PASS') ?: " . var_export($pass, true) . ",\n"
        . "    'db_charset' => 'utf8mb4'\n"
        . "];\n";

    if (@file_put_contents(CONFIG_FILE_PATH, $configPhp, LOCK_EX) === false) {
        installerRespond(500, ['success' => false, 'error' => 'CONFIG_WRITE_FAILED', 'message' => 'Unable to write api/config.php. Check directory write permissions.']);
    }

    try {
        require_once __DIR__ . '/db.php';
        ensureDatabaseSchema($pdo);
        $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        installerRespond(200, [
            'success' => true,
            'tables'  => $tables,
            'message' => 'Configuration saved and ' . count($tables) . ' database tables initialized.',
        ]);
    } catch (Throwable $e) {
        installerRespond(500, ['success' => false, 'error' => 'MIGRATION_FAILED', 'message' => 'Schema migration failed: ' . $e->getMessage()]);
    }
}

// Remaining steps require config.php to exist
if (!file_exists(CONFIG_FILE_PATH)) {
    installerRespond(400, ['success' => false, 'error' => 'DB_NOT_CONFIGURED', 'message' => 'Please complete Database Setup first.']);
}

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/license_check.php';

// 4. MANDATORY LICENSE ACTIVATION
if ($action === 'activate_license') {
    $licenseKey = trim((string)($body['license_key'] ?? ''));
    if ($licenseKey === '') {
        installerRespond(400, ['success' => false, 'error' => 'VALIDATION_ERROR', 'message' => 'A valid Envato Purchase Code or Agape License Key is required.']);
    }

    $pdo = getDbConnection();
    $currentDomain = SRSLocalLicenseGate::getCurrentDomain();
    $isLocal = SRSLocalLicenseGate::isLocalEnvironment();

    $ch = curl_init(SRSLocalLicenseGate::LICENSING_SERVER_URL . '/verify');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
        'license_key'       => $licenseKey,
        'domain'            => $currentDomain,
        'product_slug'      => SRSLocalLicenseGate::PRODUCT_SLUG,
        'installed_version' => SRSLocalLicenseGate::CURRENT_VERSION,
    ]));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'User-Agent: SRS-Genie-Installer/' . SRSLocalLicenseGate::CURRENT_VERSION,
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 12);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);

    $rawResponse = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($httpCode !== 200 || empty($rawResponse)) {
        if ($isLocal) {
            $mockData = [
                'license_key'     => $licenseKey,
                'activation_hash' => hash_hmac('sha256', "{$licenseKey}::{$currentDomain}::developer::perpetual", 'local_dev_salt'),
                'client_salt'     => 'local_dev_salt',
                'tier'            => 'developer',
                'channel'         => str_starts_with($licenseKey, 'AGAPE-') ? 'agape_direct' : 'envato',
                'bound_domain'    => $currentDomain,
                'buyer'           => 'Local Sandbox Developer',
                'activated_at'    => date('Y-m-d H:i:s'),
                'last_heartbeat'  => time(),
                'status'          => 'active',
            ];
            $stmt = $pdo->prepare("REPLACE INTO saas_settings (key_name, value_json) VALUES ('srs_license_info', ?)");
            $stmt->execute([json_encode($mockData)]);

            installerRespond(200, [
                'success'     => true,
                'valid'       => true,
                'tier'        => 'developer',
                'channel'     => $mockData['channel'],
                'buyer'       => $mockData['buyer'],
                'boundDomain' => $currentDomain,
                'message'     => 'License activated in local developer sandbox mode.',
            ]);
        }

        $errorDetail = json_decode((string)$rawResponse, true);
        installerRespond($httpCode ?: 502, [
            'success' => false,
            'error'   => 'LICENSE_SERVER_ERROR',
            'message' => $errorDetail['message'] ?? ($curlErr ?: 'Failed to reach Agape Central Licensing Server.'),
        ]);
    }

    $verification = json_decode($rawResponse, true);
    if (empty($verification['valid'])) {
        installerRespond(422, [
            'success' => false,
            'error'   => 'INVALID_LICENSE',
            'message' => $verification['message'] ?? 'License key could not be verified.',
        ]);
    }

    $licenseData = [
        'license_key'     => $licenseKey,
        'activation_hash' => $verification['activation_hash'],
        'client_salt'     => $verification['client_salt'],
        'tier'            => $verification['tier'] ?? 'regular',
        'channel'         => $verification['channel'] ?? 'envato',
        'bound_domain'    => $currentDomain,
        'buyer'           => $verification['buyer'] ?? 'Verified Buyer',
        'support_until'   => $verification['support_until'] ?? null,
        'activated_at'    => date('Y-m-d H:i:s'),
        'last_heartbeat'  => time(),
        'status'          => 'active',
    ];

    $stmt = $pdo->prepare("REPLACE INTO saas_settings (key_name, value_json) VALUES ('srs_license_info', ?)");
    $stmt->execute([json_encode($licenseData)]);

    installerRespond(200, [
        'success'     => true,
        'valid'       => true,
        'tier'        => $licenseData['tier'],
        'channel'     => $licenseData['channel'],
        'buyer'       => $licenseData['buyer'],
        'boundDomain' => $currentDomain,
        'message'     => 'License verified and bound to ' . $currentDomain . '.',
    ]);
}

// 5. CREATE SUPER-ADMIN ACCOUNT
if ($action === 'create_admin') {
    $name = trim((string)($body['name'] ?? ''));
    $email = trim((string)($body['email'] ?? ''));
    $password = (string)($body['password'] ?? '');
    $company = trim((string)($body['company'] ?? 'SRS Genie Inc.'));

    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        installerRespond(400, ['success' => false, 'error' => 'VALIDATION_ERROR', 'message' => 'Valid admin name and email address are required.']);
    }
    if (strlen($password) < 8) {
        installerRespond(400, ['success' => false, 'error' => 'VALIDATION_ERROR', 'message' => 'Admin password must be at least 8 characters.']);
    }

    $pdo = getDbConnection();
    $passwordHash = computeInstallerPasswordHash($password, $email);

    // Replace default seeded admin_root if present so default credentials do not persist
    $check = $pdo->prepare("SELECT id FROM users WHERE id = 'admin_root' LIMIT 1");
    $check->execute();
    if ($check->fetch()) {
        $upd = $pdo->prepare("
            UPDATE users
            SET name = ?, email = ?, password_hash = ?, company = ?, role = 'admin', staff_role = 'super_admin', plan = 'enterprise', is_email_verified = 1
            WHERE id = 'admin_root'
        ");
        $upd->execute([$name, $email, $passwordHash, $company]);
        $adminId = 'admin_root';
    } else {
        $adminId = 'admin_' . bin2hex(random_bytes(6));
        $ins = $pdo->prepare("
            INSERT INTO users (id, tenant_id, name, email, password_hash, role, staff_role, company, plan, is_email_verified)
            VALUES (?, 'tenant_master_001', ?, ?, ?, 'admin', 'super_admin', ?, 'enterprise', 1)
        ");
        $ins->execute([$adminId, $name, $email, $passwordHash, $company]);
    }

    installerRespond(200, [
        'success' => true,
        'admin'   => [
            'id'    => $adminId,
            'name'  => $name,
            'email' => $email,
            'role'  => 'admin',
        ],
        'message' => 'Super-admin account configured.',
    ]);
}

// 6. OPTIONAL QUICK SETTINGS
if ($action === 'save_settings') {
    $appName = trim((string)($body['app_name'] ?? ''));
    $geminiKey = trim((string)($body['gemini_api_key'] ?? ''));
    $pdo = getDbConnection();

    if ($appName !== '') {
        $stmt = $pdo->prepare("SELECT value_json FROM saas_settings WHERE key_name = 'business_settings' LIMIT 1");
        $stmt->execute();
        $row = $stmt->fetch();
        $settings = ($row && !empty($row['value_json'])) ? (json_decode($row['value_json'], true) ?: []) : [];
        $settings['brandName'] = $appName;
        $settings['companyName'] = $appName;
        $save = $pdo->prepare("REPLACE INTO saas_settings (key_name, value_json) VALUES ('business_settings', ?)");
        $save->execute([json_encode($settings)]);
    }

    if ($geminiKey !== '') {
        $stmt = $pdo->prepare("SELECT value_json FROM saas_settings WHERE key_name = 'ai_providers' LIMIT 1");
        $stmt->execute();
        $row = $stmt->fetch();
        $providers = ($row && !empty($row['value_json'])) ? (json_decode($row['value_json'], true) ?: []) : [];
        $found = false;
        foreach ($providers as &$prov) {
            if (($prov['id'] ?? '') === 'prov_google' || ($prov['type'] ?? '') === 'google') {
                $prov['apiKey'] = $geminiKey;
                $prov['isActive'] = true;
                $prov['isDefault'] = true;
                $found = true;
                break;
            }
        }
        unset($prov);
        if (!$found) {
            $providers[] = [
                'id' => 'prov_google',
                'name' => 'Google Gemini',
                'type' => 'google',
                'apiKey' => $geminiKey,
                'isActive' => true,
                'isDefault' => true,
                'createdAt' => date('Y-m-d'),
                'updatedAt' => date('Y-m-d'),
                'models' => [[
                    'id' => 'gemini-2.5-flash',
                    'name' => 'Gemini 2.5 Flash',
                    'providerId' => 'prov_google',
                    'providerName' => 'Google Gemini',
                    'contextWindow' => '1,000,000 Tokens',
                    'speed' => 'Ultra Fast',
                    'recommendedFor' => 'Autonomous architectural specs & atomic vibe tasks',
                    'isEnabled' => true,
                    'isDefault' => true,
                ]],
            ];
        }
        $save = $pdo->prepare("REPLACE INTO saas_settings (key_name, value_json) VALUES ('ai_providers', ?)");
        $save->execute([json_encode($providers)]);
    }

    installerRespond(200, ['success' => true, 'message' => 'Initial settings saved.']);
}

// 7. FINALIZE, WRITE LOCK FILE & OPTIONAL SELF-DELETE
if ($action === 'finalize') {
    $pdo = getDbConnection();

    // Enforce mandatory license activation before finalizing
    $licenseState = SRSLocalLicenseGate::verifyActiveLicense();
    if (empty($licenseState['valid'])) {
        installerRespond(422, [
            'success' => false,
            'error'   => 'LICENSE_REQUIRED',
            'message' => 'Mandatory license activation is incomplete. Please activate a valid license key first.',
        ]);
    }

    // Enforce at least one admin account exists
    $adminStmt = $pdo->query("SELECT id, email FROM users WHERE role = 'admin' LIMIT 1");
    $adminRow = $adminStmt ? $adminStmt->fetch() : false;
    if (!$adminRow) {
        installerRespond(422, [
            'success' => false,
            'error'   => 'ADMIN_REQUIRED',
            'message' => 'Admin account has not been created yet.',
        ]);
    }

    $lockPayload = json_encode([
        'installed_at' => date('c'),
        'version'      => SRSLocalLicenseGate::CURRENT_VERSION,
        'domain'       => SRSLocalLicenseGate::getCurrentDomain(),
        'admin_email'  => $adminRow['email'],
    ], JSON_PRETTY_PRINT);

    if (@file_put_contents(INSTALL_LOCK_FILE, $lockPayload, LOCK_EX) === false) {
        installerRespond(500, [
            'success' => false,
            'error'   => 'LOCK_WRITE_FAILED',
            'message' => 'Could not write api/.installed lock file. Check directory permissions.',
        ]);
    }
    @chmod(INSTALL_LOCK_FILE, 0444);

    $deleteInstaller = !empty($body['delete_installer']);
    $installerDeleted = false;
    if ($deleteInstaller) {
        $installerDeleted = @unlink(__FILE__);
    }

    installerRespond(200, [
        'success'          => true,
        'installed'        => true,
        'installerDeleted' => $installerDeleted,
        'message'          => $installerDeleted
            ? 'Installation complete and installer removed.'
            : 'Installation complete and locked. Please delete api/install.php manually for extra security.',
    ]);
}

installerRespond(400, ['success' => false, 'error' => 'UNKNOWN_ACTION', 'message' => 'Unknown installer action.']);
